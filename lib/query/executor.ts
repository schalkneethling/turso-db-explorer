import { getDbClient } from "@/lib/db/client";
import { listColumns } from "@/lib/db/schema";
import { buildCrudStatement, statementToPreview } from "@/lib/query/builder";
import type { ExecutionPreview, ExecutionResult, ParsedAction } from "@/types/contracts";

interface ExecuteOptions {
  allowBulkWrite?: boolean;
  confirmed?: boolean;
}

export async function previewAction(
  action: ParsedAction,
  options: { allowBulkWrite?: boolean } = {}
): Promise<ExecutionPreview> {
  const columns = await listColumns(action.table);
  if (!columns.length) {
    throw new Error(`Table '${action.table}' has no columns or does not exist`);
  }

  const statement = buildCrudStatement(action, columns, options);
  const preview = statementToPreview(statement);

  if (action.operation === "read") {
    const db = getDbClient();
    const result = await db.execute(statement.sql, statement.params as never[]);
    preview.estimatedImpact = { rowsMatched: result.rows.length };
    return preview;
  }

  if (action.filters?.length) {
    const countSql = `SELECT COUNT(*) AS count FROM ${action.table}${statement.sql.split(" WHERE ")[1] ? " WHERE " + statement.sql.split(" WHERE ")[1].split(" ORDER BY ")[0].split(" LIMIT ")[0] : ""}`;
    const countParams = statement.params.slice(action.operation === "update" ? Object.keys(action.data ?? {}).length : 0);
    const db = getDbClient();
    const countResult = await db.execute(countSql, countParams as never[]);
    preview.estimatedImpact = {
      rowsMatched: Number(countResult.rows.at(0)?.count ?? 0)
    };
  }

  return preview;
}

export async function executeAction(action: ParsedAction, options: ExecuteOptions = {}): Promise<ExecutionResult> {
  const startedAt = Date.now();
  const columns = await listColumns(action.table);
  if (!columns.length) {
    throw new Error(`Table '${action.table}' has no columns or does not exist`);
  }

  const statement = buildCrudStatement(action, columns, {
    allowBulkWrite: options.allowBulkWrite
  });

  if (statement.requiresConfirmation && !options.confirmed) {
    throw new Error("Write operations require confirmation");
  }

  const db = getDbClient();

  if (statement.operation === "read") {
    const readResult = await db.execute(statement.sql, statement.params as never[]);

    return {
      operation: action.operation,
      rows: readResult.rows.map((row) => ({ ...row })) as Record<string, unknown>[],
      message: `Returned ${readResult.rows.length} row(s)`,
      latencyMs: Date.now() - startedAt
    };
  }

  const writeResult = await db.execute(statement.sql, statement.params as never[]);

  return {
    operation: action.operation,
    rows: [],
    affectedRows: writeResult.rowsAffected,
    message: `${action.operation} completed. Affected rows: ${writeResult.rowsAffected}`,
    latencyMs: Date.now() - startedAt
  };
}
