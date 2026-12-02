import { promises as fs } from "fs";
import path from "path";
import { unstable_cache, revalidatePath, revalidateTag } from "next/cache";
import type {
  CategoriesFile,
  Category,
  MenuBundle,
  MenuFile,
  MenuItem,
  RestaurantInfo,
} from "@/types";
import {
  createFile,
  deleteFile,
  getFile,
  getGitHubConfigStatus,
  GitHubApiError,
  updateFile,
} from "./client";
import { normalizeCategories } from "@/lib/validation/schemas";
import { publicPathToRepoPath } from "@/lib/media";

export const REPO_PATHS = {
  menu: "data/menu.json",
  categories: "data/categories.json",
  restaurant: "data/restaurant.json",
} as const;

export const CACHE_TAGS = {
  menu: "pkc-menu",
  categories: "pkc-categories",
  restaurant: "pkc-restaurant",
} as const;

const DEFAULT_RESTAURANT: RestaurantInfo = {
  name: "Punjabi's Kitchen and Cafe",
  description:
    "Where bold Punjabi flavors meet cozy cafe warmth — steaming masala chai, freshly brewed coffee, stone-baked pizzas, loaded burgers, and authentic North Indian classics.",
  logo: "/restaurant/logo.png",
  address: "",
  phone: "9422340080",
  whatsapp: "+91 9422340080",
  openingTime: "10:00 AM",
  closingTime: "11:30 PM",
  googleMapsUrl: "",
  instagramUrl: "",
};

async function readLocalSeedFile<T>(relativePath: string, fallback: T): Promise<T> {
  try {
    const absolutePath = path.join(process.cwd(), relativePath);
    const raw = await fs.readFile(absolutePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseJsonSafe<T>(raw: string, filePath: string): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new GitHubApiError(
      `Invalid JSON format inside ${filePath} on GitHub. Please check the file syntax.`,
      500,
      "INVALID_JSON"
    );
  }
}

async function readJsonFromGitHubOrLocal<T>(
  repoPath: string,
  fallback: T
): Promise<{
  data: T;
  sha: string | null;
  source: "github" | "local-fallback";
  missingInRepo: boolean;
}> {
  const status = getGitHubConfigStatus();
  if (!status.configured) {
    const localData = await readLocalSeedFile<T>(repoPath, fallback);
    return {
      data: localData,
      sha: null,
      source: "local-fallback",
      missingInRepo: false,
    };
  }

  const file = await getFile(repoPath);
  if (!file) {
    const localData = await readLocalSeedFile<T>(repoPath, fallback);
    return {
      data: localData,
      sha: null,
      source: "local-fallback",
      missingInRepo: true,
    };
  }

  return {
    data: parseJsonSafe<T>(file.content, repoPath),
    sha: file.sha,
    source: "github",
    missingInRepo: false,
  };
}

export async function getMenuDirect(): Promise<{
  items: MenuItem[];
  source: "github" | "local-fallback";
  missingInRepo: boolean;
}> {
  const result = await readJsonFromGitHubOrLocal<MenuFile>(REPO_PATHS.menu, {
    items: [],
  });
  const items = Array.isArray(result.data?.items) ? result.data.items : [];
  return {
    items,
    source: result.source,
    missingInRepo: result.missingInRepo,
  };
}

export async function getCategoriesDirect(): Promise<{
  categories: Category[];
  source: "github" | "local-fallback";
  missingInRepo: boolean;
}> {
  const result = await readJsonFromGitHubOrLocal<CategoriesFile>(
    REPO_PATHS.categories,
    { categories: [] }
  );
  const categories = Array.isArray(result.data?.categories)
    ? normalizeCategories(result.data.categories)
    : [];
  return {
    categories,
    source: result.source,
    missingInRepo: result.missingInRepo,
  };
}

export async function getRestaurantDirect(): Promise<{
  restaurant: RestaurantInfo;
  source: "github" | "local-fallback";
  missingInRepo: boolean;
}> {
  const result = await readJsonFromGitHubOrLocal<RestaurantInfo>(
    REPO_PATHS.restaurant,
    DEFAULT_RESTAURANT
  );
  return {
    restaurant: { ...DEFAULT_RESTAURANT, ...(result.data || {}) },
    source: result.source,
    missingInRepo: result.missingInRepo,
  };
}

const getCachedMenu = unstable_cache(
  async () => getMenuDirect(),
  ["pkc-menu-cache"],
  { revalidate: 30, tags: [CACHE_TAGS.menu] }
);

const getCachedCategories = unstable_cache(
  async () => getCategoriesDirect(),
  ["pkc-categories-cache"],
  { revalidate: 30, tags: [CACHE_TAGS.categories] }
);

const getCachedRestaurant = unstable_cache(
  async () => getRestaurantDirect(),
  ["pkc-restaurant-cache"],
  { revalidate: 30, tags: [CACHE_TAGS.restaurant] }
);

/**
 * Loads full menu data for public or admin rendering.
 * Pass `fresh: true` in admin views to always bypass the short read cache.
 */
export async function getMenuBundle(options?: {
  fresh?: boolean;
}): Promise<MenuBundle> {
  const githubStatus = getGitHubConfigStatus();

  try {
    const [menuRes, catRes, restRes] = await Promise.all([
      options?.fresh ? getMenuDirect() : getCachedMenu(),
      options?.fresh ? getCategoriesDirect() : getCachedCategories(),
      options?.fresh ? getRestaurantDirect() : getCachedRestaurant(),
    ]);

    const source =
      menuRes.source === "github" ||
      catRes.source === "github" ||
      restRes.source === "github"
        ? "github"
        : "local-fallback";

    let warning: string | undefined;
    if (!githubStatus.configured) {
      warning = `GitHub storage is not configured (${githubStatus.missingVars.join(", ")} missing). Displaying bundled preview data; saving changes requires GitHub configuration.`;
    } else if (
      menuRes.missingInRepo ||
      catRes.missingInRepo ||
      restRes.missingInRepo
    ) {
      warning =
        "Some JSON data files do not exist in your GitHub repository yet. Showing default starter data until you save or initialize them.";
    }

    return {
      menu: menuRes.items,
      categories: catRes.categories,
      restaurant: restRes.restaurant,
      source,
      githubStatus,
      warning,
    };
  } catch (err) {
    const message =
      err instanceof GitHubApiError
        ? err.message
        : "Unable to load live data from GitHub. Displaying bundled fallback menu.";

    const [localMenu, localCategories, localRestaurant] = await Promise.all([
      readLocalSeedFile<MenuFile>(REPO_PATHS.menu, { items: [] }),
      readLocalSeedFile<CategoriesFile>(REPO_PATHS.categories, {
        categories: [],
      }),
      readLocalSeedFile<RestaurantInfo>(
        REPO_PATHS.restaurant,
        DEFAULT_RESTAURANT
      ),
    ]);

    return {
      menu: Array.isArray(localMenu.items) ? localMenu.items : [],
      categories: Array.isArray(localCategories.categories)
        ? normalizeCategories(localCategories.categories)
        : [],
      restaurant: { ...DEFAULT_RESTAURANT, ...localRestaurant },
      source: "local-fallback",
      githubStatus,
      warning: message,
    };
  }
}

/**
 * Atomically reads, mutates, and writes a JSON file in GitHub with automatic
 * retry on SHA conflicts (HTTP 409).
 */
export async function mutateGitHubJson<T>(
  repoPath: string,
  fallbackSeed: T,
  mutator: (current: T) => T | Promise<T>,
  commitMessage: string
): Promise<T> {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const existing = await getFile(repoPath);
    const currentData = existing
      ? parseJsonSafe<T>(existing.content, repoPath)
      : await readLocalSeedFile<T>(repoPath, fallbackSeed);

    const nextData = await mutator(currentData);
    const serialized = JSON.stringify(nextData, null, 2) + "\n";

    try {
      if (existing) {
        await updateFile(repoPath, serialized, existing.sha, commitMessage);
      } else {
        await createFile(repoPath, serialized, commitMessage);
      }
      return nextData;
    } catch (err) {
      if (
        err instanceof GitHubApiError &&
        err.code === "SHA_CONFLICT" &&
        attempt < maxAttempts
      ) {
        continue;
      }
      throw err;
    }
  }

  throw new GitHubApiError(
    "Could not save changes due to repeated concurrent edits (SHA conflict). Please try again.",
    409,
    "SHA_CONFLICT"
  );
}

/**
 * Seeds missing JSON files in GitHub from bundled starter data.
 */
export async function initializeRepoDataFiles(): Promise<{
  created: string[];
  existing: string[];
}> {
  const created: string[] = [];
  const existing: string[] = [];

  const entries: Array<{ path: string; fallback: unknown; message: string }> = [
    {
      path: REPO_PATHS.categories,
      fallback: { categories: [] },
      message: "chore: initialize default food categories",
    },
    {
      path: REPO_PATHS.menu,
      fallback: { items: [] },
      message: "chore: initialize default menu items",
    },
    {
      path: REPO_PATHS.restaurant,
      fallback: DEFAULT_RESTAURANT,
      message: "chore: initialize restaurant details",
    },
  ];

  for (const entry of entries) {
    const file = await getFile(entry.path);
    if (file) {
      existing.push(entry.path);
    } else {
      const seed = await readLocalSeedFile(entry.path, entry.fallback);
      await createFile(
        entry.path,
        JSON.stringify(seed, null, 2) + "\n",
        entry.message
      );
      created.push(entry.path);
    }
  }

  revalidateAllMenuData();
  return { created, existing };
}

/**
 * Deletes an old uploaded image from GitHub if it is inside public/food or
 * public/restaurant and is not referenced anywhere else.
 */
export async function deleteUnusedMediaFile(
  publicPath: string | null | undefined,
  commitMessage: string
): Promise<void> {
  if (!publicPath) return;
  const repoPath = publicPathToRepoPath(publicPath);
  if (!repoPath) return;

  const status = getGitHubConfigStatus();
  if (!status.configured) return;

  try {
    const existing = await getFile(repoPath);
    if (existing) {
      await deleteFile(repoPath, existing.sha, commitMessage);
    }
  } catch {
    // Non-fatal cleanup failure should not block primary menu save
  }
}

export function revalidateAllMenuData(): void {
  revalidateTag(CACHE_TAGS.menu);
  revalidateTag(CACHE_TAGS.categories);
  revalidateTag(CACHE_TAGS.restaurant);
  revalidatePath("/", "layout");
  revalidatePath("/menu");
  revalidatePath("/admin");
  revalidatePath("/admin/menu");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/restaurant");
  revalidatePath("/admin/theme");
  revalidatePath("/admin/settings");
}
