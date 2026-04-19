import { NextRequest } from "next/server";

export function extractIp(req: NextRequest | Request): string {
  const forwarded =
    req.headers.get("x-forwarded-for") ??
    req.headers.get("x-real-ip") ??
    "unknown";
  return forwarded.split(",")[0].trim();
}
