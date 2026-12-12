import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import User from '../models/User.js';

export const buildStarterEasyTasks = (providerId) => [
  {
    title: 'Personal Portfolio Page with Project Cards (HTML & CSS)',
    description:
      'Build a clean single-page developer portfolio with an About section, 3 project cards, and a contact link that looks sharp on both phones and laptops.',
    providerId,
    requiredSkills: ['HTML', 'CSS', 'Responsive Design'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 150,
    currentSubmissions: 0,
    instructions:
      '1. Create index.html using clear page sections (header, main, footer) and readable headings.\n2. Style the page with Flexbox or CSS Grid in styles.css so cards stack on mobile and sit side-by-side on desktop.\n3. Add clear hover and keyboard focus styles on buttons and navigation links.\n4. Include a short README.md explaining how to open the page locally.',
    evaluationCriteria:
      '1. Clean HTML structure: Semantic tags and proper heading hierarchy.\n2. Responsive layout: Cards resize cleanly on mobile and desktop without horizontal scrolling.\n3. Readable CSS: Well-organized styles with good text contrast.',
  },
  {
    title: 'To-Do App with Filters & Browser Storage',
    description:
      'Build a straightforward to-do list app where users can add tasks, mark them complete, filter between All / Active / Completed, and keep their tasks saved after refreshing.',
    providerId,
    requiredSkills: ['JavaScript', 'React', 'HTML', 'CSS'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 150,
    currentSubmissions: 0,
    instructions:
      '1. Build a form to add new tasks (ignore blank submissions) and a delete button on each item.\n2. Add checkboxes to mark tasks complete and filter buttons for All, Active, and Completed.\n3. Save tasks to localStorage so the list stays intact when the browser refreshes.\n4. Add 3 simple tests checking task creation, completion toggling, and filtering.',
    evaluationCriteria:
      '1. Working features: Add, toggle, delete, filter, and localStorage persistence all work cleanly.\n2. Edge cases: Prevents empty tasks and handles an empty list gracefully.\n3. Basic tests: Covers core task state updates.',
  },
  {
    title: 'Student Gradebook CSV Summary Script (Python)',
    description:
      'Write a simple Python script that reads a CSV file of student scores, computes each student average and pass/fail status, and outputs a clean summary report.',
    providerId,
    requiredSkills: ['Python', 'Testing'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 150,
    currentSubmissions: 0,
    instructions:
      '1. Read an input CSV file (name, math, science, english) and skip or warn on malformed rows.\n2. Calculate each student average, pass/fail status (for example >= 40%), overall class average, and top scorer.\n3. Print a neat summary table and save results to summary.csv.\n4. Include 3-4 unit tests using unittest or pytest with sample test rows.',
    evaluationCriteria:
      '1. Correct calculations: Accurate averages, pass/fail labels, and top-student lookup.\n2. Clean error handling: Handles missing files or non-numeric cells without crashing.\n3. Unit tests: Repeatable tests validating normal and edge-case CSV rows.',
  },
  {
    title: 'Fix 5 Shopping Cart Bugs Using AI Assistance',
    description:
      'Find and fix 5 everyday bugs in a small shopping cart helper (wrong discount math, rounding issues, empty-cart crash, negative quantities, and broken item removal) using AI to help trace each failure.',
    providerId,
    requiredSkills: ['Debugging', 'AI Debugging', 'JavaScript', 'Testing'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 150,
    currentSubmissions: 0,
    instructions:
      '1. Run the starter test file (or write quick tests) to see which cart calculations return wrong totals.\n2. Use an AI assistant to help explain why each bug happens, then verify every fix yourself.\n3. Fix all 5 bugs cleanly without hardcoding answers, and add a test for negative quantities.\n4. Add a short NOTES.md listing each bug and how you fixed it in plain words.',
    evaluationCriteria:
      '1. All 5 bugs fixed properly: Accurate subtotal, discount, tax rounding, removal, and quantity guards.\n2. Verified tests: Tests pass cleanly after your final edit.\n3. Clear NOTES.md: Explains the root cause and fix for each issue simply.',
  },
  {
    title: 'Movie Recommendation Helper from a Ratings CSV',
    description:
      'Build a beginner-friendly Python recommender that takes a movie title and suggests the 5 most similar movies based on genres and ratings from a small CSV dataset.',
    providerId,
    requiredSkills: ['Python', 'Machine Learning', 'Scikit-learn', 'ML'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 120,
    currentSubmissions: 0,
    instructions:
      '1. Load a clean movies CSV (title, genres, rating) using pandas or Python csv module.\n2. Convert genres into similarity scores (for example CountVectorizer + cosine_similarity in scikit-learn) and rank the top 5 matches.\n3. Return a friendly message when a movie title is not found instead of throwing a traceback.\n4. Add 3 simple tests verifying the input movie is excluded and unknown titles are handled safely.',
    evaluationCriteria:
      '1. Clean similarity logic: Returns relevant movie matches sorted by similarity/rating.\n2. Safe input handling: Handles case differences and missing titles cleanly.\n3. Automated tests: Verifies result count, exclusion of input movie, and unknown-title fallback.',
  },
  {
    title: 'Simple Notes REST API with Search & Scaling Notes',
    description:
      'Build a clean starter backend API to create, list, search, update, and delete short text notes, paired with a short README on how to scale it to 10x users.',
    providerId,
    requiredSkills: ['Node.js', 'System Design', 'Testing'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 120,
    currentSubmissions: 0,
    instructions:
      '1. Implement 4 endpoints: POST /notes, GET /notes (supporting ?q=keyword search), PATCH /notes/:id, and DELETE /notes/:id.\n2. Validate that note title and content are not empty and return clear 400 or 404 errors.\n3. Add a short README.md section describing 2 practical ways to handle 10x traffic (such as pagination and caching popular reads).\n4. Include simple tests covering create, keyword search, update, and delete.',
    evaluationCriteria:
      '1. API correctness: Clean REST endpoints, status codes, and input validation.\n2. Practical scaling notes: Clear, plain-language explanation of pagination and caching in README.md.\n3. Tests: Exercises all 4 endpoints and invalid input handling.',
  },
];

const runStandaloneSeed = async () => {
  dotenv.config();
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/workmark';
  try {
    await mongoose.connect(mongoUri);
    const owner =
      (await User.findOne({ email: 'evaluator@demo.com' })) ||
      (await User.findOne({ role: { $in: ['evaluator', 'admin'] } }).sort({ createdAt: 1 }));

    if (!owner) {
      throw new Error('No evaluator or admin user found to own seeded challenges.');
    }

    const candidates = buildStarterEasyTasks(owner._id);
    const results = [];

    for (const taskData of candidates) {
      const existing = await Task.findOne({ title: taskData.title });
      if (existing) {
        results.push({ title: taskData.title, action: 'already_exists', id: String(existing._id) });
      } else {
        const created = await Task.create(taskData);
        results.push({ title: created.title, action: 'created', id: String(created._id) });
      }
    }

    console.log(JSON.stringify({ owner: owner.email, results }, null, 2));
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error seeding starter easy challenges:', err.name);
    process.exit(1);
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runStandaloneSeed();
}

