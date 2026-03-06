import { getDbClient } from "@/lib/db/client";
import type { TableColumn } from "@/types/contracts";

const TABLE_SKIPLIST = new Set(["sqlite_sequence"]);

export async function listTables(): Promise<string[]> {
  const db = getDbClient();
  const result = await db.execute(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );

  return result.rows
    .map((row) => String(row.name))
    .filter((name) => !TABLE_SKIPLIST.has(name));
}

export async function listColumns(table: string): Promise<TableColumn[]> {
  const db = getDbClient();
  const result = await db.execute(`PRAGMA table_info(${table})`);

  return result.rows.map((row) => ({
    name: String(row.name),
    type: String(row.type ?? "TEXT"),
    notnull: Boolean(row.notnull),
    pk: Boolean(row.pk)
  }));
}
