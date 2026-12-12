import mongoose from 'mongoose';

const connectedProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    platform: {
      type: String,
      enum: [
        'github',
        'codeforces',
        'leetcode',
        'codechef',
        'geeksforgeeks',
        'hackerrank',
        'neetcode',
        'codolio',
        'linkedin',
      ],
      required: true,
    },
    tier: {
      type: String,
      enum: ['A', 'B', 'C'],
      required: true,
    },
    handle: {
      type: String,
      trim: true,
      default: '',
    },
    profileUrl: {
      type: String,
      trim: true,
      required: true,
    },
    status: {
      type: String,
      enum: ['connected', 'unavailable', 'unverified', 'link_only'],
      default: 'unverified',
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    nextSyncAt: { type: Date, default: null },
    lastSyncError: {
      type: String,
      default: null,
    },
    lastSyncErrorCode: {
      type: String,
      enum: [null, 'NOT_FOUND', 'RATE_LIMITED', 'UNAVAILABLE', 'INVALID_INPUT'],
      default: null,
    },
    rawMetrics: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

connectedProfileSchema.index({ userId: 1, platform: 1 }, { unique: true });
connectedProfileSchema.index({ tier: 1, status: 1, lastCheckedAt: 1 });

const ConnectedProfile = mongoose.model('ConnectedProfile', connectedProfileSchema);

export default ConnectedProfile;

