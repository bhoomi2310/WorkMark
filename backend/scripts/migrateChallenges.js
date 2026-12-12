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
  ['coreChallengeCatalog.js', buildCoreChallengeTasks],
  ['seedAiMlChallenges.js', buildAiMlEasyTasks],
  ['seedHtmlSystemDesignChallenges.js', buildHtmlAndSystemDesignTasks],
  ['seedDebuggingChallenges.js', buildAiDebuggingTasks],
  ['seedStarterChallenges.js', buildStarterEasyTasks],
].flatMap(([source, build]) => build().map((task) => ({
  source,
  task,
  ownerKey: TASK_COMPANY_BY_TITLE[task.title],
})));

async function migrate() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !['--catalog', '--apply'].includes(args[0]))) {
    throw new Error('Usage: node backend/scripts/migrateChallenges.js [--catalog | --apply]');
  }
  if (catalog.length !== 20 || new Set(catalog.map(({ task }) => task.title)).size !== 20 ||
      catalog.some(({ ownerKey }) => !ownerKey)) {
    throw new Error('Unexpected challenge catalog.');
  }
  if (args[0] === '--catalog') {
    console.log(JSON.stringify(catalog.map(({ source, ownerKey, task }) => ({
      source, ownerKey, title: task.title,
    })), null, 2));
    return;
  }

  const { MONGODB_URI, EXPECTED_DB_NAME, CHALLENGE_PROVIDER_IDS } = process.env;
  if (!MONGODB_URI || !EXPECTED_DB_NAME || !CHALLENGE_PROVIDER_IDS) {
    throw new Error('MONGODB_URI, EXPECTED_DB_NAME and CHALLENGE_PROVIDER_IDS are required.');
  }
  const ids = JSON.parse(CHALLENGE_PROVIDER_IDS);
  const ownerKeys = [...new Set(catalog.map(({ ownerKey }) => ownerKey))];
  for (const key of ownerKeys) {
    if (!mongoose.isObjectIdOrHexString(ids?.[key])) throw new Error('Missing evaluator ID mapping for ' + key);
  }

  await mongoose.connect(MONGODB_URI, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 8000 });
  if (mongoose.connection.name !== EXPECTED_DB_NAME) throw new Error('Connected database does not match EXPECTED_DB_NAME.');
  const apply = args[0] === '--apply';
  console.log(JSON.stringify({ database: mongoose.connection.name, read: ['tasks', 'users'], write: apply ? ['tasks'] : [], mode: apply ? 'insert-only' : 'dry-run' }));

  const validOwners = new Set((await User.find({
    _id: { $in: ownerKeys.map((key) => ids[key]) }, role: 'evaluator',
  }).select('_id').lean()).map((user) => String(user._id)));
  if (ownerKeys.some((key) => !validOwners.has(String(ids[key]).toLowerCase()))) {
    throw new Error('Every owner must be an existing evaluator in the target database.');
  }

  const operations = [];
  const statuses = {};
  for (const { task, ownerKey } of catalog) {
    const id = createHash('sha256').update(`workmark/challenge-catalog/v1:${task.title}`).digest('hex').slice(0, 24);
    const matches = await Task.find({ $or: [{ _id: id }, { title: task.title }] }).select('status').lean();
    if (matches.length) {
      statuses[task.title] = matches.map(({ status }) => status).join(', ');
      continue;
    }
    const now = new Date();
    const doc = new Task({
      ...task, _id: id, providerId: ids[ownerKey],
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
