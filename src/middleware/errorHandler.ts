import { Request, Response, NextFunction } from "express";
import { HttpException, InternalServerException } from "../utils/errors";
import { sendError, sendStreamEvent } from "../utils/response";
import logger from "../utils/logger";
import { ErrorEvent } from "../types";

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (res.headersSent) {
    return next(err);
  }

  logger.error("Error occurred", {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  // Check if it's an SSE response
  const isSSE = res.getHeader("content-type") === "text/event-stream";

  if (isSSE) {
    // Handle SSE error
    let httpException: HttpException;
    if (err instanceof HttpException) {
      httpException = err;
    } else {
      httpException = new InternalServerException(err.message);
    }

    const errorEvent: ErrorEvent = {
      type: "error",
      error: httpException.toJSON(),
    };
    sendStreamEvent(res, errorEvent);
    res.end();
  } else {
    // Handle regular JSON error
    let httpException: HttpException;
    if (err instanceof HttpException) {
      httpException = err;
    } else {
      httpException = new InternalServerException(
        process.env.NODE_ENV === "production"
          ? "Internal server error"
          : err.message
      );
    }
    sendError(res, httpException);
  }
};

