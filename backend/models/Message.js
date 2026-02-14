const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: [true, 'Message content is required'],
    trim: true,
    maxlength: [2000, 'Message cannot be more than 2000 characters']
  },
  type: {
    type: String,
    enum: ['text', 'system', 'image', 'file'],
    default: 'text'
  },
  attachments: [{
    type: {
      type: String,
      enum: ['image', 'file']
    },
    url: String,
    name: String,
    size: Number
  }],
  reactions: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    emoji: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: Date,
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  readBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Indexes
messageSchema.index({ groupId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1 });
messageSchema.index({ groupId: 1, isDeleted: 1 });

// TTL index - auto-delete messages from archived groups after 30 days
messageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 }); // 30 days

// Method to add reaction
messageSchema.methods.addReaction = async function(userId, emoji) {
  const existingReaction = this.reactions.find(r => 
    r.userId.toString() === userId.toString() && r.emoji === emoji
  );
  
  if (existingReaction) {
    return this;
  }
  
  this.reactions.push({ userId, emoji });
  return await this.save();
};

// Method to remove reaction
messageSchema.methods.removeReaction = async function(userId, emoji) {
  this.reactions = this.reactions.filter(r => 
    !(r.userId.toString() === userId.toString() && r.emoji === emoji)
  );
  return await this.save();
};

// Method to edit message
messageSchema.methods.editContent = async function(newContent) {
  this.content = newContent;
  this.isEdited = true;
  this.editedAt = new Date();
  return await this.save();
};

// Method to soft delete
messageSchema.methods.softDelete = async function() {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.content = '[Message deleted]';
  return await this.save();
};

// Method to mark as read
messageSchema.methods.markAsRead = async function(userId) {
  const alreadyRead = this.readBy.find(r => 
    r.userId.toString() === userId.toString()
  );
  
  if (alreadyRead) {
    return this;
  }
  
  this.readBy.push({ userId, readAt: new Date() });
  return await this.save();
};

// Static method to get group messages
messageSchema.statics.getGroupMessages = function(groupId, limit = 100, before = null) {
  const query = {
    groupId,
    isDeleted: false
  };
  
  if (before) {
    query.createdAt = { $lt: before };
  }
  
  return this.find(query)
    .populate('senderId', 'name avatar isAnonymous')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static method to get unread count for user in group
messageSchema.statics.getUnreadCount = async function(groupId, userId) {
  return await this.countDocuments({
    groupId,
    isDeleted: false,
    'readBy.userId': { $ne: userId },
    senderId: { $ne: userId }
  });
};

module.exports = mongoose.model('Message', messageSchema);
