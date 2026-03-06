export const DEFAULT_READ_LIMIT = 50;
export const MAX_READ_LIMIT = 200;
export const SUPPORTED_FILTER_OPERATORS = [
  "=",
  "!=",
  ">",
  "<",
  ">=",
  "<=",
  "contains",
  "in"
] as const;
