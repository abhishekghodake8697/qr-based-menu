/**
 * Resolves stored image paths (e.g. "/food/paneer-tikka.jpg") to our dynamic media
 * delivery route so newly uploaded images in GitHub render immediately on Vercel
 * without waiting for a static rebuild and work with private repositories.
 */
export function resolveMediaSrc(path: string | null | undefined): string {
  if (!path) return "";
  const trimmed = path.trim();
  if (!trimmed) return "";

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/api/media/")
  ) {
    return trimmed;
  }

  if (trimmed.startsWith("/food/") || trimmed.startsWith("/restaurant/")) {
    return `/api/media${trimmed}`;
  }

  return trimmed;
}

/**
 * Checks whether an image path points to a repository-managed upload directory.
 */
export function isManagedMediaPath(path: string | null | undefined): boolean {
  if (!path) return false;
  return path.startsWith("/food/") || path.startsWith("/restaurant/");
}

/**
 * Maps public path ("/food/paneer-tikka.jpg") to repository path ("public/food/paneer-tikka.jpg").
 */
export function publicPathToRepoPath(publicPath: string): string | null {
  const normalized = publicPath.replace(/^\/+/, "");
  if (
    normalized.startsWith("food/") ||
    normalized.startsWith("restaurant/")
  ) {
    return `public/${normalized}`;
  }
  return null;
}
