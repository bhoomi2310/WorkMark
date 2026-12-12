import mongoose from 'mongoose';

export const DEMO_DATABASE = 'workmark_demo';

export const isDemoEnabled = () =>
  process.env.WORKMARK_DEMO_MODE === 'true' &&
  mongoose.connection.readyState === 1 &&
  mongoose.connection.name === DEMO_DATABASE;

export const isDemoEmail = (email) =>
  /^(?:student|admin|evaluator(?:\.[a-z]+)?)@demo\.com$/i.test(String(email).trim());
