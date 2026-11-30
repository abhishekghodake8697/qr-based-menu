"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, Eye, EyeOff, Lock, LogIn, ShieldCheck } from "lucide-react";
import { TathastuBrandMark } from "@/components/ui/TathastuBrandMark";

export default function AdminLoginPage() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        ok?: boolean;
      };

      if (!res.ok) {
        setError(data.error || "Sign in failed. Please try again.");
        setSubmitting(false);
        return;
      }

      const target =
        nextPath &&
        nextPath.startsWith("/admin") &&
        nextPath !== "/admin/login"
          ? nextPath
          : "/admin";
      window.location.assign(target);
    } catch {
      setError("Network error while signing in. Please check your connection.");
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#EFE8D8] via-background to-background px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border)] bg-card shadow-elevated"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-primary via-tertiary to-primary" />

        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <TathastuBrandMark
              logo="/restaurant/logo.png"
              name="Tathastu - Pure Veg"
              size="md"
            />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold tracking-wider text-primary uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-tertiary" />
              Restaurant Owner Portal
            </span>
            <h1 className="mt-3 font-serif text-2xl font-bold text-primary sm:text-3xl">
              Tathastu - Pure Veg
            </h1>
            <p className="mt-1 text-sm text-muted">
              Sign in to manage dishes, categories, photos, and table QR codes.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-[var(--danger)]/25 bg-[#FDF3F2] p-3.5 text-xs leading-relaxed text-[#8E2A2A]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-semibold tracking-wide text-foreground uppercase"
              >
                Username
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/50 px-3.5 text-sm text-foreground placeholder:text-muted/60 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold tracking-wide text-foreground uppercase"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-background/50 pr-11 pl-3.5 text-sm text-foreground placeholder:text-muted/60 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-secondary hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Sign In to Admin</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-[var(--border)] pt-4 text-xs text-muted">
            <Lock className="h-3.5 w-3.5 text-primary/70" />
            <span>Authenticated via secure server environment credentials</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
