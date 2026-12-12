import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  createInvite,
  listInvites,
  getMyInvites,
  launchMyInvite,
  sendInviteReminder,
  acceptInvite,
  markInviteStarted,
} from '../controllers/inviteController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

const inviteCreationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  keyGenerator: (req) => req.user?._id?.toString() || 'anonymous',
  validate: { keyGeneratorIpFallback: false },
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Invite rate limit reached. Please wait before sending more invites.' },
});

// Public / candidate invite acceptance routes
router.get('/accept/:token', acceptInvite);
router.post('/accept/:token/start', protect, authorize('student'), markInviteStarted);
router.get('/my', protect, authorize('student', 'admin'), getMyInvites);
router.post('/:id/launch', protect, authorize('student', 'admin'), launchMyInvite);

// Evaluator / Admin invite management
router.post('/', protect, authorize('evaluator', 'admin'), inviteCreationLimiter, createInvite);
router.get('/', protect, authorize('evaluator', 'admin'), listInvites);
router.post('/:id/remind', protect, authorize('evaluator', 'admin'), inviteCreationLimiter, sendInviteReminder);

export default router;

