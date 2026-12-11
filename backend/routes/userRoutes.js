import express from 'express';
import { deleteUser } from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.delete('/:id', protect, authorize('admin'), deleteUser);

export default router;

