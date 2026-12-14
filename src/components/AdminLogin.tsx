"use client";

import React, { useState } from "react";

const field = "w-full px-3 py-2.5 rounded-lg border border-[#5F3D23] text-sm focus:outline-none focus:ring-2 focus:ring-[#F5C663]";

export function AdminLogin({ ready }: { ready: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        window.location.reload();
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Không đăng nhập được.");
    } catch {
      setError("Mất kết nối. Vui lòng thử lại.");
    }
    setBusy(false);
  };

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-20">
      <h1 className="text-center text-xl font-extrabold text-[#F2BE5C]">Khu quản trị Tuệ Minh</h1>
      {!ready && (
        <p className="mt-3 rounded-lg border border-[#5F3D23] bg-white p-3 text-xs">
          Chưa đặt mật khẩu quản trị. Vào Vercel, thêm biến ADMIN_PASSWORD (từ 8 ký tự) rồi Redeploy.
        </p>
      )}
      <form onSubmit={submit} className="mt-5 space-y-3">
        <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email quản trị" aria-label="Email quản trị" className={field} />
        <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mật khẩu" aria-label="Mật khẩu" className={field} />
        {error && <p role="alert" className="text-xs text-[#F0A94B]">{error}</p>}
        <button type="submit" disabled={busy || !ready} className="w-full py-2.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white text-sm font-bold cursor-pointer disabled:opacity-50">
          {busy ? "Đang kiểm tra..." : "Đăng nhập"}
        </button>
      </form>
      <a href="/" className="mt-6 block text-center text-sm underline text-[#F2BE5C]">← Về trang chủ</a>
    </main>
  );
}
