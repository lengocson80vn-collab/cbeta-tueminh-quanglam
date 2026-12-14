import type { Metadata } from "next";
import React from "react";
import { loadDb } from "@/lib/store";
import { getSessionUser, hasRole, publicDb } from "@/lib/guard";
import { TueMinhApp } from "@/components/TueMinhApp";
import { AdminLogin } from "@/components/AdminLogin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Khu quản trị · Tuệ Minh", robots: { index: false, follow: false } };

export default async function QuanTriPage() {
  const session = await getSessionUser();

  if (!session || !hasRole(session, "admin", "editor")) {
    return <AdminLogin ready={(process.env.ADMIN_PASSWORD?.length ?? 0) >= 8} />;
  }

  const db = await loadDb();
  const user = db.members.find((m) => m.email === session.email) || { ...session, status: "Hoạt động" as const };
  return <TueMinhApp initialDb={publicDb(db, session)} initialUser={user} adminArea />;
}
