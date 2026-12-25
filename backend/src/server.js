import app from './app.js';
import env from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import logger from './utils/logger.js';

let server;

const startServer = async () => {
  await connectDatabase();

  server = app.listen(env.port, () => {
    logger.info(
      `SmartStock AI server listening on port ${env.port} (${env.nodeEnv})`
    );
  });
};

const handleShutdown = async (signal, exitCode = 0) => {
  logger.warn(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(exitCode);
    });
  } else {
    await disconnectDatabase();
    process.exit(exitCode);
  }
};

process.on('SIGINT', () => handleShutdown('SIGINT', 0));
process.on('SIGTERM', () => handleShutdown('SIGTERM', 0));

process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled Promise Rejection: ${reason instanceof Error ? reason.stack : reason}`);
  if (env.isProduction) {
    handleShutdown('unhandledRejection', 1);
  }
});

process.on('uncaughtException', (error) => {
  logger.error(`Uncaught Exception: ${error.stack || error.message}`);
  handleShutdown('uncaughtException', 1);
});

startServer();
