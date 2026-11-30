"use client";

import React, { useState } from "react";
import { resolveMediaSrc } from "@/lib/media";

interface TathastuBrandMarkProps {
  logo?: string;
  name?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: "h-10 w-10",
  md: "h-16 w-16",
  lg: "h-20 w-20",
};

export function TathastuBrandMark({
  logo,
  name = "Tathastu - Pure Veg",
  size = "md",
  className = "",
}: TathastuBrandMarkProps) {
  const [imgError, setImgError] = useState(false);
  const resolved = resolveMediaSrc(logo);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] bg-secondary shadow-soft ${SIZES[size]} ${className}`}
    >
      {resolved && !imgError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolved}
          alt={`${name} logo`}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="h-3/4 w-3/4 text-primary"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="26"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
          <path
            d="M32 14C26 22 22 28 22 35C22 41.075 26.477 46 32 46C37.523 46 42 41.075 42 35C42 28 38 22 32 14Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M32 20V46M32 32C28.5 30 26 27.5 24.5 24.5M32 36C35.5 34 38 31.5 39.5 28.5"
            stroke="#C88A2B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
}
