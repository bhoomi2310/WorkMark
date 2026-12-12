import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  createSlots,
  getMySlots,
  cancelSlot,
  createInterviewRequest,
  getInterviews,
  getAvailableSlotsForInterview,
  bookInterviewSlot,
  updateInterviewStatus,
} from '../controllers/schedulingController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

const slotCreationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  keyGenerator: (req) => req.user?._id?.toString() || 'anonymous',
  validate: { keyGeneratorIpFallback: false },
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Slot management rate limit reached. Please wait a few minutes.' },
});

router.use(protect);

// Evaluator / Admin slot management
router.post('/slots', authorize('evaluator', 'admin'), slotCreationLimiter, createSlots);
router.get('/slots', authorize('evaluator', 'admin'), getMySlots);
router.delete('/slots/:slotId', authorize('evaluator', 'admin'), cancelSlot);

// Interview requests and booking
router.post('/interviews', authorize('evaluator', 'admin'), slotCreationLimiter, createInterviewRequest);
router.get('/interviews', getInterviews);
router.get('/interviews/:interviewId/slots', getAvailableSlotsForInterview);
router.post('/interviews/:interviewId/book', authorize('student', 'admin'), bookInterviewSlot);
router.put('/interviews/:interviewId/status', updateInterviewStatus);

export default router;

