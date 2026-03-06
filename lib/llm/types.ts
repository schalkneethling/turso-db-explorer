import type { ParsedAction } from "@/types/contracts";

export interface ParseActionInput {
  table: string;
  prompt: string;
  columns: string[];
}

export interface LlmProvider {
  parseAction(input: ParseActionInput): Promise<ParsedAction>;
}
