import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/auth";
import type { TueMinhDatabase, UserRole } from "@/types/tueminh";

export async function getSessionUser() {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get("tueminh_session")?.value);
}

export function hasRole(user: { role: UserRole } | null, ...roles: UserRole[]) {
  return !!user && roles.includes(user.role);
}

export function forbidden() {
  return NextResponse.json({ error: "Bạn cần đăng nhập bằng tài khoản có quyền quản trị." }, { status: 403 });
}

/** Chỉ admin được nhận thông tin hội viên, nhật ký và báo lỗi. */
export function publicDb(db: TueMinhDatabase, user: { role: UserRole } | null): TueMinhDatabase {
  if (hasRole(user, "admin")) return db;
  return { ...db, members: [], otpLogs: [], adminLogs: [], errorReports: [] };
}
