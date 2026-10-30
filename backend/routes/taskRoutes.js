import express from 'express';
import { body } from 'express-validator';
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  getMyTasks,
} from '../controllers/taskController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Validation rules for task creation & update
const taskValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('requiredSkills')
    .isArray({ min: 1 })
    .withMessage('At least one skill is required'),
  body('difficulty')
    .isIn(['beginner', 'intermediate', 'advanced'])
    .withMessage('Difficulty must be beginner, intermediate, or advanced'),
  body('deadline').isISO8601().withMessage('Valid deadline date is required'),
  body('instructions').trim().notEmpty().withMessage('Instructions are required'),
  body('evaluationCriteria')
    .trim()
    .notEmpty()
    .withMessage('Evaluation criteria are required'),
];

// Public task discovery
router.get('/', getTasks);

// IMPORTANT: Define specific route '/provider/my-tasks' BEFORE parameterized '/:id' to avoid route collision
router.get('/provider/my-tasks', protect, authorize('provider'), getMyTasks);

// Parameterized task detail route
router.get('/:id', getTask);

// Provider task management
router.post('/', protect, authorize('provider'), taskValidation, createTask);
router.put('/:id', protect, authorize('provider'), taskValidation, updateTask);
router.delete('/:id', protect, authorize('provider'), deleteTask);

export default router;
