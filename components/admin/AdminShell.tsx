"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  QrCode,
  Settings,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { GitHubConfigStatus, RestaurantInfo } from "@/types";
import { BrandMark } from "@/components/ui/BrandMark";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/menu", label: "Menu Items", icon: UtensilsCrossed },
  { href: "/admin/categories", label: "Categories", icon: FolderKanban },
  { href: "/admin/restaurant", label: "Restaurant Settings", icon: Store },
  { href: "/admin/theme", label: "Theme & Colors", icon: Palette },
  { href: "/admin/qr", label: "QR Code", icon: QrCode },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

interface AdminShellProps {
  username: string;
  restaurant: RestaurantInfo;
  githubStatus: GitHubConfigStatus;
  warning?: string;
  children: React.ReactNode;
}

export function AdminShell({
  username,
  restaurant,
  githubStatus,
  warning,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      window.location.assign("/admin/login");
    } catch {
      setLoggingOut(false);
    }
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Admin Navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-primary-foreground/15 text-primary-foreground shadow-sm ring-1 ring-primary-foreground/15"
                : "text-primary-foreground/75 hover:bg-primary-foreground/10 hover:text-primary-foreground"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${
                active
                  ? "text-tertiary"
                  : "text-primary-foreground/65 group-hover:text-primary-foreground"
              }`}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:bg-primary lg:text-primary-foreground">
        <div className="flex items-center gap-3 border-b border-primary-foreground/10 px-5 py-5">
          <BrandMark
            logo={restaurant.logo}
            name={restaurant.name}
            size="sm"
            className="border-primary-foreground/20 bg-white"
          />
          <div className="min-w-0">
            <p className="truncate font-serif text-base font-bold text-primary-foreground">
              {restaurant.name}
            </p>
            <p className="text-[11px] font-medium text-primary-foreground/70">
              Admin Console
            </p>
          </div>
        </div>

        {renderNavLinks()}

        <div className="space-y-2 border-t border-primary-foreground/10 p-4">
          <Link
            href="/menu"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-between rounded-xl bg-primary-foreground/10 px-3.5 py-2.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary-foreground/15"
          >
            <span>View Live Customer Menu</span>
            <ExternalLink className="h-3.5 w-3.5 text-tertiary" />
          </Link>

          <div className="flex items-center justify-between px-1 pt-1 text-xs text-primary-foreground/75">
            <span className="truncate">Signed in: {username}</span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-primary-foreground/85 transition hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border)] bg-primary px-4 py-3 text-primary-foreground lg:hidden">
        <div className="flex items-center gap-2.5">
          <BrandMark
            logo={restaurant.logo}
            name={restaurant.name}
            size="sm"
            className="h-9 w-9 border-primary-foreground/20 bg-white"
          />
          <div className="min-w-0">
            <p className="truncate font-serif text-base font-bold leading-tight">
              {restaurant.name}
            </p>
            <p className="text-[11px] text-primary-foreground/75">Admin Panel</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/menu"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1 rounded-full bg-primary-foreground/15 px-3 text-xs font-semibold text-primary-foreground"
          >
            <span>Menu</span>
            <ExternalLink className="h-3 w-3 text-tertiary" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open admin navigation"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-foreground/15 text-primary-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Out Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            className="no-print fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden"
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-72 flex-col bg-primary text-primary-foreground shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-primary-foreground/10 px-5 py-4">
                <span className="font-serif text-lg font-bold text-primary-foreground">
                  Admin Menu
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close admin navigation"
                  className="rounded-lg p-1.5 text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {renderNavLinks(() => setMobileOpen(false))}

              <div className="border-t border-primary-foreground/10 p-4 space-y-2.5">
                <p className="text-xs text-primary-foreground/75">
                  Signed in as{" "}
                  <strong className="text-primary-foreground">{username}</strong>
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-foreground/15 px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-foreground/20"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {(!githubStatus.configured || warning) && (
          <div className="no-print border-b border-tertiary/30 bg-[#FDF7E8] px-4 py-2.5 text-xs text-[#6B4812] sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-tertiary" />
                <span>
                  {warning ||
                    "GitHub storage requires configuration before saving changes."}
                </span>
              </div>
              <Link
                href="/admin/settings"
                className="shrink-0 font-semibold text-primary underline underline-offset-2"
              >
                Check Settings
              </Link>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
