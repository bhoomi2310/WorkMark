import mongoose from 'mongoose';

const skillVerificationSchema = new mongoose.Schema(
  {
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
      unique: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    skillBreakdown: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    rubricScores: {
      correctness: { type: Number, default: 0 },
      codeQuality: { type: Number, default: 0 },
      errorHandling: { type: Number, default: 0 },
      testing: { type: Number, default: 0 },
      documentation: { type: Number, default: 0 },
      security: { type: Number, default: 0 },
      relevance: { type: Number, default: 0 },
    },
    strengths: [String],
    weaknesses: [String],
    improvementSuggestions: [String],
    resumeBullet: {
      type: String,
      required: true,
    },
    plagiarismRisk: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low',
    },
    plagiarismReasons: [String],
    taskCompletionPercent: {
      type: Number,
      default: 100,
    },
    verified: {
      type: Boolean,
      default: true,
    },
    summary: String,
    promptVersion: {
      type: String,
      default: 'v2.1-strict-rubric',
    },
    tokenUsage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
      estimatedCostUsd: { type: Number, default: 0 },
    },
    aiModel: {
      type: String,
      default: 'gpt-4o',
    },
    evaluationProvider: {
      type: String,
      enum: ['azure', 'gemini', 'nemotron', 'mock'],
      default: 'azure',
    },
    evaluationProviderAttempts: [
      {
        provider: String,
        status: String,
        error: String,
        durationMs: Number,
      },
    ],
    aiPrompt: {
      type: String,
      required: true,
    },
    aiResponse: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    verifiedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// MongoDB Indexes for high-performance querying
skillVerificationSchema.index({ studentId: 1, verifiedAt: -1 });
skillVerificationSchema.index({ taskId: 1 });
skillVerificationSchema.index({ overallScore: -1 });

const SkillVerification = mongoose.model('SkillVerification', skillVerificationSchema);

export default SkillVerification;
