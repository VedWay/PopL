const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Group = require('../models/Group');
const Message = require('../models/Message');
const NLPService = require('../services/nlpService');

// Store active user sockets
const userSockets = new Map(); // userId -> Set of socketIds
const socketUsers = new Map(); // socketId -> userId

/**
 * Initialize Socket.IO handlers
 */
const initializeSocket = (io) => {
  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });


  io.on('connection', (socket) => {
    const userId = socket.userId;
    console.log(`User connected: ${userId} (${socket.id})`);

    socket.on("call_user", data => socket.to(data.room).emit("call_user", data));
socket.on("answer_call", data => socket.to(data.room).emit("answer_call", data));
socket.on("ice_candidate", data => socket.to(data.room).emit("ice_candidate", data));
socket.on("end_call", data => socket.to(data.room).emit("end_call"));
    // Track user connection
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    userSockets.get(userId).add(socket.id);
    socketUsers.set(socket.id, userId);

    // Mark user as online
    User.findByIdAndUpdate(userId, {
      isOnline: true,
      lastActive: new Date()
    }).exec();

    // Join user's personal room for notifications
    socket.join(userId);

    // Emit to all users that this user is online
    socket.broadcast.emit('user_online', { userId });

    /**
     * Join a group room
     */
    socket.on('join_room', async (data) => {
      try {
        const { groupId } = data;
        
        const group = await Group.findById(groupId);
        if (!group) {
          socket.emit('error', { message: 'Group not found' });
          return;
        }

        // Check if user is member
        const isMember = group.members.some(
          m => m.userId.toString() === userId && m.isActive
        );

        if (!isMember) {
          socket.emit('error', { message: 'Not a member of this group' });
          return;
        }

        // Join room
        socket.join(groupId);
        
        // Notify others
        socket.to(groupId).emit('user_joined_room', {
          userId,
          userName: socket.user.name,
          groupId
        });

        console.log(`User ${userId} joined room ${groupId}`);
      } catch (error) {
        console.error('Join room error:', error);
        socket.emit('error', { message: 'Error joining room' });
      }
    });

    /**
     * Leave a group room
     */
    socket.on('leave_room', async (data) => {
      try {
        const { groupId } = data;
        
        socket.leave(groupId);
        
        socket.to(groupId).emit('user_left_room', {
          userId,
          userName: socket.user.name,
          groupId
        });

        console.log(`User ${userId} left room ${groupId}`);
      } catch (error) {
        console.error('Leave room error:', error);
      }
    });

    /**
     * Send a message
     */
    socket.on('send_message', async (data) => {
      try {
        const { groupId, content, type = 'text' } = data;

        if (!content || content.trim().length === 0) {
          socket.emit('error', { message: 'Message cannot be empty' });
          return;
        }

        // Check for spam
        if (NLPService.isSpam(content)) {
          socket.emit('error', { message: 'Message appears to be spam' });
          return;
        }

        const group = await Group.findById(groupId);
        if (!group) {
          socket.emit('error', { message: 'Group not found' });
          return;
        }

        // Check if user is active member
        const isMember = group.members.some(
          m => m.userId.toString() === userId && m.isActive
        );

        if (!isMember) {
          socket.emit('error', { message: 'Not a member of this group' });
          return;
        }

        // Extract mentions
        const mentions = NLPService.extractMentions(content);

        // Create message
        const message = await Message.create({
          groupId,
          senderId: userId,
          content: content.trim(),
          type,
          mentions
        });

        await message.populate('senderId', 'name avatar isAnonymous');

        // Update group message count
        await group.incrementMessageCount();

        // Emit to group
        io.to(groupId).emit('new_message', message);

        console.log(`Message sent to group ${groupId} by user ${userId}`);
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Error sending message' });
      }
    });

    /**
     * Typing indicator
     */
    socket.on('typing', (data) => {
      const { groupId, isTyping } = data;
      
      socket.to(groupId).emit('user_typing', {
        userId,
        userName: socket.user.name,
        groupId,
        isTyping
      });
    });

    /**
     * React to a message
     */
    socket.on('react_message', async (data) => {
      try {
        const { messageId, emoji } = data;

        const message = await Message.findById(messageId);
        if (!message) {
          socket.emit('error', { message: 'Message not found' });
          return;
        }

        await message.addReaction(userId, emoji);

        // Emit to group
        io.to(message.groupId.toString()).emit('message_reaction', {
          messageId,
          userId,
          emoji,
          action: 'add'
        });
      } catch (error) {
        console.error('React message error:', error);
        socket.emit('error', { message: 'Error adding reaction' });
      }
    });

    /**
     * Mark messages as read
     */
    socket.on('mark_read', async (data) => {
      try {
        const { groupId, messageId } = data;

        const message = await Message.findById(messageId);
        if (message) {
          await message.markAsRead(userId);
        }
      } catch (error) {
        console.error('Mark read error:', error);
      }
    });

    /**
     * Request group members status
     */
    socket.on('request_members_status', async (data) => {
      try {
        const { groupId } = data;

        const group = await Group.findById(groupId)
          .populate('members.userId', 'name isOnline lastActive');

        if (group) {
          const membersStatus = group.members
            .filter(m => m.isActive)
            .map(m => ({
              userId: m.userId._id,
              name: m.userId.name,
              isOnline: m.userId.isOnline,
              lastActive: m.userId.lastActive
            }));

          socket.emit('members_status', { groupId, members: membersStatus });
        }
      } catch (error) {
        console.error('Request members status error:', error);
      }
    });

    /**
     * Disconnect handler
     */
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${userId} (${socket.id})`);

      // Remove socket from tracking
      if (userSockets.has(userId)) {
        userSockets.get(userId).delete(socket.id);
        
        // If no more sockets for this user, mark as offline
        if (userSockets.get(userId).size === 0) {
          userSockets.delete(userId);
          
          await User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastActive: new Date()
          });

          // Notify others
          socket.broadcast.emit('user_offline', { userId });
        }
      }
      
      socketUsers.delete(socket.id);
    });
  });

  return io;
};

/**
 * Helper function to send notification to specific user
 */
const sendNotificationToUser = (io, userId, event, data) => {
  io.to(userId).emit(event, data);
};

/**
 * Helper function to send notification to group
 */
const sendNotificationToGroup = (io, groupId, event, data) => {
  io.to(groupId).emit(event, data);
};

module.exports = {
  initializeSocket,
  sendNotificationToUser,
  sendNotificationToGroup,
  userSockets
};
