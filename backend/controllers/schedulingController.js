import InterviewSlot from '../models/InterviewSlot.js';
import Interview from '../models/Interview.js';
import User from '../models/User.js';
import Task from '../models/Task.js';
import emailService, {
  buildInterviewSlotsAvailableEmail,
  buildInterviewConfirmedEmail,
} from '../services/emailService.js';

const getFrontendBaseUrl = () => {
  return (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');
};

// @desc    Create one or more open interview slots
// @route   POST /api/scheduling/slots
// @access  Private (Evaluator / Admin)
export const createSlots = async (req, res, next) => {
  try {
    const rawSlots = Array.isArray(req.body.slots)
      ? req.body.slots
      : [
          {
            startTime: req.body.startTime,
            endTime: req.body.endTime,
            title: req.body.title,
            notes: req.body.notes,
          },
        ];

    if (rawSlots.length === 0 || rawSlots.length > 20) {
      return res.status(400).json({ message: 'Provide between 1 and 20 interview slots.' });
    }

    const now = Date.now();
    const docs = [];
    for (const s of rawSlots) {
      const start = new Date(s.startTime);
      const end = new Date(s.endTime);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return res.status(400).json({ message: 'Valid startTime and endTime ISO timestamps are required.' });
      }
      if (end <= start) {
        return res.status(400).json({ message: 'Slot endTime must be after startTime.' });
      }
      if (start.getTime() < now - 60 * 1000) {
        return res.status(400).json({ message: 'Interview slots cannot be scheduled in the past.' });
      }
      docs.push({
        ownerId: req.user._id,
        title: (s.title || 'Technical Interview').trim(),
        startTime: start,
        endTime: end,
        notes: (s.notes || '').trim(),
        status: 'open',
      });
    }

    const created = await InterviewSlot.insertMany(docs);
    res.status(201).json(created.length === 1 && !Array.isArray(req.body.slots) ? created[0] : created);
  } catch (error) {
    next(error);
  }
};

// @desc    List owner's interview slots
// @route   GET /api/scheduling/slots
// @access  Private (Evaluator / Admin)
export const getMySlots = async (req, res, next) => {
  try {
    const filter = { ownerId: req.user._id };
    if (req.query.status && ['open', 'booked', 'cancelled'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const slots = await InterviewSlot.find(filter).sort({ startTime: 1 });
    res.json({
      slots,
      smtpConfigured: emailService.isEmailConfigured(),
      emailConfigured: emailService.isEmailConfigured(),
      emailProvider: emailService.resolveEmailProvider(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel an interview slot (owner or admin)
// @route   DELETE /api/scheduling/slots/:slotId
// @access  Private (Evaluator / Admin)
export const cancelSlot = async (req, res, next) => {
  try {
    const slot = await InterviewSlot.findById(req.params.slotId);
    if (!slot) {
      return res.status(404).json({ message: 'Interview slot not found' });
    }

    if (slot.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to manage this slot' });
    }

    if (slot.status === 'cancelled') {
      return res.json({ message: 'Slot already cancelled', slot });
    }

    slot.status = 'cancelled';
    await slot.save();

    // Cancel any confirmed interview tied to this slot
    await Interview.updateMany(
      { slotId: slot._id, status: 'confirmed' },
      { $set: { status: 'cancelled', cancelledAt: new Date() } }
    );

    res.json({ message: 'Interview slot cancelled', slot });
  } catch (error) {
    next(error);
  }
};

// @desc    Create an interview request for a candidate
// @route   POST /api/scheduling/interviews
// @access  Private (Evaluator / Admin)
export const createInterviewRequest = async (req, res, next) => {
  try {
    const {
      candidateId,
      taskId,
      submissionId,
      title,
      notes,
      meetingLink,
      proposedSlots,
      startTime,
      endTime,
    } = req.body;

    if (!candidateId) {
      return res.status(400).json({ message: 'candidateId is required' });
    }

    const candidate = await User.findById(candidateId).select('name email role');
    if (!candidate || candidate.role !== 'student') {
      return res.status(404).json({ message: 'Candidate student account not found' });
    }

    let taskDoc = null;
    if (taskId) {
      taskDoc = await Task.findById(taskId).select('title');
      if (!taskDoc) {
        return res.status(404).json({ message: 'Referenced task not found' });
      }
    }

    const inlineRawSlots = Array.isArray(proposedSlots) && proposedSlots.length > 0
      ? proposedSlots
      : startTime && endTime
      ? [{ startTime, endTime, title, notes: meetingLink || notes }]
      : null;

    let createdProposedSlots = [];
    if (inlineRawSlots) {
      if (inlineRawSlots.length > 5) {
        return res.status(400).json({ message: 'Provide up to 5 proposed interview time options.' });
      }
      const now = Date.now();
      const slotDocs = [];
      for (const s of inlineRawSlots) {
        const start = new Date(s.startTime);
        const end = new Date(s.endTime);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
          return res.status(400).json({ message: 'Valid proposed start and end timestamps are required.' });
        }
        if (end <= start) {
          return res.status(400).json({ message: 'Proposed end time must be after start time.' });
        }
        if (start.getTime() < now - 60 * 1000) {
          return res.status(400).json({ message: 'Proposed interview times cannot be in the past.' });
        }
        slotDocs.push({
          ownerId: req.user._id,
          title: (s.title || title || 'Technical Interview').trim(),
          startTime: start,
          endTime: end,
          notes: (s.notes || meetingLink || '').trim(),
          status: 'open',
        });
      }
      createdProposedSlots = await InterviewSlot.insertMany(slotDocs);
    } else {
      const openSlotCount = await InterviewSlot.countDocuments({
        ownerId: req.user._id,
        status: 'open',
        startTime: { $gt: new Date() },
      });

      if (openSlotCount === 0) {
        return res.status(400).json({
          message: 'Provide at least one proposed interview date and time.',
        });
      }
    }

    const bookingUrl = `${getFrontendBaseUrl()}/dashboard`;
    const mailNotes = [
      notes ? notes.trim() : null,
      meetingLink ? `Meeting link: ${meetingLink.trim()}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    const mail = buildInterviewSlotsAvailableEmail({
      candidateName: candidate.name,
      interviewerName: req.user.name,
      taskTitle: taskDoc?.title,
      bookingUrl,
      notes: mailNotes,
    });

    const delivery = await emailService.sendEmail({
      to: candidate.email,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      template: mail.template,
    });

    const interview = await Interview.create({
      ownerId: req.user._id,
      candidateId: candidate._id,
      taskId: taskDoc?._id || null,
      submissionId: submissionId || null,
      title: (title || 'Technical Interview').trim(),
      meetingLink: (meetingLink || '').trim(),
      proposedSlotIds: createdProposedSlots.map((s) => s._id),
      status: 'requested',
      notes: (notes || '').trim(),
      inviteEmailDelivery: {
        status: delivery.status,
        detail: delivery.detail,
        sentAt: delivery.sentAt,
      },
    });

    const populated = await Interview.findById(interview._id)
      .populate('ownerId', 'name email role')
      .populate('candidateId', 'name email')
      .populate('proposedSlotIds', 'title startTime endTime status notes')
      .populate('taskId', 'title');

    res.status(201).json({
      interview: populated,
      emailDelivery: delivery,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List interviews for the signed-in user (candidate requests/bookings or interviewer schedule)
// @route   GET /api/scheduling/interviews
// @access  Private
export const getInterviews = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'student'
        ? { candidateId: req.user._id }
        : req.user.role === 'admin' && req.query.scope === 'all'
        ? {}
        : { ownerId: req.user._id };

    const interviews = await Interview.find(query)
      .populate('ownerId', 'name email role profile.company')
      .populate('candidateId', 'name email profile.institution')
      .populate('slotId', 'title startTime endTime status notes')
      .populate('proposedSlotIds', 'title startTime endTime status notes')
      .populate('taskId', 'title difficulty')
      .sort({ createdAt: -1 });

    res.json(interviews);
  } catch (error) {
    next(error);
  }
};

// @desc    Get open future slots for a candidate's interview request
// @route   GET /api/scheduling/interviews/:interviewId/slots
// @access  Private (Candidate / Owner / Admin)
export const getAvailableSlotsForInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.interviewId).populate(
      'ownerId',
      'name email'
    );
    if (!interview) {
      return res.status(404).json({ message: 'Interview request not found' });
    }

    const uid = req.user._id.toString();
    const isCandidate = interview.candidateId.toString() === uid;
    const isOwner = interview.ownerId._id.toString() === uid;
    if (!isCandidate && !isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view slots for this interview' });
    }

    const slotQuery = {
      ownerId: interview.ownerId._id,
      status: 'open',
      startTime: { $gt: new Date() },
    };
    if (Array.isArray(interview.proposedSlotIds) && interview.proposedSlotIds.length > 0) {
      slotQuery._id = { $in: interview.proposedSlotIds.map((x) => x?._id || x) };
    }

    const slots = await InterviewSlot.find(slotQuery).sort({ startTime: 1 });

    res.json({
      interviewId: interview._id,
      interviewer: interview.ownerId,
      slots,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Candidate picks an open slot to confirm an interview
// @route   POST /api/scheduling/interviews/:interviewId/book
// @access  Private (Candidate or Admin)
export const bookInterviewSlot = async (req, res, next) => {
  try {
    const { slotId } = req.body;
    if (!slotId) {
      return res.status(400).json({ message: 'slotId is required' });
    }

    const interview = await Interview.findById(req.params.interviewId)
      .populate('ownerId', 'name email')
      .populate('candidateId', 'name email')
      .populate('taskId', 'title');

    if (!interview) {
      return res.status(404).json({ message: 'Interview request not found' });
    }

    const isCandidate = interview.candidateId._id.toString() === req.user._id.toString();
    if (!isCandidate && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the invited candidate can book this interview' });
    }

    if (interview.status !== 'requested') {
      return res.status(400).json({
        message: `Interview is already ${interview.status} and cannot be booked again.`,
      });
    }

    // Atomically claim the open slot so concurrent bookings cannot double-book
    const claimedSlot = await InterviewSlot.findOneAndUpdate(
      {
        _id: slotId,
        ownerId: interview.ownerId._id,
        status: 'open',
        startTime: { $gt: new Date() },
      },
      { $set: { status: 'booked' } },
      { returnDocument: 'after' }
    );

    if (!claimedSlot) {
      return res.status(409).json({
        message: 'Selected slot is no longer available or has already passed.',
      });
    }

    interview.slotId = claimedSlot._id;
    interview.status = 'confirmed';
    interview.confirmedAt = new Date();

    // Release/cancel unchosen sibling options that belonged exclusively to this direct invite
    if (Array.isArray(interview.proposedSlotIds) && interview.proposedSlotIds.length > 1) {
      await InterviewSlot.updateMany(
        {
          _id: { $in: interview.proposedSlotIds, $ne: claimedSlot._id },
          status: 'open',
        },
        { $set: { status: 'cancelled' } }
      );
    }

    const candidateMail = buildInterviewConfirmedEmail({
      recipientName: interview.candidateId.name,
      otherPartyName: interview.ownerId.name,
      taskTitle: interview.taskId?.title,
      startTime: claimedSlot.startTime,
      endTime: claimedSlot.endTime,
      notes: interview.notes || claimedSlot.notes,
    });
    const ownerMail = buildInterviewConfirmedEmail({
      recipientName: interview.ownerId.name,
      otherPartyName: interview.candidateId.name,
      taskTitle: interview.taskId?.title,
      startTime: claimedSlot.startTime,
      endTime: claimedSlot.endTime,
      notes: interview.notes || claimedSlot.notes,
    });

    const [candDelivery, ownerDelivery] = await Promise.all([
      emailService.sendEmail({
        to: interview.candidateId.email,
        subject: candidateMail.subject,
        text: candidateMail.text,
        html: candidateMail.html,
        template: candidateMail.template,
      }),
      emailService.sendEmail({
        to: interview.ownerId.email,
        subject: ownerMail.subject,
        text: ownerMail.text,
        html: ownerMail.html,
        template: ownerMail.template,
      }),
    ]);

    const combinedStatus =
      candDelivery.status === 'sent' && ownerDelivery.status === 'sent'
        ? 'sent'
        : candDelivery.status === 'not_configured' && ownerDelivery.status === 'not_configured'
        ? 'not_configured'
        : candDelivery.status === 'failed' || ownerDelivery.status === 'failed'
        ? 'failed'
        : candDelivery.status;

    interview.confirmationEmailDelivery = {
      status: combinedStatus,
      detail: `candidate=${candDelivery.status}; interviewer=${ownerDelivery.status}`,
      sentAt: combinedStatus === 'sent' ? new Date() : null,
    };
    await interview.save();

    const updated = await Interview.findById(interview._id)
      .populate('ownerId', 'name email role')
      .populate('candidateId', 'name email')
      .populate('slotId', 'title startTime endTime status notes')
      .populate('taskId', 'title difficulty');

    res.json({
      interview: updated,
      emailDelivery: {
        candidate: candDelivery,
        interviewer: ownerDelivery,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update interview status (complete or cancel)
// @route   PUT /api/scheduling/interviews/:interviewId/status
// @access  Private (Owner / Candidate cancel / Admin)
export const updateInterviewStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Status must be completed or cancelled' });
    }

    const interview = await Interview.findById(req.params.interviewId);
    if (!interview) {
      return res.status(404).json({ message: 'Interview not found' });
    }

    const uid = req.user._id.toString();
    const isOwner = interview.ownerId.toString() === uid;
    const isCandidate = interview.candidateId.toString() === uid;
    const isAdmin = req.user.role === 'admin';

    if (status === 'completed' && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Only the interviewer or admin can mark completed' });
    }
    if (status === 'cancelled' && !isOwner && !isCandidate && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to cancel this interview' });
    }

    interview.status = status;
    if (status === 'completed') interview.completedAt = new Date();
    if (status === 'cancelled') {
      interview.cancelledAt = new Date();
      if (interview.slotId) {
        const slot = await InterviewSlot.findById(interview.slotId);
        if (slot && slot.status === 'booked' && slot.startTime > new Date()) {
          slot.status = 'open';
          await slot.save();
        }
      }
    }

    await interview.save();
    res.json(interview);
  } catch (error) {
    next(error);
  }
};

