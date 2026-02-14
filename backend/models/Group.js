const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: [100, 'Group name cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  members: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['creator', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    leftAt: Date,
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  maxMembers: {
    type: Number,
    default: 10,
    min: 2,
    max: 50
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'archived'],
    default: 'active'
  },
  expiryDuration: {
    type: Number, // in minutes
    default: 30,
    min: 15,
    max: 1440 // 24 hours
  },
  expiresAt: {
    type: Date,
    required: true
  },
  category: {
    type: String,
    enum: ['gaming', 'development', 'study', 'sports', 'creative', 'business', 'social', 'other'],
    default: 'other'
  },
  visibility: {
    type: String,
    enum: ['public', 'private'],
    default: 'public'
  },
  messageCount: {
    type: Number,
    default: 0
  },
  lastActivityAt: {
    type: Date,
    default: Date.now
  },
  analytics: {
    peakMemberCount: {
      type: Number,
      default: 0
    },
    totalMessagesCount: {
      type: Number,
      default: 0
    },
    avgSessionDuration: {
      type: Number,
      default: 0
    }
  },
  warningNotificationSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
groupSchema.index({ status: 1, expiresAt: 1 });
groupSchema.index({ tags: 1 });
groupSchema.index({ 'members.userId': 1 });
groupSchema.index({ createdAt: -1 });
groupSchema.index({ category: 1, status: 1 });

// TTL index for auto-deletion of archived groups after 7 days
groupSchema.index(
  { updatedAt: 1 },
  { 
    expireAfterSeconds: 604800, // 7 days
    partialFilterExpression: { status: 'archived' }
  }
);

// Virtual for active member count
groupSchema.virtual('activeMemberCount').get(function() {
  return this.members.filter(m => m.isActive).length;
});

// Virtual for time remaining
groupSchema.virtual('timeRemaining').get(function() {
  if (this.status !== 'active') return 0;
  return Math.max(0, this.expiresAt.getTime() - Date.now());
});

// Method to add member
groupSchema.methods.addMember = async function(userId, role = 'member') {
  const existingMember = this.members.find(m => 
    m.userId.toString() === userId.toString()
  );
  
  if (existingMember) {
    if (!existingMember.isActive) {
      existingMember.isActive = true;
      existingMember.joinedAt = new Date();
      existingMember.leftAt = null;
    }
    return await this.save();
  }
  
  if (this.activeMemberCount >= this.maxMembers) {
    throw new Error('Group is full');
  }
  
  this.members.push({
    userId,
    role,
    joinedAt: new Date(),
    isActive: true
  });
  
  // Update peak member count
  if (this.activeMemberCount > this.analytics.peakMemberCount) {
    this.analytics.peakMemberCount = this.activeMemberCount;
  }
  
  return await this.save();
};

// Method to remove member
groupSchema.methods.removeMember = async function(userId) {
  const member = this.members.find(m => 
    m.userId.toString() === userId.toString() && m.isActive
  );
  
  if (member) {
    member.isActive = false;
    member.leftAt = new Date();
    
    // Calculate session duration
    const sessionDuration = (member.leftAt - member.joinedAt) / 1000 / 60; // minutes
    
    // Update average session duration
    const activeSessions = this.members.filter(m => !m.isActive && m.leftAt).length;
    this.analytics.avgSessionDuration = 
      (this.analytics.avgSessionDuration * (activeSessions - 1) + sessionDuration) / activeSessions;
  }
  
  return await this.save();
};

// Method to increment message count
groupSchema.methods.incrementMessageCount = async function() {
  this.messageCount += 1;
  this.analytics.totalMessagesCount += 1;
  this.lastActivityAt = new Date();
  return await this.save();
};

// Method to check if should send warning
groupSchema.methods.shouldSendWarning = function() {
  const timeRemaining = this.expiresAt.getTime() - Date.now();
  const fiveMinutes = 5 * 60 * 1000;
  
  return (
    this.status === 'active' &&
    !this.warningNotificationSent &&
    timeRemaining > 0 &&
    timeRemaining <= fiveMinutes
  );
};

// Method to mark warning sent
groupSchema.methods.markWarningSent = async function() {
  this.warningNotificationSent = true;
  return await this.save();
};

// Method to expire group
groupSchema.methods.expire = async function() {
  this.status = 'expired';
  
  // Mark all active members as left
  this.members.forEach(member => {
    if (member.isActive) {
      member.isActive = false;
      member.leftAt = new Date();
    }
  });
  
  return await this.save();
};

// Method to archive group
groupSchema.methods.archive = async function() {
  this.status = 'archived';
  return await this.save();
};

// Static method to find active groups by tags
groupSchema.statics.findByTags = function(tags, limit = 10) {
  return this.find({
    status: 'active',
    tags: { $in: tags },
    expiresAt: { $gt: new Date() }
  })
  .populate('creator', 'name avatar')
  .populate('members.userId', 'name avatar isOnline')
  .sort({ createdAt: -1 })
  .limit(limit);
};

// Static method to get trending groups
groupSchema.statics.getTrendingGroups = async function(hours = 24) {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  
  return await this.find({
    createdAt: { $gte: since },
    status: { $in: ['active', 'expired'] }
  })
  .populate('creator', 'name avatar')
  .sort({ messageCount: -1, activeMemberCount: -1 })
  .limit(10);
};

module.exports = mongoose.model('Group', groupSchema);
