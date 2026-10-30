import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a task title'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide a task description'],
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requiredSkills: [
      {
        type: String,
        required: true,
        trim: true,
      },
    ],
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      required: true,
      default: 'intermediate',
    },
    deadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'closed', 'draft'],
      default: 'active',
    },
    maxSubmissions: {
      type: Number,
      default: null, // null means unlimited
    },
    currentSubmissions: {
      type: Number,
      default: 0,
    },
    instructions: {
      type: String,
      required: true,
    },
    evaluationCriteria: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for high performance
taskSchema.index({ status: 1, createdAt: -1 });
taskSchema.index({ providerId: 1, createdAt: -1 });
taskSchema.index({ requiredSkills: 1 });
taskSchema.index({ difficulty: 1 });

const Task = mongoose.model('Task', taskSchema);

export default Task;
