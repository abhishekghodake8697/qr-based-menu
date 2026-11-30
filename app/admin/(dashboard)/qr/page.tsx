import React from "react";
import { getMenuBundle } from "@/lib/github/data";
import { resolveServerAppOrigin } from "@/lib/url";
import { QrCodeClient } from "@/components/admin/QrCodeClient";

export const dynamic = "force-dynamic";

export default async function AdminQrPage() {
  const [bundle, origin] = await Promise.all([
    getMenuBundle({ fresh: true }),
    resolveServerAppOrigin(),
  ]);

  return <QrCodeClient restaurant={bundle.restaurant} serverOrigin={origin} />;
}
