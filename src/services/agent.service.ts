import { ChatGroq } from "@langchain/groq";
import { SearchApi } from "@langchain/community/tools/searchapi";
import { createAgent, DynamicTool, ReactAgent } from "langchain";
import {
  StreamEventT,
} from "../types";
import { ServiceUnavailableException, InternalServerException } from "../utils/errors";


export class AgentService {
  private agent: ReactAgent | null = null;
  private llm: ChatGroq;

  constructor() {
    // Validate API key
    if (!process.env.GROQ_API_KEY) {
      throw new Error("GROQ_API_KEY is not set in environment variables");
    }

    // Initialize GROQ LLM
    this.llm = new ChatGroq({
      model: process.env.GROQ_MODEL || "meta-llama/llama-4-maverick-17b-128e-instruct",
      temperature: 0.7,
      apiKey: process.env.GROQ_API_KEY,
    });
  }

  private async initializeAgent(): Promise<ReactAgent> {
    if (this.agent) {
      return this.agent;
    }

    try {
      // Create DuckDuckGo search tool (no API key required)
      const searchTool = new SearchApi(process.env.SEARCHAPI_API_KEY, {
        engine: "google_news",
      });

      const tools = [searchTool, new DynamicTool({
        name: "get_time",
        description: "Get the current server time",
        func: async () => {
          console.log("Getting current server time");
          return new Date().toLocaleTimeString()
        },
      }),
      // new DynamicTool({
      //   name: "web_search",
      //   description: "Search the web for current information if the model lacks it",
      //   func: async (searchQuery: string) => {
      //     try {
      //       // const result = await searchTool.invoke(searchQuery);
      //       const result = "The current weather in India varies across different regions. However, based on the search results, it appears that the weather in Navi Mumbai, where the Women's World Cup final is being held, is mostly clear with a low of 62F and winds at 5-10 mph. The humidity is around 67-68%. For more specific and up-to-date information about the weather in a particular region of India, I recommend checking a weather website or app.";
      //     return result;
      //     } catch (error) {
      //       console.error("🔍 Web search error:", error);
      //       return "I couldn't perform the web search. Please try again later.";
      //     }
      //   },
      // })
    ];

      this.agent = await createAgent({
        model: this.llm,
        tools,
        systemPrompt: `
          You are a helpful AI agent.
          If a question requires up-to-date information, use the "${searchTool.name}" tool.
          If it's about time, use the "get_time" tool.
          When you use a tool, make sure to pass an appropriate query string.
          If no tool is required, answer directly.
          Always show your reasoning clearly.
        `,
      });

      return this.agent;
    } catch (error) {
      console.error("🔍 Agent initialization error:", error);
      // Check if it's an API-related error
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (
        errorMessage.includes("API") ||
        errorMessage.includes("key") ||
        errorMessage.includes("rate limit") ||
        errorMessage.includes("unauthorized") ||
        errorMessage.includes("forbidden")
      ) {
        throw new ServiceUnavailableException(
          "AI service is currently unavailable. Please try again later."
        );
      }
      // Otherwise, throw internal server error
      throw new InternalServerException(
        `Failed to initialize agent: ${errorMessage}`
      );
    }
  }

  public async streamAgentResponse(
    query: string,
    onEvent: (event: StreamEventT) => void
  ): Promise<void> {
    try {
      const agent = await this.initializeAgent();
  
      const stream = await agent.streamEvents(
        { messages: [{ role: "user", content: query }] },
        { version: "v2" }
      );
  
      let finalAnswer = "";
      let streamingAnswer = false;
  
      for await (const event of stream) {
        switch (event.event) {
          /** 🧠 Reasoning Started */
          case "on_chain_start":
            if (event.name === "model_request" && event.metadata.langgraph_step === 1) {
              console.log("🔍 Event:", event);
              onEvent({
                type: "reasoning",
                content: "🧠 Model is thinking about the next steps...",
              });
            }

            break;
  
          case "on_tool_start":
            onEvent({
              type: "tool_call",
              tool: event.name,
              content: `Params: ${JSON.stringify(
                event.data.input?.input,
                null,
                2
              )}`,
            });
            break;
  
          case "on_tool_end":
            onEvent({
              type: "tool_result",
              tool: event.name,
              content: `${JSON.stringify(event.data.output.content)}`,
            });
            break;
  
          case "on_chat_model_stream":
            // These events contain streaming text tokens from the model
            if (event.data?.chunk?.content) {
              const chunk = event.data.chunk;
              if (chunk) {
                streamingAnswer = true;
                const textChunk = chunk.content;
                finalAnswer += textChunk;
                onEvent({ type: "answer", content: textChunk });
              }
            }
            break;
  
          default:
            break;
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
  
      if (
        errorMessage.includes("API") ||
        errorMessage.includes("key") ||
        errorMessage.includes("rate limit") ||
        errorMessage.includes("unauthorized") ||
        errorMessage.includes("forbidden")
      ) {
        throw new ServiceUnavailableException(
          "AI service is currently unavailable. Please try again later."
        );
      }
  
      throw new InternalServerException(`Failed to process query: ${errorMessage}`);
    }
  }
  
}

