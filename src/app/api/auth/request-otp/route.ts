import { NextResponse } from "next/server";
import { readDb, writeDb, nowViTime } from "@/lib/db";
import { issueOtp, maskPhone } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    if (!email || !phone) {
      return NextResponse.json({ error: "Vui lòng nhập đầy đủ Email và Số điện thoại." }, { status: 400 });
    }

    const { code, expiresInSec, channel } = issueOtp(email, phone);
    const db = readDb();
    db.otpLogs.unshift({
      time: nowViTime(),
      email,
      phone: maskPhone(phone),
      channel,
      result: "Đã phát mã OTP (6 số)",
    });
    writeDb(db);

    return NextResponse.json({
      ok: true,
      expiresInSec,
      channel,
      maskedPhone: maskPhone(phone),
      // Sandbox preview OTP (omitted automatically when live Zalo ZNS gateway is configured via env)
      sandboxCode: process.env.ZALO_ZNS_API_KEY ? undefined : code,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
