import { NextRequest } from "next/server";
import { requireAppPassword } from "@/lib/auth";
import { listTables } from "@/lib/db/schema";
import { fail, ok } from "@/lib/http";

export async function GET(request: NextRequest) {
  try {
    requireAppPassword(request);
    const tables = await listTables();
    return ok({ tables });
  } catch (error) {
    return fail(error, error instanceof Error && error.message === "Unauthorized" ? 401 : 400);
  }
}
