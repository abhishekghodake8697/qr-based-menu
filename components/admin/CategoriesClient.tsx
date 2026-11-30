"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  FolderPlus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import type { Category, MenuItem } from "@/types";
import { useToast } from "@/components/ui/ToastProvider";

interface CategoriesClientProps {
  initialCategories: Category[];
  initialItems: MenuItem[];
}

export function CategoriesClient({
  initialCategories,
  initialItems,
}: CategoriesClientProps) {
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [savedOrderIds, setSavedOrderIds] = useState<string[]>(
    initialCategories.map((c) => c.id)
  );
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [reassignTo, setReassignTo] = useState("");
  const [deleting, setDeleting] = useState(false);

  const itemCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of initialItems) {
      counts.set(item.categoryId, (counts.get(item.categoryId) || 0) + 1);
    }
    return counts;
  }, [initialItems]);

  const orderChanged = useMemo(() => {
    const currentIds = categories.map((c) => c.id);
    if (currentIds.length !== savedOrderIds.length) return true;
    return currentIds.some((id, idx) => id !== savedOrderIds[idx]);
  }, [categories, savedOrderIds]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        categories?: Category[];
      };
      if (!res.ok || !data.categories) {
        toast({
          title: "Could not add category",
          description: data.error || "Please try again.",
          variant: "error",
        });
        return;
      }

      setCategories(data.categories);
      setSavedOrderIds(data.categories.map((c) => c.id));
      setNewName("");
      toast({ title: "Category added", variant: "success" });
    } catch {
      toast({
        title: "Network error",
        description: "Unable to create category.",
        variant: "error",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (id: string) => {
    if (!editingName.trim()) return;
    setSavingEdit(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, name: editingName.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        categories?: Category[];
      };
      if (!res.ok || !data.categories) {
        toast({
          title: "Rename failed",
          description: data.error || "Please check the name.",
          variant: "error",
        });
        return;
      }
      setCategories(data.categories);
      setSavedOrderIds(data.categories.map((c) => c.id));
      setEditingId(null);
      toast({ title: "Category updated", variant: "success" });
    } catch {
      toast({
        title: "Network error",
        description: "Unable to rename category.",
        variant: "error",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const moveCategory = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    setCategories(copy.map((c, idx) => ({ ...c, sortOrder: idx + 1 })));
  };

  const saveOrder = async () => {
    setSavingOrder(true);
    try {
      const orderedIds = categories.map((c) => c.id);
      const res = await fetch("/api/admin/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        categories?: Category[];
      };
      if (!res.ok || !data.categories) {
        toast({
          title: "Order save failed",
          description: data.error || "Could not reorder categories.",
          variant: "error",
        });
        return;
      }
      setCategories(data.categories);
      setSavedOrderIds(data.categories.map((c) => c.id));
      toast({
        title: "Category order saved",
        description: "Customer menu tabs updated.",
        variant: "success",
      });
    } catch {
      toast({
        title: "Network error",
        description: "Failed to save order.",
        variant: "error",
      });
    } finally {
      setSavingOrder(false);
    }
  };

  const openDelete = (category: Category) => {
    setDeleteTarget(category);
    const firstAlternative = categories.find((c) => c.id !== category.id);
    setReassignTo(firstAlternative?.id || "");
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const itemCount = itemCountByCategory.get(deleteTarget.id) || 0;
      const params = new URLSearchParams({ id: deleteTarget.id });
      if (itemCount > 0 && reassignTo) {
        params.set("reassignTo", reassignTo);
      }

      const res = await fetch(`/api/admin/categories?${params.toString()}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        categories?: Category[];
      };

      if (!res.ok || !data.categories) {
        toast({
          title: "Could not delete category",
          description: data.error || "Please try again.",
          variant: "error",
        });
        return;
      }

      setCategories(data.categories);
      setSavedOrderIds(data.categories.map((c) => c.id));
      setDeleteTarget(null);
      toast({
        title: `${deleteTarget.name} deleted`,
        variant: "success",
      });
    } catch {
      toast({
        title: "Network error",
        description: "Unable to delete category.",
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  const targetItemCount = deleteTarget
    ? itemCountByCategory.get(deleteTarget.id) || 0
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-primary sm:text-3xl">
          Food Categories
        </h1>
        <p className="mt-1 text-sm text-muted">
          Create, rename, remove, or reorder menu tabs shown to customers.
        </p>
      </div>

      {/* Add Category Form */}
      <form
        onSubmit={handleCreate}
        className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-card p-4 shadow-soft sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name (e.g. Jain Specials)"
          aria-label="New category name"
          className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={creating || !newName.trim()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/95 disabled:opacity-50"
        >
          <FolderPlus className="h-4 w-4" />
          <span>{creating ? "Adding..." : "Add Category"}</span>
        </button>
      </form>

      {/* Unsaved order bar */}
      <AnimatePresence>
        {orderChanged && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex flex-col gap-3 rounded-2xl border border-tertiary/40 bg-[#FDF7E8] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm font-medium text-[#6B4812]">
              You changed the category display order. Save to update the
              customer menu tabs.
            </p>
            <button
              type="button"
              disabled={savingOrder}
              onClick={saveOrder}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary/95 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{savingOrder ? "Saving Order..." : "Save Order"}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category list */}
      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-card shadow-soft">
        {categories.map((cat, idx) => {
          const count = itemCountByCategory.get(cat.id) || 0;
          const isEditing = editingId === cat.id;

          return (
            <div
              key={cat.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-primary">
                  {idx + 1}
                </span>

                {isEditing ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      autoFocus
                      className="h-9 flex-1 rounded-lg border border-primary bg-white px-3 text-sm focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => handleRename(cat.id)}
                      aria-label="Save category name"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-muted"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="min-w-0">
                    <p className="truncate font-serif text-lg font-semibold text-foreground">
                      {cat.name}
                    </p>
                    <p className="text-xs text-muted">
                      ID: <code>{cat.id}</code> • {count}{" "}
                      {count === 1 ? "dish" : "dishes"}
                    </p>
                  </div>
                )}
              </div>

              {!isEditing && (
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCategory(idx, -1)}
                    aria-label={`Move ${cat.name} up`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-white text-foreground transition hover:bg-secondary disabled:opacity-35"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === categories.length - 1}
                    onClick={() => moveCategory(idx, 1)}
                    aria-label={`Move ${cat.name} down`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-white text-foreground transition hover:bg-secondary disabled:opacity-35"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(cat.id);
                      setEditingName(cat.name);
                    }}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border)] bg-white px-3 text-xs font-semibold text-foreground transition hover:bg-secondary"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-primary" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDelete(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--danger)]/20 bg-white text-[var(--danger)] transition hover:bg-[#FDF3F2]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Delete Modal */}
      <AnimatePresence>
        {deleteTarget && (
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
                Delete {deleteTarget.name}?
              </h3>

              {targetItemCount > 0 ? (
                <div className="mt-3 space-y-3">
                  <p className="text-sm text-muted">
                    This category currently holds{" "}
                    <strong>{targetItemCount}</strong> dish(es). Choose a
                    category to move those dishes to before deleting:
                  </p>
                  {categories.filter((c) => c.id !== deleteTarget.id).length >
                  0 ? (
                    <select
                      value={reassignTo}
                      onChange={(e) => setReassignTo(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3 text-sm"
                    >
                      {categories
                        .filter((c) => c.id !== deleteTarget.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            Move dishes to: {c.name}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <p className="text-xs font-medium text-[var(--danger)]">
                      Create another category first before deleting your last
                      category with dishes.
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted">
                  This category has no dishes and will be removed from{" "}
                  <code>data/categories.json</code>.
                </p>
              )}

              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="h-10 rounded-xl border border-[var(--border)] bg-white px-4 text-sm font-semibold text-foreground hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    deleting || (targetItemCount > 0 && !reassignTo)
                  }
                  onClick={confirmDelete}
                  className="h-10 rounded-xl bg-[var(--danger)] px-5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
