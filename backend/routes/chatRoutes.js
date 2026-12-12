import express from 'express';
import rateLimit from 'express-rate-limit';
import { askAssistant } from '../controllers/chatController.js';

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many assistant requests. Please wait a few minutes before asking again.' },
});

router.post('/', chatLimiter, askAssistant);

export default router;

