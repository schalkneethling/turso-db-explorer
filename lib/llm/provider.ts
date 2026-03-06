import { AnthropicProvider } from "@/lib/llm/anthropic-provider";
import { OpenAIProvider } from "@/lib/llm/openai-provider";
import type { LlmProvider } from "@/lib/llm/types";

let singleton: LlmProvider | undefined;

export function getLlmProvider(): LlmProvider {
  if (singleton) {
    return singleton;
  }

  const provider = (process.env.LLM_PROVIDER ?? "openai").toLowerCase();

  if (provider === "openai") {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("Missing OPENAI_API_KEY environment variable");
    }
    singleton = new OpenAIProvider(apiKey, process.env.OPENAI_MODEL);
    return singleton;
  }

  if (provider === "anthropic") {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("Missing ANTHROPIC_API_KEY environment variable");
    }
    singleton = new AnthropicProvider(apiKey, process.env.ANTHROPIC_MODEL);
    return singleton;
  }

  throw new Error(`Unsupported LLM provider: ${provider}`);
}
