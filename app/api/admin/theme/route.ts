import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAdminSession } from "@/lib/api/admin-guard";
import { assertGitHubConfig } from "@/lib/github/client";
import {
  getRestaurantDirect,
  mutateGitHubJson,
  REPO_PATHS,
  revalidateAllMenuData,
} from "@/lib/github/data";
import { resolveTheme } from "@/lib/theme";
import { validateThemeInput } from "@/lib/validation/schemas";
import type { RestaurantInfo } from "@/types";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const res = await getRestaurantDirect();
    return NextResponse.json({
      theme: resolveTheme(res.restaurant.theme),
    });
  } catch (err) {
    return handleApiError(err, "Failed to load theme configuration.");
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();
    const body = (await request.json().catch(() => null)) as unknown;
    const validation = validateThemeInput(body);

    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, fieldErrors: validation.fieldErrors },
        { status: 400 }
      );
    }

    const currentFallback = (await getRestaurantDirect()).restaurant;
    const updated = await mutateGitHubJson<RestaurantInfo>(
      REPO_PATHS.restaurant,
      currentFallback,
      (current) => ({
        ...currentFallback,
        ...(current || {}),
        theme: validation.data,
      }),
      "chore(theme): update website color theme"
    );

    revalidateAllMenuData();
    return NextResponse.json({
      ok: true,
      theme: resolveTheme(updated.theme),
    });
  } catch (err) {
    return handleApiError(err, "Failed to update website color theme.");
  }
}
