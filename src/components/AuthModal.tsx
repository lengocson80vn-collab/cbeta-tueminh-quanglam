"use client";

import React, { useEffect, useState } from "react";
import { X, ShieldCheck, Smartphone, LogOut } from "lucide-react";
import type { MemberAccount, TueMinhDatabase } from "@/types/tueminh";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: MemberAccount | null;
  onAuthenticated: (user: MemberAccount | null, db?: TueMinhDatabase) => void;
  showToast: (msg: string) => void;
}

export function AuthModal({ open, onClose, user, onAuthenticated, showToast }: AuthModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("guanglin@phiendichphatgiao.com");
  const [phone, setPhone] = useState("0909 123 678");
  const [otp, setOtp] = useState("");
  const [sandboxOtp, setSandboxOtp] = useState<string | null>(null);
  const [channelInfo, setChannelInfo] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  if (!open) return null;

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Không gửi được mã OTP");
        return;
      }
      setChannelInfo(`${data.channel} → ${data.maskedPhone}`);
      if (data.sandboxCode) {
        setSandboxOtp(data.sandboxCode);
        setOtp(data.sandboxCode);
      }
      setCountdown(data.expiresInSec || 60);
      setStep(2);
      showToast("Đã gửi mã OTP 6 số về Số điện thoại!");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Mã OTP không hợp lệ");
        return;
      }
      onAuthenticated(data.user, data.db);
      setStep(1);
      onClose();
      showToast(`Đăng nhập thành công: ${data.user.name}`);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    onAuthenticated(null);
    setStep(1);
    showToast("Đã đăng xuất. Thầy có thể thử đăng nhập lại bằng Email → OTP điện thoại.");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-white border border-[#DCE3DE] shadow-2xl overflow-hidden text-xs">
        <div className="px-4 py-3 buddhist-banner-bg text-white flex justify-between items-center border-b-2 border-[#00843D]">
          <div>
            <h3 className="text-sm font-bold text-[#FFE7A8]">Đăng nhập Hội viên &amp; Quản trị</h3>
            <p className="text-[11px] text-white/85">Xác thực Email → gửi mã OTP 6 số về Số điện thoại</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 hover:text-[#F5C663] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {user ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-[#E8F5EE] border border-[#00843D]/30 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-sm text-[#00843D]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{user.name}</span>
                </div>
                <div>Email: <strong>{user.email}</strong></div>
                <div>Số điện thoại OTP: <strong className="font-mono">{user.phone}</strong></div>
                <div>Vai trò hệ thống: <span className="px-2 py-0.5 rounded bg-[#8E1B22] text-white font-semibold uppercase text-[10px]">{user.role}</span></div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="w-full py-2 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất (để kiểm tra lại quy trình Email + OTP)</span>
              </button>
            </div>
          ) : step === 1 ? (
            <>
              <div className="p-2.5 rounded-lg bg-[#F7F8F5] border border-[#DCE3DE] space-y-1.5">
                <div className="font-semibold text-[#5C6B62]">Chọn nhanh tài khoản mẫu:</div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("guanglin@phiendichphatgiao.com");
                      setPhone("0909 123 678");
                    }}
                    className="px-2.5 py-1 rounded bg-[#E8F5EE] text-[#00843D] font-semibold border border-[#00843D]/30 cursor-pointer"
                  >
                    Thầy GUANGLIN (Admin)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("minhtam.phattu@gmail.com");
                      setPhone("0912 456 889");
                    }}
                    className="px-2.5 py-1 rounded bg-white border border-[#DCE3DE] cursor-pointer"
                  >
                    Hội viên Phật tử
                  </button>
                </div>
              </div>

              <form onSubmit={requestOtp} className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="font-semibold">Email tài khoản</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE3DE] focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold">Số điện thoại nhận mã OTP (Zalo ZNS / SMS)</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE3DE] font-mono focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-lg bg-[#00843D] hover:bg-[#006830] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Đang phát mã OTP..." : "Gửi mã OTP 6 số về Số điện thoại"}
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-[#E8F5EE] border border-[#00843D]/40 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#00843D]">
                  <Smartphone className="w-4 h-4" />
                  <span>{channelInfo}</span>
                </div>
                {sandboxOtp && (
                  <div>
                    Mã xác thực OTP (Chế độ thử nghiệm): <strong className="font-mono text-base text-[#8E1B22]">{sandboxOtp}</strong>
                  </div>
                )}
              </div>

              <form onSubmit={verifyOtp} className="space-y-2.5">
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#DCE3DE] text-center font-mono text-lg tracking-[0.35em]"
                />
                <div className="flex justify-between text-[#5C6B62]">
                  <span>Hiệu lực còn lại: <strong>{countdown > 0 ? `${countdown} giây` : "Hết hạn"}</strong></span>
                  <button type="button" onClick={() => setStep(1)} className="text-[#00843D] font-semibold cursor-pointer">
                    Quay lại
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-lg bg-[#00843D] hover:bg-[#006830] text-white font-bold cursor-pointer"
                >
                  {loading ? "Đang xác thực..." : "Xác nhận Đăng nhập"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
