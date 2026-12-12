import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { buildCoreChallengeTasks } from './coreChallengeCatalog.js';
import { buildAiMlEasyTasks } from './seedAiMlChallenges.js';
import { buildHtmlAndSystemDesignTasks } from './seedHtmlSystemDesignChallenges.js';
import { buildAiDebuggingTasks } from './seedDebuggingChallenges.js';
import { buildStarterEasyTasks } from './seedStarterChallenges.js';
import { TASK_COMPANY_BY_TITLE } from './seedPartnerCompanies.js';

const catalog = [
  ...buildCoreChallengeTasks(), ...buildAiMlEasyTasks(), ...buildHtmlAndSystemDesignTasks(),
  ...buildAiDebuggingTasks(), ...buildStarterEasyTasks(),
];

async function migrate() {
  const { MONGODB_URI, EXPECTED_DB_NAME, CHALLENGE_PROVIDER_IDS } = process.env;
  if (!MONGODB_URI || !EXPECTED_DB_NAME || !CHALLENGE_PROVIDER_IDS) {
    throw new Error('MONGODB_URI, EXPECTED_DB_NAME and CHALLENGE_PROVIDER_IDS are required.');
  }
  const ids = JSON.parse(CHALLENGE_PROVIDER_IDS);
  const ownerKeys = [...new Set(Object.values(TASK_COMPANY_BY_TITLE))];
  for (const key of ownerKeys) {
    if (!mongoose.isObjectIdOrHexString(ids[key])) throw new Error('Missing evaluator ID mapping for ' + key);
  }
  if (catalog.length !== 20 || new Set(catalog.map((task) => task.title)).size !== 20 ||
      catalog.some((task) => !TASK_COMPANY_BY_TITLE[task.title])) {
    throw new Error('Unexpected challenge catalog.');
  }

  await mongoose.connect(MONGODB_URI, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 8000 });
  if (mongoose.connection.name !== EXPECTED_DB_NAME) throw new Error('Connected database does not match EXPECTED_DB_NAME.');
  const apply = process.argv.includes('--apply');
  console.log(JSON.stringify({ database: mongoose.connection.name, read: ['tasks', 'users'], write: apply ? ['tasks'] : [], mode: apply ? 'insert-only' : 'dry-run' }));

  const validOwners = new Set((await User.find({
    _id: { $in: ownerKeys.map((key) => ids[key]) }, role: 'evaluator',
  }).select('_id').lean()).map((user) => String(user._id)));
  if (ownerKeys.some((key) => !validOwners.has(String(ids[key]).toLowerCase()))) {
    throw new Error('Every owner must be an existing evaluator in the target database.');
  }

  const operations = [];
  const statuses = {};
  for (const task of catalog) {
    const matches = await Task.find({ title: task.title }).select('status').lean();
    if (matches.length) {
      statuses[task.title] = matches.map(({ status }) => status).join(', ');
      continue;
    }
    const id = createHash('sha256').update(`workmark/challenge-catalog/v1:${task.title}`).digest('hex').slice(0, 24);
    const now = new Date();
    const doc = new Task({
      ...task, _id: id, providerId: ids[TASK_COMPANY_BY_TITLE[task.title]],
      currentSubmissions: 0, createdAt: now, updatedAt: now,
    });
    await doc.validate();
    operations.push({ updateOne: {
      filter: { _id: doc._id, title: doc.title }, update: { $setOnInsert: doc.toObject() }, upsert: true,
    } });
  }
  console.log(JSON.stringify({ missing: operations.map((op) => op.updateOne.filter.title), existingStatuses: statuses }));
  if (apply && operations.length) {
    const result = await Task.collection.bulkWrite(operations);
    console.log(JSON.stringify({ inserted: result.upsertedCount }));
  }
}

try {
  await migrate();
} catch (error) {
  console.error('Challenge migration failed:', error.constructor === Error ? error.message : error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
