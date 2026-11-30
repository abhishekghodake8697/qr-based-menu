import React from "react";
import { getMenuBundle } from "@/lib/github/data";
import { CategoriesClient } from "@/components/admin/CategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const bundle = await getMenuBundle({ fresh: true });

  return (
    <CategoriesClient
      initialCategories={bundle.categories}
      initialItems={bundle.menu}
    />
  );
}
