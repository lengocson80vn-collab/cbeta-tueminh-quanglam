"use client";

import React, { useState } from "react";
import { ScrollText, Search, BookOpen, Library, BookMarked, PenTool, ShieldCheck, Layers, UserCheck, LogIn } from "lucide-react";
import { I18N } from "@/lib/constants";
import type { MemberAccount, UILang } from "@/types/tueminh";

export type ActiveView = "home" | "reader" | "search" | "dict" | "scholar" | "studio" | "admin";

interface HeaderBannerProps {
  uiLang: UILang;
  setUiLang: (l: UILang) => void;
  activeView: ActiveView;
  onNavigate: (v: ActiveView) => void;
  onOpenSelector: () => void;
  onQuickSearch: (q: string) => void;
  user: MemberAccount | null;
  onOpenAuth: () => void;
  repoBadge: string;
  socialQueueCount: number;
  adminArea?: boolean;
}

export function HeaderBanner({
  uiLang,
  setUiLang,
  activeView,
  onNavigate,
  onOpenSelector,
  onQuickSearch,
  user,
  onOpenAuth,
  repoBadge,
  socialQueueCount,
  adminArea = false,
}: HeaderBannerProps) {
  const [headerQuery, setHeaderQuery] = useState("");
  const t = I18N[uiLang] || I18N.vi;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch(headerQuery.trim() || "Tứ Thánh đế");
  };

  type NavItem = { id: ActiveView; label: string; icon: React.ReactNode; badge?: string };
  const publicItems: NavItem[] = [
    { id: "home", label: t.nav_home, icon: null },
    { id: "reader", label: t.nav_reader, icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: "search", label: t.nav_search, icon: <Search className="w-3.5 h-3.5" /> },
    { id: "dict", label: t.nav_dict, icon: <BookMarked className="w-3.5 h-3.5" /> },
    { id: "scholar", label: t.nav_scholar, icon: <Library className="w-3.5 h-3.5" /> },
  ];
  const adminItems: NavItem[] = [
    { id: "studio", label: t.nav_studio, icon: <PenTool className="w-3.5 h-3.5" />, badge: repoBadge },
    { id: "admin", label: t.nav_admin, icon: <ShieldCheck className="w-3.5 h-3.5" />, badge: String(socialQueueCount) },
  ];
  // Khu quản trị có thêm Từ điển và Thư viện để sửa, xoá
  const navItems = adminArea
    ? [...adminItems, ...publicItems.filter((i) => i.id === "dict" || i.id === "scholar")]
    : publicItems;

  return (
    <header className="w-full shadow-md z-30">
      {/* TOP CEREMONIAL MAROON-BROWN & LOTUS GOLD BANNER */}
      <div className="buddhist-banner-bg text-white relative overflow-hidden border-b border-[#F5C663]/30">
        {/* Subtle Decorative Golden Lotus Watermark */}
        <svg
          className="pointer-events-none select-none hidden md:block absolute right-[24%] -bottom-6 w-56 h-36 opacity-20 text-[#F5C663]"
          viewBox="0 0 240 140"
          fill="none"
          aria-hidden="true"
        >
          <path d="M120 12C102 45 96 76 120 112C144 76 138 45 120 12Z" stroke="currentColor" strokeWidth="2.5" />
          <path d="M120 112C90 88 68 62 66 32C94 42 110 72 120 112Z" stroke="currentColor" strokeWidth="2.2" />
          <path d="M120 112C150 88 172 62 174 32C146 42 130 72 120 112Z" stroke="currentColor" strokeWidth="2.2" />
          <path d="M120 112C76 105 40 90 24 64C58 64 90 84 120 112Z" stroke="currentColor" strokeWidth="2" />
          <path d="M120 112C164 105 200 90 216 64C182 64 150 84 120 112Z" stroke="currentColor" strokeWidth="2" />
        </svg>

        <div className="max-w-[1340px] mx-auto px-4 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3 relative z-10">
          {/* Left Crimson & Gold Lotus Emblem + Ceremonial Gold Title */}
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="flex items-center gap-3.5 text-left group cursor-pointer"
          >
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#8E1B22] border-2 border-[#F5C663] shadow-lg flex items-center justify-center shrink-0">
              <svg viewBox="0 0 64 64" className="w-9 h-9 sm:w-10 sm:h-10 text-[#FFE7A8]" fill="none">
                <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 2" />
                <path d="M32 13C26 23 25 33 32 45C39 33 38 23 32 13Z" fill="currentColor" fillOpacity="0.92" />
                <path d="M32 45C22 39 16 31 15 21C23 24 28 33 32 45Z" fill="currentColor" fillOpacity="0.72" />
                <path d="M32 45C42 39 48 31 49 21C41 24 36 33 32 45Z" fill="currentColor" fillOpacity="0.72" />
                <path d="M14 47H50" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <div className="text-sm sm:text-lg lg:text-xl font-extrabold tracking-wide text-[#F5C663] drop-shadow-sm sutra-serif group-hover:text-[#FFE7A8] transition">
                {t.org_top}
              </div>
              <div className="text-[11px] sm:text-xs font-semibold tracking-wider text-[#FFE7A8]/90 uppercase mt-0.5">
                {t.org_sub}
              </div>
            </div>
          </button>

          {/* Right Global Search + 3-Language Switcher + Member OTP Button */}
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <form onSubmit={submitSearch} className="flex items-center bg-white rounded overflow-hidden shadow-sm border border-[#F5C663]/50">
              <input
                type="text"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Tìm kinh, Pāli, Hán, Việt..."
                className="w-40 sm:w-52 px-2.5 py-1.5 text-xs text-[#F3E6CC] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm toàn tạng"
                className="px-2.5 py-1.5 bg-[#8E1B22] hover:bg-[#70141A] text-[#FFE7A8] transition cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            <select
              value={uiLang}
              onChange={(e) => setUiLang(e.target.value as UILang)}
              aria-label="Ngôn ngữ giao diện"
              className="px-2 py-1.5 rounded bg-[#361106]/90 border border-[#F5C663]/50 text-[#FFE7A8] text-xs font-semibold cursor-pointer"
            >
              <option value="vi">🇻🇳 Tiếng Việt</option>
              <option value="zh">🇹🇼 繁體中文</option>
              <option value="en">🌐 English</option>
            </select>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#B45309] hover:bg-[#92400E] border border-[#F5C663]/50 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
            >
              {user ? <UserCheck className="w-3.5 h-3.5 text-[#FFE7A8]" /> : <LogIn className="w-3.5 h-3.5" />}
              <span className="max-w-[140px] truncate">
                {user ? `${user.name} (${user.role === "admin" ? "Admin" : "Hội viên"})` : t.btn_login}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* PRIMARY CEREMONIAL CRIMSON NAVIGATION BAR (Maroon + Crimson + Lotus Gold — Zero Green) */}
      <nav className="bg-[#8E1B22] text-white border-b-2 border-[#5E1116]">
        <div className="max-w-[1340px] mx-auto px-3 sm:px-4 flex items-center lg:justify-center gap-0.5 overflow-x-auto no-scrollbar whitespace-nowrap py-1">
          <button
            type="button"
            onClick={onOpenSelector}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded text-xs font-bold uppercase tracking-wide bg-[#4A1A0C] hover:bg-[#361106] border border-[#F5C663]/40 text-[#FFE7A8] transition cursor-pointer shrink-0 mr-1"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t.nav_selector}</span>
          </button>

          {adminArea && (
            <a href="/" className="px-2.5 py-2 rounded text-xs font-bold uppercase tracking-wide text-[#FFE7A8] hover:bg-[#70141A]">
              ← Về trang chính
            </a>
          )}
          {adminArea && (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.reload();
              }}
              className="px-2.5 py-2 rounded text-xs font-bold uppercase tracking-wide text-[#FFE7A8] hover:bg-[#70141A] cursor-pointer"
            >
              Đăng xuất
            </button>
          )}
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded text-xs font-bold uppercase tracking-wide transition cursor-pointer ${
                  active
                    ? "bg-[#2A170D] text-[#F2BE5C] shadow-sm"
                    : "text-white hover:bg-[#70141A]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                      active ? "bg-[#4A1A0C] text-[#FFE7A8]" : "bg-[#631116] text-[#FFE7A8]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {!adminArea && (
            <a href="/kinh-thu" className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded text-xs font-bold uppercase tracking-wide text-white hover:bg-[#70141A] transition">
              <ScrollText className="w-3.5 h-3.5" />
              <span>{t.nav_source}</span>
            </a>
          )}
          {[
            ["/dai-tang", "Đại Tạng chữ Hán"],
            ["/tra-cuu-cbeta", "Tra cứu CBETA"],
            ["/lo-trinh", "Lộ trình & So sánh"],
            ["/huong-dan", "Giới thiệu & Hướng dẫn"],
            ...(adminArea ? [["/quan-tri/dai-tang", "Nhập kinh hàng loạt"]] : []),
          ].map(([href, label]) => (
            <a key={href} href={href} className="px-2.5 py-2 rounded text-xs font-bold uppercase tracking-wide text-[#FFE7A8] hover:bg-[#70141A]">
              {label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}
