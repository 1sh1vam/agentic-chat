// Request Types
export interface ChatRequest {
  query: string;
}

// Response Types
export interface SuccessResponse<T> {
  success: true;
  data: T;
}

export interface ErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
    statusCode: number;
  };
}

// SSE Event Types
export interface ReasoningEvent {
  type: "reasoning";
  content: string;
}

export interface ToolCallEvent {
  type: "tool_call";
  tool: string;
  content: string;
}

export interface ToolResultEvent {
  type: "tool_result";
  tool: string;
  content: string;
}

export interface AnswerEvent {
  type: "answer";
  content: string;
}

export interface ErrorEvent {
  type: "error";
  error: {
    message: string;
    code: string;
    statusCode: number;
  };
}

export type StreamEventT = ReasoningEvent | ToolCallEvent | ToolResultEvent | AnswerEvent | ErrorEvent;

