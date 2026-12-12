import express from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  getMe,
  updateProfile,
  getOAuthProviders,
  googleAuth,
  getLinkedInAuthUrl,
  linkedinAuth,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .isIn(['student', 'evaluator', 'admin'])
    .withMessage('Role must be student, evaluator, or admin'),
];

const loginValidation = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
];

router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/providers', getOAuthProviders);
router.post('/google', googleAuth);
router.get('/linkedin/url', getLinkedInAuthUrl);
router.post('/linkedin', linkedinAuth);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

export default router;
