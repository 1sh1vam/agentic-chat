import { Request, Response } from "express";
import { AgentService } from "../services/agent.service";
import { ChatRequest } from "../types";
import { sendStreamEvent } from "../utils/response";
import { ValidationException } from "../utils/errors";
import logger from "../utils/logger";

const agentService = new AgentService();

export const chatController = async (
  req: Request<{}, {}, ChatRequest>,
  res: Response
): Promise<void> => {
  const { query } = req.body;


  if (!query || typeof query !== "string" || query.trim().length === 0) {
    throw new ValidationException("Query is required and must be a non-empty string");
  }


  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  req.on("close", () => {
    logger.info("Client disconnected from chat stream");
    if (!res.headersSent) {
      res.end();
    }
  });


  await agentService.streamAgentResponse(query, (event) => {
    sendStreamEvent(res, event);
  });

  res.end();
};

