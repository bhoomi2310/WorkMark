import mongoose from 'mongoose';

const interviewSlotSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      trim: true,
      default: 'Technical Interview',
    },
    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: Date,
      required: [true, 'End time is required'],
      validate: {
        validator: function (val) {
          return !this.startTime || val > this.startTime;
        },
        message: 'End time must be after start time',
      },
    },
    status: {
      type: String,
      enum: ['open', 'booked', 'cancelled'],
      default: 'open',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

interviewSlotSchema.index({ ownerId: 1, startTime: 1 });
interviewSlotSchema.index({ status: 1, startTime: 1 });

const InterviewSlot = mongoose.model('InterviewSlot', interviewSlotSchema);

export default InterviewSlot;

