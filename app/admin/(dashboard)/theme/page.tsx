import React from "react";
import { getMenuBundle } from "@/lib/github/data";
import { resolveTheme } from "@/lib/theme";
import { ThemeSettingsClient } from "@/components/admin/ThemeSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminThemePage() {
  const bundle = await getMenuBundle({ fresh: true });
  const initialTheme = resolveTheme(bundle.restaurant.theme);

  return (
    <ThemeSettingsClient
      restaurant={bundle.restaurant}
      initialTheme={initialTheme}
    />
  );
}
