import { Response } from "express";
import { HttpException } from "./errors";
import { SuccessResponse, ErrorResponse, StreamEventT } from "../types";

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode: number = 200
): void {
  const response: SuccessResponse<T> = {
    success: true,
    data,
  };
  res.status(statusCode).json(response);
}

export function sendError(res: Response, error: HttpException): void {
  const response: ErrorResponse = {
    success: false,
    error: error.toJSON(),
  };
  res.status(error.statusCode).json(response);
}

export function sendStreamEvent(res: Response, event: StreamEventT): void {
  const data = JSON.stringify(event);
  res.write(`data: ${data}\n\n`);
}

