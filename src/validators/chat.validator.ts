import { body, ValidationChain } from "express-validator";
import { ChatRequest } from "../types";

export const chatValidation: ValidationChain[] = [
  body("query")
    .notEmpty()
    .withMessage("Query is required")
    .isString()
    .withMessage("Query must be a string")
    .trim()
    .isLength({ min: 1, max: 5000 })
    .withMessage("Query must be between 1 and 5000 characters"),
];

// Type guard for validated request
export function isValidChatRequest(body: any): body is ChatRequest {
  return (
    typeof body === "object" &&
    body !== null &&
    typeof body.query === "string" &&
    body.query.trim().length > 0 &&
    body.query.trim().length <= 5000
  );
}

