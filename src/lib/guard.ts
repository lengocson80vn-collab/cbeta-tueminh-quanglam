import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/auth";
import type { TueMinhDatabase, UserRole } from "@/types/tueminh";

/**
 * CHẾ ĐỘ MỞ TẠM THỜI: khi ADMIN_OPEN=1, không cần mật khẩu — ai vào /quan-tri cũng có quyền quản trị
 * (để chủ trang chủ động đăng và cập nhật dữ liệu). Xoá biến này (hoặc đặt 0) để bật lại mật khẩu.
 */
export const adminOpen = () => process.env.ADMIN_OPEN === "1";

export async function getSessionUser() {
  if (adminOpen()) {
    return {
      id: "U-01",
      name: "Quản trị viên",
      email: (process.env.ADMIN_EMAIL || "thichquanglam@gmail.com").trim().toLowerCase(),
      phone: "",
      role: "admin" as UserRole,
    };
  }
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
