/**
 * Socket.IO Utility
 * Provides centralized Socket.IO instance management
 */

let io = null;

/**
 * Initialize Socket.IO instance
 * @param {Object} socketInstance - Socket.IO server instance
 */
function initializeSocket(socketInstance) {
  io = socketInstance;
}

/**
 * Get Socket.IO instance
 * @returns {Object|null} - Socket.IO server instance
 */
function getIO() {
  if (!io) {
    console.warn('Socket.IO not initialized. Some real-time features may not work.');
    return null;
  }
  return io;
}

/**
 * Emit event to all connected clients
 * @param {string} event - Event name
 * @param {Object} data - Event data
 */
function emitToAll(event, data) {
  const socketIO = getIO();
  if (socketIO) {
    socketIO.emit(event, data);
  }
}

/**
 * Emit event to specific room
 * @param {string} room - Room name
 * @param {string} event - Event name
 * @param {Object} data - Event data
 */
function emitToRoom(room, event, data) {
  const socketIO = getIO();
  if (socketIO) {
    socketIO.to(room).emit(event, data);
  }
}

/**
 * Emit event to specific user
 * @param {string} userId - User ID
 * @param {string} event - Event name
 * @param {Object} data - Event data
 */
function emitToUser(userId, event, data) {
  const socketIO = getIO();
  if (socketIO) {
    socketIO.to(`user_${userId}`).emit(event, data);
  }
}

/**
 * Check if Socket.IO is initialized
 * @returns {boolean} - True if initialized
 */
function isInitialized() {
  return io !== null;
}

module.exports = {
  initializeSocket,
  getIO,
  emitToAll,
  emitToRoom,
  emitToUser,
  isInitialized
};
