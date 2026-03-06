import { NextRequest } from "next/server";

export function requireAppPassword(request: NextRequest) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) {
    return;
  }

  const provided = request.headers.get("x-app-password");
  if (provided !== expected) {
    throw new Error("Unauthorized");
  }
}
