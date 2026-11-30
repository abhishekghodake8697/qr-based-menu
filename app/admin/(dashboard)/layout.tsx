import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/credentials";
import { getMenuBundle } from "@/lib/github/data";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Panel",
  robots: { index: false, follow: false },
};

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const bundle = await getMenuBundle({ fresh: true });

  return (
    <AdminShell
      username={session.sub}
      restaurant={bundle.restaurant}
      githubStatus={bundle.githubStatus}
      warning={bundle.warning}
    >
      {children}
    </AdminShell>
  );
}
