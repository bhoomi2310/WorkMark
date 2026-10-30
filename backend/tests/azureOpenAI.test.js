import { describe, it } from 'node:test';
import assert from 'node:assert';
import azureOpenAIService, { EvaluationResultSchema } from '../services/azureOpenAI.js';

describe('Azure OpenAI Service & Schema Validation', () => {
  it('should validate conforming evaluation results with Zod schema', () => {
    const validData = {
      overallScore: 94,
      skillBreakdown: [
        {
          skill: 'TypeScript',
          score: 95,
          confidence: 0.95,
          evidence: ['src/limiter.ts: TokenBucket class implemented with atomic checks'],
        },
      ],
      rubricScores: {
        correctness: 96,
        codeQuality: 92,
        errorHandling: 90,
        testing: 94,
        documentation: 88,
        security: 95,
        relevance: 95,
      },
      strengths: ['Robust concurrency control', 'Clean interface definitions'],
      weaknesses: ['Could add load testing benchmarks'],
      improvementSuggestions: ['Add prometheus metrics'],
      resumeBullet: 'Engineered distributed token-bucket rate limiter in TypeScript with 99% test pass rate.',
      plagiarismRisk: 'low',
      plagiarismReasons: ['Original architecture verified'],
      taskCompletionPercent: 100,
      verified: true,
      summary: 'Candidate demonstrated advanced distributed systems capability.',
    };

    const parsed = EvaluationResultSchema.parse(validData);
    assert.strictEqual(parsed.overallScore, 94);
    assert.strictEqual(parsed.verified, true);
    assert.strictEqual(parsed.skillBreakdown[0].skill, 'TypeScript');
  });

  it('should reject invalid schema missing mandatory evidence or scores out of bounds', () => {
    const invalidData = {
      overallScore: 120, // Invalid: exceeds 100
      skillBreakdown: [], // Invalid: min 1 required
      rubricScores: { correctness: 50 }, // Invalid: missing required rubric dimensions
      strengths: [],
      weaknesses: [],
      improvementSuggestions: [],
      resumeBullet: 'Short', // Invalid: min 10 chars
      plagiarismRisk: 'invalid_enum',
      plagiarismReasons: [],
      taskCompletionPercent: 50,
      verified: false,
      summary: '',
    };

    assert.throws(() => {
      EvaluationResultSchema.parse(invalidData);
    });
  });

  it('should generate valid realistic fixtures in mock mode', async () => {
    const mockOutput = await azureOpenAIService.evaluateSubmission({
      taskTitle: 'Distributed Cache',
      taskDescription: 'LRU Eviction',
      requiredSkills: ['Go', 'Algorithms'],
      difficulty: 'advanced',
      evaluationCriteria: 'Strict O(1)',
      submissionType: 'github',
    });

    assert.ok(mockOutput.result);
    assert.strictEqual(typeof mockOutput.result.overallScore, 'number');
    assert.ok(mockOutput.result.overallScore >= 0 && mockOutput.result.overallScore <= 100);
    assert.ok(mockOutput.result.skillBreakdown.length > 0);
    assert.ok(mockOutput.result.resumeBullet.length > 10);
    assert.strictEqual(mockOutput.result.verified, true);
  });
});

