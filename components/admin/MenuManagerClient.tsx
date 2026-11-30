"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import type { Category, MenuItem } from "@/types";
import { MenuImage } from "@/components/ui/MenuImage";
import { VegIndicator } from "@/components/ui/VegIndicator";
import { useToast } from "@/components/ui/ToastProvider";
import { MenuItemModal } from "./MenuItemModal";

interface MenuManagerClientProps {
  initialItems: MenuItem[];
  categories: Category[];
}

export function MenuManagerClient({
  initialItems,
  categories,
}: MenuManagerClientProps) {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingItem(null);
      setModalOpen(true);
    }
  }, [searchParams]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== "all" && item.categoryId !== categoryFilter) {
        return false;
      }
      if (statusFilter === "available" && !item.isAvailable) return false;
      if (statusFilter === "out" && item.isAvailable) return false;
      if (statusFilter === "bestseller" && !item.isBestseller) return false;
      if (statusFilter === "hidden" && item.isEnabled !== false) return false;
      if (q) {
        return `${item.name} ${item.description}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [items, search, categoryFilter, statusFilter]);

  const handleQuickPatch = async (
    item: MenuItem,
    patch: Partial<Pick<MenuItem, "isAvailable" | "isBestseller" | "isEnabled">>,
    successTitle: string
  ) => {
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, ...patch }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        items?: MenuItem[];
      };

      if (!res.ok || !data.items) {
        toast({
          title: "Update failed",
          description: data.error || "Could not update item.",
          variant: "error",
        });
        return;
      }

      setItems(data.items);
      toast({ title: successTitle, variant: "success" });
    } catch {
      toast({
        title: "Network error",
        description: "Unable to communicate with server.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    setDeletingBusy(true);
    try {
      const res = await fetch(
        `/api/admin/menu?id=${encodeURIComponent(deletingItem.id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        items?: MenuItem[];
      };
      if (!res.ok || !data.items) {
        toast({
          title: "Delete failed",
          description: data.error || "Could not remove dish.",
          variant: "error",
        });
        return;
      }
      setItems(data.items);
      toast({
        title: `${deletingItem.name} removed`,
        description: "Menu JSON updated in GitHub.",
        variant: "success",
      });
      setDeletingItem(null);
    } catch {
      toast({
        title: "Network error",
        description: "Failed to delete dish.",
        variant: "error",
      });
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary sm:text-3xl">
            Menu Items
          </h1>
          <p className="mt-1 text-sm text-muted">
            Add dishes, upload photos, toggle stock status, or spotlight
            bestsellers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/95"
        >
          <Plus className="h-4 w-4" />
          <span>Add Food Item</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border)] bg-card p-3.5 shadow-soft sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dish name or description..."
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-background/50 pr-3 pl-10 text-sm focus:border-primary focus:bg-white focus:outline-none"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-background/50 px-3 text-sm focus:border-primary focus:bg-white focus:outline-none"
          >
            <option value="all">All Categories ({items.length})</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-background/50 px-3 text-sm focus:border-primary focus:bg-white focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available Only</option>
            <option value="out">Out of Stock</option>
            <option value="bestseller">Bestsellers</option>
            <option value="hidden">Hidden Dishes</option>
          </select>
        </div>
      </div>

      {/* Items List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-card p-10 text-center shadow-soft">
          <UtensilsCrossed className="mx-auto h-10 w-10 text-primary/40" />
          <h2 className="mt-3 font-serif text-xl font-bold text-foreground">
            No matching dishes found
          </h2>
          <p className="mt-1 text-sm text-muted">
            Adjust your filters or add a new vegetarian dish to your menu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const isBusy = busyId === item.id;
            const enabled = item.isEnabled !== false;

            return (
              <motion.div
                layout
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-card p-4 shadow-soft transition ${
                  !enabled ? "opacity-65" : ""
                }`}
              >
                <div className="flex gap-3.5">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-secondary sm:h-28 sm:w-28">
                    <MenuImage
                      src={item.image}
                      alt={item.name}
                      className={`object-cover ${
                        !item.isAvailable ? "grayscale-[45%]" : ""
                      }`}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <VegIndicator showLabel={false} size="sm" />
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">
                        {categoryMap.get(item.categoryId) || item.categoryId}
                      </span>
                      {!enabled && (
                        <span className="rounded-full bg-muted/15 px-2 py-0.5 text-[11px] font-semibold text-muted">
                          Hidden
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 truncate font-serif text-lg font-bold text-foreground">
                      {item.name}
                    </h3>

                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">
                      {item.description || "No description"}
                    </p>

                    <p className="mt-2 text-base font-bold text-primary">
                      ₹{item.price}
                    </p>
                  </div>
                </div>

                {/* Quick Mobile-Friendly Controls */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/70 pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleQuickPatch(
                          item,
                          { isAvailable: !item.isAvailable },
                          item.isAvailable
                            ? `${item.name} marked Out of Stock`
                            : `${item.name} marked Available`
                        )
                      }
                      className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition ${
                        item.isAvailable
                          ? "bg-[#E8F3EC] text-[var(--veg)] hover:bg-[#D6ECDE]"
                          : "bg-[#FDF3F2] text-[var(--danger)] hover:bg-[#F9E2E0]"
                      }`}
                    >
                      {item.isAvailable ? "Available" : "Out of Stock"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleQuickPatch(
                          item,
                          { isBestseller: !item.isBestseller },
                          item.isBestseller
                            ? `${item.name} removed from Bestsellers`
                            : `${item.name} marked Bestseller`
                        )
                      }
                      className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition ${
                        item.isBestseller
                          ? "bg-tertiary text-white"
                          : "bg-secondary text-muted hover:text-foreground"
                      }`}
                    >
                      <Award className="h-3.5 w-3.5" />
                      <span>Bestseller</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleQuickPatch(
                          item,
                          { isEnabled: !enabled },
                          enabled
                            ? `${item.name} hidden from customer menu`
                            : `${item.name} enabled on customer menu`
                        )
                      }
                      title={enabled ? "Hide from menu" : "Show on menu"}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-secondary px-2.5 text-xs font-semibold text-foreground transition hover:bg-secondary/70"
                    >
                      {enabled ? (
                        <>
                          <Eye className="h-3.5 w-3.5 text-primary" />
                          <span>Shown</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-muted" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(item);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${item.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-white px-2.5 text-xs font-semibold text-foreground transition hover:bg-secondary"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-primary" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      aria-label={`Delete ${item.name}`}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--danger)]/20 bg-white px-2.5 text-xs font-semibold text-[var(--danger)] transition hover:bg-[#FDF3F2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <MenuItemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingItem={editingItem}
        categories={categories}
        onSaved={(updatedItems, savedItem) => {
          setItems(updatedItems);
          toast({
            title: editingItem
              ? `${savedItem.name} updated`
              : `${savedItem.name} added`,
            description: "Changes synced to GitHub.",
            variant: "success",
          });
        }}
      />

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-card p-6 shadow-elevated"
            >
              <h3 className="font-serif text-xl font-bold text-foreground">
                Delete {deletingItem.name}?
              </h3>
              <p className="mt-2 text-sm text-muted">
                This permanently removes the dish from{" "}
                <code>data/menu.json</code> and deletes its unused image from
                GitHub.
              </p>

              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deletingBusy}
                  onClick={() => setDeletingItem(null)}
                  className="h-10 rounded-xl border border-[var(--border)] bg-white px-4 text-sm font-semibold text-foreground hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingBusy}
                  onClick={confirmDelete}
                  className="h-10 rounded-xl bg-[var(--danger)] px-5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {deletingBusy ? "Deleting..." : "Delete Dish"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
