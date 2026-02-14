const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini
const apiKey = process.env.GEMINI_API_KEY;
let genAI = null;

if (apiKey) {
  genAI = new GoogleGenerativeAI(apiKey);
}

class GeminiNLPService {
  static isEnabled() {
    return !!genAI;
  }

  /**
   * Extract structured data from raw intent text using Gemini
   * @param {string} rawIntent - Raw user input
   * @returns {Promise<Object>} - Extracted tags, category, urgency, group size
   */
  static async extractIntent(rawIntent) {
    if (!genAI) {
      throw new Error('Gemini API key not configured');
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-001" });


    const prompt = `Extract intent information from the following text. Return ONLY a JSON object with no markdown formatting.

Text: "${rawIntent}"

Return format:
{
  "tags": ["extracted", "keywords", "up to 10"],
  "category": "gaming|development|study|sports|creative|business|social|other",
  "urgency": "low|medium|high",
  "desiredGroupSize": number (2-20)
}

Categories:
- gaming: games, gaming, esports, team games
- development: coding, programming, dev, software, tech
- study: learning, homework, exam, course
- sports: fitness, exercise, team sports
- creative: art, design, music, content creation
- business: startup, entrepreneurship, marketing
- social: hanging out, meeting, socializing
- other: anything not fitting above

Urgency:
- high: urgent, now, asap, immediately, today
- medium: soon, need, looking, want
- low: eventually, maybe, considering, thinking

Extract the most relevant tags (nouns, verbs, key terms). Determine category and urgency based on context. Extract group size if mentioned (e.g., "need 3 people" → 3).`;

    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      // Extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          extractedTags: parsed.tags || [],
          category: parsed.category || 'other',
          urgency: parsed.urgency || 'medium',
          desiredGroupSize: parsed.desiredGroupSize || 5
        };
      }

      throw new Error('Could not parse Gemini response');
    } catch (error) {
      console.error('Gemini extraction error:', error);
      throw error;
    }
  }

  /**
   * Calculate semantic similarity using Gemini embeddings
   * @param {string} text1 
   * @param {string} text2 
   * @returns {Promise<number>} - Similarity score 0-1
   */
  static async calculateSimilarity(text1, text2) {
    if (!genAI) {
      throw new Error('Gemini API key not configured');
    }

     const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-001" });


    const prompt = `Compare these two intents and return ONLY a number between 0 and 1 representing how similar they are (1 = identical, 0 = completely different).

Intent 1: "${text1}"
Intent 2: "${text2}"

Consider: topic similarity, goals, context, keywords. Return ONLY the number, nothing else.`;

    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text().trim();
      
      const similarity = parseFloat(text);
      if (!isNaN(similarity)) {
        return Math.max(0, Math.min(1, similarity));
      }

      // Fallback: try to extract number
      const numMatch = text.match(/[0-9.]+/);
      if (numMatch) {
        return Math.max(0, Math.min(1, parseFloat(numMatch[0])));
      }

      return 0.5; // Default if parsing fails
    } catch (error) {
      console.error('Gemini similarity error:', error);
      throw error;
    }
  }

  /**
   * Generate a smart group name
   * @param {Array} tags 
   * @param {string} category 
   * @returns {Promise<string>}
   */
  static async generateGroupName(tags, category) {
    if (!genAI) {
      throw new Error('Gemini API key not configured');
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-001" });


    const prompt = `Generate a creative, catchy group name for a micro-community.

Tags: ${tags.join(', ')}
Category: ${category}

Return ONLY the group name (1-4 words), no quotes or explanation. Make it fun and relevant to the topic.`;

    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      return response.text().trim().replace(/["']/g, '');
    } catch (error) {
      console.error('Gemini group name error:', error);
      throw error;
    }
  }

  /**
   * Get smart tag suggestions
   * @param {string} partialInput 
   * @returns {Promise<Array>}
   */
  static async getSuggestedTags(partialInput) {
    if (!genAI) {
      throw new Error('Gemini API key not configured');
    }

     const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-001" });


    const prompt = `Suggest up to 5 relevant tags/keywords based on this partial input: "${partialInput}"

Return ONLY a JSON array of strings, no markdown. Example: ["react", "frontend", "javascript"]`;

    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]).slice(0, 5);
      }

      return [];
    } catch (error) {
      console.error('Gemini suggestions error:', error);
      throw error;
    }
  }
}

module.exports = GeminiNLPService;
