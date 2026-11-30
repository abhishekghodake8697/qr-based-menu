"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Clock,
  Instagram,
  Leaf,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import type { RestaurantInfo } from "@/types";
import { TathastuBrandMark } from "@/components/ui/TathastuBrandMark";
import { VegIndicator } from "@/components/ui/VegIndicator";

interface RestaurantHeaderProps {
  restaurant: RestaurantInfo;
}

export function RestaurantHeader({ restaurant }: RestaurantHeaderProps) {
  const hasHours = Boolean(restaurant.openingTime || restaurant.closingTime);
  const hoursLabel =
    restaurant.openingTime && restaurant.closingTime
      ? `${restaurant.openingTime} – ${restaurant.closingTime}`
      : restaurant.openingTime || restaurant.closingTime;

  const whatsappDigits = restaurant.whatsapp.replace(/[^\d]/g, "");

  return (
    <motion.header
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="relative overflow-hidden border-b border-[var(--border)] bg-gradient-to-b from-[#F4EFE2] via-[#FBF8F1] to-[#FBF8F1]"
    >
      {/* Subtle botanical top border accent */}
      <div className="h-1.5 w-full bg-gradient-to-r from-primary via-tertiary to-primary" />

      <div className="mx-auto max-w-5xl px-4 pt-7 pb-6 sm:px-6 sm:pt-10 sm:pb-8">
        <div className="flex flex-col items-center text-center">
          <TathastuBrandMark
            logo={restaurant.logo}
            name={restaurant.name}
            size="lg"
            className="ring-4 ring-white/80"
          />

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white/90 px-3.5 py-1 shadow-sm">
            <VegIndicator showLabel={false} size="sm" />
            <span className="text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
              100% Pure Vegetarian Kitchen
            </span>
            <Leaf className="h-3.5 w-3.5 text-primary/70" />
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-primary sm:text-4xl md:text-5xl">
            {restaurant.name}
          </h1>

          {restaurant.description && (
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              {restaurant.description}
            </p>
          )}

          {/* Subtle dining details row */}
          {(hasHours ||
            restaurant.address ||
            restaurant.phone ||
            restaurant.whatsapp ||
            restaurant.googleMapsUrl ||
            restaurant.instagramUrl) && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-muted">
              {hasHours && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/80 px-3 py-1.5 font-medium text-foreground">
                  <Clock className="h-3.5 w-3.5 text-tertiary" />
                  {hoursLabel}
                </span>
              )}

              {restaurant.address && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/80 px-3 py-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="max-w-[260px] truncate">
                    {restaurant.address}
                  </span>
                </span>
              )}

              {restaurant.phone && (
                <a
                  href={`tel:${restaurant.phone.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/80 px-3 py-1.5 font-medium text-primary transition hover:border-primary/40 hover:bg-white"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>{restaurant.phone}</span>
                </a>
              )}

              {whatsappDigits && (
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/80 px-3 py-1.5 font-medium text-primary transition hover:border-primary/40 hover:bg-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}

              {restaurant.googleMapsUrl && (
                <a
                  href={restaurant.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/80 px-3 py-1.5 font-medium text-primary transition hover:border-primary/40 hover:bg-white"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Directions</span>
                </a>
              )}

              {restaurant.instagramUrl && (
                <a
                  href={restaurant.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/80 px-3 py-1.5 font-medium text-primary transition hover:border-primary/40 hover:bg-white"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  <span>Instagram</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.header>
  );
}
