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

// IMPORTANT: Define specific route '/evaluator/my-tasks' BEFORE parameterized '/:id' to avoid route collision
router.get('/evaluator/my-tasks', protect, authorize('evaluator'), getMyTasks);

// Parameterized task detail route
router.get('/:id', getTask);

// Evaluator & Admin task management
router.post('/', protect, authorize('evaluator'), taskValidation, createTask);
router.put('/:id', protect, authorize('evaluator'), taskValidation, updateTask);
router.delete('/:id', protect, authorize('evaluator', 'admin'), deleteTask);

export default router;
