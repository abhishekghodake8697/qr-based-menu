"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Award } from "lucide-react";
import type { MenuItem } from "@/types";
import { MenuImage } from "@/components/ui/MenuImage";
import { VegIndicator } from "@/components/ui/VegIndicator";

interface FoodCardProps {
  item: MenuItem;
  index: number;
}

export function FoodCard({ item, index }: FoodCardProps) {
  const [expanded, setExpanded] = useState(false);
  const available = item.isAvailable !== false;

  const formattedPrice = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(item.price);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.04, 0.24),
        ease: "easeOut",
      }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-card shadow-soft transition-all duration-300 ${
        available
          ? "hover:-translate-y-0.5 hover:shadow-elevated"
          : "opacity-60"
      }`}
    >
      {/* Food image showcase */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
        <MenuImage
          src={item.image}
          alt={item.name}
          className={`object-cover transition-transform duration-500 ${
            available ? "group-hover:scale-105" : "grayscale-[45%]"
          }`}
        />

        {/* Subtle gradient vignette */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/30 to-transparent" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          {item.isBestseller ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-tertiary px-2.5 py-1 text-[11px] font-bold tracking-wider text-white uppercase shadow-sm">
              <Award className="h-3 w-3" />
              Bestseller
            </span>
          ) : (
            <span />
          )}

          {!available && (
            <span className="rounded-full bg-[#1F2421]/90 px-3 py-1 text-[11px] font-bold tracking-wider text-white uppercase shadow-sm backdrop-blur-sm">
              Out of Stock
            </span>
          )}
        </div>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <VegIndicator showLabel size="sm" />
          {!available && (
            <span className="text-[11px] font-semibold tracking-wide text-[var(--danger)] uppercase">
              Out of Stock
            </span>
          )}
        </div>

        <h3 className="mt-2 font-serif text-xl font-bold leading-snug text-foreground">
          {item.name}
        </h3>

        {item.description && (
          <div className="mt-1.5 flex-1">
            <p
              onClick={() => setExpanded((prev) => !prev)}
              className={`text-sm leading-relaxed text-muted ${
                expanded ? "" : "line-clamp-2"
              } cursor-pointer`}
              title="Tap to read full description"
            >
              {item.description}
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-[var(--border)]/70 pt-3">
          <p className="text-lg font-bold tracking-tight text-primary sm:text-xl">
            ₹{formattedPrice}
          </p>

          {available ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F3EC] px-2.5 py-1 text-xs font-semibold text-[var(--veg)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--veg)]" />
              Available
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[#F3ECEB] px-2.5 py-1 text-xs font-semibold text-[var(--danger)]">
              Out of Stock
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
