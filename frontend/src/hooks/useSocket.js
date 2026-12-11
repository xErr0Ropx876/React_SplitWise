import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './useAuth';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const useSocket = (handlers = {}) => {
  const { token, isAuthenticated } = useAuth();
  const socketRef = useRef(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    const events = [
      'expense:created',
      'expense:updated',
      'expense:deleted',
      'settlement:created',
      'settlement:reversed',
      'group:member_added',
      'group:member_removed',
      'notification:new',
    ];

    events.forEach((eventName) => {
      socket.on(eventName, (payload) => {
        if (handlersRef.current[eventName]) {
          handlersRef.current[eventName](payload);
        }
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token]);

  return socketRef;
};
