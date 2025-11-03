import { Router, RequestHandler, Response } from "express";
import { chatController } from "../controllers/chat.controller";
import { chatValidation } from "../validators/chat.validator";
import { validate } from "../middleware/validator";

const router = Router();

const healthCheckHandler: RequestHandler = (_req, res: Response) => {
  try {
    res.json({
      success: true,
      data: {
        status: "ok",
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: "Health check failed",
        code: "HEALTH_CHECK_ERROR",
        statusCode: 500,
      },
    });
  }
};

router.get("/health", healthCheckHandler);

router.post("/chat", chatValidation, validate, chatController);

export default router;

