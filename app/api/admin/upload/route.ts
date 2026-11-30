import path from "path";
import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, requireAdminSession } from "@/lib/api/admin-guard";
import { assertGitHubConfig, uploadImage } from "@/lib/github/client";
import {
  deleteUnusedMediaFile,
  getMenuDirect,
  getRestaurantDirect,
} from "@/lib/github/data";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
  detectImageSignature,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGE_SIZE_LABEL,
  slugify,
} from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    assertGitHubConfig();

    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");
    const labelRaw = formData.get("itemName");
    const previousImageRaw = formData.get("previousImage");

    const folder = folderRaw === "restaurant" ? "restaurant" : "food";
    const itemName = typeof labelRaw === "string" ? labelRaw : "";
    const previousImage =
      typeof previousImageRaw === "string" ? previousImageRaw.trim() : "";

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Please choose a valid .jpg, .jpeg, or .png image file." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: `Image is too large (${(file.size / (1024 * 1024)).toFixed(2)} MB). Maximum allowed size is ${MAX_IMAGE_SIZE_LABEL}.`,
        },
        { status: 400 }
      );
    }

    const originalExt = path.extname(file.name).toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(originalExt)) {
      return NextResponse.json(
        { error: "Unsupported file format. Only .jpg, .jpeg, and .png are allowed." },
        { status: 400 }
      );
    }

    if (file.type && !ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
      return NextResponse.json(
        { error: "Invalid image MIME type. Only JPEG and PNG images are allowed." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const detected = detectImageSignature(bytes);

    if (!detected) {
      return NextResponse.json(
        {
          error:
            "File contents do not match a valid JPEG or PNG image. Please upload a real photo.",
        },
        { status: 400 }
      );
    }

    const finalExt = detected === "png" ? "png" : originalExt === ".jpeg" ? "jpeg" : "jpg";
    const baseNameSource =
      slugify(itemName) ||
      slugify(path.basename(file.name, originalExt)) ||
      (folder === "restaurant" ? "logo" : "dish");
    const filename = `${baseNameSource}-${Date.now().toString(36)}.${finalExt}`;

    const publicPath = `/${folder}/${filename}`;
    const repoPath = `public/${folder}/${filename}`;
    const base64Content = Buffer.from(arrayBuffer).toString("base64");

    const result = await uploadImage(
      repoPath,
      base64Content,
      `chore(media): upload ${filename}`
    );

    // Clean up old replaced image if safe and not referenced by other items/restaurant
    if (previousImage && previousImage !== publicPath) {
      const [menuRes, restRes] = await Promise.all([
        getMenuDirect().catch(() => ({ items: [] })),
        getRestaurantDirect().catch(() => ({ restaurant: { logo: "" } })),
      ]);

      const referencedInMenu = menuRes.items.some(
        (item) => item.image === previousImage
      );
      const referencedAsLogo =
        folder === "food" && restRes.restaurant.logo === previousImage;

      if (!referencedInMenu && !referencedAsLogo) {
        await deleteUnusedMediaFile(
          previousImage,
          `chore(media): clean up replaced image ${path.basename(previousImage)}`
        );
      }
    }

    return NextResponse.json(
      {
        ok: true,
        path: publicPath,
        repoPath: result.path,
        sha: result.sha,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "Failed to upload image to GitHub.");
  }
}
