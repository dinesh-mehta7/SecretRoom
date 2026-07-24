import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../utils/api';

const SocketContext = createContext();

export function SocketProvider({ children }) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
  const socket =  io(API_URL, {
  path: '/api/socket.io/',
  transports: ['websocket'],
  reconnection: true
})
    socketRef.current = socket;

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  // Send an event to the server (and, since the server broadcasts most
  // room events back to everyone in the room including the sender, that
  // covers "notify my own UI too" for the events that need it).
  const emit = (type, payload) => {
    if (socketRef.current) {
      socketRef.current.emit(type, payload);
    } else {
      console.warn(`Tried to emit "${type}" before the socket connected.`);
    }
  };

  // Subscribe to a server event. Returns an unsubscribe function.
  const on = (type, callback) => {
    const socket = socketRef.current;
    if (!socket) return () => {};
    socket.on(type, callback);
    return () => socket.off(type, callback);
  };

  return (
    <SocketContext.Provider value={{ isConnected, emit, on }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
