import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [latestEvent, setLatestEvent] = useState(null);

  useEffect(() => {
    if (!user?._id) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setNotifications([]);
      return;
    }

    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });

    newSocket.on('connect', () => {
      newSocket.emit('register_user', user._id);
    });

    newSocket.on('notifications_history', (history) => {
      setNotifications(Array.isArray(history) ? history : []);
    });

    newSocket.on('new_notification', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
    });

    newSocket.on('notification_marked_read', (notifId) => {
      setNotifications((prev) =>
        prev.map((item) => (item._id === notifId ? { ...item, isRead: true } : item))
      );
    });

    newSocket.on('booking_updated', (payload) => {
      setLatestEvent({ type: 'booking_updated', payload, ts: Date.now() });
    });

    newSocket.on('payment_completed', (payload) => {
      setLatestEvent({ type: 'payment_completed', payload, ts: Date.now() });
    });

    newSocket.on('provider_verification_updated', (payload) => {
      setLatestEvent({ type: 'provider_verification_updated', payload, ts: Date.now() });
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user?._id]);

  const markAsRead = (notificationId) => {
    setNotifications((prev) =>
      prev.map((item) => (item._id === notificationId ? { ...item, isRead: true } : item))
    );
    if (socket) {
      socket.emit('mark_notification_read', notificationId);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        unreadCount,
        markAsRead,
        latestEvent,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);