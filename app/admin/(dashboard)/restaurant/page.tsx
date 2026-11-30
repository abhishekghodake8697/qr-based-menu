import React from "react";
import { getMenuBundle } from "@/lib/github/data";
import { RestaurantSettingsClient } from "@/components/admin/RestaurantSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminRestaurantPage() {
  const bundle = await getMenuBundle({ fresh: true });

  return <RestaurantSettingsClient initialRestaurant={bundle.restaurant} />;
}
