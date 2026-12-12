import mongoose from 'mongoose';

let connectionPromise;

export const isDatabaseReady = () => mongoose.connection.readyState === 1;

export const isDatabaseUnavailable = (error) =>
  error instanceof mongoose.mongo.MongoServerSelectionError ||
  error instanceof mongoose.mongo.MongoNetworkError ||
  error instanceof mongoose.mongo.MongoNotConnectedError ||
  error instanceof mongoose.mongo.MongoTopologyClosedError ||
  error instanceof mongoose.Error.MongooseServerSelectionError ||
  (error?.name === 'MongooseError' && error.message.includes('before initial connection is complete'));

export const databaseUnavailable = (res) => res.status(503).json({
  status: 'error',
  database: 'unavailable',
  message: 'Database temporarily unavailable. Please try again shortly.',
});

export function logDatabaseConnectionFailure(error) {
  if (error.code === 'MONGODB_URI_MISSING') {
    console.error('[MongoDB] MONGODB_URI is missing.');
    return;
  }
  console.error(`[MongoDB] Connection failed (${error.name}${typeof error.code === 'number' ? `, code ${error.code}` : ''}).`);
}

export default async function connectDB() {
  if (connectionPromise) return connectionPromise;
  if (isDatabaseReady()) return mongoose;

  const mongoUri = process.env.MONGODB_URI?.trim();
  if (!mongoUri) {
    const error = new Error('MONGODB_URI is required');
    error.code = 'MONGODB_URI_MISSING';
    throw error;
  }

  connectionPromise = mongoose.connect(mongoUri, {
    bufferCommands: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
  }).then((connection) => {
    console.log('[MongoDB] Connected.');
    return connection;
  }).finally(() => {
    connectionPromise = undefined;
  });

  return connectionPromise;
}
