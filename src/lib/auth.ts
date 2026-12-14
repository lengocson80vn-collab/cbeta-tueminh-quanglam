import crypto from "crypto";
import type { MemberAccount } from "@/types/tueminh";

interface PendingOtp {
  email: string;
  phone: string;
  code: string;
  expiresAt: number;
}

const SESSION_SECRET = process.env.SESSION_SECRET ||
  (process.env.NODE_ENV === "production" ? crypto.randomBytes(32).toString("hex") : "dev-only-secret");
const otpStore = new Map<string, PendingOtp>();

export function issueOtp(email: string, phone: string): { code: string; expiresInSec: number; channel: string } {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const ttlSec = 60;
  otpStore.set(email.toLowerCase().trim(), {
    email: email.toLowerCase().trim(),
    phone: phone.trim(),
    code,
    expiresAt: Date.now() + ttlSec * 1000,
  });

  // In production: wire Zalo ZNS OTP / eSMS / SpeedSMS via env vars
  const channel = process.env.ZALO_ZNS_API_KEY ? "Zalo ZNS OTP (Live)" : "Zalo ZNS / SMS (Sandbox)";
  return { code, expiresInSec: ttlSec, channel };
}

export function verifyOtpCode(email: string, code: string): { ok: boolean; error?: string; phone?: string } {
  const key = email.toLowerCase().trim();
  const entry = otpStore.get(key);
  if (!entry) return { ok: false, error: "Chưa có mã OTP cho email này hoặc mã đã được sử dụng." };
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(key);
    return { ok: false, error: "Mã OTP đã hết hạn (60 giây). Vui lòng gửi lại." };
  }
  if (entry.code !== code.trim()) {
    return { ok: false, error: "Mã OTP không chính xác." };
  }
  otpStore.delete(key);
  return { ok: true, phone: entry.phone };
}

export function signSessionToken(user: Pick<MemberAccount, "id" | "name" | "email" | "phone" | "role">): string {
  const payload = Buffer.from(JSON.stringify(user)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string | null): Pick<MemberAccount, "id" | "name" | "email" | "phone" | "role"> | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
  } catch {
    return null;
  }
}

export function maskPhone(phone: string): string {
  const clean = phone.trim();
  if (clean.length < 7) return clean;
  return `${clean.slice(0, 4)} *** ${clean.slice(-3)}`;
}
