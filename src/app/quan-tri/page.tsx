import type { Metadata } from "next";
import React from "react";
import { readDb } from "@/lib/db";
import { getSessionUser, hasRole, publicDb } from "@/lib/guard";
import { TueMinhApp } from "@/components/TueMinhApp";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Khu quản trị · Tuệ Minh", robots: { index: false, follow: false } };

export default async function QuanTriPage() {
  const session = await getSessionUser();

  if (!session || !hasRole(session, "admin", "editor")) {
    return (
      <main className="mx-auto max-w-lg px-4 py-20 text-center text-[#361106]">
        <h1 className="text-xl font-extrabold text-[#8E1B22]">Khu quản trị Tuệ Minh</h1>
        <p className="mt-3 text-sm">
          Chỉ tài khoản quản trị được vào. Đăng nhập tạm thời chưa mở vì chưa có cổng gửi mã OTP.
        </p>
        <a href="/" className="mt-6 inline-block underline text-[#8E1B22]">← Về trang chủ</a>
      </main>
    );
  }

  const db = readDb();
  const user = db.members.find((m) => m.email === session.email) || { ...session, status: "Hoạt động" as const };
  return <TueMinhApp initialDb={publicDb(db, session)} initialUser={user} adminArea />;
}
