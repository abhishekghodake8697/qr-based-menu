"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, Palette, Save } from "lucide-react";
import type { RestaurantInfo } from "@/types";
import { ImageUploadField } from "./ImageUploadField";
import { useToast } from "@/components/ui/ToastProvider";

interface RestaurantSettingsClientProps {
  initialRestaurant: RestaurantInfo;
}

export function RestaurantSettingsClient({
  initialRestaurant,
}: RestaurantSettingsClientProps) {
  const { toast } = useToast();
  const [form, setForm] = useState<RestaurantInfo>(initialRestaurant);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateField = <K extends keyof RestaurantInfo>(
    key: K,
    value: RestaurantInfo[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name.trim()) {
      setError("Restaurant name is required.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/restaurant", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        restaurant?: RestaurantInfo;
      };

      if (!res.ok || !data.restaurant) {
        setError(data.error || "Could not update restaurant details.");
        return;
      }

      setForm(data.restaurant);
      toast({
        title: "Restaurant details saved",
        description: "Updated data/restaurant.json in GitHub.",
        variant: "success",
      });
    } catch {
      setError("Network error while saving restaurant settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary sm:text-3xl">
            Restaurant Settings
          </h1>
          <p className="mt-1 text-sm text-muted">
            Customize branding, contact links, and dining hours shown on the
            customer menu.
          </p>
        </div>

        <Link
          href="/admin/theme"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[var(--border)] bg-card px-4 text-xs font-semibold text-primary shadow-soft transition hover:bg-secondary"
        >
          <Palette className="h-4 w-4 text-tertiary" />
          <span>Customize Site Colors</span>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-[var(--border)] bg-card p-5 shadow-soft sm:p-7"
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

        <ImageUploadField
          label="Restaurant Logo"
          value={form.logo}
          onChange={(path) => updateField("logo", path)}
          folder="restaurant"
          itemName={form.name || "punjabis-kitchen-logo"}
          onUploadingChange={setUploadingLogo}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="rest-name"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              Restaurant Name *
            </label>
            <input
              id="rest-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="rest-desc"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              Restaurant Description
            </label>
            <textarea
              id="rest-desc"
              rows={3}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-background/40 p-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="rest-address"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              Address
            </label>
            <input
              id="rest-address"
              type="text"
              value={form.address}
              onChange={(e) => updateField("address", e.target.value)}
              placeholder="Street address, area, city"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="rest-phone"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              Phone Number
            </label>
            <input
              id="rest-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="rest-whatsapp"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              WhatsApp Number
            </label>
            <input
              id="rest-whatsapp"
              type="tel"
              value={form.whatsapp}
              onChange={(e) => updateField("whatsapp", e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="rest-open"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              Opening Time
            </label>
            <input
              id="rest-open"
              type="text"
              value={form.openingTime}
              onChange={(e) => updateField("openingTime", e.target.value)}
              placeholder="11:00 AM"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="rest-close"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              Closing Time
            </label>
            <input
              id="rest-close"
              type="text"
              value={form.closingTime}
              onChange={(e) => updateField("closingTime", e.target.value)}
              placeholder="11:00 PM"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="rest-maps"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              Google Maps URL
            </label>
            <input
              id="rest-maps"
              type="url"
              value={form.googleMapsUrl}
              onChange={(e) => updateField("googleMapsUrl", e.target.value)}
              placeholder="https://maps.google.com/..."
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="rest-insta"
              className="block text-xs font-semibold tracking-wide text-foreground uppercase"
            >
              Instagram URL
            </label>
            <input
              id="rest-insta"
              type="url"
              value={form.instagramUrl}
              onChange={(e) => updateField("instagramUrl", e.target.value)}
              placeholder="https://instagram.com/..."
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--border)] pt-4">
          <button
            type="submit"
            disabled={saving || uploadingLogo}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/95 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>
              {saving
                ? "Saving..."
                : uploadingLogo
                  ? "Uploading Logo..."
                  : "Save Restaurant Settings"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
