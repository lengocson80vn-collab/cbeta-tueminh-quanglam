import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getSessionUser, publicDb } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = readDb();
  const user = await getSessionUser();

  return NextResponse.json({
    db: publicDb(db, user),
    user,
  });
}
