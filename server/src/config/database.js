import mongoose from 'mongoose';
import { GridFSBucket } from 'mongodb';
import dns from 'node:dns';
import { env } from './env.js';

let gridFsBucket;

function parseDnsServers(value) {
  return value
    .split(',')
    .map((server) => server.trim())
    .filter(Boolean);
}

async function resolveAtlasSrv(uri) {
  const parsed = new URL(uri);
  if (parsed.protocol !== 'mongodb+srv:') return;

  const srvName = `_mongodb._tcp.${parsed.hostname}`;
  try {
    await dns.promises.resolveSrv(srvName);
  } catch (error) {
    if (error.code !== 'ECONNREFUSED') throw error;

    const fallbackServers = parseDnsServers(env.DNS_SERVERS);
    if (!fallbackServers.length) throw error;
    dns.setServers(fallbackServers);
    await dns.promises.resolveSrv(srvName);
  }
}

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await resolveAtlasSrv(env.MONGODB_URI);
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
