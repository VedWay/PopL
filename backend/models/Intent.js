const mongoose = require('mongoose');

const intentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rawIntent: {
    type: String,
    required: [true, 'Intent text is required'],
    trim: true,
    maxlength: [500, 'Intent cannot be more than 500 characters']
  },
  extractedTags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  category: {
    type: String,
    enum: ['gaming', 'development', 'study', 'sports', 'creative', 'business', 'social', 'other'],
    default: 'other'
  },
  urgency: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  desiredGroupSize: {
    type: Number,
    min: 2,
    max: 20,
    default: 5
  },
  status: {
    type: String,
    enum: ['active', 'matched', 'expired', 'cancelled'],
    default: 'active'
  },
  matchedGroupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group'
  },
  location: {
    latitude: Number,
    longitude: Number
},
locationName: String,

  expiresAt: {
    type: Date,
    default: function() {
      // Default: intent expires in 1 hour if not matched
      return new Date(Date.now() + 60 * 60 * 1000);
    }
  },
  matchAttempts: {
    type: Number,
    default: 0
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    }
  },
  metadata: {
    platform: String,
    deviceType: String
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
intentSchema.index({ userId: 1, status: 1 });
intentSchema.index({ extractedTags: 1 });
intentSchema.index({ status: 1, expiresAt: 1 });
intentSchema.index({ createdAt: -1 });
intentSchema.index({ location: '2dsphere' });

// Expire index - MongoDB will automatically delete documents after expiresAt
intentSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for age of intent
intentSchema.virtual('age').get(function() {
  return Date.now() - this.createdAt.getTime();
});

// Method to check if intent is still valid
intentSchema.methods.isValid = function() {
  return this.status === 'active' && this.expiresAt > new Date();
};

// Method to mark as matched
intentSchema.methods.markAsMatched = async function(groupId) {
  this.status = 'matched';
  this.matchedGroupId = groupId;
  return await this.save();
};

// Static method to find matchable intents
intentSchema.statics.findMatchableIntents = function(tags, excludeUserId, limit = 10) {
  return this.find({
    status: 'active',
    expiresAt: { $gt: new Date() },
    userId: { $ne: excludeUserId },
    extractedTags: { $in: tags }
  })
  .populate('userId', 'name skills isOnline')
  .sort({ createdAt: -1 })
  .limit(limit);
};

// Static method to get trending tags
intentSchema.statics.getTrendingTags = async function(hours = 24) {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  
  return await this.aggregate([
    {
      $match: {
        createdAt: { $gte: since },
        status: { $in: ['active', 'matched'] }
      }
    },
    { $unwind: '$extractedTags' },
    {
      $group: {
        _id: '$extractedTags',
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 20 },
    {
      $project: {
        tag: '$_id',
        count: 1,
        _id: 0
      }
    }
  ]);
};

module.exports = mongoose.model('Intent', intentSchema);
