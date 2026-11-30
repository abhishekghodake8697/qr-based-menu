import crypto from "crypto";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifySessionToken, type AdminSessionPayload } from "./session";

function sha256Digest(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function constantTimeMatch(provided: string, expected: string): boolean {
  const a = sha256Digest(provided);
  const b = sha256Digest(expected);
  return crypto.timingSafeEqual(a, b);
}

export function areAdminCredentialsConfigured(): boolean {
  return Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD);
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedPassword = process.env.ADMIN_PASSWORD;

  if (!expectedUsername || !expectedPassword) {
    return false;
  }

  const userOk = constantTimeMatch(username, expectedUsername);
  const passOk = constantTimeMatch(password, expectedPassword);
  return userOk && passOk;
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}
