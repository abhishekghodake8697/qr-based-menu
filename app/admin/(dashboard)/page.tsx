import React from "react";
import { getMenuBundle } from "@/lib/github/data";
import { DashboardClient } from "@/components/admin/DashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const bundle = await getMenuBundle({ fresh: true });

  return (
    <DashboardClient
      initialItems={bundle.menu}
      categories={bundle.categories}
      restaurant={bundle.restaurant}
    />
  );
}
