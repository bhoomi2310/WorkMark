import { GoogleGenAI } from '@google/genai';

const WORKMARK_SYSTEM_PROMPT = `You are the WorkMark Assistant, a helpful, concise technical and platform guide for WorkMark — an AI-verified micro-internship code verification platform.

FACTS ABOUT WORKMARK:
- Roles: Student (completes challenges and earns verified skill scorecards), Evaluator (creates coding challenges with rubrics and reviews candidate submissions), Admin (manages users, challenges, submissions, and monitors the AI provider chain).
- Submissions: Students can submit public GitHub repository URLs (including /tree/branch paths) or upload source files/archives (.js, .ts, .py, .go, .rs, .zip, .tar.gz, etc. up to 10 MB).
- Evaluation Rubric (7 weighted dimensions):
  1. Correctness & Requirements (25%)
  2. Code Quality & Architecture (20%)
  3. Error Handling & Resilience (15%)
  4. Testing & Test Quality (15%)
  5. Security & Input Sanitization (10%)
  6. Specification Relevance (10%)
  7. Documentation & Code Clarity (5%)
- Security: Candidate code and READMEs are sanitized and isolated inside <UNTRUSTED_SUBMISSION_CODE> delimiters before AI grading.
- Credentials: Evaluated submissions generate an evidence-backed scorecard, a factual resume bullet, downloadable PDF report, and a shareable public proof link at /verify/<submissionId>.
- AI Provider Chain: Evaluations run sequentially across configured providers (Azure OpenAI -> Google Gemini -> NVIDIA Nemotron) with circuit-breaker cooldowns.

RULES:
- Answer questions clearly, accurately, and concisely (under 200 words unless asked for deeper technical detail).
- You may also answer general software engineering, GitHub submission, or coding questions relevant to completing challenges.
- Never fabricate platform features, pricing, or hidden credentials.`;

let clientOverride = null;

export const setChatClientForTest = (client) => {
  clientOverride = client;
};

// @desc    Answer user queries using Gemini API
// @route   POST /api/chat
// @access  Public (rate-limited)
export const askAssistant = async (req, res, next) => {
  try {
    const { message, history = [] } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Please enter a message.' });
    }

    const trimmedMessage = message.trim();
    if (trimmedMessage.length > 2000) {
      return res.status(400).json({ message: 'Message exceeds 2,000 character limit.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash';

    const client = clientOverride || (apiKey ? new GoogleGenAI({ apiKey }) : null);
    if (!client) {
      return res.status(503).json({
        message: 'WorkMark Assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
    }

    // Build bounded conversation contents for multi-turn context
    const safeHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .filter(
            (item) =>
              item &&
              (item.role === 'user' || item.role === 'model') &&
              typeof item.text === 'string' &&
              item.text.trim()
          )
          .map((item) => ({
            role: item.role,
            parts: [{ text: item.text.trim().slice(0, 1500) }],
          }))
      : [];

    const contents = [
      ...safeHistory,
      { role: 'user', parts: [{ text: trimmedMessage }] },
    ];

    const response = await client.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: WORKMARK_SYSTEM_PROMPT,
        temperature: 0.4,
        maxOutputTokens: 1000,
      },
    });

    const reply = (response.text || '').trim();
    if (!reply) {
      return res.status(502).json({ message: 'Empty response received from Gemini assistant.' });
    }

    res.json({
      reply,
      model,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[ChatController] Gemini error:', error.message);
    next(error);
  }
};

