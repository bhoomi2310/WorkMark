import mongoose from 'mongoose';
import User from '../models/User.js';
import { isDemoEnabled } from '../config/demo.js';

try {
  if (!process.env.MONGODB_URI || process.env.WORKMARK_DEMO_MODE !== 'true') {
    throw new Error('Set MONGODB_URI and WORKMARK_DEMO_MODE for the isolated demo database.');
  }
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 8000 });
  if (!isDemoEnabled()) throw new Error('Expected the isolated workmark_demo database.');
  if (await User.exists({ email: { $nin: ['student@demo.com', 'evaluator@demo.com', 'admin@demo.com'] } })) {
    throw new Error('The demo database contains other accounts. Use a freshly isolated database.');
  }
  const roles = ['student', 'evaluator', 'admin'];
  await User.createIndexes();
  for (const role of roles) {
    const email = `${role}@demo.com`;
    const existing = await User.findOne({ email }).select('+password');
    if (existing) {
      if (existing.role !== role || !await existing.matchPassword('demo123')) {
        throw new Error('An existing demo account conflicts with the expected role or password.');
      }
      continue;
    }
    await User.create({ name: `WorkMark Demo ${role}`, email, password: 'demo123', role, onboardingCompleted: true });
  }
  console.log('Verified three database-backed accounts in the isolated demo database.');
} catch (error) {
  console.error('Demo provisioning failed:', error.constructor === Error ? error.message : error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
