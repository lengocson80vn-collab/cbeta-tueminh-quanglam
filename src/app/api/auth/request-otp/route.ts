import { NextResponse } from "next/server";
import { nowViTime } from "@/lib/db";
import { openDb } from "@/lib/store";
import { issueOtp, maskPhone } from "@/lib/auth";

export async function POST(req: Request) {
  // Chưa nối cổng gửi Zalo ZNS / SMS: trên bản chạy thật không phát mã, không trả mã về trình duyệt.
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Đăng nhập tạm thời chưa mở. Cổng gửi mã OTP đang được thiết lập." }, { status: 503 });
  }
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    if (!email || !phone) {
      return NextResponse.json({ error: "Vui lòng nhập đầy đủ Email và Số điện thoại." }, { status: 400 });
    }

    const { code, expiresInSec, channel } = issueOtp(email, phone);
    const { db, save } = await openDb();
    db.otpLogs.unshift({
      time: nowViTime(),
      email,
      phone: maskPhone(phone),
      channel,
      result: "Đã phát mã OTP (6 số)",
    });
    await save();

    return NextResponse.json({
      ok: true,
      expiresInSec,
      channel,
      maskedPhone: maskPhone(phone),
      // Chỉ tới được đây khi chạy thử trên máy (không phải production)
      sandboxCode: code,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
