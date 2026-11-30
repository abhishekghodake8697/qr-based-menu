import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAdminSession } from "@/lib/api/admin-guard";
import { assertGitHubConfig } from "@/lib/github/client";
import {
  getMenuBundle,
  mutateGitHubJson,
  REPO_PATHS,
  revalidateAllMenuData,
} from "@/lib/github/data";
import {
  normalizeCategories,
  slugify,
  validateCategoryInput,
} from "@/lib/validation/schemas";
import type { CategoriesFile, Category, MenuFile } from "@/types";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const bundle = await getMenuBundle({ fresh: true });
    return NextResponse.json({
      categories: bundle.categories,
      items: bundle.menu,
      source: bundle.source,
      warning: bundle.warning,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load categories.");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();
    const body = (await request.json().catch(() => null)) as unknown;
    const validation = validateCategoryInput(body);

    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const baseSlug = slugify(validation.data.name);
    let createdCategory: Category | null = null;

    const updated = await mutateGitHubJson<CategoriesFile>(
      REPO_PATHS.categories,
      { categories: [] },
      (current) => {
        const categories = Array.isArray(current.categories)
          ? [...current.categories]
          : [];

        const duplicateName = categories.some(
          (c) => c.name.toLowerCase() === validation.data.name.toLowerCase()
        );
        if (duplicateName) {
          throw new Error("DUPLICATE_NAME");
        }

        let uniqueId = baseSlug;
        let suffix = 2;
        while (categories.some((c) => c.id === uniqueId)) {
          uniqueId = `${baseSlug}-${suffix++}`;
        }

        const maxSort = categories.reduce(
          (max, c) => Math.max(max, c.sortOrder || 0),
          0
        );

        createdCategory = {
          id: uniqueId,
          name: validation.data.name,
          sortOrder: maxSort + 1,
        };

        return {
          categories: normalizeCategories([...categories, createdCategory]),
        };
      },
      `feat(categories): add ${validation.data.name}`
    );

    revalidateAllMenuData();
    return NextResponse.json(
      { ok: true, category: createdCategory, categories: updated.categories },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "DUPLICATE_NAME") {
      return NextResponse.json(
        { error: "A category with this name already exists." },
        { status: 409 }
      );
    }
    return handleApiError(err, "Failed to create category.");
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (Array.isArray(body?.orderedIds)) {
      const orderedIds = body.orderedIds.filter(
        (id): id is string => typeof id === "string" && id.trim().length > 0
      );

      const updated = await mutateGitHubJson<CategoriesFile>(
        REPO_PATHS.categories,
        { categories: [] },
        (current) => {
          const categories = Array.isArray(current.categories)
            ? current.categories
            : [];
          const map = new Map(categories.map((c) => [c.id, c]));
          const reordered: Category[] = [];

          for (const id of orderedIds) {
            const cat = map.get(id);
            if (cat) {
              reordered.push({ ...cat, sortOrder: reordered.length + 1 });
              map.delete(id);
            }
          }

          // Preserve any categories not in orderedIds at the end
          for (const leftover of map.values()) {
            reordered.push({ ...leftover, sortOrder: reordered.length + 1 });
          }

          return { categories: reordered };
        },
        "chore(categories): reorder menu categories"
      );

      revalidateAllMenuData();
      return NextResponse.json({ ok: true, categories: updated.categories });
    }

    const validation = validateCategoryInput(body);
    if (!validation.ok || !validation.data.id) {
      return NextResponse.json(
        {
          error: !validation.ok
            ? validation.error
            : "Category ID is required to update.",
        },
        { status: 400 }
      );
    }

    const targetId = validation.data.id;
    const nextName = validation.data.name;

    const updated = await mutateGitHubJson<CategoriesFile>(
      REPO_PATHS.categories,
      { categories: [] },
      (current) => {
        const categories = Array.isArray(current.categories)
          ? current.categories
          : [];
        const idx = categories.findIndex((c) => c.id === targetId);
        if (idx === -1) {
          throw new Error("CATEGORY_NOT_FOUND");
        }

        const duplicateName = categories.some(
          (c) =>
            c.id !== targetId && c.name.toLowerCase() === nextName.toLowerCase()
        );
        if (duplicateName) {
          throw new Error("DUPLICATE_NAME");
        }

        const nextCategories = [...categories];
        nextCategories[idx] = { ...nextCategories[idx], name: nextName };
        return { categories: normalizeCategories(nextCategories) };
      },
      `chore(categories): rename ${targetId} to ${nextName}`
    );

    revalidateAllMenuData();
    return NextResponse.json({ ok: true, categories: updated.categories });
  } catch (err) {
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }
    if (err instanceof Error && err.message === "DUPLICATE_NAME") {
      return NextResponse.json(
        { error: "Another category already uses this name." },
        { status: 409 }
      );
    }
    return handleApiError(err, "Failed to update categories.");
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();
    const id = request.nextUrl.searchParams.get("id")?.trim() || "";
    const reassignTo =
      request.nextUrl.searchParams.get("reassignTo")?.trim() || "";

    if (!id) {
      return NextResponse.json(
        { error: "Category ID is required." },
        { status: 400 }
      );
    }

    const bundle = await getMenuBundle({ fresh: true });
    const targetCategory = bundle.categories.find((c) => c.id === id);
    if (!targetCategory) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    const linkedItems = bundle.menu.filter((item) => item.categoryId === id);

    if (linkedItems.length > 0) {
      if (!reassignTo || reassignTo === id) {
        return NextResponse.json(
          {
            error: `This category contains ${linkedItems.length} menu item(s). Select a target category to move them before deleting.`,
            itemCount: linkedItems.length,
          },
          { status: 409 }
        );
      }

      const destinationExists = bundle.categories.some(
        (c) => c.id === reassignTo
      );
      if (!destinationExists) {
        return NextResponse.json(
          { error: "Selected destination category does not exist." },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();
      await mutateGitHubJson<MenuFile>(
        REPO_PATHS.menu,
        { items: [] },
        (current) => ({
          items: (current.items || []).map((item) =>
            item.categoryId === id
              ? { ...item, categoryId: reassignTo, updatedAt: now }
              : item
          ),
        }),
        `chore(menu): move items from ${targetCategory.name} to ${reassignTo}`
      );
    }

    const updated = await mutateGitHubJson<CategoriesFile>(
      REPO_PATHS.categories,
      { categories: [] },
      (current) => ({
        categories: normalizeCategories(
          (current.categories || []).filter((c) => c.id !== id)
        ),
      }),
      `chore(categories): delete ${targetCategory.name}`
    );

    revalidateAllMenuData();
    return NextResponse.json({ ok: true, categories: updated.categories });
  } catch (err) {
    return handleApiError(err, "Failed to delete category.");
  }
}
