import express from 'express';
import {
  getAllSubmissions,
  getAllUsers,
  getAIProviderStatus,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.use(authorize('admin'));

router.get('/submissions', getAllSubmissions);
router.get('/users', getAllUsers);
router.get('/ai-provider-status', getAIProviderStatus);

export default router;

