import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import AssessmentInvite from '../models/AssessmentInvite.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import emailService, {
  buildAssessmentInviteEmail,
  buildInviteExpiringSoonEmail,
} from '../services/emailService.js';

const getFrontendBaseUrl = () => {
  return (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');
};

export function hashInviteToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function signInviteToken({ inviteId, taskId, candidateEmail, jti, expiresInDays }) {
  return jwt.sign(
    {
      purpose: 'assessment_invite',
      inviteId: String(inviteId),
      taskId: taskId ? String(taskId) : null,
      candidateEmail: String(candidateEmail).toLowerCase(),
      jti,
    },
    process.env.JWT_SECRET,
    { expiresIn: `${expiresInDays}d` }
  );
}

function normalizeHttpUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

// @desc    Create and email a single-purpose assessment invite (external OA link or WorkMark task)
// @route   POST /api/invites
// @access  Private (Evaluator / Admin)
export const createInvite = async (req, res, next) => {
  try {
    const {
      inviteType,
      taskId,
      externalUrl,
      assessmentTitle,
      assessmentPlatform,
      candidateEmail,
      candidateName,
      note,
      expiresInDays = 7,
    } = req.body;

    if (!candidateEmail) {
      return res.status(400).json({ message: 'candidateEmail is required' });
    }

    const emailNormalized = String(candidateEmail).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalized)) {
      return res.status(400).json({ message: 'Please provide a valid candidate email address' });
    }

    const isExternalOa = inviteType === 'external_oa' || Boolean(externalUrl && String(externalUrl).trim());
    let validatedExternalUrl = '';
    let resolvedPlatform = String(assessmentPlatform || '').trim();
    let resolvedTitle = String(assessmentTitle || '').trim();
    let task = null;

    if (isExternalOa) {
      validatedExternalUrl = normalizeHttpUrl(externalUrl) || '';
      if (!validatedExternalUrl) {
        return res.status(400).json({
          message: 'Please provide a valid http(s) external assessment URL (e.g. HackerRank, CodeSignal, Codility).',
        });
      }
      if (!resolvedTitle) {
        resolvedTitle = resolvedPlatform ? `${resolvedPlatform} Assessment` : 'Online Assessment';
      }
    } else {
      if (!taskId) {
        return res.status(400).json({
          message: 'Provide an external assessment link (externalUrl) or a WorkMark taskId.',
        });
      }
      task = await Task.findById(taskId);
      if (!task) {
        return res.status(404).json({ message: 'Challenge task not found' });
      }
      if (task.status !== 'active') {
        return res.status(400).json({ message: 'Cannot send invite for an inactive challenge' });
      }
      if (req.user.role === 'evaluator' && task.providerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Evaluators can only send invites for their own challenges' });
      }
      resolvedTitle = resolvedTitle || task.title;
      resolvedPlatform = resolvedPlatform || 'WorkMark Challenge';
    }

    const days = Math.min(30, Math.max(1, Number(expiresInDays) || 7));
    const existingCandidate = await User.findOne({ email: emailNormalized }).select('_id name');
    const inviteId = new AssessmentInvite()._id;
    const jti = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    const token = signInviteToken({
      inviteId,
      taskId: task?._id || null,
      candidateEmail: emailNormalized,
      jti,
      expiresInDays: days,
    });
    const tokenHash = hashInviteToken(token);
    const inviteUrl = `${getFrontendBaseUrl()}/invites/accept/${encodeURIComponent(token)}`;

    const mail = buildAssessmentInviteEmail({
      candidateName: candidateName || existingCandidate?.name,
      senderName: req.user.name,
      taskTitle: resolvedTitle,
      assessmentPlatform: isExternalOa ? resolvedPlatform : '',
      inviteUrl,
      expiresAt,
      note,
    });

    const delivery = await emailService.sendEmail({
      to: emailNormalized,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      template: mail.template,
    });

    // Reflect actual email status honestly — never fake 'sent'
    const initialStatus =
      delivery.status === 'sent'
        ? 'sent'
        : delivery.status === 'failed'
        ? 'failed'
        : 'created';

    const invite = await AssessmentInvite.create({
      _id: inviteId,
      createdBy: req.user._id,
      inviteType: isExternalOa ? 'external_oa' : 'workmark_task',
      assessmentTitle: resolvedTitle,
      assessmentPlatform: resolvedPlatform,
      externalUrl: validatedExternalUrl,
      taskId: task?._id || null,
      candidateId: existingCandidate?._id || null,
      candidateEmail: emailNormalized,
      candidateName: (candidateName || existingCandidate?.name || '').trim(),
      jti,
      tokenHash,
      status: initialStatus,
      emailDelivery: {
        status: delivery.status,
        detail: delivery.detail,
        sentAt: delivery.sentAt,
      },
      sentAt: delivery.sentAt,
      expiresAt,
      note: (note || '').trim(),
    });

    const populated = await AssessmentInvite.findById(invite._id)
      .populate('taskId', 'title difficulty deadline')
      .populate('candidateId', 'name email');

    res.status(201).json({
      invite: populated,
      inviteUrl,
      emailDelivery: delivery,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List sent assessment invites with honest status tracking
// @route   GET /api/invites
// @access  Private (Evaluator / Admin)
export const listInvites = async (req, res, next) => {
  try {
    const now = new Date();
    const filter = req.user.role === 'admin' ? {} : { createdBy: req.user._id };
    if (req.query.taskId) {
      filter.taskId = req.query.taskId;
    }

    // Auto-expire past-due uncompleted invites before returning
    await AssessmentInvite.updateMany(
      {
        ...filter,
        status: { $in: ['created', 'sent', 'failed', 'opened', 'started'] },
        expiresAt: { $lte: now },
      },
      { $set: { status: 'expired' } }
    );

    const invites = await AssessmentInvite.find(filter)
      .populate('taskId', 'title difficulty deadline')
      .populate('candidateId', 'name email')
      .populate('submissionId', 'status submittedAt evaluationResult')
      .sort({ createdAt: -1 });

    res.json({
      invites,
      smtpConfigured: emailService.isEmailConfigured(),
      emailConfigured: emailService.isEmailConfigured(),
      emailProvider: emailService.resolveEmailProvider(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List assessment invites received by the signed-in candidate
// @route   GET /api/invites/my
// @access  Private (Student / Admin)
export const getMyInvites = async (req, res, next) => {
  try {
    const emailNormalized = req.user.email.toLowerCase();
    const filter = {
      $or: [{ candidateId: req.user._id }, { candidateEmail: emailNormalized }],
    };

    const invites = await AssessmentInvite.find(filter)
      .populate('createdBy', 'name email profile.company')
      .populate('taskId', 'title difficulty deadline')
      .sort({ createdAt: -1 });

    res.json({ invites });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a received assessment invite as opened/started when launched from candidate dashboard
// @route   POST /api/invites/:id/launch
// @access  Private (Student / Admin)
export const launchMyInvite = async (req, res, next) => {
  try {
    const invite = await AssessmentInvite.findById(req.params.id);
    if (!invite) {
      return res.status(404).json({ message: 'Assessment invite not found' });
    }
    const emailMatches = invite.candidateEmail.toLowerCase() === req.user.email.toLowerCase();
    const idMatches = invite.candidateId && invite.candidateId.toString() === req.user._id.toString();
    if (!emailMatches && !idMatches && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to access this invite' });
    }
    if (invite.expiresAt <= new Date() && invite.status !== 'completed') {
      invite.status = 'expired';
      await invite.save();
      return res.status(410).json({ message: 'This assessment invite has expired.' });
    }

    invite.candidateId = invite.candidateId || req.user._id;
    if (['created', 'sent', 'failed', 'opened'].includes(invite.status)) {
      invite.status = 'started';
      invite.openedAt = invite.openedAt || new Date();
      invite.startedAt = new Date();
      await invite.save();
    }

    res.json({ invite });
  } catch (error) {
    next(error);
  }
};

// @desc    Send an expiring-soon reminder for an open assessment invite
// @route   POST /api/invites/:id/remind
// @access  Private (Evaluator / Admin)
export const sendInviteReminder = async (req, res, next) => {
  try {
    const invite = await AssessmentInvite.findById(req.params.id).populate('taskId', 'title');
    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }
    if (
      req.user.role === 'evaluator' &&
      invite.createdBy.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Not authorized to remind for this invite' });
    }
    if (invite.status === 'completed') {
      return res.status(400).json({ message: 'Candidate has already completed this assessment' });
    }
    if (invite.expiresAt <= new Date() || invite.status === 'expired') {
      invite.status = 'expired';
      await invite.save();
      return res.status(400).json({ message: 'Invite has already expired' });
    }

    // Re-issue a signed token matching remaining validity (or same jti/tokenHash? Updating tokenHash keeps prior link invalidated cleanly or reusing existing inviteId)
    const remainingMs = Math.max(60 * 60 * 1000, invite.expiresAt.getTime() - Date.now());
    const reminderJwt = jwt.sign(
      {
        purpose: 'assessment_invite',
        inviteId: String(invite._id),
        taskId: invite.taskId?._id ? String(invite.taskId._id) : null,
        candidateEmail: invite.candidateEmail,
        jti: invite.jti,
      },
      process.env.JWT_SECRET,
      { expiresIn: Math.ceil(remainingMs / 1000) }
    );
    invite.tokenHash = hashInviteToken(reminderJwt);
    const inviteUrl = `${getFrontendBaseUrl()}/invites/accept/${encodeURIComponent(reminderJwt)}`;
    const resolvedTitle = invite.assessmentTitle || invite.taskId?.title || 'Online Assessment';

    const mail = buildInviteExpiringSoonEmail({
      candidateName: invite.candidateName,
      taskTitle: resolvedTitle,
      inviteUrl,
      expiresAt: invite.expiresAt,
    });

    const delivery = await emailService.sendEmail({
      to: invite.candidateEmail,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      template: mail.template,
    });

    invite.emailDelivery = {
      status: delivery.status,
      detail: delivery.detail,
      sentAt: delivery.sentAt,
    };
    if (delivery.status === 'sent' && invite.status === 'created') {
      invite.status = 'sent';
      invite.sentAt = delivery.sentAt;
    }
    await invite.save();

    res.json({ invite, inviteUrl, emailDelivery: delivery });
  } catch (error) {
    next(error);
  }
};

// @desc    Validate and accept an assessment invite link (public)
// @route   GET /api/invites/accept/:token
// @access  Public
export const acceptInvite = async (req, res, next) => {
  try {
    const { token } = req.params;
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(400).json({ message: 'Invalid or expired assessment invite link' });
    }

    if (decoded.purpose !== 'assessment_invite' || !decoded.inviteId || !decoded.jti) {
      return res.status(400).json({ message: 'Invalid invite token purpose' });
    }

    const tokenHash = hashInviteToken(token);
    const invite = await AssessmentInvite.findOne({
      _id: decoded.inviteId,
      jti: decoded.jti,
      tokenHash,
    })
      .populate('createdBy', 'name email profile.company')
      .populate('taskId', 'title description difficulty requiredSkills deadline status');

    if (!invite) {
      return res.status(404).json({ message: 'Assessment invite not found' });
    }

    if (invite.expiresAt <= new Date() && invite.status !== 'completed') {
      invite.status = 'expired';
      await invite.save();
      return res.status(410).json({
        message: 'This assessment invite has expired.',
        expired: true,
        taskTitle: invite.assessmentTitle || invite.taskId?.title || null,
      });
    }

    const existingUser = await User.findOne({ email: invite.candidateEmail }).select('_id');
    if (existingUser && !invite.candidateId) {
      invite.candidateId = existingUser._id;
    }

    if (['created', 'sent', 'failed'].includes(invite.status)) {
      invite.status = 'opened';
      invite.openedAt = new Date();
    }
    await invite.save();

    res.json({
      inviteId: invite._id,
      inviteType: invite.inviteType || (invite.externalUrl ? 'external_oa' : 'workmark_task'),
      assessmentTitle: invite.assessmentTitle || invite.taskId?.title || 'Online Assessment',
      assessmentPlatform: invite.assessmentPlatform || '',
      externalUrl: invite.externalUrl || '',
      note: invite.note || '',
      senderName: invite.createdBy?.name || 'Hiring Reviewer',
      status: invite.status,
      candidateEmail: invite.candidateEmail,
      candidateName: invite.candidateName,
      accountExists: Boolean(existingUser),
      task: invite.taskId,
      expiresAt: invite.expiresAt,
      submissionId: invite.submissionId,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark an opened invite as started once candidate enters submission flow
// @route   POST /api/invites/accept/:token/start
// @access  Private (Student)
export const markInviteStarted = async (req, res, next) => {
  try {
    const { token } = req.params;
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({ message: 'Invalid or expired assessment invite link' });
    }

    if (decoded.purpose !== 'assessment_invite') {
      return res.status(400).json({ message: 'Invalid invite token purpose' });
    }

    const invite = await AssessmentInvite.findOne({
      _id: decoded.inviteId,
      tokenHash: hashInviteToken(token),
    });
    if (!invite) {
      return res.status(404).json({ message: 'Assessment invite not found' });
    }

    if (req.user.email.toLowerCase() !== invite.candidateEmail.toLowerCase()) {
      return res.status(403).json({
        message: 'This assessment invite was issued to a different email address.',
      });
    }

    if (invite.expiresAt <= new Date() && invite.status !== 'completed') {
      invite.status = 'expired';
      await invite.save();
      return res.status(410).json({ message: 'This assessment invite has expired.' });
    }

    invite.candidateId = req.user._id;
    if (['created', 'sent', 'failed', 'opened'].includes(invite.status)) {
      invite.status = 'started';
      invite.startedAt = new Date();
    }
    await invite.save();

    res.json({
      status: invite.status,
      inviteType: invite.inviteType || 'workmark_task',
      externalUrl: invite.externalUrl || '',
      taskId: invite.taskId,
    });
  } catch (error) {
    next(error);
  }
};

