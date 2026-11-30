import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAdminSession } from "@/lib/api/admin-guard";
import {
  assertGitHubConfig,
  getFile,
  getGitHubConfigStatus,
} from "@/lib/github/client";
import {
  initializeRepoDataFiles,
  REPO_PATHS,
  revalidateAllMenuData,
} from "@/lib/github/data";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const status = getGitHubConfigStatus();
  if (!status.configured) {
    return NextResponse.json({
      status,
      connectionOk: false,
      files: {
        menu: false,
        categories: false,
        restaurant: false,
      },
      error: `Missing environment variable(s): ${status.missingVars.join(", ")}`,
    });
  }

  try {
    const [menuFile, catFile, restFile] = await Promise.all([
      getFile(REPO_PATHS.menu),
      getFile(REPO_PATHS.categories),
      getFile(REPO_PATHS.restaurant),
    ]);

    return NextResponse.json({
      status,
      connectionOk: true,
      files: {
        menu: Boolean(menuFile),
        categories: Boolean(catFile),
        restaurant: Boolean(restFile),
      },
    });
  } catch (err) {
    return handleApiError(err, "Failed to verify GitHub repository connection.");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => null)) as {
      action?: string;
    } | null;

    if (body?.action === "revalidate") {
      revalidateAllMenuData();
      return NextResponse.json({
        ok: true,
        message: "Live customer menu cache refreshed.",
      });
    }

    if (body?.action === "initialize") {
      assertGitHubConfig();
      const result = await initializeRepoDataFiles();
      return NextResponse.json({
        ok: true,
        ...result,
        message:
          result.created.length > 0
            ? `Created ${result.created.join(", ")} in GitHub.`
            : "All JSON data files already exist in GitHub.",
      });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return handleApiError(err, "Failed to run settings action.");
  }
}
