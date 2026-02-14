const cron = require('node-cron');
const Group = require('../models/Group');
const Intent = require('../models/Intent');
const Message = require('../models/Message');

class CleanupService {
  /**
   * Initialize all cleanup cron jobs
   */
  static initialize(io) {
    console.log('Initializing cleanup services...');

    // Run every 5 minutes - check for expiring groups
    cron.schedule('*/5 * * * *', () => {
      this.checkExpiringGroups(io);
    });

    // Run every hour - cleanup expired data
    cron.schedule('0 * * * *', () => {
      this.cleanupExpiredData();
    });

    // Run every 10 minutes - cleanup inactive users
    cron.schedule('*/10 * * * *', () => {
      this.markInactiveUsersOffline();
    });

    console.log('Cleanup services initialized');
  }

  /**
   * Check for groups that are about to expire or have expired
   */
  /**
 * Check for groups that are about to expire or have expired
 */
static async checkExpiringGroups(io) {
  try {
    const now = new Date();
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

    // Find groups expiring in next 5 minutes (warning)
    const expiringGroups = await Group.find({
      status: 'active',
      expiresAt: {
        $gte: now,
        $lte: fiveMinutesFromNow
      },
      warningNotificationSent: false
    }).populate('members.userId', 'name');

    // Send warning notifications
    for (const group of expiringGroups) {
      const timeRemaining = Math.ceil((group.expiresAt - now) / 1000 / 60);
      
      if (io) {
        io.to(group._id.toString()).emit('group_expiring', {
          groupId: group._id,
          groupName: group.name,
          timeRemaining,
          message: `This group will expire in ${timeRemaining} minute(s)`
        });
      }

      await group.markWarningSent();
      console.log(`Warning sent for group ${group.name} (expires in ${timeRemaining} min)`);
    }

    // Find and expire groups that have passed expiry time
    const expiredGroups = await Group.find({
      status: 'active',
      expiresAt: { $lte: now }
    }).populate('members.userId', 'name');

    for (const group of expiredGroups) {
      // Mark all active members as left
      await group.expire();
      
      if (io) {
        // Emit to all users in the room
        io.to(group._id.toString()).emit('group_expired', {
          groupId: group._id,
          groupName: group.name,
          message: 'This group has expired and will be archived'
        });

        // FORCE DISCONNECT all users from the room
        const sockets = await io.in(group._id.toString()).fetchSockets();
        for (const socket of sockets) {
          socket.leave(group._id.toString());
          
          // Notify individual user
          socket.emit('force_leave_group', {
            groupId: group._id,
            groupName: group.name,
            reason: 'Group expired'
          });
        }
      }

      console.log(`Group ${group.name} has expired and users were removed`);
    }

    if (expiringGroups.length > 0 || expiredGroups.length > 0) {
      console.log(`Processed ${expiringGroups.length} expiring and ${expiredGroups.length} expired groups`);
    }

  } catch (error) {
    console.error('Error checking expiring groups:', error);
  }
}

  /**
   * Cleanup expired intents, groups, and messages
   */
  static async cleanupExpiredData() {
    try {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Archive old expired groups (expired > 24 hours ago)
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const groupsToArchive = await Group.updateMany(
        {
          status: 'expired',
          updatedAt: { $lte: oneDayAgo }
        },
        {
          $set: { status: 'archived' }
        }
      );

      // Delete old archived groups (archived > 7 days ago)
      const deletedGroups = await Group.deleteMany({
        status: 'archived',
        updatedAt: { $lte: sevenDaysAgo }
      });

      // Delete old expired intents
      const deletedIntents = await Intent.deleteMany({
        status: { $in: ['expired', 'cancelled', 'matched'] },
        updatedAt: { $lte: sevenDaysAgo }
      });

      // Delete messages from deleted groups
      const deletedGroupIds = await Group.find({
        status: 'archived',
        updatedAt: { $lte: thirtyDaysAgo }
      }).distinct('_id');

      const deletedMessages = await Message.deleteMany({
        groupId: { $in: deletedGroupIds }
      });

      console.log(`Cleanup completed:
        - Archived ${groupsToArchive.modifiedCount} expired groups
        - Deleted ${deletedGroups.deletedCount} old archived groups
        - Deleted ${deletedIntents.deletedCount} old intents
        - Deleted ${deletedMessages.deletedCount} old messages
      `);

    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  /**
   * Mark users as offline if they haven't been active
   */
  static async markInactiveUsersOffline() {
    try {
      const User = require('../models/User');
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

      const result = await User.updateMany(
        {
          isOnline: true,
          lastActive: { $lte: fifteenMinutesAgo }
        },
        {
          $set: { isOnline: false }
        }
      );

      if (result.modifiedCount > 0) {
        console.log(`Marked ${result.modifiedCount} inactive users as offline`);
      }

    } catch (error) {
      console.error('Error marking inactive users:', error);
    }
  }

  /**
   * Get cleanup statistics
   */
  static async getCleanupStats() {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const stats = {
        activeGroups: await Group.countDocuments({ status: 'active' }),
        expiredGroups: await Group.countDocuments({ status: 'expired' }),
        archivedGroups: await Group.countDocuments({ status: 'archived' }),
        activeIntents: await Intent.countDocuments({ status: 'active' }),
        matchedIntents: await Intent.countDocuments({ status: 'matched' }),
        groupsExpiringSoon: await Group.countDocuments({
          status: 'active',
          expiresAt: { $lte: new Date(now.getTime() + 30 * 60 * 1000) }
        }),
        recentMessages: await Message.countDocuments({
          createdAt: { $gte: oneDayAgo }
        }),
        oldArchivedGroups: await Group.countDocuments({
          status: 'archived',
          updatedAt: { $lte: sevenDaysAgo }
        })
      };

      return stats;

    } catch (error) {
      console.error('Error getting cleanup stats:', error);
      return null;
    }
  }

  /**
   * Manual cleanup trigger (for admin)
   */
  static async manualCleanup(io) {
    console.log('Manual cleanup triggered...');
    await this.checkExpiringGroups(io);
    await this.cleanupExpiredData();
    await this.markInactiveUsersOffline();
    console.log('Manual cleanup completed');
  }
}

module.exports = CleanupService;
