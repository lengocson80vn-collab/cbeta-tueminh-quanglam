import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { readDb } from "@/lib/db";
import { verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = readDb();
  const cookieStore = await cookies();
  const token = cookieStore.get("tueminh_session")?.value;
  const sessionUser = verifySessionToken(token);

  // Default to Admin preview session if cookie hasn't been explicitly cleared so Thầy can inspect Admin right away,
  // while still supporting real logout + Email->Phone OTP sign-in!
  const loggedOutFlag = cookieStore.get("tueminh_logged_out")?.value === "1";
  const user = sessionUser || (loggedOutFlag ? null : db.members[0]);

  return NextResponse.json({
    db,
    user,
  });
}
