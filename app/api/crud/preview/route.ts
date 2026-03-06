import { NextRequest } from "next/server";
import { requireAppPassword } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { previewAction } from "@/lib/query/executor";
import { previewRequestSchema } from "@/lib/validation/schemas";
import type { ParsedAction } from "@/types/contracts";

export async function POST(request: NextRequest) {
  try {
    requireAppPassword(request);
    const json = await request.json();
    const payload = previewRequestSchema.parse(json);
    const action = payload.action as ParsedAction;

    const preview = await previewAction(action, {
      allowBulkWrite: payload.allowBulkWrite
    });

    return ok(preview);
  } catch (error) {
    return fail(error, error instanceof Error && error.message === "Unauthorized" ? 401 : 400);
  }
}
