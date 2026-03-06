import { createClient } from "@libsql/client";

let singleton: ReturnType<typeof createClient> | undefined;

export function getDbClient() {
  if (singleton) {
    return singleton;
  }

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url || !authToken) {
    throw new Error("Missing Turso credentials. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.");
  }

  singleton = createClient({
    url,
    authToken
  });

  return singleton;
}
