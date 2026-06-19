import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

// Always connect to the backend server on port 3000
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

let socketInstance = null;
// Shared handlers map: key = event name, value = Set of handler functions
const globalHandlers = {};

export const useSocket = (user) => {
  const socketRef = useRef(null);
  const localHandlersRef = useRef({});

  // ثبت هندلر برای رویدادهای سوکت
  const on = useCallback((event, handler) => {
    if (!globalHandlers[event]) {
      globalHandlers[event] = new Set();
    }
    globalHandlers[event].add(handler);
    localHandlersRef.current[event] = localHandlersRef.current[event] || new Set();
    localHandlersRef.current[event].add(handler);
  }, []);

  // حذف هندلر
  const off = useCallback((event, handler) => {
    if (handler) {
      if (globalHandlers[event]) {
        globalHandlers[event].delete(handler);
      }
      if (localHandlersRef.current[event]) {
        localHandlersRef.current[event].delete(handler);
      }
    } else {
      // Remove all handlers for this event from this component
      if (localHandlersRef.current[event]) {
        localHandlersRef.current[event].forEach((h) => {
          if (globalHandlers[event]) {
            globalHandlers[event].delete(h);
          }
        });
        delete localHandlersRef.current[event];
      }
    }
  }, []);

  useEffect(() => {
    if (!user || !user.role) return;

    const currentHandlers = localHandlersRef.current;

    // اگر سوکت قبلاً ساخته نشده، آن را بساز
    if (!socketInstance) {
      socketInstance = io(SOCKET_URL, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      socketInstance.on('connect', () => {
        console.log('Socket connected:', socketInstance.id);
      });

      socketInstance.on('disconnect', () => {
        console.log('Socket disconnected');
      });

      socketInstance.on('connect_error', (err) => {
        console.error('Socket connection error:', err.message);
      });

      // ثبت رویدادهای زنده - این فقط یکبار انجام می‌شود
      const events = ['NEW_ORDER', 'ORDER_UPDATED', 'ORDER_READY'];
      events.forEach((event) => {
        socketInstance.on(event, (data) => {
          console.log(`Received ${event}:`, data);
          // فراخوانی همه هندلرهای ثبت شده برای این رویداد
          if (globalHandlers[event]) {
            globalHandlers[event].forEach((handler) => {
              try {
                handler(data);
              } catch (err) {
                console.error(`Error in ${event} handler:`, err);
              }
            });
          }
        });
      });
    }

    socketRef.current = socketInstance;

    // عضویت در اتاق نقش کاربر
    socketInstance.emit('join_role', user.role);
    console.log(`Joined room: ${user.role}`);

    // پاکسازی هندلرهای این کامپوننت هنگام unmount
    return () => {
      // حذف همه هندلرهای این کامپوننت از globalHandlers
      Object.keys(currentHandlers).forEach((event) => {
        if (currentHandlers[event]) {
          currentHandlers[event].forEach((h) => {
            if (globalHandlers[event]) {
              globalHandlers[event].delete(h);
            }
          });
          delete currentHandlers[event];
        }
      });
    };
  }, [user]);

  return {
    socket: socketRef,
    on,
    off,
  };
};

export default useSocket;