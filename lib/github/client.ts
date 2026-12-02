import type { GitHubConfigStatus } from "@/types";

export type GitHubErrorCode =
  | "NOT_CONFIGURED"
  | "AUTH_ERROR"
  | "PERMISSION_DENIED"
  | "RATE_LIMIT"
  | "NOT_FOUND"
  | "SHA_CONFLICT"
  | "INVALID_JSON"
  | "NETWORK_ERROR"
  | "API_ERROR";

export class GitHubApiError extends Error {
  readonly status: number;
  readonly code: GitHubErrorCode;

  constructor(message: string, status = 500, code: GitHubErrorCode = "API_ERROR") {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
    this.code = code;
  }
}

interface GitHubEnvConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
}

export function getGitHubConfigStatus(): GitHubConfigStatus {
  const token = process.env.GITHUB_TOKEN?.trim() || "";
  const owner = process.env.GITHUB_OWNER?.trim() || "";
  const repo = process.env.GITHUB_REPO?.trim() || "";
  const branch = process.env.GITHUB_BRANCH?.trim() || "main";

  const missingVars: string[] = [];
  if (!token) missingVars.push("GITHUB_TOKEN");
  if (!owner) missingVars.push("GITHUB_OWNER");
  if (!repo) missingVars.push("GITHUB_REPO");

  return {
    configured: missingVars.length === 0,
    owner: owner || null,
    repo: repo || null,
    branch,
    missingVars,
  };
}

export function assertGitHubConfig(): GitHubEnvConfig {
  const status = getGitHubConfigStatus();
  if (!status.configured || !status.owner || !status.repo) {
    throw new GitHubApiError(
      `GitHub storage is not configured. Missing environment variable(s): ${status.missingVars.join(", ")}.`,
      503,
      "NOT_CONFIGURED"
    );
  }

  return {
    token: process.env.GITHUB_TOKEN!.trim(),
    owner: status.owner,
    repo: status.repo,
    branch: status.branch,
  };
}

function encodeRepoPath(filePath: string): string {
  return filePath
    .replace(/^\/+/, "")
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
}

function buildUrl(config: GitHubEnvConfig, filePath: string, withRef = false): string {
  const encodedPath = encodeRepoPath(filePath);
  const base = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${encodedPath}`;
  return withRef ? `${base}?ref=${encodeURIComponent(config.branch)}` : base;
}

function buildHeaders(token: string, accept = "application/vnd.github+json"): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Punjabis-Kitchen-Cafe-Digital-Menu",
  };
}

async function parseErrorResponse(res: Response): Promise<GitHubApiError> {
  let detail = "";
  try {
    const json = (await res.json()) as { message?: string };
    detail = json?.message ?? "";
  } catch {
    detail = "";
  }

  const lower = detail.toLowerCase();

  if (res.status === 401) {
    return new GitHubApiError(
      "GitHub authentication failed. Please check GITHUB_TOKEN.",
      401,
      "AUTH_ERROR"
    );
  }

  if (res.status === 403) {
    if (res.headers.get("x-ratelimit-remaining") === "0" || lower.includes("rate limit")) {
      return new GitHubApiError(
        "GitHub API rate limit reached. Please try again in a few moments.",
        429,
        "RATE_LIMIT"
      );
    }
    return new GitHubApiError(
      "GitHub token does not have sufficient permissions for this repository.",
      403,
      "PERMISSION_DENIED"
    );
  }

  if (res.status === 404) {
    return new GitHubApiError(
      "GitHub repository, branch, or file was not found.",
      404,
      "NOT_FOUND"
    );
  }

  if (res.status === 409 || (res.status === 422 && lower.includes("sha"))) {
    return new GitHubApiError(
      "A concurrent change occurred on GitHub (SHA conflict). Retrying or refresh required.",
      409,
      "SHA_CONFLICT"
    );
  }

  return new GitHubApiError(
    detail ? `GitHub API error: ${detail}` : `GitHub API returned status ${res.status}.`,
    res.status,
    "API_ERROR"
  );
}

async function safeFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, {
      ...init,
      cache: "no-store",
    });
  } catch {
    throw new GitHubApiError(
      "Network error while communicating with GitHub API.",
      502,
      "NETWORK_ERROR"
    );
  }
}

export interface GitHubFileResult {
  path: string;
  sha: string;
  content: string;
  size: number;
}

/**
 * Fetches a UTF-8 text/JSON file and its current GitHub blob SHA.
 * Returns null if the file does not exist in the repository yet (404).
 */
export async function getFile(filePath: string): Promise<GitHubFileResult | null> {
  const config = assertGitHubConfig();
  const url = buildUrl(config, filePath, true);
  const res = await safeFetch(url, {
    method: "GET",
    headers: buildHeaders(config.token),
  });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const data = (await res.json()) as {
    path: string;
    sha: string;
    content?: string;
    encoding?: string;
    size: number;
    type?: string;
  };

  if (data.type && data.type !== "file") {
    throw new GitHubApiError(`Path "${filePath}" is not a file.`, 400, "API_ERROR");
  }

  // Handle files > 1 MB where Contents API omits inline base64 content
  if (!data.content && data.sha) {
    const raw = await getRawFile(filePath);
    if (!raw) return null;
    return {
      path: data.path,
      sha: data.sha,
      content: raw.buffer.toString("utf8"),
      size: data.size,
    };
  }

  const cleanBase64 = (data.content || "").replace(/\n/g, "");
  const decoded = Buffer.from(cleanBase64, "base64").toString("utf8");

  return {
    path: data.path,
    sha: data.sha,
    content: decoded,
    size: data.size,
  };
}

/**
 * Fetches raw binary bytes for an image or asset stored in GitHub.
 */
export async function getRawFile(
  filePath: string
): Promise<{ buffer: Buffer; contentType?: string } | null> {
  const config = assertGitHubConfig();
  const url = buildUrl(config, filePath, true);
  const res = await safeFetch(url, {
    method: "GET",
    headers: buildHeaders(config.token, "application/vnd.github.raw+json"),
  });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const arrayBuffer = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType: res.headers.get("content-type") ?? undefined,
  };
}

/**
 * Creates a new file in the GitHub repository.
 */
export async function createFile(
  filePath: string,
  content: string,
  message: string,
  options?: { isBase64?: boolean }
): Promise<{ sha: string; path: string }> {
  const config = assertGitHubConfig();
  const url = buildUrl(config, filePath, false);
  const encoded = options?.isBase64
    ? content
    : Buffer.from(content, "utf8").toString("base64");

  const res = await safeFetch(url, {
    method: "PUT",
    headers: {
      ...buildHeaders(config.token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      content: encoded,
      branch: config.branch,
    }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const payload = (await res.json()) as {
    content: { sha: string; path: string };
  };
  return {
    sha: payload.content.sha,
    path: payload.content.path,
  };
}

/**
 * Updates an existing file in the GitHub repository using its required SHA.
 */
export async function updateFile(
  filePath: string,
  content: string,
  sha: string,
  message: string,
  options?: { isBase64?: boolean }
): Promise<{ sha: string; path: string }> {
  const config = assertGitHubConfig();
  const url = buildUrl(config, filePath, false);
  const encoded = options?.isBase64
    ? content
    : Buffer.from(content, "utf8").toString("base64");

  const res = await safeFetch(url, {
    method: "PUT",
    headers: {
      ...buildHeaders(config.token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      content: encoded,
      sha,
      branch: config.branch,
    }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const payload = (await res.json()) as {
    content: { sha: string; path: string };
  };
  return {
    sha: payload.content.sha,
    path: payload.content.path,
  };
}

/**
 * Deletes a file from the GitHub repository using its SHA.
 */
export async function deleteFile(
  filePath: string,
  sha: string,
  message: string
): Promise<void> {
  const config = assertGitHubConfig();
  const url = buildUrl(config, filePath, false);

  const res = await safeFetch(url, {
    method: "DELETE",
    headers: {
      ...buildHeaders(config.token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      sha,
      branch: config.branch,
    }),
  });

  if (res.status === 404) {
    return;
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}

/**
 * Uploads (creates or overwrites) a Base64-encoded image inside the GitHub repository.
 */
export async function uploadImage(
  filePath: string,
  base64Content: string,
  message: string
): Promise<{ sha: string; path: string }> {
  const existing = await getFile(filePath);
  if (existing) {
    return updateFile(filePath, base64Content, existing.sha, message, {
      isBase64: true,
    });
  }
  return createFile(filePath, base64Content, message, { isBase64: true });
}
