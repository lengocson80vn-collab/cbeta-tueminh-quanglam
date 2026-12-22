import React from "react";
import { cookies } from "next/headers";
import { loadDb } from "@/lib/store";
import { verifySessionToken } from "@/lib/auth";
import { publicDb } from "@/lib/guard";
import { TueMinhApp } from "@/components/TueMinhApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await loadDb();
  const cookieStore = await cookies();
  const token = cookieStore.get("tueminh_session")?.value;
  const sessionUser = verifySessionToken(token);

  const initialUser = sessionUser
    ? db.members.find((m) => m.email === sessionUser.email) || {
        ...sessionUser,
        status: "Hoạt động" as const,
      }
    : null;

  const otpEnabled = Boolean(process.env.ZALO_ZNS_API_KEY?.trim());

  return <TueMinhApp initialDb={publicDb(db, sessionUser)} initialUser={initialUser} otpEnabled={otpEnabled} />;
}
