import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { loadDb } from "@/lib/store";
import { signSessionToken } from "@/lib/auth";

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "thichquanglam@gmail.com").trim().toLowerCase();
const digest = (s: string) => createHash("sha256").update(s).digest();

// Chặn dò mật khẩu: tối đa 5 lần sai trong 15 phút (tính trên mỗi máy chủ).
let failures: number[] = [];

export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD || "";
  if (expected.length < 8) {
    return NextResponse.json({ error: "Chưa đặt mật khẩu quản trị." }, { status: 503 });
  }

  const now = Date.now();
  failures = failures.filter((t) => now - t < 15 * 60 * 1000);
  if (failures.length >= 5) {
    return NextResponse.json({ error: "Sai quá nhiều lần. Vui lòng thử lại sau 15 phút." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const passwordOk = timingSafeEqual(digest(String(body.password || "")), digest(expected));
  if (email !== ADMIN_EMAIL || !passwordOk) {
    failures.push(now);
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: "Email hoặc mật khẩu không đúng." }, { status: 401 });
  }

  const member = (await loadDb()).members.find((m) => m.email.toLowerCase() === ADMIN_EMAIL);
  const token = signSessionToken({
    id: member?.id || "U-01",
    name: member?.name || "Quản trị viên",
    email: ADMIN_EMAIL,
    phone: member?.phone || "",
    role: "admin",
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set("tueminh_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
