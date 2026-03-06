import { describe, expect, it } from "vitest";
import { buildCrudStatement } from "@/lib/query/builder";
import type { TableColumn } from "@/types/contracts";

const columns: TableColumn[] = [
  { name: "id", type: "INTEGER", notnull: true, pk: true },
  { name: "name", type: "TEXT", notnull: false, pk: false },
  { name: "status", type: "TEXT", notnull: false, pk: false }
];

describe("buildCrudStatement", () => {
  it("builds a parameterized read statement", () => {
    const statement = buildCrudStatement(
      {
        operation: "read",
        table: "orders",
        filters: [{ column: "status", op: "=", value: "open" }],
        limit: 10,
        confidence: 0.9
      },
      columns
    );

    expect(statement.sql).toContain("SELECT * FROM orders WHERE status = ? LIMIT 10");
    expect(statement.params).toEqual(["open"]);
    expect(statement.requiresConfirmation).toBe(false);
  });

  it("blocks update without filters by default", () => {
    expect(() =>
      buildCrudStatement(
        {
          operation: "update",
          table: "orders",
          data: { status: "done" },
          confidence: 0.9
        },
        columns
      )
    ).toThrow(/requires filters/i);
  });

  it("allows delete without filters when bulk write is enabled", () => {
    const statement = buildCrudStatement(
      {
        operation: "delete",
        table: "orders",
        confidence: 0.9
      },
      columns,
      { allowBulkWrite: true }
    );

    expect(statement.sql).toBe("DELETE FROM orders");
    expect(statement.requiresConfirmation).toBe(true);
  });

  it("rejects unknown columns", () => {
    expect(() =>
      buildCrudStatement(
        {
          operation: "read",
          table: "orders",
          filters: [{ column: "unknown", op: "=", value: "x" }],
          confidence: 0.9
        },
        columns
      )
    ).toThrow(/unknown column/i);
  });
});
