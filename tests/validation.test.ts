import { describe, expect, it } from "vitest";
import { nlRequestSchema, parsedActionSchema } from "@/lib/validation/schemas";

describe("validation schemas", () => {
  it("accepts valid parsed action", () => {
    const parsed = parsedActionSchema.parse({
      operation: "read",
      table: "orders",
      filters: [{ column: "status", op: "=", value: "open" }],
      confidence: 0.8
    });

    expect(parsed.operation).toBe("read");
  });

  it("supports ambiguity via clarificationNeeded", () => {
    const parsed = parsedActionSchema.parse({
      operation: "update",
      table: "orders",
      confidence: 0.41,
      clarificationNeeded: "Do you want to update all rows or only open orders?"
    });

    expect(parsed.clarificationNeeded).toMatch(/update all rows/i);
  });

  it("rejects invalid table names", () => {
    expect(() =>
      nlRequestSchema.parse({
        table: "orders; DROP TABLE orders",
        prompt: "show all"
      })
    ).toThrow(/invalid table name/i);
  });
});
