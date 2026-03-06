import { NextRequest } from "next/server";
import { requireAppPassword } from "@/lib/auth";
import { executeAction } from "@/lib/query/executor";
import { fail, ok } from "@/lib/http";
import { executeRequestSchema } from "@/lib/validation/schemas";
import type { ParsedAction } from "@/types/contracts";

export async function POST(request: NextRequest) {
  try {
    requireAppPassword(request);
    const json = await request.json();
    const payload = executeRequestSchema.parse(json);
    const action = payload.action as ParsedAction;

    const result = await executeAction(action, {
      allowBulkWrite: payload.allowBulkWrite,
      confirmed: payload.confirmed
    });

    return ok(result);
  } catch (error) {
    return fail(error, error instanceof Error && error.message === "Unauthorized" ? 401 : 400);
  }
}
