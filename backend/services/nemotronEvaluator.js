import OpenAI from 'openai';
import {
  EvaluationResultSchema,
  JSON_SCHEMA_EVALUATION,
  buildEvaluationPrompts,
} from './azureOpenAI.js';

/**
 * Extracts raw JSON from a model response that may include markdown fences or surrounding prose.
 */
export function extractJsonText(rawText = '') {
  if (typeof rawText !== 'string') {
    throw new Error('Empty or non-string response from Nemotron');
  }
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Empty response from Nemotron');
  }

  // Strip ```json ... ``` or ``` ... ``` fences if present
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  // Extract outermost JSON object if surrounded by conversational text
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

export class NemotronEvaluator {
  constructor() {
    this.providerName = 'nemotron';
    this.baseURL = 'https://integrate.api.nvidia.com/v1';
    this.promptVersion = 'v2.2-strict-rubric-json-prompt';
    this.client = null;
    this._lastConfigKey = null;
    this.syncConfig();
  }

  syncConfig() {
    this.apiKey = process.env.NVIDIA_API_KEY || '';
    this.model =
      process.env.NVIDIA_NEMOTRON_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b';
    const key = `${this.apiKey}|${this.model}`;
    if (key === this._lastConfigKey) return;
    this._lastConfigKey = key;
    this.client = this.apiKey
      ? new OpenAI({ baseURL: this.baseURL, apiKey: this.apiKey })
      : null;
  }

  isConfigured() {
    this.syncConfig();
    return Boolean(this.apiKey && this.model);
  }

  getMissingConfigFields() {
    this.syncConfig();
    const missing = [];
    if (!this.apiKey) missing.push('NVIDIA_API_KEY');
    if (!this.model) missing.push('NVIDIA_NEMOTRON_MODEL');
    return missing;
  }

  parseAndValidate(rawContent) {
    const jsonText = extractJsonText(rawContent);
    const parsed = JSON.parse(jsonText);
    const validated = EvaluationResultSchema.parse(parsed);
    return { parsed, validated };
  }

  async evaluateSubmission(payload, options = {}) {
    this.syncConfig();
    const client = options.client || this.client;
    if (!client) {
      throw new Error('Nemotron evaluator is not configured: missing NVIDIA_API_KEY');
    }

    const { systemPrompt, userPrompt } = buildEvaluationPrompts(payload);
    const strictJsonSystemPrompt = `${systemPrompt}

OUTPUT FORMAT REQUIREMENT:
Return ONLY raw valid JSON matching this exact JSON Schema, with no markdown fences, no commentary, and no trailing text:
${JSON.stringify(JSON_SCHEMA_EVALUATION)}`;

    const messages = [
      { role: 'system', content: strictJsonSystemPrompt },
      { role: 'user', content: userPrompt },
    ];

    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;
    let totalTokens = 0;

    // Attempt 1: Primary evaluation call
    const response1 = await client.chat.completions.create({
      model: this.model,
      temperature: 0.1,
      max_tokens: 3500,
      messages,
    });

    const usage1 = response1.usage || {};
    totalPromptTokens += usage1.prompt_tokens || 0;
    totalCompletionTokens += usage1.completion_tokens || 0;
    totalTokens += usage1.total_tokens || 0;

    const rawContent1 = response1.choices?.[0]?.message?.content || '';

    try {
      const { parsed, validated } = this.parseAndValidate(rawContent1);
      return {
        result: validated,
        rawResponse: parsed,
        prompt: userPrompt,
        tokenUsage: {
          promptTokens: totalPromptTokens,
          completionTokens: totalCompletionTokens,
          totalTokens,
          estimatedCostUsd: 0, // Free tier
        },
        promptVersion: `${this.promptVersion}-nemotron`,
        model: this.model,
        provider: 'nemotron',
        repairRetried: false,
      };
    } catch (firstParseErr) {
      console.warn(
        `[NemotronEvaluator] Initial output failed JSON/Zod validation (${firstParseErr.message}). Running single JSON-repair retry...`
      );

      // Attempt 2: Single JSON-repair retry turn
      const repairMessages = [
        ...messages,
        { role: 'assistant', content: rawContent1 || '(empty response)' },
        {
          role: 'user',
          content: `Your last response was not valid JSON matching the schema (${firstParseErr.message}). Return ONLY corrected raw JSON matching the schema with no markdown, commentary, or extra text.`,
        },
      ];

      const response2 = await client.chat.completions.create({
        model: this.model,
        temperature: 0.0,
        max_tokens: 3500,
        messages: repairMessages,
      });

      const usage2 = response2.usage || {};
      totalPromptTokens += usage2.prompt_tokens || 0;
      totalCompletionTokens += usage2.completion_tokens || 0;
      totalTokens += usage2.total_tokens || 0;

      const rawContent2 = response2.choices?.[0]?.message?.content || '';

      try {
        const { parsed, validated } = this.parseAndValidate(rawContent2);
        return {
          result: validated,
          rawResponse: parsed,
          prompt: userPrompt,
          tokenUsage: {
            promptTokens: totalPromptTokens,
            completionTokens: totalCompletionTokens,
            totalTokens,
            estimatedCostUsd: 0,
          },
          promptVersion: `${this.promptVersion}-nemotron`,
          model: this.model,
          provider: 'nemotron',
          repairRetried: true,
        };
      } catch (repairErr) {
        throw new Error(
          `Nemotron evaluation failed JSON schema validation after repair retry: ${repairErr.message}`
        );
      }
    }
  }
}

export default new NemotronEvaluator();

