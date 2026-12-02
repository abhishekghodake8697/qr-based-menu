"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Palette,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { GitHubConfigStatus } from "@/types";
import { useToast } from "@/components/ui/ToastProvider";

interface SettingsState {
  status: GitHubConfigStatus;
  connectionOk: boolean;
  files: {
    menu: boolean;
    categories: boolean;
    restaurant: boolean;
  };
  error?: string;
}

interface SettingsClientProps {
  initialStatus: GitHubConfigStatus;
  adminUsername: string;
}

export function SettingsClient({
  initialStatus,
  adminUsername,
}: SettingsClientProps) {
  const { toast } = useToast();
  const [state, setState] = useState<SettingsState>({
    status: initialStatus,
    connectionOk: false,
    files: { menu: false, categories: false, restaurant: false },
  });
  const [checking, setChecking] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const loadDiagnostics = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/admin/settings");
      const data = (await res.json().catch(() => ({}))) as SettingsState;
      if (res.ok && data.status) {
        setState(data);
      } else {
        setState((prev) => ({
          ...prev,
          connectionOk: false,
          error: data.error || "Unable to verify GitHub connection.",
        }));
      }
    } catch {
      setState((prev) => ({
        ...prev,
        connectionOk: false,
        error: "Network error while checking GitHub repository.",
      }));
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    loadDiagnostics();
  }, []);

  const runAction = async (action: "initialize" | "revalidate") => {
    setBusyAction(action);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        toast({
          title: "Action failed",
          description: data.error || "Please try again.",
          variant: "error",
        });
        return;
      }
      toast({
        title: data.message || "Done",
        variant: "success",
      });
      if (action === "initialize") {
        await loadDiagnostics();
      }
    } catch {
      toast({
        title: "Network error",
        description: "Could not reach server.",
        variant: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const missingFiles =
    !state.files.menu || !state.files.categories || !state.files.restaurant;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary sm:text-3xl">
            System Settings
          </h1>
          <p className="mt-1 text-sm text-muted">
            GitHub data storage diagnostics, cache refresh, and admin security
            status.
          </p>
        </div>

        <Link
          href="/admin/theme"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-card px-4 text-xs font-semibold text-primary shadow-soft transition hover:bg-secondary"
        >
          <Palette className="h-4 w-4 text-tertiary" />
          <span>Theme &amp; Color Picker</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* GitHub Connection Card */}
        <section className="rounded-3xl border border-[var(--border)] bg-card p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                <Database className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  GitHub Storage Status
                </h2>
                <p className="text-xs text-muted">
                  Server-only REST API integration
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadDiagnostics}
              disabled={checking}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-white px-3 text-xs font-semibold text-foreground hover:bg-secondary"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`}
              />
              <span>Recheck</span>
            </button>
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-background/60 px-3.5 py-2.5">
              <span className="text-muted">Repository</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {state.status.owner && state.status.repo
                  ? `${state.status.owner}/${state.status.repo}`
                  : "Not configured"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-background/60 px-3.5 py-2.5">
              <span className="text-muted">Branch</span>
              <span className="font-mono text-xs font-semibold text-foreground">
                {state.status.branch}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-background/60 px-3.5 py-2.5">
              <span className="text-muted">API Connection</span>
              {checking ? (
                <span className="text-xs text-muted">Checking...</span>
              ) : state.connectionOk ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--veg)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--danger)]">
                  <AlertCircle className="h-4 w-4" />
                  Action Required
                </span>
              )}
            </div>
          </div>

          {state.error && (
            <div className="mt-4 rounded-2xl border border-[var(--danger)]/25 bg-[#FDF3F2] p-3.5 text-xs text-[#8E2A2A]">
              {state.error}
            </div>
          )}

          {/* JSON file checklist */}
          {state.connectionOk && (
            <div className="mt-5 space-y-2 border-t border-[var(--border)] pt-4">
              <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                Repository JSON Files
              </p>
              {[
                { label: "data/menu.json", ok: state.files.menu },
                { label: "data/categories.json", ok: state.files.categories },
                { label: "data/restaurant.json", ok: state.files.restaurant },
              ].map((file) => (
                <div
                  key={file.label}
                  className="flex items-center justify-between text-xs"
                >
                  <code>{file.label}</code>
                  <span
                    className={`font-semibold ${
                      file.ok ? "text-[var(--veg)]" : "text-tertiary"
                    }`}
                  >
                    {file.ok ? "Present" : "Not created yet"}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2.5">
            {state.connectionOk && missingFiles && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => runAction("initialize")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-white transition hover:bg-primary/95 disabled:opacity-50"
              >
                <span>
                  {busyAction === "initialize"
                    ? "Initializing..."
                    : "Initialize Missing GitHub Data Files"}
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runAction("revalidate")}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-white px-4 text-xs font-semibold text-foreground transition hover:bg-secondary disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5 text-primary" />
              <span>
                {busyAction === "revalidate"
                  ? "Refreshing..."
                  : "Refresh Live Customer Menu"}
              </span>
            </button>
          </div>
        </section>

        {/* Security Card */}
        <section className="rounded-3xl border border-[var(--border)] bg-card p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif text-lg font-bold text-foreground">
                Admin Security
              </h2>
              <p className="text-xs text-muted">
                Environment-backed session protection
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-background/60 px-3.5 py-2.5">
              <span className="text-muted">Active Admin User</span>
              <span className="font-semibold text-foreground">
                {adminUsername}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-background/60 px-3.5 py-2.5">
              <span className="text-muted">GitHub Token Scope</span>
              <span className="font-semibold text-[var(--veg)]">
                Server-Side Only
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-background/60 px-3.5 py-2.5">
              <span className="text-muted">Credential Storage</span>
              <span className="font-semibold text-foreground">
                Env Vars (Not in GitHub JSON)
              </span>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted">
            To rotate admin credentials or update the GitHub token, update{" "}
            <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD</code>, or{" "}
            <code>GITHUB_TOKEN</code> in your Vercel project settings or local{" "}
            <code>.env.local</code> file.
          </p>
        </section>
      </div>
    </div>
  );
}
