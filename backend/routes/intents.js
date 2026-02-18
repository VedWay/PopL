const express = require('express');
const router = express.Router();
const Intent = require('../models/Intent');
const { protect } = require('../middleware/auth');
const { intentLimiter } = require('../middleware/rateLimiter');
const NLPService = require('../services/nlpService');
const MatchingEngine = require('../services/matchingEngine');

/**
 * @route   POST /api/intents
 * @desc    Create new intent
 * @access  Private
 */
router.post('/', protect, intentLimiter, async (req, res) => {
  try {
    const { rawIntent, expiryMinutes } = req.body;

    if (!rawIntent || rawIntent.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your intent'
      });
    }

    // Check for spam
    if (NLPService.isSpam(rawIntent)) {
      return res.status(400).json({
        success: false,
        message: 'Your intent appears to contain spam. Please try again.'
      });
    }

    // Extract intent data using NLP (now async with Gemini support)
    let extracted;
    try {
      extracted = await NLPService.extractIntent(rawIntent);
    } catch (nlpError) {
      console.warn('NLP extraction failed, using fallback:', nlpError.message);
      extracted = null;
    }

    // If extraction failed or returned empty tags, use fallback
    if (!extracted || !extracted.extractedTags || extracted.extractedTags.length === 0) {
      const words = rawIntent.toLowerCase().match(/\b[a-z0-9]+\b/g) || [];
      const validWords = words.filter(w => w.length >= 3);
      extracted = {
        extractedTags: validWords.length > 0 ? validWords.slice(0, 10) : [rawIntent.toLowerCase().trim()],
        category: 'other',
        urgency: 'medium',
        desiredGroupSize: 5
      };
    }

    // Calculate expiry time
    const expiryDuration = expiryMinutes || 60; // Default 1 hour
    const expiresAt = new Date(Date.now() + expiryDuration * 60 * 1000);

    // Create intent
    const intent = await Intent.create({
      userId: req.user._id,
      rawIntent: rawIntent.trim(),
      extractedTags: extracted.extractedTags,
      category: extracted.category,
      urgency: extracted.urgency,
      desiredGroupSize: extracted.desiredGroupSize,
      expiresAt
    });

    await intent.populate('userId', 'name skills isOnline');

    // Try to find matches immediately
    const io = req.app.get('io');
    setTimeout(async () => {
      try {
        await MatchingEngine.findMatches(intent._id, io);
      } catch (error) {
        console.error('Error in background matching:', error);
      }
    }, 1000);

    res.status(201).json({
      success: true,
      intent,
      message: 'Intent created! Looking for matches...'
    });

  } catch (error) {
    console.error('Create intent error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating intent'
    });
  }
});

/**
 * @route   GET /api/intents/active
 * @desc    Get user's active intents
 * @access  Private
 */
router.get('/active', protect, async (req, res) => {
  try {
    const intents = await Intent.find({
      userId: req.user._id,
      status: 'active',
      expiresAt: { $gt: new Date() }
    })
    .populate('matchedGroupId')
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: intents.length,
      intents
    });

  } catch (error) {
    console.error('Get active intents error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching active intents'
    });
  }
});

/**
 * @route   GET /api/intents/history
 * @desc    Get user's intent history
 * @access  Private
 */
router.get('/history', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;

    const intents = await Intent.find({
      userId: req.user._id
    })
    .populate('matchedGroupId', 'name status')
    .sort({ createdAt: -1 })
    .limit(limit);

    res.json({
      success: true,
      count: intents.length,
      intents
    });

  } catch (error) {
    console.error('Get intent history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching intent history'
    });
  }
});

/**
 * @route   GET /api/intents/trending
 * @desc    Get trending intents/tags
 * @access  Private
 */
router.get('/trending', protect, async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const trending = await Intent.getTrendingTags(hours);

    res.json({
      success: true,
      trending
    });

  } catch (error) {
    console.error('Get trending intents error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching trending intents'
    });
  }
});

/**
 * @route   DELETE /api/intents/:id
 * @desc    Cancel an intent
 * @access  Private
 */
router.delete('/:id', protect, async (req, res) => {
  try {
    const intent = await Intent.findById(req.params.id);

    if (!intent) {
      return res.status(404).json({
        success: false,
        message: 'Intent not found'
      });
    }

    // Check ownership
    if (intent.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this intent'
      });
    }

    intent.status = 'cancelled';
    await intent.save();

    res.json({
      success: true,
      message: 'Intent cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel intent error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling intent'
    });
  }
});

/**
 * @route   GET /api/intents/suggestions
 * @desc    Get tag suggestions
 * @access  Private
 */
router.get('/suggestions', protect, async (req, res) => {
  try {
    const { input } = req.query;

    if (!input || input.length < 2) {
      return res.json({
        success: true,
        suggestions: []
      });
    }

    const suggestions = await NLPService.getSuggestedTags(input);

    res.json({
      success: true,
      suggestions
    });

  } catch (error) {
    console.error('Get suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching suggestions'
    });
  }
});

module.exports = router;
