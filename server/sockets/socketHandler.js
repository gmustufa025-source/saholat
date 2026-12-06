const Notification = require('../models/Notification');

let ioInstance = null;
const onlineUsers = new Map(); // userId -> Set of socketIds

const initSocket = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    socket.on('register_user', async (userId) => {
      if (!userId) return;
      const idStr = String(userId);
      socket.userId = idStr;

      if (!onlineUsers.has(idStr)) {
        onlineUsers.set(idStr, new Set());
      }
      onlineUsers.get(idStr).add(socket.id);
      socket.join(`user:${idStr}`);

      try {
        const notifications = await Notification.find({ user: idStr })
          .sort({ createdAt: -1 })
          .limit(20);
        socket.emit('notifications_history', notifications);
      } catch (err) {
        console.error('Socket notification fetch error:', err.message);
      }
    });

    socket.on('mark_notification_read', async (notificationId) => {
      try {
        if (!notificationId || !socket.userId) return;
        await Notification.findOneAndUpdate(
          { _id: notificationId, user: socket.userId },
          { isRead: true }
        );
        socket.emit('notification_marked_read', notificationId);
      } catch (err) {
        console.error('Mark notification read error:', err.message);
      }
    });

    socket.on('disconnect', () => {
      if (socket.userId && onlineUsers.has(socket.userId)) {
        const sockets = onlineUsers.get(socket.userId);
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(socket.userId);
        }
      }
    });
  });
};

const emitUserNotification = async ({ userId, message, bookingId = null }) => {
  if (!userId || !message) return null;
  try {
    const notification = await Notification.create({
      user: userId,
      message,
      booking: bookingId,
    });

    if (ioInstance) {
      ioInstance.to(`user:${String(userId)}`).emit('new_notification', notification);
    }

    return notification;
  } catch (err) {
    console.error('Emit notification error:', err.message);
    return null;
  }
};

const emitGlobalEvent = (eventName, payload) => {
  if (ioInstance) {
    ioInstance.emit(eventName, payload);
  }
};

module.exports = {
  initSocket,
  emitUserNotification,
  emitGlobalEvent,
};