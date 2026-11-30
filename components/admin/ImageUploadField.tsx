"use client";

import React, { useRef, useState } from "react";
import { AlertCircle, ImagePlus, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGE_SIZE_LABEL,
} from "@/lib/validation/schemas";
import { MenuImage } from "@/components/ui/MenuImage";

interface ImageUploadFieldProps {
  value: string;
  onChange: (nextPath: string) => void;
  folder: "food" | "restaurant";
  itemName?: string;
  label?: string;
  onUploadingChange?: (uploading: boolean) => void;
}

export function ImageUploadField({
  value,
  onChange,
  folder,
  itemName,
  label = "Food Image",
  onUploadingChange,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  const setBusy = (state: boolean) => {
    setUploading(state);
    onUploadingChange?.(state);
  };

  const validateClientFile = (file: File): string | null => {
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      return "Unsupported format. Please choose a .jpg, .jpeg, or .png file.";
    }
    if (file.type && !ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
      return "Invalid image type. Please choose a JPEG or PNG photo.";
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return `File is ${(file.size / (1024 * 1024)).toFixed(2)} MB. Max allowed size is ${MAX_IMAGE_SIZE_LABEL}.`;
    }
    return null;
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);

    const validationError = validateClientFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setLocalPreview(previewUrl);
    setBusy(true);
    setProgress(8);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);
    if (itemName) formData.append("itemName", itemName);
    if (value) formData.append("previousImage", value);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(88, Math.round((event.loaded / event.total) * 88));
        setProgress(pct);
      }
    };

    xhr.onload = () => {
      URL.revokeObjectURL(previewUrl);
      setLocalPreview(null);
      setBusy(false);

      let payload: { error?: string; path?: string } = {};
      try {
        payload = JSON.parse(xhr.responseText) as {
          error?: string;
          path?: string;
        };
      } catch {
        payload = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload.path) {
        setProgress(100);
        onChange(payload.path);
      } else {
        setProgress(0);
        setError(payload.error || "Image upload failed. Please try again.");
      }
    };

    xhr.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      setLocalPreview(null);
      setBusy(false);
      setProgress(0);
      setError("Network error while uploading image. Please check connection.");
    };

    xhr.send(formData);
  };

  const previewSrc = localPreview || value;

  return (
    <div>
      <label className="block text-xs font-semibold tracking-wide text-foreground uppercase">
        {label}
      </label>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
        className="hidden"
      />

      <div className="mt-1.5 rounded-2xl border border-dashed border-[var(--border)] bg-background/50 p-3">
        {previewSrc ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-secondary sm:h-28 sm:w-40 sm:shrink-0">
              {localPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={localPreview}
                  alt="Upload preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <MenuImage src={value} alt={itemName || label} />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <p className="truncate text-xs font-medium text-muted">
                {uploading
                  ? `Uploading to GitHub (${progress}%)...`
                  : value || "Ready"}
              </p>

              {uploading && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-200"
                    style={{ width: `${Math.max(12, progress)}%` }}
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-secondary disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-primary" />
                  <span>Replace Image</span>
                </button>

                {!uploading && value && (
                  <button
                    type="button"
                    onClick={() => onChange("")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger)]/20 bg-white px-3 py-2 text-xs font-semibold text-[var(--danger)] transition hover:bg-[#FDF3F2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center rounded-xl py-6 text-center transition hover:bg-secondary/60"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary">
              {uploading ? (
                <UploadCloud className="h-5 w-5 animate-pulse" />
              ) : (
                <ImagePlus className="h-5 w-5" />
              )}
            </div>
            <p className="mt-2.5 text-sm font-semibold text-primary">
              {uploading ? `Uploading (${progress}%)...` : "Tap to upload photo"}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Supports .jpg, .jpeg, .png up to {MAX_IMAGE_SIZE_LABEL}
            </p>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-2 flex items-start gap-2 rounded-xl border border-[var(--danger)]/25 bg-[#FDF3F2] px-3 py-2 text-xs text-[#8E2A2A]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
