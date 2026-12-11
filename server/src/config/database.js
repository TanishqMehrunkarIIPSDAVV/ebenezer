import mongoose from 'mongoose';
import { GridFSBucket } from 'mongodb';
import { env } from './env.js';

let gridFsBucket;

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI, {
    dbName: env.MONGODB_DB_NAME,
    serverSelectionTimeoutMS: 10000
  });
  gridFsBucket = new GridFSBucket(mongoose.connection.db, {
    bucketName: 'edrs-files'
  });
  return mongoose.connection;
}

export function getGridFsBucket() {
  if (!gridFsBucket) {
    throw new Error('GridFS bucket is not initialized');
  }
  return gridFsBucket;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  gridFsBucket = undefined;
}
