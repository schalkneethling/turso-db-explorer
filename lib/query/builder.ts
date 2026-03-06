import { DEFAULT_READ_LIMIT, MAX_READ_LIMIT } from "@/lib/constants";
import type { CrudOperation, ExecutionPreview, ParsedAction, TableColumn } from "@/types/contracts";

interface BuildOptions {
  allowBulkWrite?: boolean;
}

export interface CompiledStatement {
  sql: string;
  params: unknown[];
  requiresConfirmation: boolean;
  operation: CrudOperation;
}

function assertColumn(column: string, knownColumns: Set<string>) {
  if (!knownColumns.has(column)) {
    throw new Error(`Unknown column: ${column}`);
  }
}

function buildWhereClause(action: ParsedAction, knownColumns: Set<string>) {
  if (!action.filters?.length) {
    return { clause: "", params: [] as unknown[] };
  }

  const params: unknown[] = [];
  const expressions = action.filters.map((filter) => {
    assertColumn(filter.column, knownColumns);

    switch (filter.op) {
      case "contains":
        params.push(`%${String(filter.value)}%`);
        return `${filter.column} LIKE ?`;
      case "in": {
        const values = Array.isArray(filter.value) ? filter.value : [filter.value];
        if (!values.length) {
          throw new Error(`Operator 'in' requires at least one value for ${filter.column}`);
        }
        values.forEach((value) => params.push(value));
        return `${filter.column} IN (${values.map(() => "?").join(", ")})`;
      }
      default:
        params.push(filter.value);
        return `${filter.column} ${filter.op} ?`;
    }
  });

  return {
    clause: ` WHERE ${expressions.join(" AND ")}`,
    params
  };
}

export function buildCrudStatement(
  action: ParsedAction,
  columns: TableColumn[],
  options: BuildOptions = {}
): CompiledStatement {
  const knownColumns = new Set(columns.map((column) => column.name));
  const allowBulkWrite = options.allowBulkWrite ?? false;

  if (!["create", "read", "update", "delete"].includes(action.operation)) {
    throw new Error(`Unsupported operation: ${action.operation}`);
  }

  switch (action.operation) {
    case "read": {
      const selected = action.select?.length ? action.select : ["*"];
      selected
        .filter((column) => column !== "*")
        .forEach((column) => assertColumn(column, knownColumns));

      const { clause, params } = buildWhereClause(action, knownColumns);
      const sortSql = action.sort?.length
        ? ` ORDER BY ${action.sort
            .map((entry) => {
              assertColumn(entry.column, knownColumns);
              return `${entry.column} ${entry.direction.toUpperCase()}`;
            })
            .join(", ")}`
        : "";

      const limit = Math.min(action.limit ?? DEFAULT_READ_LIMIT, MAX_READ_LIMIT);
      const sql = `SELECT ${selected.join(", ")} FROM ${action.table}${clause}${sortSql} LIMIT ${limit}`;

      return {
        sql,
        params,
        requiresConfirmation: false,
        operation: "read"
      };
    }

    case "create": {
      if (!action.data || !Object.keys(action.data).length) {
        throw new Error("Create operation requires data");
      }

      const entries = Object.entries(action.data);
      entries.forEach(([column]) => assertColumn(column, knownColumns));

      const columnsSql = entries.map(([column]) => column).join(", ");
      const placeholders = entries.map(() => "?").join(", ");
      const params = entries.map(([, value]) => value);
      const sql = `INSERT INTO ${action.table} (${columnsSql}) VALUES (${placeholders})`;

      return {
        sql,
        params,
        requiresConfirmation: true,
        operation: "create"
      };
    }

    case "update": {
      if (!action.data || !Object.keys(action.data).length) {
        throw new Error("Update operation requires data");
      }

      const entries = Object.entries(action.data);
      entries.forEach(([column]) => assertColumn(column, knownColumns));

      if (!allowBulkWrite && !action.filters?.length) {
        throw new Error("Update requires filters unless bulk writes are enabled");
      }

      const setSql = entries.map(([column]) => `${column} = ?`).join(", ");
      const setParams = entries.map(([, value]) => value);
      const { clause, params } = buildWhereClause(action, knownColumns);
      const sql = `UPDATE ${action.table} SET ${setSql}${clause}`;

      return {
        sql,
        params: [...setParams, ...params],
        requiresConfirmation: true,
        operation: "update"
      };
    }

    case "delete": {
      if (!allowBulkWrite && !action.filters?.length) {
        throw new Error("Delete requires filters unless bulk writes are enabled");
      }

      const { clause, params } = buildWhereClause(action, knownColumns);
      const sql = `DELETE FROM ${action.table}${clause}`;

      return {
        sql,
        params,
        requiresConfirmation: true,
        operation: "delete"
      };
    }
  }
}

export function statementToPreview(statement: CompiledStatement): ExecutionPreview {
  return {
    sqlTemplate: statement.sql,
    params: statement.params,
    requiresConfirmation: statement.requiresConfirmation
  };
}
