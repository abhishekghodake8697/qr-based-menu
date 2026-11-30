import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/credentials";
import { GitHubApiError } from "@/lib/github/client";

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Unauthorized. Please sign in to access admin controls." },
        { status: 401 }
      ),
    };
  }
  return { ok: true as const, session };
}

export function handleApiError(err: unknown, fallbackMessage: string) {
  if (err instanceof GitHubApiError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status }
    );
  }

  console.error("[Admin API Error]", err);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
