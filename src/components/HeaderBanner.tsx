"use client";

import React, { useEffect, useState } from "react";
import { Search, BookOpen, Library, BookMarked, PenTool, ShieldCheck, Layers, UserCheck, LogIn, Menu, X } from "lucide-react";
import { I18N } from "@/lib/constants";
import { tx } from "@/lib/ui-i18n";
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
  otpEnabled?: boolean;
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
  otpEnabled = false,
}: HeaderBannerProps) {
  const [headerQuery, setHeaderQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = I18N[uiLang] || I18N.vi;

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch(headerQuery.trim() || "Tứ Thánh đế");
    setMobileMenuOpen(false);
  };

  type NavItem = { id: ActiveView; label: string; icon: React.ReactNode; badge?: string };
  const publicItems: NavItem[] = [
    { id: "home", label: t.nav_home, icon: null },
    { id: "reader", label: t.nav_reader, icon: <BookOpen className="w-4 h-4" /> },
    { id: "search", label: t.nav_search, icon: <Search className="w-4 h-4" /> },
    { id: "dict", label: t.nav_dict, icon: <BookMarked className="w-4 h-4" /> },
    { id: "scholar", label: t.nav_scholar, icon: <Library className="w-4 h-4" /> },
  ];
  const adminItems: NavItem[] = [
    { id: "studio", label: t.nav_studio, icon: <PenTool className="w-4 h-4" />, badge: repoBadge },
    { id: "admin", label: t.nav_admin, icon: <ShieldCheck className="w-4 h-4" />, badge: String(socialQueueCount) },
  ];
  // Khu quản trị có thêm Từ điển và Thư viện để sửa, xoá
  const navItems = adminArea
    ? [...adminItems, ...publicItems.filter((i) => i.id === "dict" || i.id === "scholar")]
    : publicItems;

  const extraLinks: [string, string][] = [
    ["/dai-tang", t.nav_daitang || "Đại Tạng chữ Hán"],
    ["/tra-cuu-cbeta", t.nav_cbeta || "Tra cứu CBETA"],
    ["/lo-trinh", t.nav_path || "Lộ trình & So sánh"],
    ["/huong-dan", t.nav_guide || "Hướng dẫn"],
    ...(adminArea ? ([["/quan-tri/dai-tang", "Nhập kinh hàng loạt"]] as [string, string][]) : []),
  ];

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

        <div className="max-w-[1340px] mx-auto px-3 sm:px-4 py-2 lg:py-3.5 space-y-2 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-3 relative z-10">
          {/* Row 1: Logo + Title + Mobile Menu Toggle */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="flex items-center gap-2.5 sm:gap-3 text-left group cursor-pointer min-w-0 min-h-[44px]"
            >
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#8E1B22] border-2 border-[#F5C663] shadow-md flex items-center justify-center shrink-0">
                <svg viewBox="0 0 64 64" className="w-7 h-7 sm:w-9 sm:h-9 text-[#FFE7A8]" fill="none">
                  <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 2" />
                  <path d="M32 13C26 23 25 33 32 45C39 33 38 23 32 13Z" fill="currentColor" fillOpacity="0.92" />
                  <path d="M32 45C22 39 16 31 15 21C23 24 28 33 32 45Z" fill="currentColor" fillOpacity="0.72" />
                  <path d="M32 45C42 39 48 31 49 21C41 24 36 33 32 45Z" fill="currentColor" fillOpacity="0.72" />
                  <path d="M14 47H50" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-base lg:text-xl font-extrabold tracking-wide text-[#FFE7A8] drop-shadow-sm sutra-serif group-hover:text-white transition leading-tight">
                  {t.org_top}
                </div>
                <div className="hidden sm:block text-[11px] font-semibold tracking-wider text-[#FFE7A8]/90 uppercase mt-0.5">
                  {t.org_sub}
                </div>
              </div>
            </button>

            {/* Mobile Hamburger Button (D2) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={tx(uiLang, "Mở danh mục trang", "Open navigation menu", "開啟導覽選單")}
              className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] border border-[#F5C663]/60 text-[#FFE7A8] text-xs font-bold shrink-0 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              <span>{tx(uiLang, "Menu", "Menu", "選單")}</span>
            </button>
          </div>

          {/* Row 2 on Mobile (single aligned row: Search + Language) / Right controls on Desktop */}
          <div className="flex items-center gap-2 lg:ml-auto w-full lg:w-auto">
            <form
              onSubmit={submitSearch}
              className="flex flex-1 lg:flex-none items-center bg-white rounded-lg overflow-hidden shadow-sm border border-[#D4B47C]"
            >
              <input
                type="text"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder={tx(uiLang, "Tìm kinh, từ khóa...", "Search sutras, terms...", "搜尋經典、詞彙...")}
                aria-label={tx(uiLang, "Tìm kiếm toàn tạng", "Search entire canon", "全藏檢索")}
                className="flex-1 min-w-0 lg:w-52 px-2.5 min-h-[44px] lg:min-h-[38px] text-sm lg:text-xs bg-white !text-[#23150B] placeholder:text-[#785E45] focus:outline-none"
              />
              <button
                type="submit"
                aria-label={tx(uiLang, "Tìm kiếm toàn tạng", "Search entire canon", "全藏檢索")}
                className="px-3 min-h-[44px] lg:min-h-[38px] min-w-[44px] flex items-center justify-center bg-[#8E1B22] hover:bg-[#70141A] text-[#FFE7A8] transition cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>

            <select
              value={uiLang}
              onChange={(e) => setUiLang(e.target.value as UILang)}
              aria-label={tx(uiLang, "Ngôn ngữ giao diện", "Interface language", "介面語言")}
              className="px-2 min-h-[44px] lg:min-h-[38px] rounded-lg bg-[#FFF8EB] border border-[#D4B47C] !text-[#23150B] text-xs font-bold cursor-pointer shrink-0"
            >
              <option value="vi">Tiếng Việt</option>
              <option value="zh">繁體中文</option>
              <option value="en">English</option>
            </select>

            {(otpEnabled || user) && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3 min-h-[44px] lg:min-h-[38px] rounded-lg bg-[#B45309] hover:bg-[#92400E] border border-[#F5C663]/50 text-white text-xs font-semibold shadow-sm transition cursor-pointer shrink-0"
              >
                {user ? <UserCheck className="w-4 h-4 text-[#FFE7A8]" /> : <LogIn className="w-4 h-4" />}
                <span className="max-w-[120px] truncate">
                  {user ? `${user.name} (${user.role === "admin" ? "Admin" : "Hội viên"})` : t.btn_login}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE VERTICAL MENU DRAWER (D2: All 10 items clearly visible & highlighted) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Danh mục chính"
          className="lg:hidden bg-[#6E1218] text-white border-b-2 border-[#E0A94A] px-3 py-2.5 space-y-1 shadow-lg"
        >
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenSelector();
            }}
            className="w-full flex items-center gap-2 px-3 min-h-[44px] rounded-lg text-sm font-bold bg-[#4A1A0C] hover:bg-[#361106] border border-[#F5C663]/50 text-[#FFE7A8] cursor-pointer"
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>{t.nav_selector}</span>
          </button>

          {adminArea && (
            <div className="flex gap-2">
              <a
                href="/"
                className="flex-1 flex items-center justify-center px-3 min-h-[44px] rounded-lg text-sm font-bold bg-[#8E1B22] text-[#FFE7A8]"
              >
                ← Về trang chính
              </a>
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  window.location.reload();
                }}
                className="px-3 min-h-[44px] rounded-lg text-sm font-bold bg-[#4A1A0C] text-[#FFE7A8] cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>
          )}

          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 min-h-[44px] rounded-lg text-sm font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#FAF3E3] !text-[#8E1B22] border-l-4 border-[#D97706] shadow-xs"
                    : "text-white hover:bg-[#8E1B22]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-mono ${
                      active ? "bg-[#8E1B22] text-white" : "bg-[#4A1A0C] text-[#FFE7A8]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-1 border-t border-white/15 space-y-1">
            {extraLinks.map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center px-3 min-h-[44px] rounded-lg text-sm font-bold text-white hover:bg-[#8E1B22]"
              >
                {label}
              </a>
            ))}
          </div>
        </nav>
      )}

      {/* DESKTOP HORIZONTAL NAVIGATION BAR (lg+) */}
      <nav aria-label="Điều hướng chính" className="hidden lg:block bg-[#8E1B22] text-white border-b-2 border-[#5E1116]">
        <div className="max-w-[1340px] mx-auto px-4 flex flex-wrap items-center justify-center gap-1 py-1.5">
          <button
            type="button"
            onClick={onOpenSelector}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded text-xs font-bold uppercase tracking-wide bg-[#4A1A0C] hover:bg-[#361106] border border-[#F5C663]/40 text-[#FFE7A8] transition cursor-pointer shrink-0 mr-1"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t.nav_selector}</span>
          </button>

          {adminArea && (
            <a href="/" className="px-2.5 min-h-[38px] inline-flex items-center rounded text-xs font-bold uppercase tracking-wide text-[#FFE7A8] hover:bg-[#70141A]">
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
              className="px-2.5 min-h-[38px] inline-flex items-center rounded text-xs font-bold uppercase tracking-wide text-[#FFE7A8] hover:bg-[#70141A] cursor-pointer"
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
                className={`inline-flex items-center gap-1.5 px-2.5 min-h-[38px] rounded text-xs font-bold uppercase tracking-wide transition cursor-pointer ${
                  active
                    ? "bg-[#FAF3E3] !text-[#8E1B22] shadow-sm"
                    : "text-white hover:bg-[#70141A]"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                      active ? "bg-[#8E1B22] text-white" : "bg-[#631116] text-[#FFE7A8]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {extraLinks.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="px-2.5 min-h-[38px] inline-flex items-center rounded text-xs font-bold uppercase tracking-wide text-[#FFE7A8] hover:bg-[#70141A]"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}
