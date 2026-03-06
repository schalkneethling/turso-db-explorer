import { NextRequest } from "next/server";
import { requireAppPassword } from "@/lib/auth";
import { listColumns, listTables } from "@/lib/db/schema";
import { getLlmProvider } from "@/lib/llm/provider";
import { fail, ok } from "@/lib/http";
import { nlRequestSchema, parsedActionSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  try {
    requireAppPassword(request);
    const json = await request.json();
    const payload = nlRequestSchema.parse(json);

    const tables = await listTables();
    if (!tables.includes(payload.table)) {
      throw new Error(`Unknown table: ${payload.table}`);
    }

    const columns = await listColumns(payload.table);
    const provider = getLlmProvider();

    const parsed = await provider.parseAction({
      table: payload.table,
      prompt: payload.prompt,
      columns: columns.map((column) => column.name)
    });

    const validated = parsedActionSchema.parse({
      ...parsed,
      table: payload.table
    });

    return ok(validated);
  } catch (error) {
    return fail(error, error instanceof Error && error.message === "Unauthorized" ? 401 : 400);
  }
}
