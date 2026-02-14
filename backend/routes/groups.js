const express = require('express');
const router = express.Router();
const Group = require('../models/Group');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');
const MatchingEngine = require('../services/matchingEngine');

/**
 * @route   GET /api/groups
 * @desc    Get user's groups
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    const { status } = req.query;

    const query = {
      'members.userId': req.user._id
    };

    if (status) {
      query.status = status;
    } else {
      query.status = { $in: ['active', 'expired'] };
    }

    const groups = await Group.find(query)
      .populate('creator', 'name avatar')
      .populate('members.userId', 'name avatar isOnline')
      .sort({ createdAt: -1 });

    // Filter to only show groups where user is active member
    const userGroups = groups.map(group => {
      const userMember = group.members.find(
        m => m.userId._id.toString() === req.user._id.toString()
      );
      
      return {
        ...group.toObject(),
        userIsActive: userMember ? userMember.isActive : false,
        timeRemaining: group.timeRemaining
      };
    });

    res.json({
      success: true,
      count: userGroups.length,
      groups: userGroups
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
 * @route   GET /api/groups/:id
 * @desc    Get group details
 * @access  Private
 */
router.get('/:id', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('creator', 'name avatar email')
      .populate('members.userId', 'name avatar isOnline skills');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is member
    const isMember = group.members.some(
      m => m.userId._id.toString() === req.user._id.toString() && m.isActive
    );

    if (!isMember && group.visibility === 'private') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this group'
      });
    }

    // Get unread message count
    const unreadCount = await Message.getUnreadCount(group._id, req.user._id);

    res.json({
      success: true,
      group: {
        ...group.toObject(),
        timeRemaining: group.timeRemaining,
        unreadCount,
        isMember
      }
    });

  } catch (error) {
    console.error('Get group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching group details'
    });
  }
});

/**
 * @route   GET /api/groups/:id/messages
 * @desc    Get group messages
 * @access  Private
 */
router.get('/:id/messages', protect, async (req, res) => {
  try {
    const { limit = 100, before } = req.query;

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is member
    const isMember = group.members.some(
      m => m.userId._id.toString() === req.user._id.toString() && m.isActive
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view messages'
      });
    }

    const messages = await Message.getGroupMessages(
      req.params.id,
      parseInt(limit),
      before ? new Date(before) : null
    );

    res.json({
      success: true,
      count: messages.length,
      messages: messages.reverse() // Reverse to show oldest first
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching messages'
    });
  }
});

/**
 * @route   POST /api/groups/:id/leave
 * @desc    Leave a group
 * @access  Private
 */
router.post('/:id/leave', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    await group.removeMember(req.user._id);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(group._id.toString()).emit('user_left', {
        groupId: group._id,
        userId: req.user._id,
        userName: req.user.name
      });
    }

    res.json({
      success: true,
      message: 'Left group successfully'
    });

  } catch (error) {
    console.error('Leave group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error leaving group'
    });
  }
});

/**
 * @route   POST /api/groups/:id/report
 * @desc    Report a group
 * @access  Private
 */
router.post('/:id/report', protect, async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a reason for reporting'
      });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // In a production app, you'd save this to a reports collection
    console.log(`Group ${group._id} reported by user ${req.user._id}: ${reason}`);

    res.json({
      success: true,
      message: 'Group reported successfully. Our team will review it.'
    });

  } catch (error) {
    console.error('Report group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error reporting group'
    });
  }
});

/**
 * @route   GET /api/groups/discover/trending
 * @desc    Get trending groups
 * @access  Private
 */
router.get('/discover/trending', protect, async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const trending = await Group.getTrendingGroups(hours);

    res.json({
      success: true,
      count: trending.length,
      groups: trending
    });

  } catch (error) {
    console.error('Get trending groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching trending groups'
    });
  }
});

/**
 * @route   GET /api/groups/discover/recommended
 * @desc    Get recommended groups for user
 * @access  Private
 */
router.get('/discover/recommended', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const recommended = await MatchingEngine.getRecommendedGroups(
      req.user._id,
      limit
    );

    res.json({
      success: true,
      count: recommended.length,
      groups: recommended
    });

  } catch (error) {
    console.error('Get recommended groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recommended groups'
    });
  }
});

/**
 * @route   POST /api/groups/:id/join
 * @desc    Join a public group
 * @access  Private
 */
router.post('/:id/join', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    if (group.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'This group is no longer active'
      });
    }

    if (group.visibility === 'private') {
      return res.status(403).json({
        success: false,
        message: 'This is a private group'
      });
    }

    await group.addMember(req.user._id);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(group._id.toString()).emit('user_joined', {
        groupId: group._id,
        user: req.user.getPublicProfile()
      });
    }

    res.json({
      success: true,
      message: 'Joined group successfully',
      group
    });

  } catch (error) {
    console.error('Join group error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error joining group'
    });
  }
});

module.exports = router;
