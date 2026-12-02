"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  RotateCcw,
} from "lucide-react";
import type { RestaurantInfo } from "@/types";
import { resolveTheme } from "@/lib/theme";
import { BrandMark } from "@/components/ui/BrandMark";
import { VegIndicator } from "@/components/ui/VegIndicator";
import { useToast } from "@/components/ui/ToastProvider";

interface QrCodeClientProps {
  restaurant: RestaurantInfo;
  serverOrigin: string;
}

export function QrCodeClient({ restaurant, serverOrigin }: QrCodeClientProps) {
  const { toast } = useToast();
  const [origin, setOrigin] = useState(serverOrigin);
  const [tableNote, setTableNote] = useState("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [pngDataUrl, setPngDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const theme = resolveTheme(restaurant.theme);

  useEffect(() => {
    if (!origin && typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, [origin]);

  const menuUrl = useMemo(() => {
    const clean = origin.trim().replace(/\/+$/, "");
    if (!clean) return "/menu";
    return `${clean}/menu`;
  }, [origin]);

  useEffect(() => {
    let active = true;

    async function renderQr() {
      if (!menuUrl || menuUrl === "/menu") return;
      try {
        const [svg, png] = await Promise.all([
          QRCode.toString(menuUrl, {
            type: "svg",
            errorCorrectionLevel: "H",
            margin: 2,
            color: {
              dark: theme.primaryColor,
              light: "#FFFFFF",
            },
          }),
          QRCode.toDataURL(menuUrl, {
            errorCorrectionLevel: "H",
            width: 1200,
            margin: 3,
            color: {
              dark: theme.primaryColor,
              light: "#FFFFFF",
            },
          }),
        ]);

        if (!active) return;
        setSvgMarkup(svg);
        setPngDataUrl(png);
      } catch {
        // Ignore transient invalid URL mid-typing
      }
    }

    renderQr();
    return () => {
      active = false;
    };
  }, [menuUrl, theme.primaryColor]);

  const handleDownloadPng = () => {
    if (!pngDataUrl) return;
    const link = document.createElement("a");
    link.href = pngDataUrl;
    link.download = "punjabis-kitchen-cafe-menu-qr.png";
    link.click();
    toast({ title: "Downloaded high-res PNG QR", variant: "success" });
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "punjabis-kitchen-cafe-menu-qr.svg";
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded vector SVG QR", variant: "success" });
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      toast({ title: "Menu link copied", variant: "success" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Copy failed", variant: "error" });
    }
  };

  const handleResetOrigin = () => {
    if (serverOrigin) {
      setOrigin(serverOrigin);
    } else if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="font-serif text-2xl font-bold text-primary sm:text-3xl">
          Table &amp; Standee QR Code
        </h1>
        <p className="mt-1 text-sm text-muted">
          Download high-resolution vector/PNG QR codes or print ready-to-place
          table standees pointing directly to your menu.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls Panel */}
        <div className="no-print space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-[var(--border)] bg-card p-5 shadow-soft space-y-4">
            <div>
              <label
                htmlFor="qr-domain"
                className="block text-xs font-semibold tracking-wide text-foreground uppercase"
              >
                Menu Target Domain
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="qr-domain"
                  type="url"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="https://yourdomain.com"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleResetOrigin}
                  title="Reset to active deployment domain"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-white text-muted transition hover:bg-secondary hover:text-primary"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-secondary/70 px-3 py-2 text-xs">
                <span className="truncate font-mono text-primary">
                  {menuUrl}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    aria-label="Copy menu URL"
                    className="rounded-md p-1 text-primary hover:bg-white"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <a
                    href={menuUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open menu URL"
                    className="rounded-md p-1 text-primary hover:bg-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="table-note"
                className="block text-xs font-semibold tracking-wide text-foreground uppercase"
              >
                Optional Standee Label (for printing)
              </label>
              <input
                id="table-note"
                type="text"
                value={tableNote}
                onChange={(e) => setTableNote(e.target.value)}
                placeholder="e.g. Table 04 or Main Counter"
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-background/40 px-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={!pngDataUrl}
                onClick={handleDownloadPng}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-soft transition hover:bg-primary/95 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>Download PNG</span>
              </button>

              <button
                type="button"
                disabled={!svgMarkup}
                onClick={handleDownloadSvg}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-primary/25 bg-secondary px-4 text-sm font-semibold text-primary transition hover:bg-secondary/80 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>Download SVG</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-tertiary px-4 text-sm font-semibold text-white shadow-soft transition hover:opacity-95 sm:col-span-2"
              >
                <Printer className="h-4 w-4" />
                <span>Print QR Code Standee</span>
              </button>
            </div>
          </div>
        </div>

        {/* Printable Standee Preview */}
        <div className="flex justify-center lg:col-span-7">
          <div className="print-standee w-full max-w-md overflow-hidden rounded-[2rem] border-2 border-primary bg-background shadow-elevated">
            <div className="h-2.5 w-full bg-gradient-to-r from-primary via-tertiary to-primary" />

            <div className="flex flex-col items-center px-8 py-9 text-center">
              <BrandMark
                logo={restaurant.logo}
                name={restaurant.name}
                size="md"
              />

              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-white px-3 py-1">
                <VegIndicator showLabel={false} size="sm" />
                <span className="text-[11px] font-bold tracking-[0.12em] text-primary uppercase">
                  Kitchen &amp; Cafe
                </span>
              </div>

              <h2 className="mt-3 font-serif text-3xl font-bold text-primary">
                {restaurant.name}
              </h2>

              <p className="mt-1.5 text-sm font-semibold tracking-wide text-tertiary uppercase">
                Scan to View Our Menu
              </p>

              {/* High-resolution QR frame */}
              <div className="mt-6 rounded-3xl border border-[var(--border)] bg-white p-5 shadow-soft">
                {svgMarkup ? (
                  <div
                    className="h-56 w-56 sm:h-64 sm:w-64 [&>svg]:h-full [&>svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: svgMarkup }}
                    aria-label={`QR code linking to ${menuUrl}`}
                  />
                ) : (
                  <div className="skeleton-shimmer h-56 w-56 rounded-2xl" />
                )}
              </div>

              {tableNote.trim() && (
                <div className="mt-5 rounded-full bg-primary px-4 py-1.5 text-xs font-bold tracking-widest text-white uppercase">
                  {tableNote.trim()}
                </div>
              )}

              <p className="mt-5 text-xs text-muted">
                Point your phone camera at the code above — no app required
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
