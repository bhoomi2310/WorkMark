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

const interviewSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    slotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewSlot',
      default: null,
    },
    proposedSlotIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InterviewSlot',
      },
    ],
    title: {
      type: String,
      trim: true,
      default: 'Technical Interview',
    },
    meetingLink: {
      type: String,
      trim: true,
      default: '',
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      default: null,
    },
    status: {
      type: String,
      enum: ['requested', 'confirmed', 'completed', 'cancelled'],
      default: 'requested',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    inviteEmailDelivery: {
      type: emailDeliverySchema,
      default: null,
    },
    confirmationEmailDelivery: {
      type: emailDeliverySchema,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

interviewSchema.index({ ownerId: 1, createdAt: -1 });
interviewSchema.index({ candidateId: 1, createdAt: -1 });
interviewSchema.index({ slotId: 1 });

const Interview = mongoose.model('Interview', interviewSchema);

export default Interview;

