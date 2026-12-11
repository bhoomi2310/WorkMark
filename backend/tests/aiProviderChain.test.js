import { describe, it } from 'node:test';
import assert from 'node:assert';
import { AIProviderOrchestrator } from '../services/aiProviderOrchestrator.js';
import { NemotronEvaluator } from '../services/nemotronEvaluator.js';
import { normalizeAzureEndpoint } from '../services/azureOpenAI.js';

const validEvaluationPayload = {
  overallScore: 91,
  skillBreakdown: [
    {
      skill: 'TypeScript',
      score: 92,
      confidence: 0.9,
      evidence: ['src/index.ts: Implemented core token bucket algorithm'],
    },
  ],
  rubricScores: {
    correctness: 92,
    codeQuality: 90,
    errorHandling: 88,
    testing: 91,
    documentation: 89,
    security: 94,
    relevance: 95,
  },
  strengths: ['Clean modular structure', 'Deterministic error handling'],
  weaknesses: ['Could add stress test suite'],
  improvementSuggestions: ['Add Redis cluster reconnect backoff tests'],
  resumeBullet: 'Implemented TypeScript Redis token-bucket rate limiter with atomic script execution.',
  plagiarismRisk: 'low',
  plagiarismReasons: ['Original naming and module boundaries'],
  taskCompletionPercent: 100,
  verified: true,
  summary: 'Solid TypeScript rate limiter implementation meeting all evaluation criteria.',
};

const sampleTaskPayload = {
  taskTitle: 'Distributed Rate Limiter',
  taskDescription: 'Build a Redis rate limiter',
  requiredSkills: ['TypeScript', 'Redis'],
  difficulty: 'intermediate',
  evaluationCriteria: 'Concurrency safety and tests',
  submissionType: 'github',
};

describe('AI Provider Orchestrator & Fallback Chain', () => {
  it('uses primary provider only when healthy without invoking fallbacks', async () => {
    const calls = [];
    const orchestrator = new AIProviderOrchestrator({
      providers: {
        azure: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('azure');
            return { result: validEvaluationPayload, rawResponse: validEvaluationPayload, prompt: 'p', tokenUsage: {} };
          },
        },
        gemini: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('gemini');
            return { result: validEvaluationPayload, rawResponse: validEvaluationPayload, prompt: 'p', tokenUsage: {} };
          },
        },
        nemotron: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('nemotron');
            return { result: validEvaluationPayload, rawResponse: validEvaluationPayload, prompt: 'p', tokenUsage: {} };
          },
        },
      },
    });

    const out = await orchestrator.evaluateSubmission(sampleTaskPayload);
    assert.deepStrictEqual(calls, ['azure']);
    assert.strictEqual(out.evaluationProvider, 'azure');
    assert.strictEqual(out.evaluationProviderAttempts.length, 1);
    assert.strictEqual(out.evaluationProviderAttempts[0].status, 'succeeded');
  });

  it('falls through sequentially: azure fails -> gemini succeeds', async () => {
    const calls = [];
    const orchestrator = new AIProviderOrchestrator({
      providers: {
        azure: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('azure');
            throw new Error('401 Unauthorized');
          },
        },
        gemini: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('gemini');
            return { result: validEvaluationPayload, rawResponse: validEvaluationPayload, prompt: 'p', tokenUsage: {} };
          },
        },
        nemotron: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('nemotron');
            return { result: validEvaluationPayload, rawResponse: validEvaluationPayload, prompt: 'p', tokenUsage: {} };
          },
        },
      },
    });

    const out = await orchestrator.evaluateSubmission(sampleTaskPayload);
    assert.deepStrictEqual(calls, ['azure', 'gemini']);
    assert.strictEqual(out.evaluationProvider, 'gemini');
    assert.strictEqual(out.evaluationProviderAttempts[0].status, 'failed');
    assert.strictEqual(out.evaluationProviderAttempts[1].status, 'succeeded');
  });

  it('falls through azure -> gemini -> nemotron when first two fail', async () => {
    const calls = [];
    const orchestrator = new AIProviderOrchestrator({
      providers: {
        azure: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('azure');
            throw new Error('Azure quota exceeded');
          },
        },
        gemini: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('gemini');
            throw new Error('Gemini 503 unavailable');
          },
        },
        nemotron: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            calls.push('nemotron');
            return { result: validEvaluationPayload, rawResponse: validEvaluationPayload, prompt: 'p', tokenUsage: {} };
          },
        },
      },
    });

    const out = await orchestrator.evaluateSubmission(sampleTaskPayload);
    assert.deepStrictEqual(calls, ['azure', 'gemini', 'nemotron']);
    assert.strictEqual(out.evaluationProvider, 'nemotron');
    assert.strictEqual(out.evaluationProviderAttempts.length, 3);
  });

  it('throws clear error when all providers fail', async () => {
    const orchestrator = new AIProviderOrchestrator({
      providers: {
        azure: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => { throw new Error('Azure down'); },
        },
        gemini: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => { throw new Error('Gemini down'); },
        },
        nemotron: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => { throw new Error('Nemotron down'); },
        },
      },
    });

    await assert.rejects(
      () => orchestrator.evaluateSubmission(sampleTaskPayload),
      /All AI evaluation providers failed/
    );
  });

  it('skips provider in circuit-breaker cooldown and recovers after TTL expires', async () => {
    let now = 1_000_000;
    let azureShouldFail = true;
    const azureCalls = [];

    const orchestrator = new AIProviderOrchestrator({
      cooldownMs: 300_000,
      failureThreshold: 1,
      nowFn: () => now,
      providers: {
        azure: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => {
            azureCalls.push(now);
            if (azureShouldFail) throw new Error('Azure 500');
            return { result: validEvaluationPayload, rawResponse: validEvaluationPayload, prompt: 'p', tokenUsage: {} };
          },
        },
        gemini: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => ({
            result: validEvaluationPayload,
            rawResponse: validEvaluationPayload,
            prompt: 'p',
            tokenUsage: {},
          }),
        },
        nemotron: {
          isConfigured: () => true,
          getMissingConfigFields: () => [],
          evaluateSubmission: async () => ({
            result: validEvaluationPayload,
            rawResponse: validEvaluationPayload,
            prompt: 'p',
            tokenUsage: {},
          }),
        },
      },
    });

    // Job 1: Azure fails and enters cooldown
    const job1 = await orchestrator.evaluateSubmission(sampleTaskPayload);
    assert.strictEqual(job1.evaluationProvider, 'gemini');
    assert.strictEqual(azureCalls.length, 1);

    // Job 2 within cooldown window: Azure skipped immediately
    now += 60_000;
    const job2 = await orchestrator.evaluateSubmission(sampleTaskPayload);
    assert.strictEqual(job2.evaluationProvider, 'gemini');
    assert.strictEqual(azureCalls.length, 1); // NOT retried
    assert.strictEqual(job2.evaluationProviderAttempts[0].status, 'skipped_cooldown');

    // Job 3 after cooldown expires: Azure retried and recovers
    now += 250_000;
    azureShouldFail = false;
    const job3 = await orchestrator.evaluateSubmission(sampleTaskPayload);
    assert.strictEqual(job3.evaluationProvider, 'azure');
    assert.strictEqual(azureCalls.length, 2);
  });

  it('validates startup config fail-fast outside NODE_ENV=test', () => {
    const origEnv = process.env.NODE_ENV;
    const origMock = process.env.AI_MOCK;
    try {
      process.env.NODE_ENV = 'production';
      process.env.AI_MOCK = 'true';

      const orch = new AIProviderOrchestrator({
        providers: {
          azure: { getMissingConfigFields: () => [] },
          gemini: { getMissingConfigFields: () => [] },
          nemotron: { getMissingConfigFields: () => [] },
        },
      });
      assert.throws(() => orch.validateStartupConfig(), /AI_MOCK=true is strictly restricted/);

      process.env.AI_MOCK = 'false';
      const missingOrch = new AIProviderOrchestrator({
        providers: {
          azure: { getMissingConfigFields: () => [] },
          gemini: { getMissingConfigFields: () => ['GEMINI_API_KEY'] },
          nemotron: { getMissingConfigFields: () => [] },
        },
      });
      assert.throws(() => missingOrch.validateStartupConfig(), /GEMINI_API_KEY/);
    } finally {
      process.env.NODE_ENV = origEnv;
      process.env.AI_MOCK = origMock;
    }
  });
});

describe('Nemotron Evaluator JSON-Repair-Retry Path', () => {
  it('succeeds via single JSON-repair retry when initial response is malformed', async () => {
    const evaluator = new NemotronEvaluator();
    let callCount = 0;
    const mockClient = {
      chat: {
        completions: {
          create: async ({ messages }) => {
            callCount++;
            if (callCount === 1) {
              return {
                choices: [{ message: { content: 'Here is the review: { invalid json' } }],
                usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 },
              };
            }
            // Verify repair prompt was appended
            assert.ok(messages[messages.length - 1].content.includes('not valid JSON matching the schema'));
            return {
              choices: [{ message: { content: JSON.stringify(validEvaluationPayload) } }],
              usage: { prompt_tokens: 150, completion_tokens: 90, total_tokens: 240 },
            };
          },
        },
      },
    };

    const result = await evaluator.evaluateSubmission(sampleTaskPayload, { client: mockClient });
    assert.strictEqual(callCount, 2);
    assert.strictEqual(result.repairRetried, true);
    assert.strictEqual(result.provider, 'nemotron');
    assert.strictEqual(result.result.overallScore, 91);
    assert.strictEqual(result.tokenUsage.totalTokens, 360);
  });

  it('throws provider error if repair retry also fails schema validation', async () => {
    const evaluator = new NemotronEvaluator();
    let callCount = 0;
    const mockClient = {
      chat: {
        completions: {
          create: async () => {
            callCount++;
            return {
              choices: [{ message: { content: '{"overallScore": 999}' } }],
              usage: {},
            };
          },
        },
      },
    };

    await assert.rejects(
      () => evaluator.evaluateSubmission(sampleTaskPayload, { client: mockClient }),
      /failed JSON schema validation after repair retry/
    );
    assert.strictEqual(callCount, 2);
  });
});

describe('Azure Endpoint Normalization', () => {
  it('strips Foundry /openai/v1/responses path to resource origin', () => {
    assert.strictEqual(
      normalizeAzureEndpoint('https://my-foundry.services.ai.azure.com/openai/v1/responses'),
      'https://my-foundry.services.ai.azure.com'
    );
    assert.strictEqual(
      normalizeAzureEndpoint('https://my-classic.openai.azure.com/'),
      'https://my-classic.openai.azure.com'
    );
  });
});

