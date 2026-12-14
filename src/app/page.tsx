import React from "react";
import { cookies } from "next/headers";
import { readDb } from "@/lib/db";
import { verifySessionToken } from "@/lib/auth";
import { TueMinhApp } from "@/components/TueMinhApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = readDb();
  const cookieStore = await cookies();
  const token = cookieStore.get("tueminh_session")?.value;
  const sessionUser = verifySessionToken(token);
  const loggedOutFlag = cookieStore.get("tueminh_logged_out")?.value === "1";

  const initialUser = sessionUser
    ? db.members.find((m) => m.email === sessionUser.email) || {
        ...sessionUser,
        status: "Hoạt động" as const,
      }
    : loggedOutFlag
      ? null
      : db.members[0];

  return <TueMinhApp initialDb={db} initialUser={initialUser} />;
}
