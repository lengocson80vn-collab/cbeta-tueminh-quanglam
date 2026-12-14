import { NextResponse } from "next/server";
import { nowViTime } from "@/lib/db";
import { openDb } from "@/lib/store";
import { verifyOtpCode, signSessionToken, maskPhone } from "@/lib/auth";
import { publicDb } from "@/lib/guard";
import type { MemberAccount } from "@/types/tueminh";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "").trim();

    const check = verifyOtpCode(email, code);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 401 });
    }

    const { db, save } = await openDb();
    let member: MemberAccount | undefined = db.members.find((m) => m.email.toLowerCase() === email);
    const digits = (v: string) => v.replace(/\D/g, "");
    if (member && digits(member.phone) !== digits(check.phone || "")) {
      return NextResponse.json({ error: "Số điện thoại không khớp với tài khoản." }, { status: 401 });
    }
    if (member?.status === "Tạm khóa") {
      return NextResponse.json({ error: "Tài khoản đang tạm khóa." }, { status: 403 });
    }
    if (!member) {
      member = {
        id: `U-${String(db.members.length + 1).padStart(2, "0")}`,
        name: `Hội viên (${email.split("@")[0]})`,
        email,
        phone: check.phone || "",
        role: "member",
        status: "Hoạt động",
      };
      db.members.unshift(member);
    }

    db.otpLogs.unshift({
      time: nowViTime(),
      email,
      phone: maskPhone(member.phone),
      channel: "Xác thực OTP",
      result: "Đăng nhập thành công",
    });
    await save();

    const token = signSessionToken({
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      role: member.role,
    });

    const res = NextResponse.json({ ok: true, user: member, db: publicDb(db, member) });
    res.cookies.set("tueminh_session", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
    res.cookies.delete("tueminh_logged_out");
    return res;
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
