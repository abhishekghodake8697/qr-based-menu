import React from "react";
import type { Metadata } from "next";
import { getMenuBundle } from "@/lib/github/data";
import { CustomerMenuShell } from "@/components/menu/CustomerMenuShell";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const bundle = await getMenuBundle();
  return {
    title: `${bundle.restaurant.name} | Digital Menu`,
    description: bundle.restaurant.description,
  };
}

export default async function CustomerMenuPage() {
  const bundle = await getMenuBundle();

  return (
    <CustomerMenuShell
      restaurant={bundle.restaurant}
      categories={bundle.categories}
      items={bundle.menu}
    />
  );
}
