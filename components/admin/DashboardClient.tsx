"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FolderKanban,
  Plus,
  QrCode,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import type { Category, MenuItem, RestaurantInfo } from "@/types";
import { MenuImage } from "@/components/ui/MenuImage";
import { useToast } from "@/components/ui/ToastProvider";

interface DashboardClientProps {
  initialItems: MenuItem[];
  categories: Category[];
  restaurant: RestaurantInfo;
}

export function DashboardClient({
  initialItems,
  categories,
  restaurant,
}: DashboardClientProps) {
  const { toast } = useToast();
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const totalItems = items.length;
  const availableItems = items.filter((i) => i.isAvailable).length;
  const outOfStockItems = items.filter((i) => !i.isAvailable);
  const bestsellersCount = items.filter((i) => i.isBestseller).length;
  const totalCategories = categories.length;

  const recentlyAdded = [...items]
    .sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    })
    .slice(0, 5);

  const recentUpdates = [...items]
    .sort((a, b) => {
      const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return tb - ta;
    })
    .slice(0, 5);

  const handleMarkAvailable = async (item: MenuItem) => {
    setUpdatingId(item.id);
    try {
      const res = await fetch("/api/admin/menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isAvailable: true }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        items?: MenuItem[];
      };

      if (!res.ok) {
        toast({
          title: "Could not update availability",
          description: data.error || "Please try again.",
          variant: "error",
        });
        return;
      }

      if (data.items) setItems(data.items);
      toast({
        title: `${item.name} is now Available`,
        description: "Live customer menu updated.",
        variant: "success",
      });
    } catch {
      toast({
        title: "Network error",
        description: "Unable to reach server.",
        variant: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const statCards = [
    {
      label: "Total Menu Items",
      value: totalItems,
      icon: UtensilsCrossed,
      accent: "bg-primary/10 text-primary",
    },
    {
      label: "Available Items",
      value: availableItems,
      icon: CheckCircle2,
      accent: "bg-[#E8F3EC] text-[var(--veg)]",
    },
    {
      label: "Out of Stock Items",
      value: outOfStockItems.length,
      icon: AlertCircle,
      accent: "bg-[#FDF3F2] text-[var(--danger)]",
    },
    {
      label: "Bestsellers",
      value: bestsellersCount,
      icon: Award,
      accent: "bg-[#FDF5E6] text-tertiary",
    },
    {
      label: "Total Categories",
      value: totalCategories,
      icon: FolderKanban,
      accent: "bg-secondary text-primary",
    },
  ];

  const formatShortDate = (iso?: string) => {
    if (!iso) return "Seeded";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Recently";
    return d.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary sm:text-3xl">
            Kitchen Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            Overview for {restaurant.name} — synced directly with GitHub storage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/menu?new=1"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/95"
          >
            <Plus className="h-4 w-4" />
            <span>Add Dish</span>
          </Link>
          <Link
            href="/admin/qr"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary"
          >
            <QrCode className="h-4 w-4 text-primary" />
            <span>Table QR</span>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
              className="rounded-2xl border border-[var(--border)] bg-card p-4 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {card.value}
              </p>
              <p className="mt-0.5 text-xs font-medium text-muted">
                {card.label}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Detail Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Out of Stock Panel */}
        <section className="rounded-2xl border border-[var(--border)] bg-card p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-primary">
              Out of Stock Items
            </h2>
            <span className="rounded-full bg-[#FDF3F2] px-2.5 py-0.5 text-xs font-semibold text-[var(--danger)]">
              {outOfStockItems.length}
            </span>
          </div>

          {outOfStockItems.length === 0 ? (
            <div className="mt-6 rounded-2xl bg-[#F4FAF6] p-5 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-[var(--veg)]" />
              <p className="mt-2 text-sm font-semibold text-primary">
                All dishes are in stock!
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Every item on your menu is currently available.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border)]/70">
              {outOfStockItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-secondary">
                      <MenuImage src={item.image} alt={item.name} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted">
                        {categoryMap.get(item.categoryId) || item.categoryId} • ₹
                        {item.price}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => handleMarkAvailable(item)}
                    className="shrink-0 rounded-lg bg-[#E8F3EC] px-2.5 py-1.5 text-xs font-semibold text-[var(--veg)] transition hover:bg-[#D6ECDE] disabled:opacity-50"
                  >
                    {updatingId === item.id ? "Saving..." : "Restock"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recently Added Items */}
        <section className="rounded-2xl border border-[var(--border)] bg-card p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-primary">
              Recently Added Items
            </h2>
            <Link
              href="/admin/menu"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentlyAdded.length === 0 ? (
            <p className="mt-6 text-sm text-muted">No dishes added yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border)]/70">
              {recentlyAdded.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-secondary">
                      <MenuImage src={item.image} alt={item.name} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted">
                        {categoryMap.get(item.categoryId) || item.categoryId} • ₹
                        {item.price}
                      </p>
                    </div>
                  </div>
                  {item.isBestseller && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FDF5E6] px-2 py-0.5 text-[11px] font-semibold text-tertiary">
                      <Sparkles className="h-3 w-3" />
                      Top
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Updates */}
        <section className="rounded-2xl border border-[var(--border)] bg-card p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-primary">
              Recent Updates
            </h2>
            <Clock className="h-4 w-4 text-muted" />
          </div>

          {recentUpdates.length === 0 ? (
            <p className="mt-6 text-sm text-muted">No recent edits logged.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border)]/70">
              {recentUpdates.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.name}
                    </p>
                    <p className="text-xs text-muted">
                      {item.isAvailable ? "Available" : "Out of Stock"} • ₹
                      {item.price}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-secondary px-2 py-1 text-[11px] font-medium text-primary">
                    {formatShortDate(item.updatedAt || item.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
