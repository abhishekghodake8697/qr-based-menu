"use client";

import React, { useState } from "react";
import Image from "next/image";
import { UtensilsCrossed } from "lucide-react";
import { resolveMediaSrc } from "@/lib/media";

interface MenuImageProps {
  src?: string | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
  containerClassName?: string;
}

export function MenuImage({
  src,
  alt,
  fill = true,
  width,
  height,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  priority = false,
  className = "object-cover",
  containerClassName = "",
}: MenuImageProps) {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const resolved = resolveMediaSrc(src);

  if (!resolved || hasError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-secondary via-secondary/75 to-background text-primary/45 ${containerClassName}`}
      >
        <UtensilsCrossed className="h-8 w-8 stroke-[1.5]" />
        <span className="mt-1.5 text-[11px] font-medium tracking-wide uppercase">
          Punjabi&apos;s Kitchen &amp; Cafe
        </span>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden ${containerClassName}`}>
      {!loaded && (
        <div className="skeleton-shimmer absolute inset-0 z-0" aria-hidden="true" />
      )}
      {fill ? (
        <Image
          src={resolved}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={() => setLoaded(true)}
          onError={() => setHasError(true)}
          className={`${className} transition-opacity duration-300 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : (
        <Image
          src={resolved}
          alt={alt}
          width={width || 120}
          height={height || 120}
          priority={priority}
          onLoad={() => setLoaded(true)}
          onError={() => setHasError(true)}
          className={`${className} transition-opacity duration-300 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
