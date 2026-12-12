import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  getMyProfilesAndScores,
  upsertMyProfile,
  refreshMyProfile,
  refreshAllMyProfiles,
  removeMyProfile,
  getStudentConnectedProfiles,
} from '../controllers/profileIntegrationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

const profileSyncLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => req.user?._id?.toString() || 'anonymous',
  validate: { keyGeneratorIpFallback: false },
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Profile sync rate limit reached. Please wait a few minutes before syncing again.' },
});

router.use(protect);

router.get('/me', authorize('student'), getMyProfilesAndScores);
router.put('/me/:platform', authorize('student'), profileSyncLimiter, upsertMyProfile);
router.post('/me/refresh-all', authorize('student'), profileSyncLimiter, refreshAllMyProfiles);
router.post('/me/:platform/refresh', authorize('student'), profileSyncLimiter, refreshMyProfile);
router.delete('/me/:platform', authorize('student'), removeMyProfile);

router.get('/student/:studentId', authorize('evaluator', 'admin'), getStudentConnectedProfiles);

export default router;

