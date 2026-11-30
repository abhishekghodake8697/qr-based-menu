import React, { Suspense } from "react";
import { getMenuBundle } from "@/lib/github/data";
import { MenuManagerClient } from "@/components/admin/MenuManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  const bundle = await getMenuBundle({ fresh: true });

  return (
    <Suspense fallback={null}>
      <MenuManagerClient
        initialItems={bundle.menu}
        categories={bundle.categories}
      />
    </Suspense>
  );
}
