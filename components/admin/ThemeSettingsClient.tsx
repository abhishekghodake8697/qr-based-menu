"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  Check,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import type { RestaurantInfo, ThemeConfig } from "@/types";
import {
  computeThemeCssVariables,
  DEFAULT_THEME,
  normalizeHexColor,
  resolveTheme,
  THEME_PRESETS,
} from "@/lib/theme";
import { BrandMark } from "@/components/ui/BrandMark";
import { VegIndicator } from "@/components/ui/VegIndicator";
import { useToast } from "@/components/ui/ToastProvider";

interface ThemeSettingsClientProps {
  restaurant: RestaurantInfo;
  initialTheme: ThemeConfig;
}

interface ColorFieldRowProps {
  id: string;
  label: string;
  description: string;
  value: string;
  onChange: (nextHex: string) => void;
}

function ColorFieldRow({
  id,
  label,
  description,
  value,
  onChange,
}: ColorFieldRowProps) {
  const [textValue, setTextValue] = useState(value);

  useEffect(() => {
    setTextValue(value);
  }, [value]);

  const handleHexChange = (raw: string) => {
    setTextValue(raw);
    const normalized = normalizeHexColor(raw);
    if (normalized) {
      onChange(normalized);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-background/50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block text-sm font-semibold text-foreground"
        >
          {label}
        </label>
        <p className="mt-0.5 text-xs text-muted">{description}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <label
          htmlFor={`${id}-picker`}
          className="relative flex h-11 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] shadow-sm transition hover:scale-[1.03]"
          style={{ backgroundColor: value }}
          title={`Pick ${label}`}
        >
          <input
            id={`${id}-picker`}
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label={`${label} color picker`}
          />
        </label>

        <input
          id={id}
          type="text"
          value={textValue}
          onChange={(e) => handleHexChange(e.target.value)}
          onBlur={() => setTextValue(value)}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} hex value`}
          className="h-11 w-28 rounded-xl border border-[var(--border)] bg-card px-3 font-mono text-xs font-semibold uppercase text-foreground focus:border-primary focus:outline-none"
        />
      </div>
    </div>
  );
}

function applyVarsToDocument(theme: ThemeConfig) {
  if (typeof document === "undefined") return;
  const vars = computeThemeCssVariables(theme);
  const root = document.documentElement;
  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val);
  }
}

export function ThemeSettingsClient({
  restaurant,
  initialTheme,
}: ThemeSettingsClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [savedTheme, setSavedTheme] = useState<ThemeConfig>(initialTheme);
  const [draft, setDraft] = useState<ThemeConfig>(initialTheme);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const savedThemeRef = useRef(savedTheme);
  savedThemeRef.current = savedTheme;

  // Live preview across the entire page while adjusting colors
  useEffect(() => {
    applyVarsToDocument(draft);
  }, [draft]);

  // Restore saved theme on unmount if user navigates away without saving
  useEffect(() => {
    return () => {
      applyVarsToDocument(savedThemeRef.current);
    };
  }, []);

  const isDirty = useMemo(
    () =>
      draft.primaryColor !== savedTheme.primaryColor ||
      draft.secondaryColor !== savedTheme.secondaryColor ||
      draft.accentColor !== savedTheme.accentColor ||
      draft.backgroundColor !== savedTheme.backgroundColor,
    [draft, savedTheme]
  );

  const previewVars = useMemo(() => computeThemeCssVariables(draft), [draft]);

  const handleSave = async () => {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/theme", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        theme?: ThemeConfig;
      };

      if (!res.ok || !data.theme) {
        setError(data.error || "Could not save theme colors.");
        return;
      }

      const resolved = resolveTheme(data.theme);
      setSavedTheme(resolved);
      setDraft(resolved);
      applyVarsToDocument(resolved);
      router.refresh();

      toast({
        title: "Website color theme saved",
        description: "Updated across customer menu, admin portal, and QR code.",
        variant: "success",
      });
    } catch {
      setError("Network error while saving theme colors.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary sm:text-3xl">
            Theme &amp; Accent Colors
          </h1>
          <p className="mt-1 text-sm text-muted">
            Customize the color palette for your entire website — changes preview
            live as you pick and persist across the customer menu, admin portal,
            and QR standees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDirty && (
            <button
              type="button"
              disabled={saving}
              onClick={() => setDraft(savedTheme)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-secondary"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Revert</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => setDraft(DEFAULT_THEME)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-secondary"
          >
            <Sparkles className="h-3.5 w-3.5 text-tertiary" />
            <span>Default Preset</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[var(--danger)]/25 bg-[#FDF3F2] p-3.5 text-xs text-[#8E2A2A]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Curated Presets */}
      <section className="rounded-3xl border border-[var(--border)] bg-card p-5 shadow-soft">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-primary" />
          <h2 className="font-serif text-lg font-bold text-foreground">
            Quick Theme Presets
          </h2>
        </div>
        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {THEME_PRESETS.map((preset) => {
            const active =
              draft.primaryColor === preset.theme.primaryColor &&
              draft.secondaryColor === preset.theme.secondaryColor &&
              draft.accentColor === preset.theme.accentColor &&
              draft.backgroundColor === preset.theme.backgroundColor;

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setDraft(preset.theme)}
                className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                  active
                    ? "border-primary bg-secondary/70 ring-2 ring-primary/20"
                    : "border-[var(--border)] bg-background/40 hover:bg-secondary/40"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex -space-x-1">
                    {[
                      preset.theme.primaryColor,
                      preset.theme.accentColor,
                      preset.theme.secondaryColor,
                      preset.theme.backgroundColor,
                    ].map((hex, i) => (
                      <span
                        key={i}
                        className="h-5 w-5 rounded-full border border-black/15 shadow-sm"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {active && <Check className="h-4 w-4 text-primary" />}
                </div>
                <p className="mt-2.5 text-xs font-bold text-foreground">
                  {preset.name}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted">
                  {preset.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Color Pickers */}
        <section className="space-y-3 rounded-3xl border border-[var(--border)] bg-card p-5 shadow-soft lg:col-span-7">
          <h2 className="font-serif text-lg font-bold text-foreground">
            Custom Color Picker
          </h2>
          <p className="text-xs text-muted">
            Tap any swatch or enter a hex code. Contrast colors for text,
            borders, and cards adjust automatically.
          </p>

          <div className="space-y-3 pt-1">
            <ColorFieldRow
              id="theme-primary"
              label="Primary Color"
              description="Headers, main buttons, active category pill, admin sidebar, and QR code."
              value={draft.primaryColor}
              onChange={(hex) =>
                setDraft((prev) => ({ ...prev, primaryColor: hex }))
              }
            />

            <ColorFieldRow
              id="theme-accent"
              label="Accent Color"
              description="Bestseller badges, highlight accents, icons, and top gradient bar."
              value={draft.accentColor}
              onChange={(hex) =>
                setDraft((prev) => ({ ...prev, accentColor: hex }))
              }
            />

            <ColorFieldRow
              id="theme-secondary"
              label="Surface & Pill Tint"
              description="Hero banner tint, category tags, and subtle card backdrops."
              value={draft.secondaryColor}
              onChange={(hex) =>
                setDraft((prev) => ({ ...prev, secondaryColor: hex }))
              }
            />

            <ColorFieldRow
              id="theme-background"
              label="Page Background"
              description="Overall page canvas color across customer menu and admin."
              value={draft.backgroundColor}
              onChange={(hex) =>
                setDraft((prev) => ({ ...prev, backgroundColor: hex }))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <span className="text-xs text-muted">
              {isDirty ? "Unsaved live preview active" : "Synced with GitHub"}
            </span>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-soft transition hover:opacity-95 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "Saving Theme..." : "Save Website Theme"}</span>
            </button>
          </div>
        </section>

        {/* Live Mini Menu Preview */}
        <section className="lg:col-span-5">
          <div className="rounded-3xl border border-[var(--border)] bg-card p-5 shadow-soft">
            <h2 className="font-serif text-lg font-bold text-foreground">
              Live Customer Menu Preview
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Instant preview of how guests see your menu after scanning the QR
              code.
            </p>

            <div
              className="mt-4 overflow-hidden rounded-2xl border shadow-soft"
              style={{
                backgroundColor: previewVars["--background"],
                borderColor: previewVars["--border"],
                color: previewVars["--foreground"],
              }}
            >
              {/* Top bar */}
              <div
                className="h-1.5 w-full"
                style={{
                  backgroundImage: `linear-gradient(to right, ${previewVars["--primary"]}, ${previewVars["--tertiary"]}, ${previewVars["--primary"]})`,
                }}
              />

              {/* Mini header */}
              <div
                className="border-b px-4 py-5 text-center"
                style={{
                  backgroundImage: `linear-gradient(to bottom, ${previewVars["--secondary"]}, ${previewVars["--background"]})`,
                  borderColor: previewVars["--border"],
                }}
              >
                <div className="flex justify-center">
                  <BrandMark
                    logo={restaurant.logo}
                    name={restaurant.name}
                    size="sm"
                  />
                </div>
                <h3
                  className="mt-2 font-serif text-lg font-bold"
                  style={{ color: previewVars["--primary"] }}
                >
                  {restaurant.name}
                </h3>
                <p
                  className="mt-0.5 line-clamp-2 text-[11px]"
                  style={{ color: previewVars["--muted"] }}
                >
                  {restaurant.description}
                </p>
              </div>

              {/* Mini category tabs */}
              <div
                className="flex gap-1.5 border-b px-3 py-2.5"
                style={{ borderColor: previewVars["--border"] }}
              >
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: previewVars["--primary"],
                    color: previewVars["--primary-foreground"],
                  }}
                >
                  Chai &amp; Coffee
                </span>
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor: previewVars["--secondary"],
                    color: previewVars["--secondary-foreground"],
                  }}
                >
                  Pizzas
                </span>
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-medium"
                  style={{ color: previewVars["--muted"] }}
                >
                  Punjabi
                </span>
              </div>

              {/* Mini dish card */}
              <div className="p-3.5">
                <div
                  className="rounded-2xl border p-3.5 shadow-sm"
                  style={{
                    backgroundColor: previewVars["--card"],
                    borderColor: previewVars["--border"],
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <VegIndicator showLabel size="sm" />
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: previewVars["--tertiary"],
                        color: previewVars["--tertiary-foreground"],
                      }}
                    >
                      <Award className="h-2.5 w-2.5" />
                      Bestseller
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-base font-bold">
                    Tandoori Paneer Tikka Pizza
                  </p>
                  <p
                    className="mt-0.5 text-xs"
                    style={{ color: previewVars["--muted"] }}
                  >
                    Charcoal paneer cubes, roasted peppers &amp; mozzarella.
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span
                      className="text-base font-bold"
                      style={{ color: previewVars["--primary"] }}
                    >
                      ₹289
                    </span>
                    <span className="rounded-full bg-[#E8F3EC] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--veg)]">
                      Available
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
