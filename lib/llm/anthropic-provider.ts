import { buildCrudPrompt } from "@/lib/llm/prompts";
import type { LlmProvider, ParseActionInput } from "@/lib/llm/types";
import { parsedActionSchema } from "@/lib/validation/schemas";

interface AnthropicContentBlock {
  type: string;
  text?: string;
}

interface AnthropicMessageResponse {
  content?: AnthropicContentBlock[];
}

function stripCodeFences(input: string) {
  const trimmed = input.trim();
  if (!trimmed.startsWith("```")) {
    return trimmed;
  }

  return trimmed.replace(/^```[a-zA-Z]*\n?/, "").replace(/\n?```$/, "").trim();
}

export class AnthropicProvider implements LlmProvider {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model = "claude-3-5-haiku-latest") {
    this.apiKey = apiKey;
    this.model = model;
  }

  async parseAction(input: ParseActionInput) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1200,
        system: `${buildCrudPrompt(input.table, input.columns)}\n\nRespond with valid JSON only.`,
        messages: [
          {
            role: "user",
            content: input.prompt
          }
        ]
      })
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Anthropic request failed (${response.status}): ${body}`);
    }

    const json = (await response.json()) as AnthropicMessageResponse;
    const text = json.content?.find((block) => block.type === "text")?.text;

    if (!text) {
      throw new Error("Anthropic response did not include text output");
    }

    const parsed = JSON.parse(stripCodeFences(text));
    return parsedActionSchema.parse(parsed);
  }
}

