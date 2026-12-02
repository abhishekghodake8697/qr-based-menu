import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAdminSession } from "@/lib/api/admin-guard";
import { assertGitHubConfig } from "@/lib/github/client";
import {
  deleteUnusedMediaFile,
  getRestaurantDirect,
  mutateGitHubJson,
  REPO_PATHS,
  revalidateAllMenuData,
} from "@/lib/github/data";
import { validateRestaurantInput } from "@/lib/validation/schemas";
import type { RestaurantInfo } from "@/types";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const res = await getRestaurantDirect();
    return NextResponse.json(res);
  } catch (err) {
    return handleApiError(err, "Failed to load restaurant settings.");
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();
    const body = (await request.json().catch(() => null)) as unknown;
    const validation = validateRestaurantInput(body);

    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, fieldErrors: validation.fieldErrors },
        { status: 400 }
      );
    }

    let previousLogoToClean: string | null = null;

    const updated = await mutateGitHubJson<RestaurantInfo>(
      REPO_PATHS.restaurant,
      validation.data,
      (current) => {
        if (
          current?.logo &&
          current.logo !== validation.data.logo &&
          current.logo !== "/restaurant/logo.png"
        ) {
          previousLogoToClean = current.logo;
        } else {
          previousLogoToClean = null;
        }
        return {
          ...validation.data,
          ...(current?.theme ? { theme: current.theme } : {}),
        };
      },
      "chore(restaurant): update restaurant details"
    );

    if (previousLogoToClean) {
      await deleteUnusedMediaFile(
        previousLogoToClean,
        "chore(media): remove replaced restaurant logo"
      );
    }

    revalidateAllMenuData();
    return NextResponse.json({ ok: true, restaurant: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update restaurant settings.");
  }
}
