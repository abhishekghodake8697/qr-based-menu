"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, ListFilter, Sparkles, Utensils, X } from "lucide-react";
import type { Category, MenuItem, RestaurantInfo } from "@/types";
import { RestaurantHeader } from "./RestaurantHeader";
import { CategoryTabs } from "./CategoryTabs";
import { FoodCard } from "./FoodCard";

interface CustomerMenuShellProps {
  restaurant: RestaurantInfo;
  categories: Category[];
  items: MenuItem[];
}

export function CustomerMenuShell({
  restaurant,
  categories,
  items,
}: CustomerMenuShellProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const enabledItems = useMemo(
    () => items.filter((item) => item.isEnabled !== false),
    [items]
  );

  const filteredSections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return categories
      .map((category) => {
        const matchingItems = enabledItems.filter((item) => {
          if (item.categoryId !== category.id) return false;
          if (bestsellerOnly && !item.isBestseller) return false;
          if (query) {
            const haystack =
              `${item.name} ${item.description} ${category.name}`.toLowerCase();
            return haystack.includes(query);
          }
          return true;
        });

        return {
          ...category,
          count: matchingItems.length,
          items: matchingItems,
        };
      })
      .filter((section) => section.items.length > 0);
  }, [categories, enabledItems, searchQuery, bestsellerOnly]);

  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    () => filteredSections[0]?.id || categories[0]?.id || ""
  );

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const isManualScrollRef = useRef(false);

  // Keep activeCategoryId valid when filters change
  useEffect(() => {
    if (
      filteredSections.length > 0 &&
      !filteredSections.some((s) => s.id === activeCategoryId)
    ) {
      setActiveCategoryId(filteredSections[0].id);
    }
  }, [filteredSections, activeCategoryId]);

  // Track scroll position for scroll-to-top button and active category spy
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 420);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (filteredSections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isManualScrollRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          );

        if (visible.length > 0) {
          const id = visible[0].target.getAttribute("data-category-id");
          if (id) setActiveCategoryId(id);
        }
      },
      {
        rootMargin: "-135px 0px -65% 0px",
        threshold: 0.01,
      }
    );

    for (const section of filteredSections) {
      const el = sectionRefs.current[section.id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [filteredSections]);

  const scrollToCategory = (categoryId: string) => {
    setActiveCategoryId(categoryId);
    setDrawerOpen(false);
    const target = sectionRefs.current[categoryId];
    if (!target) return;

    isManualScrollRef.current = true;
    const stickyOffset = 128;
    const top =
      target.getBoundingClientRect().top + window.scrollY - stickyOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });

    setTimeout(() => {
      isManualScrollRef.current = false;
    }, 650);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <RestaurantHeader restaurant={restaurant} />

      <CategoryTabs
        categories={filteredSections}
        activeCategoryId={activeCategoryId}
        onSelectCategory={scrollToCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        bestsellerOnly={bestsellerOnly}
        onToggleBestseller={() => setBestsellerOnly((prev) => !prev)}
      />

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-24 sm:px-6 sm:pt-8">
        {filteredSections.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mx-auto my-12 max-w-md rounded-3xl border border-[var(--border)] bg-white p-8 text-center shadow-soft"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Utensils className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-xl font-bold text-foreground">
              No dishes match your filter
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              Try clearing your search or turning off the bestseller filter to
              browse the full menu.
            </p>
            {(searchQuery || bestsellerOnly) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setBestsellerOnly(false);
                }}
                className="mt-5 inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                Show Full Menu
              </button>
            )}
          </motion.div>
        ) : (
          <div className="space-y-10 sm:space-y-12">
            {filteredSections.map((section) => (
              <section
                key={section.id}
                ref={(el) => {
                  sectionRefs.current[section.id] = el;
                }}
                data-category-id={section.id}
                aria-labelledby={`heading-${section.id}`}
                className="scroll-mt-32"
              >
                <div className="mb-4 flex items-end justify-between border-b border-[var(--border)] pb-2.5 sm:mb-5">
                  <div>
                    <h2
                      id={`heading-${section.id}`}
                      className="font-serif text-2xl font-bold tracking-tight text-primary sm:text-3xl"
                    >
                      {section.name}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold tracking-wider text-muted uppercase">
                    {section.items.length}{" "}
                    {section.items.length === 1 ? "dish" : "dishes"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                  {section.items.map((item, idx) => (
                    <FoodCard key={item.id} item={item} index={idx} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Editorial pure-veg footer */}
      <footer className="border-t border-[var(--border)] bg-secondary/50 py-8 text-center">
        <div className="mx-auto max-w-5xl px-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
            <Sparkles className="h-3.5 w-3.5 text-tertiary" />
            <span>{restaurant.name}</span>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            100% Pure Vegetarian • Freshly Prepared to Order • Prices exclude
            applicable taxes unless noted
          </p>
        </div>
      </footer>

      {/* Floating quick category drawer trigger for one-handed mobile use */}
      <div className="fixed right-4 bottom-5 z-40 flex items-center gap-2 sm:right-6 sm:bottom-6">
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Back to top"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-white text-primary shadow-elevated transition hover:bg-secondary active:scale-95"
            >
              <ArrowUp className="h-4 w-4" />
            </motion.button>
          )}
        </AnimatePresence>

        {filteredSections.length > 1 && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-elevated transition hover:bg-primary/95 active:scale-95"
          >
            <ListFilter className="h-4 w-4 text-tertiary" />
            <span>Menu</span>
          </button>
        )}
      </div>

      {/* Quick Category Jump Modal / Bottom Sheet */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border)] bg-[#FBF8F1] shadow-elevated"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <div>
                  <h3 className="font-serif text-lg font-bold text-primary">
                    Browse Categories
                  </h3>
                  <p className="text-xs text-muted">
                    Jump directly to any section
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close categories"
                  className="rounded-full p-2 text-muted transition hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="max-h-[60vh] divide-y divide-[var(--border)]/60 overflow-y-auto px-2 py-2">
                {filteredSections.map((cat) => {
                  const isActive = cat.id === activeCategoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => scrollToCategory(cat.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-secondary"
                      }`}
                    >
                      <span className="font-medium">{cat.name}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-secondary text-primary"
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
