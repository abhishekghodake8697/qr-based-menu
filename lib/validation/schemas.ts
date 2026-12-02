import type { Category, MenuItem, RestaurantInfo, ThemeConfig } from "@/types";
import { normalizeHexColor } from "@/lib/theme";

export const MAX_IMAGE_SIZE_BYTES = 3.5 * 1024 * 1024; // 3.5 MB (safe inside Vercel 4.5 MB body limit)
export const MAX_IMAGE_SIZE_LABEL = "3.5 MB";

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

export const ALLOWED_IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png"]);

export interface ValidationResult<T> {
  ok: true;
  data: T;
}

export interface ValidationFailure {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string>;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateMenuItemInput(
  raw: unknown,
  validCategoryIds?: Set<string>
): ValidationResult<Omit<MenuItem, "id" | "createdAt" | "updatedAt">> | ValidationFailure {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid menu item payload." };
  }

  const body = raw as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    fieldErrors.name = "Food name is required.";
  } else if (name.length > 100) {
    fieldErrors.name = "Food name must be 100 characters or fewer.";
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (description.length > 350) {
    fieldErrors.description = "Description must be 350 characters or fewer.";
  }

  const parsedPrice =
    typeof body.price === "number"
      ? body.price
      : typeof body.price === "string" && body.price.trim() !== ""
        ? Number(body.price)
        : NaN;

  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    fieldErrors.price = "Please enter a valid positive price.";
  } else if (parsedPrice > 100000) {
    fieldErrors.price = "Price seems unusually high (max ₹1,00,000).";
  }

  const categoryId =
    typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  if (!categoryId) {
    fieldErrors.categoryId = "Please select a category.";
  } else if (validCategoryIds && !validCategoryIds.has(categoryId)) {
    fieldErrors.categoryId = "Selected category does not exist.";
  }

  const image = typeof body.image === "string" ? body.image.trim() : "";
  if (
    image &&
    !image.startsWith("/food/") &&
    !image.startsWith("/restaurant/") &&
    !image.startsWith("https://") &&
    !image.startsWith("http://")
  ) {
    fieldErrors.image = "Image path must be a valid uploaded path or URL.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMessage = Object.values(fieldErrors)[0];
    return { ok: false, error: firstMessage, fieldErrors };
  }

  return {
    ok: true,
    data: {
      name,
      description,
      price: Math.round(parsedPrice * 100) / 100,
      categoryId,
      type: "veg",
      isBestseller: Boolean(body.isBestseller),
      isAvailable: body.isAvailable === undefined ? true : Boolean(body.isAvailable),
      isEnabled: body.isEnabled === undefined ? true : Boolean(body.isEnabled),
      image,
    },
  };
}

export function validateCategoryInput(
  raw: unknown
): ValidationResult<{ name: string; id?: string }> | ValidationFailure {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid category payload." };
  }
  const body = raw as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!name) {
    return { ok: false, error: "Category name is required." };
  }
  if (name.length > 60) {
    return { ok: false, error: "Category name must be 60 characters or fewer." };
  }

  const slug = slugify(name);
  if (!slug) {
    return {
      ok: false,
      error: "Category name must contain at least one letter or number.",
    };
  }

  return {
    ok: true,
    data: {
      name,
      id: typeof body.id === "string" ? body.id.trim() : undefined,
    },
  };
}

function isValidOptionalUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateRestaurantInput(
  raw: unknown
): ValidationResult<RestaurantInfo> | ValidationFailure {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid restaurant settings payload." };
  }
  const body = raw as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  const str = (key: string) =>
    typeof body[key] === "string" ? (body[key] as string).trim() : "";

  const name = str("name");
  if (!name) {
    fieldErrors.name = "Restaurant name is required.";
  } else if (name.length > 100) {
    fieldErrors.name = "Restaurant name must be 100 characters or fewer.";
  }

  const description = str("description");
  if (description.length > 400) {
    fieldErrors.description = "Description must be 400 characters or fewer.";
  }

  const logo = str("logo");
  const address = str("address");
  const phone = str("phone");
  const whatsapp = str("whatsapp");
  const openingTime = str("openingTime");
  const closingTime = str("closingTime");
  const googleMapsUrl = str("googleMapsUrl");
  const instagramUrl = str("instagramUrl");

  if (!isValidOptionalUrl(googleMapsUrl)) {
    fieldErrors.googleMapsUrl =
      "Google Maps URL must start with http:// or https://";
  }

  if (!isValidOptionalUrl(instagramUrl)) {
    fieldErrors.instagramUrl =
      "Instagram URL must start with http:// or https://";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      name,
      description,
      logo,
      address,
      phone,
      whatsapp,
      openingTime,
      closingTime,
      googleMapsUrl,
      instagramUrl,
    },
  };
}

export function validateThemeInput(
  raw: unknown
): ValidationResult<ThemeConfig> | ValidationFailure {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid theme configuration payload." };
  }

  const body = raw as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  const primaryColor = normalizeHexColor(body.primaryColor);
  const secondaryColor = normalizeHexColor(body.secondaryColor);
  const accentColor = normalizeHexColor(body.accentColor);
  const backgroundColor = normalizeHexColor(body.backgroundColor);

  if (!primaryColor) {
    fieldErrors.primaryColor = "Primary color must be a valid 6-digit hex code (e.g. #4A1E19).";
  }
  if (!secondaryColor) {
    fieldErrors.secondaryColor = "Secondary color must be a valid 6-digit hex code (e.g. #F5EBDD).";
  }
  if (!accentColor) {
    fieldErrors.accentColor = "Accent color must be a valid 6-digit hex code (e.g. #D9822B).";
  }
  if (!backgroundColor) {
    fieldErrors.backgroundColor = "Background color must be a valid 6-digit hex code (e.g. #FCF8F2).";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      primaryColor: primaryColor!,
      secondaryColor: secondaryColor!,
      accentColor: accentColor!,
      backgroundColor: backgroundColor!,
    },
  };
}

/**
 * Inspects file magic bytes to ensure uploaded buffers truly match JPEG or PNG.
 */
export function detectImageSignature(
  buffer: Uint8Array
): "jpeg" | "png" | null {
  if (buffer.length < 8) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }

  return null;
}

export function normalizeCategories(categories: Category[]): Category[] {
  return [...categories]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((cat, index) => ({
      ...cat,
      sortOrder: index + 1,
    }));
}
