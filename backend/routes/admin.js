const express = require('express');
const router = express.Router();
const Group = require('../models/Group');
const Intent = require('../models/Intent');
const User = require('../models/User');
const Message = require('../models/Message');
const { protect, admin } = require('../middleware/auth');
const CleanupService = require('../services/cleanupService');

/**
 * @route   GET /api/admin/stats
 * @desc    Get platform statistics
 * @access  Private/Admin
 */
router.get('/stats', protect, admin, async (req, res) => {
  try {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const stats = {
      users: {
        total: await User.countDocuments(),
        online: await User.countDocuments({ isOnline: true }),
        newToday: await User.countDocuments({ createdAt: { $gte: oneDayAgo } }),
        newThisWeek: await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } })
      },
      groups: {
        active: await Group.countDocuments({ status: 'active' }),
        expired: await Group.countDocuments({ status: 'expired' }),
        archived: await Group.countDocuments({ status: 'archived' }),
        createdToday: await Group.countDocuments({ createdAt: { $gte: oneDayAgo } }),
        createdThisWeek: await Group.countDocuments({ createdAt: { $gte: sevenDaysAgo } })
      },
      intents: {
        active: await Intent.countDocuments({ status: 'active' }),
        matched: await Intent.countDocuments({ status: 'matched' }),
        expired: await Intent.countDocuments({ status: 'expired' }),
        createdToday: await Intent.countDocuments({ createdAt: { $gte: oneDayAgo } })
      },
      messages: {
        total: await Message.countDocuments(),
        today: await Message.countDocuments({ createdAt: { $gte: oneDayAgo } }),
        thisWeek: await Message.countDocuments({ createdAt: { $gte: sevenDaysAgo } })
      },
      cleanup: await CleanupService.getCleanupStats()
    };

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics'
    });
  }
});

/**
 * @route   GET /api/admin/groups
 * @desc    Get all groups with filters
 * @access  Private/Admin
 */
router.get('/groups', protect, admin, async (req, res) => {
  try {
    const { status, limit = 50, page = 1 } = req.query;

    const query = {};
    if (status) query.status = status;

    const groups = await Group.find(query)
      .populate('creator', 'name email')
      .populate('members.userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Group.countDocuments(query);

    res.json({
      success: true,
      count: groups.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      groups
    });

  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching groups'
    });
  }
});

/**
 * @route   GET /api/admin/analytics
 * @desc    Get analytics data
 * @access  Private/Admin
 */
router.get('/analytics', protect, admin, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const daysAgo = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    // Trending tags
    const trendingTags = await Intent.getTrendingTags(parseInt(days) * 24);

    // Peak usage times (hourly aggregation)
    const peakTimes = await Message.aggregate([
      {
        $match: {
          createdAt: { $gte: daysAgo }
        }
      },
      {
        $group: {
          _id: {
            hour: { $hour: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.hour': 1 }
      }
    ]);

    // Category distribution
    const categoryDistribution = await Group.aggregate([
      {
        $match: {
          createdAt: { $gte: daysAgo }
        }
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    // Average group metrics
    const groupMetrics = await Group.aggregate([
      {
        $match: {
          status: { $in: ['active', 'expired'] },
          createdAt: { $gte: daysAgo }
        }
      },
      {
        $group: {
          _id: null,
          avgMemberCount: { $avg: '$analytics.peakMemberCount' },
          avgMessageCount: { $avg: '$analytics.totalMessagesCount' },
          avgSessionDuration: { $avg: '$analytics.avgSessionDuration' }
        }
      }
    ]);

    // Daily group creation trend
    const groupCreationTrend = await Group.aggregate([
      {
        $match: {
          createdAt: { $gte: daysAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    res.json({
      success: true,
      analytics: {
        trendingTags,
        peakTimes,
        categoryDistribution,
        groupMetrics: groupMetrics[0] || {},
        groupCreationTrend
      }
    });

  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics'
    });
  }
});

/**
 * @route   POST /api/admin/cleanup
 * @desc    Trigger manual cleanup
 * @access  Private/Admin
 */
router.post('/cleanup', protect, admin, async (req, res) => {
  try {
    const io = req.app.get('io');
    await CleanupService.manualCleanup(io);

    res.json({
      success: true,
      message: 'Cleanup completed successfully'
    });

  } catch (error) {
    console.error('Manual cleanup error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during cleanup'
    });
  }
});

/**
 * @route   DELETE /api/admin/groups/:id
 * @desc    Delete a group (admin)
 * @access  Private/Admin
 */
router.delete('/groups/:id', protect, admin, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    await group.deleteOne();

    // Delete associated messages
    await Message.deleteMany({ groupId: group._id });

    res.json({
      success: true,
      message: 'Group deleted successfully'
    });

  } catch (error) {
    console.error('Delete group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting group'
    });
  }
});

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with filters
 * @access  Private/Admin
 */
router.get('/users', protect, admin, async (req, res) => {
  try {
    const { limit = 50, page = 1, search } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      count: users.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      users
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users'
    });
  }
});

module.exports = router;
