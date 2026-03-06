export type CrudOperation = "create" | "read" | "update" | "delete";

export type FilterOperator =
  | "="
  | "!="
  | ">"
  | "<"
  | ">="
  | "<="
  | "contains"
  | "in";

export interface ActionFilter {
  column: string;
  op: FilterOperator;
  value?: unknown;
}

export interface ActionSort {
  column: string;
  direction: "asc" | "desc";
}

export interface NLRequest {
  table: string;
  prompt: string;
  mode?: "preview" | "execute";
}

export interface ParsedAction {
  operation: CrudOperation;
  table: string;
  filters?: ActionFilter[];
  data?: Record<string, unknown>;
  select?: string[];
  limit?: number;
  sort?: ActionSort[];
  confidence: number;
  clarificationNeeded?: string;
}

export interface ExecutionPreview {
  sqlTemplate: string;
  params: unknown[];
  estimatedImpact?: {
    rowsMatched?: number;
  };
  requiresConfirmation: boolean;
}

export interface ExecutionResult {
  operation: CrudOperation;
  rows: Record<string, unknown>[];
  affectedRows?: number;
  message: string;
  latencyMs: number;
}

export interface TableColumn {
  name: string;
  type: string;
  notnull: boolean;
  pk: boolean;
}
