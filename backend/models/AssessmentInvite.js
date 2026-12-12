import mongoose from 'mongoose';

const emailDeliverySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['sent', 'not_configured', 'failed'],
      required: true,
    },
    detail: {
      type: String,
      default: '',
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const assessmentInviteSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    inviteType: {
      type: String,
      enum: ['external_oa', 'workmark_task'],
      default: 'workmark_task',
    },
    assessmentTitle: {
      type: String,
      trim: true,
      default: '',
    },
    assessmentPlatform: {
      type: String,
      trim: true,
      default: '',
    },
    externalUrl: {
      type: String,
      trim: true,
      default: '',
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: false,
      default: null,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    candidateEmail: {
      type: String,
      required: [true, 'Candidate email is required'],
      lowercase: true,
      trim: true,
    },
    candidateName: {
      type: String,
      trim: true,
      default: '',
    },
    jti: {
      type: String,
      required: true,
      unique: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ['created', 'sent', 'failed', 'opened', 'started', 'completed', 'expired'],
      default: 'created',
    },
    emailDelivery: {
      type: emailDeliverySchema,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    openedAt: {
      type: Date,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      default: null,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

assessmentInviteSchema.index({ createdBy: 1, createdAt: -1 });
assessmentInviteSchema.index({ taskId: 1, candidateEmail: 1 });
assessmentInviteSchema.index({ expiresAt: 1 });

const AssessmentInvite = mongoose.model('AssessmentInvite', assessmentInviteSchema);

export default AssessmentInvite;

