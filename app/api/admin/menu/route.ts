import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAdminSession } from "@/lib/api/admin-guard";
import { assertGitHubConfig } from "@/lib/github/client";
import {
  deleteUnusedMediaFile,
  getCategoriesDirect,
  getMenuBundle,
  mutateGitHubJson,
  REPO_PATHS,
  revalidateAllMenuData,
} from "@/lib/github/data";
import { validateMenuItemInput } from "@/lib/validation/schemas";
import type { MenuFile, MenuItem } from "@/types";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const bundle = await getMenuBundle({ fresh: true });
    return NextResponse.json({
      items: bundle.menu,
      categories: bundle.categories,
      source: bundle.source,
      warning: bundle.warning,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load menu items.");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();
    const body = (await request.json().catch(() => null)) as unknown;

    const catResult = await getCategoriesDirect();
    const validIds = new Set(catResult.categories.map((c) => c.id));
    const validation = validateMenuItemInput(body, validIds);

    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, fieldErrors: validation.fieldErrors },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const newItem: MenuItem = {
      id: `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      ...validation.data,
      type: "veg",
      createdAt: now,
      updatedAt: now,
    };

    const updated = await mutateGitHubJson<MenuFile>(
      REPO_PATHS.menu,
      { items: [] },
      (current) => ({
        items: [...(Array.isArray(current.items) ? current.items : []), newItem],
      }),
      `feat(menu): add ${newItem.name}`
    );

    revalidateAllMenuData();
    return NextResponse.json(
      { ok: true, item: newItem, items: updated.items },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "Failed to create menu item.");
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json(
        { error: "Menu item ID is required." },
        { status: 400 }
      );
    }

    const catResult = await getCategoriesDirect();
    const validIds = new Set(catResult.categories.map((c) => c.id));

    let previousImageToClean: string | null = null;
    let updatedItem: MenuItem | null = null;

    const updated = await mutateGitHubJson<MenuFile>(
      REPO_PATHS.menu,
      { items: [] },
      (current) => {
        const items = Array.isArray(current.items) ? current.items : [];
        const idx = items.findIndex((item) => item.id === id);
        if (idx === -1) {
          throw new Error("ITEM_NOT_FOUND");
        }

        const existing = items[idx];
        const mergedInput = {
          name: body?.name !== undefined ? body.name : existing.name,
          description:
            body?.description !== undefined
              ? body.description
              : existing.description,
          price: body?.price !== undefined ? body.price : existing.price,
          categoryId:
            body?.categoryId !== undefined
              ? body.categoryId
              : existing.categoryId,
          isBestseller:
            body?.isBestseller !== undefined
              ? body.isBestseller
              : existing.isBestseller,
          isAvailable:
            body?.isAvailable !== undefined
              ? body.isAvailable
              : existing.isAvailable,
          isEnabled:
            body?.isEnabled !== undefined
              ? body.isEnabled
              : existing.isEnabled ?? true,
          image: body?.image !== undefined ? body.image : existing.image,
        };

        const validation = validateMenuItemInput(mergedInput, validIds);
        if (!validation.ok) {
          const err = new Error(validation.error) as Error & {
            isValidation?: boolean;
            fieldErrors?: Record<string, string>;
          };
          err.isValidation = true;
          err.fieldErrors = validation.fieldErrors;
          throw err;
        }

        const nextItem: MenuItem = {
          ...existing,
          ...validation.data,
          id: existing.id,
          type: "veg",
          createdAt: existing.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const nextItems = [...items];
        nextItems[idx] = nextItem;
        updatedItem = nextItem;

        if (
          existing.image &&
          existing.image !== nextItem.image &&
          !nextItems.some((other) => other.image === existing.image)
        ) {
          previousImageToClean = existing.image;
        } else {
          previousImageToClean = null;
        }

        return { items: nextItems };
      },
      `chore(menu): update item ${id}`
    );

    if (previousImageToClean) {
      await deleteUnusedMediaFile(
        previousImageToClean,
        `chore(media): remove replaced image for ${id}`
      );
    }

    revalidateAllMenuData();
    return NextResponse.json({ ok: true, item: updatedItem, items: updated.items });
  } catch (err) {
    if (err instanceof Error && err.message === "ITEM_NOT_FOUND") {
      return NextResponse.json(
        { error: "Menu item was not found." },
        { status: 404 }
      );
    }
    if (
      err instanceof Error &&
      (err as Error & { isValidation?: boolean }).isValidation
    ) {
      return NextResponse.json(
        {
          error: err.message,
          fieldErrors: (err as Error & { fieldErrors?: Record<string, string> })
            .fieldErrors,
        },
        { status: 400 }
      );
    }
    return handleApiError(err, "Failed to update menu item.");
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();
    const idFromQuery = request.nextUrl.searchParams.get("id")?.trim();
    const body = idFromQuery
      ? null
      : ((await request.json().catch(() => null)) as Record<
          string,
          unknown
        > | null);
    const id =
      idFromQuery || (typeof body?.id === "string" ? body.id.trim() : "");

    if (!id) {
      return NextResponse.json(
        { error: "Menu item ID is required." },
        { status: 400 }
      );
    }

    let imageToClean: string | null = null;
    let deletedName = id;

    const updated = await mutateGitHubJson<MenuFile>(
      REPO_PATHS.menu,
      { items: [] },
      (current) => {
        const items = Array.isArray(current.items) ? current.items : [];
        const target = items.find((item) => item.id === id);
        if (!target) {
          throw new Error("ITEM_NOT_FOUND");
        }

        deletedName = target.name;
        const remaining = items.filter((item) => item.id !== id);
        if (
          target.image &&
          !remaining.some((other) => other.image === target.image)
        ) {
          imageToClean = target.image;
        } else {
          imageToClean = null;
        }

        return { items: remaining };
      },
      `chore(menu): remove ${deletedName}`
    );

    if (imageToClean) {
      await deleteUnusedMediaFile(
        imageToClean,
        `chore(media): delete unused image for ${deletedName}`
      );
    }

    revalidateAllMenuData();
    return NextResponse.json({ ok: true, items: updated.items });
  } catch (err) {
    if (err instanceof Error && err.message === "ITEM_NOT_FOUND") {
      return NextResponse.json(
        { error: "Menu item was not found." },
        { status: 404 }
      );
    }
    return handleApiError(err, "Failed to delete menu item.");
  }
}
