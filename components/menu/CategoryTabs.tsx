"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Award, Search, X } from "lucide-react";
import type { Category } from "@/types";

interface CategoryTabsProps {
  categories: Array<Category & { count: number }>;
  activeCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  bestsellerOnly: boolean;
  onToggleBestseller: () => void;
}

export function CategoryTabs({
  categories,
  activeCategoryId,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  bestsellerOnly,
  onToggleBestseller,
}: CategoryTabsProps) {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeButton = tabRefs.current[activeCategoryId];
    if (activeButton) {
      activeButton.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeCategoryId]);

  return (
    <div className="sticky top-0 z-30 border-b border-[var(--border)] bg-background/95 backdrop-blur-md">
      <div className="mx-auto max-w-5xl px-4 pt-3 pb-2.5 sm:px-6">
        {/* Search & Bestseller quick filter bar */}
        <div className="flex items-center gap-2 pb-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search dishes, ingredients..."
              aria-label="Search menu items"
              className="h-10 w-full rounded-full border border-[var(--border)] bg-white pr-9 pl-10 text-sm text-foreground placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleBestseller}
            aria-pressed={bestsellerOnly}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition active:scale-[0.98] sm:text-sm ${
              bestsellerOnly
                ? "border-tertiary bg-tertiary text-white shadow-sm"
                : "border-[var(--border)] bg-white text-foreground hover:border-tertiary/50"
            }`}
          >
            <Award className="h-4 w-4" />
            <span>Bestsellers</span>
          </button>
        </div>

        {/* Horizontal scrollable category tabs */}
        {categories.length > 0 && (
          <nav
            aria-label="Food Categories"
            className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1"
          >
            {categories.map((cat) => {
              const isActive = cat.id === activeCategoryId;
              return (
                <button
                  key={cat.id}
                  ref={(el) => {
                    tabRefs.current[cat.id] = el;
                  }}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors active:scale-[0.97] ${
                    isActive
                      ? "text-primary-foreground"
                      : "text-muted hover:bg-secondary/80 hover:text-primary"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeCategoryPill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-primary shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <span>{cat.name}</span>
                    <span
                      className={`text-[11px] font-semibold ${
                        isActive ? "text-primary-foreground/75" : "text-muted/70"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
