import { headers } from "next/headers";

/**
 * Resolves the active deployment origin dynamically for QR generation without
 * hardcoding localhost. Prefers NEXT_PUBLIC_APP_URL if configured, then request
 * proxy headers, then Vercel runtime domain variables.
 */
export async function resolveServerAppOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const hdrs = await headers();
  const forwardedHost = hdrs.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || hdrs.get("host")?.trim();
  const protoHeader = hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim();

  if (host) {
    const protocol =
      protoHeader ||
      (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${protocol}://${host}`;
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return "";
}
