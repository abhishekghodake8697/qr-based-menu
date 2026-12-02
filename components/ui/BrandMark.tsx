"use client";

import React, { useState } from "react";
import { resolveMediaSrc } from "@/lib/media";

interface BrandMarkProps {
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

export function BrandMark({
  logo,
  name = "Punjabi's Kitchen and Cafe",
  size = "md",
  className = "",
}: BrandMarkProps) {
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
            d="M21 29H40V37C40 42.523 35.523 47 30 47C24.477 47 21 42.523 21 37V29Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M40 31H43C45.209 31 47 32.791 47 35C47 37.209 45.209 39 43 39H40"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M27 23C27 20.5 29 19.5 29 17M33 23C33 20.5 35 19.5 35 17"
            stroke="var(--tertiary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
}
