import { NextRequest } from "next/server";
import { requireAppPassword } from "@/lib/auth";
import { listColumns, listTables } from "@/lib/db/schema";
import { fail, ok } from "@/lib/http";

interface Context {
  params: Promise<{
    table: string;
  }>;
}

export async function GET(request: NextRequest, context: Context) {
  try {
    requireAppPassword(request);
    const { table } = await context.params;
    const tables = await listTables();

    if (!tables.includes(table)) {
      throw new Error(`Unknown table: ${table}`);
    }

    const columns = await listColumns(table);
    return ok({ table, columns });
  } catch (error) {
    return fail(error, error instanceof Error && error.message === "Unauthorized" ? 401 : 400);
  }
}
