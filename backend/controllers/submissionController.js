import { validationResult } from 'express-validator';
import Submission from '../models/Submission.js';
import Task from '../models/Task.js';
import SkillVerification from '../models/SkillVerification.js';
import AssessmentInvite from '../models/AssessmentInvite.js';
import githubService from '../services/githubService.js';
import evaluationQueue from '../services/evaluationQueue.js';

// @desc    Create submission
// @route   POST /api/submissions
// @access  Private (Student only)
export const createSubmission = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { taskId, submissionType, githubRepo, fileUpload, notes } = req.body;

    // Verify task exists and is active
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.status !== 'active') {
      return res.status(400).json({ message: 'Task is currently not accepting submissions' });
    }

    // Check if student already has a pending or evaluated submission for this task
    const existingSubmission = await Submission.findOne({
      taskId,
      studentId: req.user._id,
      status: { $in: ['pending', 'evaluating', 'evaluated'] },
    });

    if (existingSubmission) {
      return res.status(400).json({ 
        message: 'You have already submitted a solution for this task.',
        submissionId: existingSubmission._id,
      });
    }

    // Check max submissions limit
    if (task.maxSubmissions && task.currentSubmissions >= task.maxSubmissions) {
      return res.status(400).json({ message: 'Task has reached maximum candidate submissions' });
    }

    const submissionData = {
      taskId,
      studentId: req.user._id,
      submissionType,
      status: 'pending',
      notes: notes || '',
    };

    // Handle GitHub submission
    if (submissionType === 'github') {
      const url = githubRepo?.url;
      if (!url) {
        return res.status(400).json({ message: 'GitHub URL is required for GitHub submissions' });
      }

      try {
        const { owner, repo, branch, hasExplicitBranch } = githubService.parseGitHubUrl(url);
        const metadata = await githubService.fetchRepoMetadata(owner, repo, branch, hasExplicitBranch);

        submissionData.githubRepo = {
          url,
          owner,
          repo,
          branch,
          commitHash: metadata.commitHash,
          metadata,
        };
      } catch (error) {
        return res.status(400).json({ message: error.message });
      }
    } else if (submissionType === 'file') {
      // Handle file submission (either uploaded via multipart or metadata)
      const uploadedFile = req.file;
      if (uploadedFile) {
        submissionData.fileUpload = {
          filename: uploadedFile.filename || uploadedFile.originalname,
          originalName: uploadedFile.originalname,
          mimeType: uploadedFile.mimetype,
          size: uploadedFile.size,
          storagePath: uploadedFile.path || 'memory',
          contentSnippet: uploadedFile.buffer ? uploadedFile.buffer.toString('utf-8', 0, 5000) : '',
        };
      } else if (fileUpload) {
        const claimedSize = Number(fileUpload.size ?? 0);
        if (!Number.isSafeInteger(claimedSize) || claimedSize < 0) {
          return res.status(400).json({ message: 'File size must be a non-negative integer.' });
        }
        if (claimedSize > 10 * 1024 * 1024) {
          return res.status(413).json({ message: 'The uploaded file exceeds 10 MB.' });
        }
        submissionData.fileUpload = {
          filename: fileUpload.filename || fileUpload.originalName || 'solution.txt',
          originalName: fileUpload.originalName || 'solution.txt',
          mimeType: fileUpload.mimeType || 'text/plain',
          size: claimedSize,
          storagePath: fileUpload.storagePath || 'client_direct',
          contentSnippet: typeof fileUpload.contentSnippet === 'string' ? fileUpload.contentSnippet.slice(0, 5000) : '',
        };
      } else {
        return res.status(400).json({ message: 'File is required for file submissions' });
      }
    }

    const submission = await Submission.create(submissionData);

    // Increment task submission count
    await Task.findByIdAndUpdate(taskId, {
      $inc: { currentSubmissions: 1 },
    });

    // Mark matching active assessment invite as completed
    if (req.user?.email) {
      await AssessmentInvite.updateMany(
        {
          taskId,
          candidateEmail: req.user.email.toLowerCase(),
          status: { $in: ['created', 'sent', 'failed', 'opened', 'started'] },
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            candidateId: req.user._id,
            status: 'completed',
            completedAt: new Date(),
            submissionId: submission._id,
          },
        }
      );
    }

    // Enqueue for async evaluation with retry and idempotency protection
    evaluationQueue.enqueue(submission._id);

    res.status(201).json(submission);
  } catch (error) {
    next(error);
  }
};

// @desc    Get student's own submissions
// @route   GET /api/submissions/my-submissions
// @access  Private (Student only)
export const getMySubmissions = async (req, res, next) => {
  try {
    const submissions = await Submission.find({ studentId: req.user._id })
      .populate('taskId', 'title description requiredSkills difficulty deadline')
      .populate('evaluationResult')
      .sort({ submittedAt: -1 });

    res.json(submissions);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single submission by ID
// @route   GET /api/submissions/:id
// @access  Private
export const getSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('taskId')
      .populate('studentId', 'name email profile')
      .populate('evaluationResult');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Role-based authorization
    const isOwner = submission.studentId._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isEvaluatorOfTask = 
      req.user.role === 'evaluator' &&
      submission.taskId?.providerId?.toString() === req.user._id.toString();

    if (!isOwner && !isAdmin && !isEvaluatorOfTask) {
      return res.status(403).json({ message: 'Not authorized to view this submission' });
    }

    res.json(submission);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all submissions for a specific task
// @route   GET /api/submissions/task/:taskId
// @access  Private (Evaluator of task or Admin)
export const getTaskSubmissions = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const isAdmin = req.user.role === 'admin';
    const isEvaluatorOfTask = req.user.role === 'evaluator' && task.providerId.toString() === req.user._id.toString();

    if (!isAdmin && !isEvaluatorOfTask) {
      return res.status(403).json({ message: 'Not authorized to view submissions for this task' });
    }

    const submissions = await Submission.find({ taskId: req.params.taskId })
      .populate('studentId', 'name email profile')
      .populate('evaluationResult')
      .sort({ submittedAt: -1 });

    res.json(submissions);
  } catch (error) {
    next(error);
  }
};

// @desc    Retry evaluation on failed submission
// @route   POST /api/submissions/:id/retry-evaluation
// @access  Private
export const retryEvaluation = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    const isOwner = submission.studentId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to retry evaluation' });
    }

    submission.status = 'pending';
    submission.retryCount = 0;
    submission.lastError = null;
    await submission.save();

    evaluationQueue.enqueue(submission._id);

    res.json({ message: 'Evaluation re-queued successfully', submission });
  } catch (error) {
    next(error);
  }
};

// @desc    Get public verification proof certificate (no auth required)
// @route   GET /api/submissions/verify/:id
// @access  Public
export const getPublicVerification = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('taskId', 'title description requiredSkills difficulty')
      .populate('studentId', 'name profile.institution')
      .populate('evaluationResult');

    if (!submission) {
      return res.status(404).json({ message: 'Verification record not found' });
    }

    if (submission.status !== 'evaluated') {
      return res.status(400).json({ message: 'This submission has not completed evaluation yet' });
    }

    res.json(submission);
  } catch (error) {
    next(error);
  }
};
