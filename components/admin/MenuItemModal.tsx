"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Award, X } from "lucide-react";
import type { Category, MenuItem } from "@/types";
import { VegIndicator } from "@/components/ui/VegIndicator";
import { ImageUploadField } from "./ImageUploadField";

interface MenuItemModalProps {
  open: boolean;
  onClose: () => void;
  editingItem: MenuItem | null;
  categories: Category[];
  onSaved: (items: MenuItem[], savedItem: MenuItem) => void;
}

export function MenuItemModal({
  open,
  onClose,
  editingItem,
  categories,
  onSaved,
}: MenuItemModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [isBestseller, setIsBestseller] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isEnabled, setIsEnabled] = useState(true);
  const [image, setImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingItem) {
      setName(editingItem.name);
      setDescription(editingItem.description || "");
      setPrice(String(editingItem.price));
      setCategoryId(editingItem.categoryId);
      setIsBestseller(Boolean(editingItem.isBestseller));
      setIsAvailable(editingItem.isAvailable !== false);
      setIsEnabled(editingItem.isEnabled !== false);
      setImage(editingItem.image || "");
    } else {
      setName("");
      setDescription("");
      setPrice("");
      setCategoryId(categories[0]?.id || "");
      setIsBestseller(false);
      setIsAvailable(true);
      setIsEnabled(true);
      setImage("");
    }
  }, [open, editingItem, categories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Food name is required.");
      return;
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError("Please enter a valid positive price.");
      return;
    }

    if (!categoryId) {
      setError("Please select a category.");
      return;
    }

    setSaving(true);
    try {
      const method = editingItem ? "PATCH" : "POST";
      const payload = {
        ...(editingItem ? { id: editingItem.id } : {}),
        name: name.trim(),
        description: description.trim(),
        price: numericPrice,
        categoryId,
        type: "veg" as const,
        isBestseller,
        isAvailable,
        isEnabled,
        image,
      };

      const res = await fetch("/api/admin/menu", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        item?: MenuItem;
        items?: MenuItem[];
      };

      if (!res.ok || !data.item || !data.items) {
        setError(data.error || "Failed to save dish. Please try again.");
        return;
      }

      onSaved(data.items, data.item);
      onClose();
    } catch {
      setError("Network error while saving dish.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[var(--border)] bg-card shadow-elevated sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-serif text-xl font-bold text-primary">
                  {editingItem ? "Edit Menu Item" : "Add New Food Item"}
                </h2>
                <p className="text-xs text-muted">
                  Changes commit straight to GitHub and update the live QR menu.
                </p>
              </div>
              <button
                type="button"
                disabled={saving || uploadingImage}
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-full p-2 text-muted transition hover:bg-secondary hover:text-foreground disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6"
            >
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-[var(--danger)]/25 bg-[#FDF3F2] p-3.5 text-xs text-[#8E2A2A]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="dish-name"
                    className="block text-xs font-semibold tracking-wide text-foreground uppercase"
                  >
                    Food Name *
                  </label>
                  <input
                    id="dish-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Paneer Tikka"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dish-price"
                    className="block text-xs font-semibold tracking-wide text-foreground uppercase"
                  >
                    Price (₹) *
                  </label>
                  <input
                    id="dish-price"
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="249"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dish-category"
                    className="block text-xs font-semibold tracking-wide text-foreground uppercase"
                  >
                    Category *
                  </label>
                  <select
                    id="dish-category"
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="dish-description"
                    className="block text-xs font-semibold tracking-wide text-foreground uppercase"
                  >
                    Description
                  </label>
                  <textarea
                    id="dish-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Grilled cottage cheese with Indian spices..."
                    className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-background/40 p-3.5 text-sm focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 focus:outline-none"
                  />
                </div>
              </div>

              {/* Food Type, Bestseller, Availability */}
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border)] bg-secondary/40 p-4 sm:grid-cols-3">
                <div>
                  <span className="block text-xs font-semibold tracking-wide text-foreground uppercase">
                    Food Type
                  </span>
                  <div className="mt-2 inline-flex h-10 items-center rounded-xl border border-[var(--veg)]/25 bg-white px-3.5">
                    <VegIndicator showLabel size="sm" />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold tracking-wide text-foreground uppercase">
                    Bestseller
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border)] bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setIsBestseller(true)}
                      className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition ${
                        isBestseller
                          ? "bg-tertiary text-white shadow-sm"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      <Award className="h-3.5 w-3.5" />
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsBestseller(false)}
                      className={`h-8 rounded-lg text-xs font-semibold transition ${
                        !isBestseller
                          ? "bg-primary text-white shadow-sm"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold tracking-wide text-foreground uppercase">
                    Availability
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border)] bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setIsAvailable(true)}
                      className={`h-8 rounded-lg text-xs font-semibold transition ${
                        isAvailable
                          ? "bg-[var(--veg)] text-white shadow-sm"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      Available
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAvailable(false)}
                      className={`h-8 rounded-lg text-xs font-semibold transition ${
                        !isAvailable
                          ? "bg-[var(--danger)] text-white shadow-sm"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      Out
                    </button>
                  </div>
                </div>
              </div>

              {/* Enable/Disable visibility switch */}
              <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-white px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Visible on Customer Menu
                  </p>
                  <p className="text-xs text-muted">
                    Turn off to temporarily hide this dish without deleting it.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isEnabled}
                  onClick={() => setIsEnabled((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                    isEnabled ? "bg-primary" : "bg-muted/30"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                      isEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <ImageUploadField
                value={image}
                onChange={setImage}
                folder="food"
                itemName={name}
                onUploadingChange={setUploadingImage}
              />

              <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[var(--border)] bg-white px-5 text-sm font-semibold text-foreground transition hover:bg-secondary disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/95 disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      <span>Saving...</span>
                    </>
                  ) : uploadingImage ? (
                    <span>Waiting for upload...</span>
                  ) : editingItem ? (
                    <span>Save Changes</span>
                  ) : (
                    <span>Add Dish</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
