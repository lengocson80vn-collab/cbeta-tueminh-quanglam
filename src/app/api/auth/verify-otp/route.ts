import { NextResponse } from "next/server";
import { readDb, writeDb, nowViTime } from "@/lib/db";
import { verifyOtpCode, signSessionToken, maskPhone } from "@/lib/auth";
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

    const db = readDb();
    let member: MemberAccount | undefined = db.members.find((m) => m.email.toLowerCase() === email);
    if (!member) {
      const isAdmin = email === "thichquanglam@gmail.com" || email.includes("guanglin") || email.includes("phiendichphatgiao") || email.endsWith("@quanglam.net");
      member = {
        id: `U-${String(db.members.length + 1).padStart(2, "0")}`,
        name: isAdmin ? "Thầy Thích Quảng Lâm" : `Hội viên (${email.split("@")[0]})`,
        email,
        phone: check.phone || "",
        role: isAdmin ? "admin" : "member",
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
    writeDb(db);

    const token = signSessionToken({
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      role: member.role,
    });

    const res = NextResponse.json({ ok: true, user: member, db });
    res.cookies.set("tueminh_session", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
    res.cookies.delete("tueminh_logged_out");
    return res;
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
