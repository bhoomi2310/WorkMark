import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import User from '../models/User.js';

export const buildAiMlEasyTasks = (providerId) => [
  {
    title: 'Tool-Using Customer Support Triage Agent',
    description:
      'Build a lightweight single-agent workflow that classifies support tickets, invokes local knowledge-base and order-lookup tools, and emits a validated JSON triage response with safe escalation fallback.',
    providerId,
    requiredSkills: ['Python', 'Agentic AI', 'LLM', 'Tool Calling'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 100,
    currentSubmissions: 0,
    instructions:
      '1. Implement two local deterministic tools (lookup_policy backed by a Markdown/JSON FAQ file and get_order_status backed by sample order records).\n2. Build a bounded agent loop (maximum 4 tool-call steps) that selects tools from structured schemas rather than fragile regex parsing.\n3. Validate the final output shape (category, priority, toolsUsed, draftReply, needsHumanEscalation) and safely escalate unknown or ambiguous tickets.\n4. Add unit tests covering multi-tool calls, missing order IDs, and max-step loop termination.',
    evaluationCriteria:
      '1. Bounded loop safety: Enforces max step limit and rejects malformed tool arguments cleanly.\n2. Output schema & fallback: Always returns validated JSON and flags human escalation when context is missing.\n3. Test suite: Verifies tool routing, error recovery, and loop cap behavior.',
  },
  {
    title: 'Grounded FAQ Assistant with Minimal RAG Pipeline',
    description:
      'Create an introductory Retrieval-Augmented Generation (RAG) assistant that chunks Markdown documentation, retrieves top-k relevant snippets, and answers questions strictly with inline source citations.',
    providerId,
    requiredSkills: ['Python', 'Agentic AI', 'RAG', 'LLM'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 100,
    currentSubmissions: 0,
    instructions:
      '1. Implement a configurable text chunker (chunk size and overlap) preserving source filename and section heading metadata.\n2. Build top-k retrieval (BM25/TF-IDF or embedding similarity) over a small sample docs directory.\n3. Enforce strict grounding: include [filename#section] citations in every answer and abstain honestly when retrieval scores fall below a configurable threshold.\n4. Write unit tests verifying chunk overlap, citation formatting, and out-of-scope abstention.',
    evaluationCriteria:
      '1. Citation grounding: Answers cite real retrieved passages and refuse unsupported questions cleanly.\n2. Retrieval & chunking: Deterministic overlap logic preserving source attribution.\n3. Automated tests: Assertions covering chunk boundaries, ranking order, and low-confidence abstention.',
  },
  {
    title: 'Tabular Churn Predictor with Scikit-learn Pipeline',
    description:
      'Build an end-to-end supervised ML classification pipeline with Scikit-learn to predict customer churn cleanly without data leakage using ColumnTransformer and stratified validation.',
    providerId,
    requiredSkills: ['Python', 'Machine Learning', 'Scikit-learn', 'ML'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 100,
    currentSubmissions: 0,
    instructions:
      '1. Perform a stratified train/test split before computing any statistics, imputations, or encodings.\n2. Combine median numeric imputation + StandardScaler and categorical OneHotEncoder(handle_unknown="ignore") inside a ColumnTransformer Pipeline.\n3. Compare LogisticRegression and RandomForestClassifier on held-out F1, ROC-AUC, precision, and recall.\n4. Export the trained pipeline with joblib and write pytest checks verifying unseen categorical values and zero-NaN predictions.',
    evaluationCriteria:
      '1. Zero data leakage: All preprocessing fits strictly on training folds inside the Pipeline.\n2. Metric discipline: Reports F1 and ROC-AUC rather than accuracy alone.\n3. Reliability & tests: Fixed random seeds and tests covering unseen categories and serialized inference.',
  },
  {
    title: 'Ridge Regression House Price Estimator & Error Report',
    description:
      'Implement a clean supervised ML regression workflow comparing LinearRegression and RidgeCV with cross-validated regularization, residual analysis, and a simple prediction CLI.',
    providerId,
    requiredSkills: ['Python', 'Machine Learning', 'Scikit-learn', 'ML'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 100,
    currentSubmissions: 0,
    instructions:
      '1. Load clean tabular housing data, handle missing numeric values cleanly, and scale features inside a Scikit-learn Pipeline.\n2. Run 5-fold cross-validation comparing baseline LinearRegression vs. RidgeCV across candidate alpha values, logging RMSE, MAE, and R2.\n3. Generate a brief markdown error summary showing top feature weights and the largest residual outliers.\n4. Add unit tests validating input schema checks, deterministic CV scoring, and single-row CLI/function prediction.',
    evaluationCriteria:
      '1. Sound ML methodology: Feature scaling inside CV pipelines and clear RMSE/MAE/R2 comparison.\n2. Interpretability: Thoughtful explanation of learned coefficients and prediction errors.\n3. Clean engineering: Input validation and repeatable pytest coverage.',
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

    const candidates = buildAiMlEasyTasks(owner._id);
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
    console.error('Error seeding AI/ML challenges:', err.name);
    process.exit(1);
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runStandaloneSeed();
}

