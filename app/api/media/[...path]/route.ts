import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getGitHubConfigStatus, getRawFile } from "@/lib/github/client";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return CONTENT_TYPES[ext] || "application/octet-stream";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!Array.isArray(segments) || segments.length < 2) {
    return NextResponse.json({ error: "Invalid media path." }, { status: 400 });
  }

  // Strictly permit only food/ and restaurant/ directories and reject traversal
  const rootFolder = segments[0];
  if (rootFolder !== "food" && rootFolder !== "restaurant") {
    return NextResponse.json({ error: "Forbidden media path." }, { status: 403 });
  }

  for (const seg of segments) {
    if (!seg || seg === "." || seg === ".." || seg.includes("\\")) {
      return NextResponse.json({ error: "Invalid media path." }, { status: 400 });
    }
  }

  const relativePublicPath = segments.join("/");
  const repoPath = `public/${relativePublicPath}`;
  const contentType = getContentType(relativePublicPath);

  // 1. Try live GitHub repository first when configured (supports newly uploaded images immediately)
  const ghStatus = getGitHubConfigStatus();
  if (ghStatus.configured) {
    try {
      const ghFile = await getRawFile(repoPath);
      if (ghFile) {
        return new NextResponse(new Uint8Array(ghFile.buffer), {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=86400",
          },
        });
      }
    } catch {
      // Fall through to bundled local public/ asset if GitHub lookup fails or is absent
    }
  }

  // 2. Fallback to bundled static file in public/
  const diskPath = path.join(process.cwd(), "public", ...segments);
  try {
    const buffer = await fs.readFile(diskPath);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }
}
