export const ADMIN_SESSION_COOKIE = "tathastu_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionPayload {
  sub: string;
  iat: number;
  exp: number;
}

function getSigningSecret(): string | null {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit) return explicit;

  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) return null;

  return `tathastu-session-v1::${username}::${password}`;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + "=".repeat(padLen));
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSessionToken(username: string): Promise<string | null> {
  const secret = getSigningSecret();
  if (!secret) return null;

  const now = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    sub: username,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };

  const encoder = new TextEncoder();
  const payloadEncoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const signature = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadEncoded)
  );
  const signatureEncoded = toBase64Url(new Uint8Array(signature));

  return `${payloadEncoded}.${signatureEncoded}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<AdminSessionPayload | null> {
  if (!token) return null;
  const secret = getSigningSecret();
  if (!secret) return null;

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) return null;

  const payloadEncoded = token.slice(0, dotIndex);
  const signatureEncoded = token.slice(dotIndex + 1);
  if (!payloadEncoded || !signatureEncoded) return null;

  const signatureBytes = fromBase64Url(signatureEncoded);
  if (!signatureBytes) return null;

  const encoder = new TextEncoder();
  const key = await importHmacKey(secret);
  const isValid = await globalThis.crypto.subtle.verify(
    "HMAC",
    key,
    signatureBytes,
    encoder.encode(payloadEncoded)
  );
  if (!isValid) return null;

  const payloadBytes = fromBase64Url(payloadEncoded);
  if (!payloadBytes) return null;

  try {
    const payload = JSON.parse(
      new TextDecoder().decode(payloadBytes)
    ) as AdminSessionPayload;

    const now = Math.floor(Date.now() / 1000);
    if (
      !payload.sub ||
      typeof payload.exp !== "number" ||
      payload.exp < now
    ) {
      return null;
    }

    // Ensure session subject matches currently configured admin username
    if (process.env.ADMIN_USERNAME && payload.sub !== process.env.ADMIN_USERNAME) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function getSessionMaxAge(): number {
  return SESSION_TTL_SECONDS;
}
