import express from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import {
  createSubmission,
  getMySubmissions,
  getSubmission,
  getTaskSubmissions,
  retryEvaluation,
  getPublicVerification,
} from '../controllers/submissionController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Multer memory storage with 10MB limit and code file allowlist
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedExtensions = /\.(zip|tar|gz|js|ts|jsx|tsx|py|go|rs|json|txt|java|cpp|c)$/i;
    if (file.originalname.match(allowedExtensions) || file.mimetype.includes('text') || file.mimetype.includes('zip')) {
      cb(null, true);
    } else {
      cb(new Error('File format not supported. Please upload a code file (.js, .ts, .py, .go, .zip, etc.)'));
    }
  },
});

// Validation rules
const submissionValidation = [
  body('taskId').isMongoId().withMessage('Valid task ID is required'),
  body('submissionType')
    .isIn(['github', 'file'])
    .withMessage('Submission type must be github or file'),
  body('githubRepo.url')
    .if(body('submissionType').equals('github'))
    .notEmpty()
    .withMessage('GitHub URL is required for GitHub submissions'),
];

// Public verification certificate endpoint (no auth required)
router.get('/verify/:id', getPublicVerification);

// Student submission endpoints
router.post(
  '/',
  protect,
  authorize('student'),
  upload.single('file'),
  submissionValidation,
  createSubmission
);

router.get('/my-submissions', protect, authorize('student'), getMySubmissions);

// Retry evaluation endpoint
router.post('/:id/retry-evaluation', protect, retryEvaluation);

// Detail routes
router.get(
  '/task/:taskId',
  protect,
  authorize('provider', 'recruiter'),
  getTaskSubmissions
);

router.get('/:id', protect, getSubmission);

export default router;
