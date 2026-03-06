export function buildCrudPrompt(table: string, columns: string[]) {
  return `You are an API that converts user requests into strict JSON for CRUD operations on a SQLite table.

Rules:
- Only target this table: ${table}
- Valid columns: ${columns.join(", ")}
- Operations allowed: create, read, update, delete
- Return valid JSON only. No markdown.
- Never return raw SQL.
- For read, use select/filters/limit/sort.
- For create/update, include data object.
- For update/delete, include filters where possible.
- If ambiguous, include clarificationNeeded with a concise question.
- Include confidence from 0 to 1.

JSON shape:
{
  "operation": "create|read|update|delete",
  "table": "${table}",
  "filters": [{"column":"...","op":"=|!=|>|<|>=|<=|contains|in","value": "..."}],
  "data": {"col":"value"},
  "select": ["col1","col2"],
  "limit": 50,
  "sort": [{"column":"...","direction":"asc|desc"}],
  "confidence": 0.0,
  "clarificationNeeded": "optional"
}`;
}
