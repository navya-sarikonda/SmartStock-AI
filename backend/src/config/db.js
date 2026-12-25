import mongoose from 'mongoose';
import env from './env.js';
import logger from '../utils/logger.js';

let isConnected = false;
let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    isConnected = true;
    logger.info('Mongoose event: connection established.');
  });

  mongoose.connection.on('reconnected', () => {
    isConnected = true;
    logger.info('Mongoose event: connection restored.');
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    logger.warn('Mongoose event: connection lost.');
  });

  mongoose.connection.on('error', (error) => {
    isConnected = false;
    logger.error(`Mongoose event error: ${error.message}`);
  });
};

export const connectDatabase = async () => {
  registerConnectionListeners();

  if (!env.mongoUri) {
    logger.warn(
      'MONGODB_URI is not set in backend/.env. Server is running without an active database connection.'
    );
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
      autoIndex: !env.isProduction,
    });
    isConnected = true;
    logger.info(`MongoDB Atlas connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    isConnected = false;
    logger.error(`MongoDB connection failed: ${error.message}`);
    if (env.isProduction) {
      process.exit(1);
    }
    return false;
  }
};

export const getDatabaseStatus = () => {
  const readyStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    connected: isConnected && mongoose.connection.readyState === 1,
    state: readyStateMap[mongoose.connection.readyState] || 'unknown',
    name: mongoose.connection.name || null,
  };
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('MongoDB connection closed.');
  }
};
