import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';

const PORT = process.env.PORT || 4000;
const ROOM_LIFESPAN_MS = 10 * 60 * 1000; // 10 minutes
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous 0/O/1/I

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' },
    path: '/api/socket.io/'
  });

// ---- In-memory store (shared across all clients that hit this server) ----
// rooms: Map<roomId, Room>
const rooms = new Map();

function generateCode() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function generateId(prefix) {
  return prefix + '_' + Math.random().toString(36).substring(2, 11);
}

function findRoomByCode(code) {
  const normalized = code.trim().toUpperCase();
  for (const room of rooms.values()) {
    if (room.code === normalized) return room;
  }
  return null;
}

function isExpired(room) {
  return Date.now() > room.expiresAt;
}

function publicRoom(room) {
  // Shape returned to clients
  return {
    id: room.id,
    code: room.code,
    createdAt: room.createdAt,
    expiresAt: room.expiresAt,
    status: room.status,
    participants: room.participants,
    messages: room.messages
  };
}

// Periodically expire rooms whose time is up
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.status === 'active' && now > room.expiresAt) {
      room.status = 'expired';
      io.to(room.id).emit('room-expired', { roomId: room.id });
    }
  }
}, 3 * 1000);

// ---- REST API ----

// Create a room
app.post('/api/rooms', (req, res) => {
  const { creatorId } = req.body;
  if (!creatorId) return res.status(400).json({ error: 'creatorId is required.' });

  const now = Date.now();
  const room = {
    id: generateId('rm'),
    code: generateCode(),
    createdAt: now,
    expiresAt: now + ROOM_LIFESPAN_MS,
    status: 'active',
    participants: [creatorId],
    messages: []
  };

  rooms.set(room.id, room);
  res.status(201).json(publicRoom(room));
});

// List all rooms (used by the admin/audit dashboard)
app.get('/api/rooms', (req, res) => {
  const all = Array.from(rooms.values())
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(publicRoom);
  res.json(all);
});

// Look up + join a room by its 6-char code
app.post('/api/rooms/join', (req, res) => {
  const { code, userId } = req.body;
  if (!code || !userId) {
    return res.status(400).json({ error: 'code and userId are required.' });
  }

  const room = findRoomByCode(code);
  if (!room) return res.status(404).json({ error: 'Room not found.' });

  if (isExpired(room) || room.status === 'expired') {
    room.status = 'expired';
    return res.status(410).json({ error: 'Room has expired.' });
  }

  if (room.status === 'closed') {
    return res.status(410).json({ error: 'Room has been closed by participants.' });
  }

  const alreadyIn = room.participants.includes(userId);
  if (!alreadyIn && room.participants.length >= 2) {
    return res.status(409).json({ error: 'Room already contains two participants.' });
  }

  if (!alreadyIn) room.participants.push(userId);

  io.to(room.id).emit('peer-joined', { userId, room: publicRoom(room) });
  res.json(publicRoom(room));
});

// Fetch current room state (for polling / refresh)
app.get('/api/rooms/:id', (req, res) => {
  const room = rooms.get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found.' });
  res.json(publicRoom(room));
});

// Leave a room
app.post('/api/rooms/:id/leave', (req, res) => {
  const { userId } = req.body;
  const room = rooms.get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found.' });

  room.participants = room.participants.filter((p) => p !== userId);
  if (room.participants.length === 0) {
    room.status = 'closed';
  }

  io.to(room.id).emit('peer-left', { userId, room: publicRoom(room) });
  res.json(publicRoom(room));
});

// Force-close a room immediately (used by "End Chat" and the admin panel)
app.post('/api/rooms/:id/close', (req, res) => {
  const room = rooms.get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found.' });

  room.status = 'closed';
  io.to(room.id).emit('end-chat', { roomId: room.id });
  res.json(publicRoom(room));
});

// Permanently delete a room's record (used by the admin panel)
app.delete('/api/rooms/:id', (req, res) => {
  const existed = rooms.delete(req.params.id);
  if (!existed) return res.status(404).json({ error: 'Room not found.' });
  res.json({ ok: true });
});

app.get('/health', (req, res) => res.json({ ok: true, rooms: rooms.size }));

// ---- Socket.io realtime layer ----
// Client emits 'join-socket-room' once it has a roomId, so it receives
// live 'peer-joined' / 'new-message' / 'room-expired' events.
io.on('connection', (socket) => {
  socket.on('join-socket-room', ({ roomId }) => {
    if (roomId) socket.join(roomId);
  });

  socket.on('send-message', ({ roomId, message }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== 'active') return;

    const fullMessage = {
      id: generateId('msg'),
      ...message,
      timestamp: Date.now(),
      status: 'sent'
    };
    room.messages.push(fullMessage);

    io.to(roomId).emit('new-message', { message: fullMessage });
  });

  // Lightweight relays: forward these straight to the other participant(s)
  // in the room. socket.to() (as opposed to io.to()) excludes the sender,
  // since each client already updates its own UI locally when it emits.
  socket.on('user-joined', (payload) => {
    if (payload?.roomId) socket.to(payload.roomId).emit('user-joined', payload);
  });

  socket.on('typing', (payload) => {
    if (payload?.roomId) socket.to(payload.roomId).emit('typing', payload);
  });

  socket.on('stop-typing', (payload) => {
    if (payload?.roomId) socket.to(payload.roomId).emit('stop-typing', payload);
  });

  socket.on('leave-socket-room', ({ roomId }) => {
    if (roomId) socket.leave(roomId);
  });
});

server.listen(PORT, () => {
  console.log(`AnonSecure server listening on port ${PORT}`);
});
