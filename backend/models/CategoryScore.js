import mongoose from 'mongoose';

const categoryBreakdownSchema = new mongoose.Schema(
  {
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    status: {
      type: String,
      enum: ['sufficient', 'insufficient_data'],
      default: 'insufficient_data',
    },
    contributingSources: [
      {
        source: String,
        label: String,
        detail: String,
        weightShare: Number,
      },
    ],
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { _id: false }
);

const categoryScoreSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    categories: {
      dev: { type: categoryBreakdownSchema, default: () => ({}) },
      dsa: { type: categoryBreakdownSchema, default: () => ({}) },
      verified_work: { type: categoryBreakdownSchema, default: () => ({}) },
      ml_ai: { type: categoryBreakdownSchema, default: () => ({}) },
    },
    weights: {
      dev: { type: Number, default: 0.25 },
      dsa: { type: Number, default: 0.25 },
      verified_work: { type: Number, default: 0.4 },
      ml_ai: { type: Number, default: 0.1 },
    },
    cumulativeScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    coveragePercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    computedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

categoryScoreSchema.index({ cumulativeScore: -1 });

const CategoryScore = mongoose.model('CategoryScore', categoryScoreSchema);

export default CategoryScore;

