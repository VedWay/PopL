const Intent = require('../models/Intent');
const Group = require('../models/Group');
const User = require('../models/User');
const NLPService = require('./nlpService');

class MatchingEngine {
  /**
   * Main matching function
   * Finds compatible users and creates groups, or adds to existing groups
   */
  static async findMatches(intentId, io) {
    try {
      const intent = await Intent.findById(intentId).populate('userId');
      
      if (!intent || !intent.isValid()) {
        return null;
      }

      // First: Check if there's an existing active group that matches
      const existingGroup = await this.findMatchingGroup(intent);
      if (existingGroup) {
        // Add user to existing group
        return await this.addToExistingGroup(intent, existingGroup, io);
      }

      // Second: Find other potential intent matches
      const potentialMatches = await this.findPotentialMatches(intent);
      
      if (potentialMatches.length === 0) {
        // No matches yet, increment attempt counter
        intent.matchAttempts += 1;
        await intent.save();
        return null;
      }

      // Score and rank matches
      const rankedMatches = this.rankMatches(intent, potentialMatches);
      
      // Check if we have enough matches to create a group
      const threshold = 0.6; // 60% similarity threshold
      const goodMatches = rankedMatches.filter(m => m.score >= threshold);
      
      if (goodMatches.length >= 1) { // At least 2 people including creator
        // Create group with matched users
        const group = await this.createMatchedGroup(intent, goodMatches, io);
        return group;
      }

      // Not enough good matches
      intent.matchAttempts += 1;
      await intent.save();
      return null;

    } catch (error) {
      console.error('Matching error:', error);
      throw error;
    }
  }

  /**
   * Find an existing active group that matches the intent
   */
  static async findMatchingGroup(intent) {
    try {
      // Find active groups with similar tags that aren't full
      const matchingGroups = await Group.find({
        status: 'active',
        expiresAt: { $gt: new Date() },
        tags: { $in: intent.extractedTags },
        'members.userId': { $ne: intent.userId._id }, // User not already in group
        $expr: { $lt: [{ $size: '$members' }, '$maxMembers'] } // Not full
      })
      .populate('members.userId', 'name isOnline')
      .sort({ createdAt: -1 }) // Most recently created first
      .limit(5);

      if (matchingGroups.length === 0) return null;

      // Score groups by tag overlap
      let bestGroup = null;
      let bestScore = 0;

      for (const group of matchingGroups) {
        const groupTags = new Set(group.tags);
        const intentTags = new Set(intent.extractedTags);
        const intersection = [...intentTags].filter(tag => groupTags.has(tag));
        const score = intersection.length / Math.max(groupTags.size, intentTags.size);

        if (score > bestScore && score >= 0.3) { // At least 30% tag overlap
          bestScore = score;
          bestGroup = group;
        }
      }

      return bestGroup;

    } catch (error) {
      console.error('Error finding matching group:', error);
      return null;
    }
  }

  /**
   * Add user to an existing group
   */
  static async addToExistingGroup(intent, group, io) {
    try {
      // Add member to group
      await group.addMember(intent.userId._id);
      
      // Mark intent as matched
      await intent.markAsMatched(group._id);

      // Populate for notification
      await group.populate('creator', 'name avatar');
      await group.populate('members.userId', 'name avatar isOnline');

      // Notify the new member
      if (io) {
        io.to(intent.userId._id.toString()).emit('match_found', {
          group: group,
          message: `You've joined "${group.name}"!`,
          joinedExisting: true
        });

        // Notify existing members
        for (const member of group.members) {
          if (member.userId._id.toString() !== intent.userId._id.toString()) {
            io.to(member.userId._id.toString()).emit('user_joined', {
              groupId: group._id,
              userId: intent.userId._id,
              userName: intent.userId.name,
              message: `${intent.userId.name} joined the group!`
            });
          }
        }
      }

      console.log(`User ${intent.userId.name} joined existing group: ${group.name}`);
      return group;

    } catch (error) {
      console.error('Error adding to existing group:', error);
      return null;
    }
  }

  /**
   * Find potential matching intents
   */
  static async findPotentialMatches(intent) {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    
    // Find active intents with similar tags
    const matches = await Intent.find({
      _id: { $ne: intent._id },
      userId: { $ne: intent.userId._id },
      status: 'active',
      expiresAt: { $gt: new Date() },
      createdAt: { $gte: fiveMinutesAgo },
      extractedTags: { $in: intent.extractedTags }
    })
    .populate({
      path: 'userId',
      match: { isOnline: true } // Only online users
    })
    .limit(20);

    // Filter out intents with null userId (offline users)
    return matches.filter(m => m.userId !== null);
  }

  /**
   * Rank matches by similarity score
   */
  static rankMatches(sourceIntent, potentialMatches) {
    const ranked = potentialMatches.map(matchIntent => {
      // Calculate tag similarity
      const tagScore = NLPService.calculateTagSimilarity(
        sourceIntent.extractedTags,
        matchIntent.extractedTags
      );

      // Category match bonus
      const categoryBonus = sourceIntent.category === matchIntent.category ? 0.2 : 0;

      // Urgency match bonus
      const urgencyBonus = sourceIntent.urgency === matchIntent.urgency ? 0.1 : 0;

      // Recency bonus (newer intents get slight boost)
      const ageMinutes = (Date.now() - matchIntent.createdAt.getTime()) / 1000 / 60;
      const recencyBonus = Math.max(0, (5 - ageMinutes) / 50); // Max 0.1 bonus

      // Total score
      const score = Math.min(1, tagScore + categoryBonus + urgencyBonus + recencyBonus);

      return {
        intent: matchIntent,
        score,
        breakdown: {
          tagScore,
          categoryBonus,
          urgencyBonus,
          recencyBonus
        }
      };
    });

    // Sort by score descending
    return ranked.sort((a, b) => b.score - a.score);
  }

  /**
   * Create a new group from matched intents
   */
  static async createMatchedGroup(sourceIntent, matches, io) {
  try {
    const groupName = await NLPService.generateGroupName(
      sourceIntent.extractedTags,
      sourceIntent.category
    );

    // USE THE LONGEST EXPIRY TIME FROM MATCHED INTENTS
    const allIntents = [sourceIntent, ...matches.map(m => m.intent)];
    const expiryMinutes = Math.max(
      ...allIntents.map(i => {
        const intentExpiry = (i.expiresAt - new Date()) / 1000 / 60;
        return intentExpiry;
      })
    );
    const expiryDuration = Math.min(Math.max(Math.round(expiryMinutes), 15), 1440); // Between 15 min and 24 hours
    
    const expiresAt = new Date(Date.now() + expiryDuration * 60 * 1000);

    // Create group
    const group = await Group.create({
      name: groupName,
      description: `Auto-matched group for: ${sourceIntent.rawIntent.substring(0, 100)}`,
      tags: [...new Set([...sourceIntent.extractedTags])],
      creator: sourceIntent.userId._id,
      maxMembers: Math.max(
        sourceIntent.desiredGroupSize,
        matches.length + 2
      ),
      expiryDuration,
      expiresAt,
      category: sourceIntent.category,
      members: [
        {
          userId: sourceIntent.userId._id,
          role: 'creator',
          joinedAt: new Date(),
          isActive: true
        }
      ]
    });

    // ... rest of the function stays the same

      // Mark source intent as matched
      await sourceIntent.markAsMatched(group._id);

      // Add matched users to group
      const matchedUserIds = [];
      for (const match of matches) {
        try {
          await group.addMember(match.intent.userId._id);
          await match.intent.markAsMatched(group._id);
          matchedUserIds.push(match.intent.userId._id);
        } catch (error) {
          console.error('Error adding member to group:', error);
        }
      }

      // Populate group data
      await group.populate('creator', 'name avatar email');
      await group.populate('members.userId', 'name avatar isOnline');

      // Emit real-time notifications
      if (io) {
        // Notify creator
        io.to(sourceIntent.userId._id.toString()).emit('match_found', {
          group: group,
          message: `Match found! ${matchedUserIds.length} user(s) matched your intent.`,
          matchCount: matchedUserIds.length
        });

        // Notify matched users
        for (const userId of matchedUserIds) {
          io.to(userId.toString()).emit('match_found', {
            group: group,
            message: 'You\'ve been matched to a new community!',
            matchedWith: sourceIntent.userId.name
          });
        }
      }

      return group;

    } catch (error) {
      console.error('Error creating matched group:', error);
      throw error;
    }
  }

  /**
   * Get recommended groups for a user based on their past intents
   */
  static async getRecommendedGroups(userId, limit = 5) {
    try {
      // Get user's recent intents
      const userIntents = await Intent.find({
        userId,
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
      }).limit(10);

      if (userIntents.length === 0) {
        // No history, return trending groups
        return await Group.getTrendingGroups(24);
      }

      // Extract all tags from user's intents
      const userTags = [...new Set(
        userIntents.flatMap(i => i.extractedTags)
      )];

      // Find active groups with similar tags
      const recommendedGroups = await Group.find({
        status: 'active',
        expiresAt: { $gt: new Date() },
        tags: { $in: userTags },
        'members.userId': { $ne: userId } // Not already a member
      })
      .populate('creator', 'name avatar')
      .populate('members.userId', 'name avatar isOnline')
      .sort({ createdAt: -1, messageCount: -1 })
      .limit(limit);

      return recommendedGroups;

    } catch (error) {
      console.error('Error getting recommended groups:', error);
      return [];
    }
  }

  /**
   * Find groups by location (if enabled)
   */
  static async findNearbyGroups(userId, maxDistance = 5000) {
    try {
      const user = await User.findById(userId);
      
      if (!user || !user.preferences.locationSharing) {
        return [];
      }

      const [lng, lat] = user.location.coordinates;

      const nearbyGroups = await Group.find({
        status: 'active',
        expiresAt: { $gt: new Date() },
        'members.userId': { $ne: userId }
      })
      .populate('creator', 'name avatar location')
      .populate('members.userId', 'name avatar')
      .limit(10);

      // Filter by creator location (simplified)
      // In production, you'd want to store group location separately
      return nearbyGroups;

    } catch (error) {
      console.error('Error finding nearby groups:', error);
      return [];
    }
  }

  /**
   * Batch match - find matches for multiple active intents
   */
  static async batchMatch(io) {
    try {
      // Find all active, unmatched intents from last 10 minutes
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      
      const activeIntents = await Intent.find({
        status: 'active',
        expiresAt: { $gt: new Date() },
        matchedGroupId: null,
        createdAt: { $gte: tenMinutesAgo }
      })
      .populate('userId');

      console.log(`Batch matching ${activeIntents.length} active intents...`);

      let matchCount = 0;
      for (const intent of activeIntents) {
        try {
          const group = await this.findMatches(intent._id, io);
          if (group) {
            matchCount++;
          }
        } catch (error) {
          console.error(`Error matching intent ${intent._id}:`, error);
        }
      }

      console.log(`Batch match completed: ${matchCount} groups created`);
      return matchCount;

    } catch (error) {
      console.error('Batch match error:', error);
      return 0;
    }
  }
}

module.exports = MatchingEngine;
