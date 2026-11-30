import { NextResponse, type NextRequest } from "next/server";
import {
  areAdminCredentialsConfigured,
  verifyAdminCredentials,
} from "@/lib/auth/credentials";
import {
  ADMIN_SESSION_COOKIE,
  createSessionToken,
  getSessionMaxAge,
} from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  if (!areAdminCredentialsConfigured()) {
    return NextResponse.json(
      {
        error:
          "Admin credentials (ADMIN_USERNAME and ADMIN_PASSWORD) are not configured on the server.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request format." },
      { status: 400 }
    );
  }

  const username =
    typeof (body as Record<string, unknown>)?.username === "string"
      ? ((body as Record<string, unknown>).username as string).trim()
      : "";
  const password =
    typeof (body as Record<string, unknown>)?.password === "string"
      ? ((body as Record<string, unknown>).password as string)
      : "";

  if (!username || !password) {
    return NextResponse.json(
      { error: "Please enter both username and password." },
      { status: 400 }
    );
  }

  if (!verifyAdminCredentials(username, password)) {
    return NextResponse.json(
      { error: "Invalid username or password." },
      { status: 401 }
    );
  }

  const token = await createSessionToken(username);
  if (!token) {
    return NextResponse.json(
      { error: "Failed to initialize admin session." },
      { status: 500 }
    );
  }

  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.nextUrl.protocol === "https:";

  const response = NextResponse.json({ ok: true, username });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: getSessionMaxAge(),
  });

  return response;
}
