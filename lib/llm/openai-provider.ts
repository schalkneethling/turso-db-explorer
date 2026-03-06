import OpenAI from "openai";
import { parsedActionSchema } from "@/lib/validation/schemas";
import { buildCrudPrompt } from "@/lib/llm/prompts";
import type { LlmProvider, ParseActionInput } from "@/lib/llm/types";

export class OpenAIProvider implements LlmProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(apiKey: string, model = "gpt-4.1-mini") {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async parseAction(input: ParseActionInput) {
    const response = await this.client.responses.create({
      model: this.model,
      input: [
        {
          role: "system",
          content: buildCrudPrompt(input.table, input.columns)
        },
        {
          role: "user",
          content: input.prompt
        }
      ],
      text: {
        format: {
          type: "json_object"
        }
      }
    });

    const raw = response.output_text;
    const parsed = JSON.parse(raw);
    return parsedActionSchema.parse(parsed);
  }
}
