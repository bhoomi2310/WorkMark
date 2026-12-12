import { GoogleGenAI } from '@google/genai';

const WORKMARK_SYSTEM_PROMPT = `You are the WorkMark Assistant, a helpful, concise guide for WorkMark — a platform for verifying engineering skills through real coding projects and multi-platform activity.

FACTS ABOUT WORKMARK:
- Roles: Student (completes challenges, links coding profiles, earns verified scorecards), Evaluator (authors coding challenges, reviews submissions, sends interview or external assessment invites), Admin (governs users, challenges, submissions, and monitors evaluation chain health).
- Submissions: Students can submit public GitHub repository URLs (including /tree/branch paths) or upload source archives (.js, .ts, .py, .go, .rs, .zip, .tar.gz up to 10 MB).
- Evaluation Rubric (7 weighted dimensions):
  1. Correctness & Requirements (25%)
  2. Code Quality & Architecture (20%)
  3. Error Handling & Resilience (15%)
  4. Testing & Test Quality (15%)
  5. Security & Input Sanitization (10%)
  6. Specification Relevance (10%)
  7. Documentation & Code Clarity (5%)
- Safety & Isolation: Submitted repositories and READMEs are reviewed in a protected environment so hidden text in candidate files cannot manipulate grading rules.
- Multi-Platform Profile Score: Combines Verified Work with synced signals from GitHub, Codeforces, LeetCode, CodeChef, GeeksforGeeks, and HackerRank (synced hourly). Leaving a platform unconnected never lowers a candidate's score. NeetCode, Codolio, and LinkedIn are saved as profile links.
- Credentials & Hiring Flow: Evaluated work produces an evidence-backed scorecard, resume bullet, PDF export, and shareable public certificate (/verify/<submissionId>). Reviewers can send direct interview invites (with proposed times) or external Online Assessment links (e.g. HackerRank, CodeSignal, Codility).
- AI Provider Chain: Evaluations run sequentially across Azure OpenAI → Google Gemini → NVIDIA Nemotron with cooldown protection.

FORMATTING & STYLE RULES:
- Use clear, plain language tailored to students, engineers, or hiring reviewers.
- Keep answers concise (under 180 words unless asked for deeper technical detail).
- Use short paragraphs, simple section titles, and clean "- " bullet points with one idea per line.
- NEVER use LaTeX or math notation (no "$\\rightarrow$", no "$...$"). Always use plain Unicode characters like "→".
- Do not wrap headings inside "**" (write "### Grading Process", not "### **Grading Process**").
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

