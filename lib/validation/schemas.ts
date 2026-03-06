import { z } from "zod";
import { MAX_READ_LIMIT, SUPPORTED_FILTER_OPERATORS } from "@/lib/constants";

const tableNameSchema = z
  .string()
  .min(1)
  .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, "Invalid table name");

const columnNameSchema = z
  .string()
  .min(1)
  .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, "Invalid column name");

export const filterSchema = z.object({
  column: columnNameSchema,
  op: z.enum(SUPPORTED_FILTER_OPERATORS),
  value: z.unknown()
});

export const sortSchema = z.object({
  column: columnNameSchema,
  direction: z.enum(["asc", "desc"])
});

export const parsedActionSchema = z.object({
  operation: z.enum(["create", "read", "update", "delete"]),
  table: tableNameSchema,
  filters: z.array(filterSchema).optional(),
  data: z.record(z.unknown()).optional(),
  select: z.array(columnNameSchema).optional(),
  limit: z.number().int().positive().max(MAX_READ_LIMIT).optional(),
  sort: z.array(sortSchema).optional(),
  confidence: z.number().min(0).max(1),
  clarificationNeeded: z.string().optional()
});

export const nlRequestSchema = z.object({
  table: tableNameSchema,
  prompt: z.string().min(1),
  mode: z.enum(["preview", "execute"]).optional()
});

export const previewRequestSchema = z.object({
  action: parsedActionSchema,
  allowBulkWrite: z.boolean().optional().default(false)
});

export const executeRequestSchema = z.object({
  action: parsedActionSchema,
  allowBulkWrite: z.boolean().optional().default(false),
  confirmed: z.boolean().optional().default(false)
});
