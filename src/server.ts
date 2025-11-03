import dotenv from "dotenv";
dotenv.config();

import express, { Express } from "express";
import cors from "cors";
import router from "./routes";
import { requestLogger } from "./middleware/requestLogger";
import { errorHandler } from "./middleware/errorHandler";
import logger from "./utils/logger";

try {
  dotenv.config();
} catch (error) {
  console.error("Failed to load environment variables:", error);
  process.exit(1);
}

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Routes
app.use("/", router);

// Global error handler (must be last)
app.use(errorHandler);


// Start server
const server = app.listen(PORT, () => {
    logger.info(`Server is running on port ${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
  });

  
// Graceful shutdown handler
const gracefulShutdown = (signal: string) => {
  return () => {
    try {
      logger.info(`${signal} signal received: closing HTTP server`);
      if (server) {
        server.close(() => {
          logger.info("HTTP server closed");
          process.exit(0);
        });
      } else {
        process.exit(0);
      }
    } catch (error) {
      logger.error("Error during graceful shutdown", {
        error: error instanceof Error ? error.message : String(error),
      });
      process.exit(1);
    }
  };
};

// Handle shutdown signals
process.on("SIGTERM", gracefulShutdown("SIGTERM"));
process.on("SIGINT", gracefulShutdown("SIGINT"));

// Handle uncaught errors
process.on("uncaughtException", (error: Error) => {
  logger.error("Uncaught exception", {
    error: error.message,
    stack: error.stack,
  });
  gracefulShutdown("uncaughtException")();
});

process.on("unhandledRejection", (reason: unknown) => {
  logger.error("Unhandled rejection", {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
  gracefulShutdown("unhandledRejection")();
});

export default app;

