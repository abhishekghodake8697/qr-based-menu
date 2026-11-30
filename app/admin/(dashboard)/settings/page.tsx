import React from "react";
import { getAdminSession } from "@/lib/auth/credentials";
import { getGitHubConfigStatus } from "@/lib/github/client";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [session, status] = await Promise.all([
    getAdminSession(),
    Promise.resolve(getGitHubConfigStatus()),
  ]);

  return (
    <SettingsClient
      initialStatus={status}
      adminUsername={session?.sub || "Admin"}
    />
  );
}
