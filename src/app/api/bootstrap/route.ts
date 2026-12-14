import { NextResponse } from "next/server";
import { loadDb } from "@/lib/store";
import { getSessionUser, publicDb } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await loadDb();
  const user = await getSessionUser();

  return NextResponse.json({
    db: publicDb(db, user),
    user,
  });
}
