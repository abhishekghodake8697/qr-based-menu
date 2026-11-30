import React from "react";

interface VegIndicatorProps {
  showLabel?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function VegIndicator({
  showLabel = true,
  size = "sm",
  className = "",
}: VegIndicatorProps) {
  const boxClass = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  const dotClass = size === "md" ? "h-2 w-2" : "h-1.5 w-1.5";

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${className}`}
      aria-label="Pure Vegetarian"
    >
      <span
        className={`inline-flex ${boxClass} items-center justify-center rounded-[3px] border-[1.5px] border-[var(--veg)] bg-white`}
      >
        <span className={`${dotClass} rounded-full bg-[var(--veg)]`} />
      </span>
      {showLabel && (
        <span className="text-[11px] font-bold tracking-[0.08em] text-[var(--veg)] uppercase">
          Veg
        </span>
      )}
    </span>
  );
}
