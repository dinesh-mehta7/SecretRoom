import React, { createContext, useContext, useState } from 'react';
import { api } from '../utils/api';

const RoomContext = createContext();

export function RoomProvider({ children }) {
  const [currentRoom, setCurrentRoom] = useState(null);
  const [userSessionId] = useState(() => {
    try {
      let sid = sessionStorage.getItem('anon_user_sid');
      if (!sid) {
        sid = 'usr_' + Math.random().toString(36).substring(2, 11);
        sessionStorage.setItem('anon_user_sid', sid);
      }
      return sid;
    } catch (e) {
      // sessionStorage can throw in sandboxed/private-browsing contexts.
      // Fall back to an in-memory id so the app still works this session.
      console.warn('sessionStorage is not available in this environment:', e);
      return 'usr_' + Math.random().toString(36).substring(2, 11);
    }
  });

  const createRoom = async () => {
    const room = await api.post('/api/rooms', { creatorId: userSessionId });
    setCurrentRoom(room);
    return room;
  };

  // Returns { error } on failure so existing callers (HomePage's
  // handleJoinSubmit) don't need to change shape.
  const joinRoom = async (code) => {
    try {
      const room = await api.post('/api/rooms/join', { code, userId: userSessionId });
      setCurrentRoom(room);
      return { success: true, room };
    } catch (err) {
      return { error: err.message || 'Room not found.' };
    }
  };

  const leaveRoom = async (roomId) => {
    try {
      await api.post(`/api/rooms/${roomId}/leave`, { userId: userSessionId });
    } catch (e) {
      // Room may already be gone/expired server-side - nothing more to do.
      console.warn('Could not notify server of room departure:', e);
    } finally {
      setCurrentRoom(null);
    }
  };

  return (
    <RoomContext.Provider
      value={{ currentRoom, userSessionId, createRoom, joinRoom, leaveRoom, setCurrentRoom }}
    >
      {children}
    </RoomContext.Provider>
  );
}

export const useRoom = () => useContext(RoomContext);
