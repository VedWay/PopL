const natural = require('natural');
const GeminiNLPService = require('./geminiNLPService');

// Initialize tokenizer and stemmer
const tokenizer = new natural.WordTokenizer();
const stemmer = natural.PorterStemmer;

// Common stopwords to remove
const stopwords = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'will', 'with', 'i', 'me', 'my', 'we', 'us', 'our'
]);

// Urgency keywords
const urgencyKeywords = {
  high: ['urgent', 'now', 'asap', 'immediately', 'quick', 'fast', 'emergency', 'today'],
  medium: ['soon', 'need', 'looking', 'want', 'searching'],
  low: ['someday', 'eventually', 'maybe', 'thinking', 'considering']
};

// Category keywords
const categoryKeywords = {
  gaming: ['game', 'gaming', 'valorant', 'lol', 'csgo', 'fortnite', 'minecraft', 'team', 'squad', 'ranked', 'competitive'],
  development: ['dev', 'developer', 'code', 'coding', 'programming', 'frontend', 'backend', 'fullstack', 'react', 'node', 'python', 'javascript', 'api', 'database'],
  study: ['study', 'learn', 'homework', 'exam', 'test', 'course', 'class', 'tutorial', 'practice', 'revision'],
  sports: ['sports', 'football', 'basketball', 'tennis', 'running', 'gym', 'workout', 'fitness', 'exercise'],
  creative: ['design', 'creative', 'art', 'music', 'video', 'photo', 'editing', 'content', 'writing'],
  business: ['business', 'startup', 'entrepreneur', 'marketing', 'sales', 'pitch', 'investor', 'meeting'],
  social: ['hangout', 'chill', 'friends', 'coffee', 'lunch', 'dinner', 'party', 'event']
};

// Number words to digits
const numberWords = {
  'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
  'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10
};

class NLPService {
  /**
   * Extract structured data from raw intent text
   * Uses Gemini API if available, otherwise falls back to Natural library
   * @param {string} rawIntent - Raw user input
   * @returns {Promise<Object>} - Extracted tags, category, urgency, group size
   */
  static async extractIntent(rawIntent) {
    // Try Gemini first if enabled
    if (GeminiNLPService.isEnabled()) {
      try {
        const result = await GeminiNLPService.extractIntent(rawIntent);
        console.log('Intent extracted using Gemini AI');
        return result;
      } catch (error) {
        console.warn('Gemini extraction failed, falling back to Natural:', error.message);
      }
    }

    // Fallback to Natural library
    return this.extractIntentNatural(rawIntent);
  }

  /**
   * Natural library-based intent extraction (fallback)
   */
  static extractIntentNatural(rawIntent) {
    const lowerIntent = rawIntent.toLowerCase();
    
    // Tokenize
    let tokens = tokenizer.tokenize(lowerIntent);
    
    // Remove stopwords and short words
    tokens = tokens.filter(token => 
      !stopwords.has(token) && token.length > 2
    );
    
    // Extract tags (unique tokens)
    const extractedTags = [...new Set(tokens)].slice(0, 10);
    
    // Detect category
    const category = this.detectCategory(lowerIntent);
    
    // Detect urgency
    const urgency = this.detectUrgency(lowerIntent);
    
    // Extract desired group size
    const groupSize = this.extractGroupSize(lowerIntent);
    
    return {
      extractedTags,
      category,
      urgency,
      desiredGroupSize: groupSize
    };
  }

  /**
   * Detect category from intent
   */
  static detectCategory(intent) {
    let maxScore = 0;
    let detectedCategory = 'other';
    
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      let score = 0;
      for (const keyword of keywords) {
        if (intent.includes(keyword)) {
          score++;
        }
      }
      
      if (score > maxScore) {
        maxScore = score;
        detectedCategory = category;
      }
    }
    
    return detectedCategory;
  }

  /**
   * Detect urgency level
   */
  static detectUrgency(intent) {
    for (const keyword of urgencyKeywords.high) {
      if (intent.includes(keyword)) {
        return 'high';
      }
    }
    
    for (const keyword of urgencyKeywords.medium) {
      if (intent.includes(keyword)) {
        return 'medium';
      }
    }
    
    for (const keyword of urgencyKeywords.low) {
      if (intent.includes(keyword)) {
        return 'low';
      }
    }
    
    return 'medium';
  }

  /**
   * Extract desired group size from text
   */
  static extractGroupSize(intent) {
    // Look for numbers
    const numberMatch = intent.match(/\d+/);
    if (numberMatch) {
      const num = parseInt(numberMatch[0]);
      if (num >= 2 && num <= 20) {
        return num;
      }
    }
    
    // Look for number words
    for (const [word, digit] of Object.entries(numberWords)) {
      if (intent.includes(word)) {
        return digit;
      }
    }
    
    // Default
    return 5;
  }

  /**
   * Calculate similarity between two sets of tags
   * @param {Array} tags1 
   * @param {Array} tags2 
   * @returns {number} - Similarity score 0-1
   */
  static calculateTagSimilarity(tags1, tags2) {
    if (!tags1.length || !tags2.length) return 0;
    
    const set1 = new Set(tags1.map(t => stemmer.stem(t)));
    const set2 = new Set(tags2.map(t => stemmer.stem(t)));
    
    // Calculate Jaccard similarity
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);
    
    return intersection.size / union.size;
  }

  /**
   * Get suggested tags based on input
   * Uses Gemini if available, otherwise uses Natural keyword matching
   */
  static async getSuggestedTags(partialInput) {
    // Try Gemini first if enabled
    if (GeminiNLPService.isEnabled()) {
      try {
        const suggestions = await GeminiNLPService.getSuggestedTags(partialInput);
        console.log('Tag suggestions from Gemini AI');
        return suggestions;
      } catch (error) {
        console.warn('Gemini suggestions failed, falling back to Natural:', error.message);
      }
    }

    // Fallback to Natural library
    return this.getSuggestedTagsNatural(partialInput);
  }

  /**
   * Natural library-based tag suggestions
   */
  static getSuggestedTagsNatural(partialInput) {
    const lowerInput = partialInput.toLowerCase();
    const suggestions = new Set();
    
    // Add matching category keywords
    for (const keywords of Object.values(categoryKeywords)) {
      for (const keyword of keywords) {
        if (keyword.startsWith(lowerInput) || keyword.includes(lowerInput)) {
          suggestions.add(keyword);
        }
      }
    }
    
    return Array.from(suggestions).slice(0, 5);
  }

  /**
   * Generate group name from tags
   * Uses Gemini if available, otherwise uses Natural-based naming
   */
  static async generateGroupName(tags, category) {
    // Try Gemini first if enabled
    if (GeminiNLPService.isEnabled()) {
      try {
        const name = await GeminiNLPService.generateGroupName(tags, category);
        console.log('Group name generated using Gemini AI');
        return name;
      } catch (error) {
        console.warn('Gemini group name failed, falling back to Natural:', error.message);
      }
    }

    // Fallback to Natural library
    return this.generateGroupNameNatural(tags, category);
  }

  /**
   * Natural library-based group name generation
   */
  static generateGroupNameNatural(tags, category) {
    const categoryNames = {
      gaming: 'Gaming Squad',
      development: 'Dev Team',
      study: 'Study Group',
      sports: 'Sports Crew',
      creative: 'Creative Circle',
      business: 'Business Hub',
      social: 'Hangout Crew'
    };
    
    const baseName = categoryNames[category] || 'Community';
    const topTag = tags[0] || 'General';
    
    return `${topTag.charAt(0).toUpperCase() + topTag.slice(1)} ${baseName}`;
  }

  /**
   * Extract mentions from message
   */
  static extractMentions(messageText) {
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    let match;
    
    while ((match = mentionRegex.exec(messageText)) !== null) {
      mentions.push(match[1]);
    }
    
    return mentions;
  }

  /**
   * Check for spam patterns
   */
  static isSpam(text) {
    const spamPatterns = [
      /(.)\1{10,}/, // Repeated characters
      /(http|www)\S+/gi, // Multiple URLs
      /\b(buy|click|free|win|prize|offer)\b/gi // Spam keywords
    ];
    
    let spamScore = 0;
    
    for (const pattern of spamPatterns) {
      if (pattern.test(text)) {
        spamScore++;
      }
    }
    
    // Check for excessive caps
    const capsRatio = (text.match(/[A-Z]/g) || []).length / text.length;
    if (capsRatio > 0.6 && text.length > 10) {
      spamScore++;
    }
    
    return spamScore >= 2;
  }
}

module.exports = NLPService;
