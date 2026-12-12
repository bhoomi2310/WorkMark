import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
      validate: {
        validator: function(v) {
          return this.googleId || this.linkedinId || v;
        },
        message: 'Password is required for non-OAuth accounts'
      }
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    linkedinId: {
      type: String,
      unique: true,
      sparse: true,
    },
    role: {
      type: String,
      enum: ['student', 'evaluator', 'admin'],
      required: [true, 'Please provide a role'],
    },
    profile: {
      bio: String,
      skills: [String],
      institution: String,
      year: String,
      company: String,
      location: String,
      phone: String,
      website: String,
      linkedin: String,
      github: String,
      portfolio: String,
      experience: String,
      education: String,
    },
    onboardingCompleted: {
      type: Boolean,
      default: true,
    },
    verifiedSkills: [
      {
        skill: String,
        score: Number,
        verifiedAt: {
          type: Date,
          default: Date.now,
        },
        taskId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Task',
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes
userSchema.index({ role: 1 });
userSchema.index({ 'verifiedSkills.skill': 1, 'verifiedSkills.score': -1 });
userSchema.index({ 'profile.institution': 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  if (this.password && this.password.length < 60) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;
