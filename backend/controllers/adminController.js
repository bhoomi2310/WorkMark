import mongoose from 'mongoose';
import User from '../models/User.js';
import Task from '../models/Task.js';
import Submission from '../models/Submission.js';
import SkillVerification from '../models/SkillVerification.js';
import aiProviderOrchestrator from '../services/aiProviderOrchestrator.js';

const escapeRegex = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    List all submissions with pagination and filtering
// @route   GET /api/admin/submissions
// @access  Private (Admin only)
export const getAllSubmissions = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      taskId,
      userId,
    } = req.query;

    const query = {};

    if (status && status !== 'all') {
      const allowedStatuses = ['pending', 'evaluating', 'evaluated', 'failed'];
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid submission status filter' });
      }
      query.status = status;
    }

    if (taskId) {
      if (!mongoose.Types.ObjectId.isValid(taskId)) {
        return res.status(400).json({ message: 'Invalid taskId filter' });
      }
      query.taskId = taskId;
    }

    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ message: 'Invalid userId filter' });
      }
      query.studentId = userId;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [
      submissions,
      total,
      totalAll,
      pendingCount,
      evaluatingCount,
      evaluatedCount,
      failedCount,
    ] = await Promise.all([
      Submission.find(query)
        .populate('taskId', 'title difficulty requiredSkills status')
        .populate('studentId', 'name email role profile.institution')
        .populate('evaluationResult')
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Submission.countDocuments(query),
      Submission.countDocuments({}),
      Submission.countDocuments({ status: 'pending' }),
      Submission.countDocuments({ status: 'evaluating' }),
      Submission.countDocuments({ status: 'evaluated' }),
      Submission.countDocuments({ status: 'failed' }),
    ]);

    res.json({
      submissions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
      statusCounts: {
        total: totalAll,
        pending: pendingCount,
        evaluating: evaluatingCount,
        evaluated: evaluatedCount,
        failed: failedCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all users across all roles with filtering & pagination
// @route   GET /api/admin/users
// @access  Private (Admin only)
export const getAllUsers = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      role,
      search,
    } = req.query;

    const query = {};

    if (role && role !== 'all') {
      const allowedRoles = ['student', 'evaluator', 'admin'];
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({ message: 'Invalid role filter' });
      }
      query.role = role;
    }

    if (search && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { name: safeRegex },
        { email: safeRegex },
        { 'profile.institution': safeRegex },
        { 'profile.company': safeRegex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [
      users,
      total,
      totalUsers,
      studentCount,
      evaluatorCount,
      adminCount,
    ] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(query),
      User.countDocuments({}),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'evaluator' }),
      User.countDocuments({ role: 'admin' }),
    ]);

    res.json({
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
      roleCounts: {
        total: totalUsers,
        student: studentCount,
        evaluator: evaluatorCount,
        admin: adminCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user with safety guards and cleanup
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID format' });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent deleting the currently authenticated admin mid-session
    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: 'Cannot delete your own active administrator account',
      });
    }

    // Prevent deleting the last remaining administrator
    if (targetUser.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return res.status(400).json({
          message: 'Cannot delete the last remaining administrator',
        });
      }
    }

    // Cascade/cleanup associated domain records
    if (targetUser.role === 'student') {
      const studentSubmissions = await Submission.find({ studentId: targetUser._id }).select('taskId');
      const taskDecrementCounts = new Map();
      for (const sub of studentSubmissions) {
        if (sub.taskId) {
          const key = sub.taskId.toString();
          taskDecrementCounts.set(key, (taskDecrementCounts.get(key) || 0) + 1);
        }
      }

      await Promise.all([
        SkillVerification.deleteMany({ studentId: targetUser._id }),
        Submission.deleteMany({ studentId: targetUser._id }),
        ...Array.from(taskDecrementCounts.entries()).map(([taskId, count]) =>
          Task.findByIdAndUpdate(taskId, { $inc: { currentSubmissions: -count } })
        ),
      ]);
    } else if (targetUser.role === 'evaluator') {
      const ownedTasks = await Task.find({ providerId: targetUser._id }).select('_id');
      for (const task of ownedTasks) {
        const subCount = await Submission.countDocuments({ taskId: task._id });
        if (subCount === 0) {
          await Task.findByIdAndDelete(task._id);
        } else {
          // Preserve tasks with existing student submissions/credentials, close to new ones
          await Task.findByIdAndUpdate(task._id, { status: 'closed' });
        }
      }
    }

    await User.findByIdAndDelete(targetUser._id);

    res.json({
      message: 'User deleted successfully',
      deletedUserId: targetUser._id,
      role: targetUser.role,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get AI evaluation provider chain health, cooldown state, and recent usage counts
// @route   GET /api/admin/ai-provider-status
// @access  Private (Admin only)
export const getAIProviderStatus = async (req, res, next) => {
  try {
    const status = aiProviderOrchestrator.getStatus();
    const usageAgg = await SkillVerification.aggregate([
      {
        $group: {
          _id: { $ifNull: ['$evaluationProvider', 'azure'] },
          count: { $sum: 1 },
          lastVerifiedAt: { $max: '$verifiedAt' },
        },
      },
    ]);

    const usageByProvider = {};
    for (const entry of usageAgg) {
      usageByProvider[entry._id] = {
        totalVerifications: entry.count,
        lastVerifiedAt: entry.lastVerifiedAt,
      };
    }

    res.json({
      ...status,
      usageByProvider,
      providers: status.providers.map((p) => ({
        ...p,
        totalVerifications: usageByProvider[p.name]?.totalVerifications || 0,
        lastVerifiedAt: usageByProvider[p.name]?.lastVerifiedAt || null,
      })),
    });
  } catch (error) {
    next(error);
  }
};

