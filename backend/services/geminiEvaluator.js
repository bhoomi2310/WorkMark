import { GoogleGenAI } from '@google/genai';
import {
  EvaluationResultSchema,
  JSON_SCHEMA_EVALUATION,
  buildEvaluationPrompts,
} from './azureOpenAI.js';

export class GeminiEvaluator {
  constructor() {
    this.providerName = 'gemini';
    this.promptVersion = 'v2.2-strict-rubric-structured';
    this.client = null;
    this._lastConfigKey = null;
    this.syncConfig();
  }

  syncConfig() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    this.model = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
    const key = `${this.apiKey}|${this.model}`;
    if (key === this._lastConfigKey) return;
    this._lastConfigKey = key;
    this.client = this.apiKey ? new GoogleGenAI({ apiKey: this.apiKey }) : null;
  }

  isConfigured() {
    this.syncConfig();
    return Boolean(this.apiKey && this.model);
  }

  getMissingConfigFields() {
    this.syncConfig();
    const missing = [];
    if (!this.apiKey) missing.push('GEMINI_API_KEY');
    if (!this.model) missing.push('GEMINI_MODEL');
    return missing;
  }

  async evaluateSubmission(payload, options = {}) {
    this.syncConfig();
    const client = options.client || this.client;
    if (!client) {
      throw new Error('Gemini evaluator is not configured: missing GEMINI_API_KEY');
    }

    const { systemPrompt, userPrompt } = buildEvaluationPrompts(payload);
    let attempts = 0;
    const maxAttempts = 2;
    let lastError = null;

    while (attempts < maxAttempts) {
      attempts++;
      try {
        const response = await client.models.generateContent({
          model: this.model,
          contents: userPrompt,
          config: {
            systemInstruction: systemPrompt,
            temperature: 0.1,
            maxOutputTokens: 3500,
            responseMimeType: 'application/json',
            responseJsonSchema: JSON_SCHEMA_EVALUATION,
          },
        });

        const rawContent = response.text;
        if (!rawContent) {
          throw new Error('Empty response text from Gemini');
        }

        const parsed = JSON.parse(rawContent);
        const validated = EvaluationResultSchema.parse(parsed);

        const usage = response.usageMetadata || {};
        const promptTokens = usage.promptTokenCount || 0;
        const completionTokens = usage.candidatesTokenCount || 0;
        const totalTokens = usage.totalTokenCount || promptTokens + completionTokens;

        return {
          result: validated,
          rawResponse: parsed,
          prompt: userPrompt,
          tokenUsage: {
            promptTokens,
            completionTokens,
            totalTokens,
            estimatedCostUsd: 0, // Free tier
          },
          promptVersion: `${this.promptVersion}-gemini`,
          model: this.model,
          provider: 'gemini',
        };
      } catch (err) {
        lastError = err;
        const status = err?.status || err?.code;
        if (status === 429 || String(err.message).includes('429')) {
          const waitMs = 2000 * attempts;
          console.warn(`[GeminiEvaluator] Rate limited (429). Backing off for ${waitMs}ms...`);
          await new Promise((resolve) => setTimeout(resolve, waitMs));
        } else {
          console.warn(`[GeminiEvaluator] Attempt ${attempts} failed:`, err.message);
        }
      }
    }

    throw new Error(`Gemini evaluation failed after ${maxAttempts} attempts: ${lastError?.message}`);
  }
}

export default new GeminiEvaluator();

