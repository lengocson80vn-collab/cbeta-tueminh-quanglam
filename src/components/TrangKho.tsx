"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, Layers } from "lucide-react";
import { I18N } from "@/lib/constants";
import { tr, tx, useUiLang } from "@/lib/ui-i18n";
import type { UILang } from "@/types/tueminh";

/** Khung chung cho các trang Đại Tạng, Tra cứu CBETA, Kinh Pāli, Lộ trình và Hướng dẫn (D2 & B4: dùng chung 1 menu đủ 10 mục và đồng bộ ngôn ngữ). */
export function TrangKho({
  tieuDe,
  footerText,
  children,
}: {
  tieuDe: string;
  footerText?: string;
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [uiLang, setUiLang] = useUiLang();
  const pathname = usePathname() || "";

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const t = I18N[uiLang] || I18N.vi;
  const displayTitle = tr(uiLang, tieuDe);

  // D2: Menu thống nhất đủ 10 mục cho mọi trang con (/dai-tang, /tra-cuu-cbeta, /lo-trinh, /huong-dan, /kinh-pali)
  const allLinks: { href: string; label: string; isSelector?: boolean }[] = [
    { href: "/?open=selector", label: t.nav_selector, isSelector: true },
    { href: "/", label: t.nav_home },
    { href: "/?view=reader", label: t.nav_reader },
    { href: "/?view=search", label: t.nav_search },
    { href: "/?view=dict", label: t.nav_dict },
    { href: "/?view=scholar", label: t.nav_scholar },
    { href: "/dai-tang", label: t.nav_daitang },
    { href: "/tra-cuu-cbeta", label: t.nav_cbeta },
    { href: "/lo-trinh", label: t.nav_path },
    { href: "/huong-dan", label: t.nav_guide },
  ];

  const isActive = (href: string) => {
    if (href === "/" || href.startsWith("/?")) return false;
    return pathname.startsWith(href);
  };

  return (
    <div className="flex-1 text-xs text-[#F3E6CC]">
      <header className="buddhist-banner-bg border-b-2 border-[#E0A94A] no-print">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-2">
          <a href="/" className="min-w-0">
            <strong className="text-sm sm:text-base text-[#FFE7A8] leading-snug line-clamp-2 block">
              {displayTitle}
            </strong>
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={uiLang}
              onChange={(e) => setUiLang(e.target.value as UILang)}
              aria-label={tx(uiLang, "Ngôn ngữ giao diện", "Interface language", "介面語言")}
              className="px-2 min-h-[44px] lg:min-h-[36px] rounded-lg bg-[#FFF8EB] border border-[#D4B47C] !text-[#23150B] text-xs font-bold cursor-pointer"
            >
              <option value="vi">Tiếng Việt</option>
              <option value="zh">繁體中文</option>
              <option value="en">English</option>
            </select>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={tx(uiLang, "Mở danh mục trang", "Open navigation menu", "開啟導覽選單")}
              className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] border border-[#F5C663]/60 text-[#FFE7A8] text-xs font-bold shrink-0 cursor-pointer"
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>{tx(uiLang, "Menu", "Menu", "選單")}</span>
            </button>
          </div>
        </div>

        {/* Thanh menu đầy đủ 10 mục trên máy tính (lg+, T1: nằm gọn 1 hàng ở 1366 & 1440 như trang chính) */}
        <nav aria-label="Điều hướng" className="hidden lg:block bg-[#8E1B22] border-t border-[#F5C663]/25">
          <div className="max-w-[1340px] mx-auto px-3 py-1.5 flex flex-wrap xl:flex-nowrap items-center justify-center gap-0.5 xl:gap-1 font-bold text-[11px] xl:text-xs uppercase tracking-tight xl:tracking-wide whitespace-nowrap">
            {allLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-2 xl:px-2.5 min-h-[38px] rounded transition shrink-0 ${
                    item.isSelector
                      ? "bg-[#4A1A0C] hover:bg-[#361106] border border-[#F5C663]/40 text-[#FFE7A8] mr-1"
                      : active
                        ? "bg-[#FAF3E3] !text-[#8E1B22] shadow-xs"
                        : "text-white hover:bg-[#70141A]"
                  }`}
                >
                  {item.isSelector && <Layers className="w-3.5 h-3.5 shrink-0" />}
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
        </nav>

        {/* Menu dọc đủ 10 mục trên điện thoại (D2: chữ sáng rõ trên nền đỏ sẫm) */}
        {menuOpen && (
          <nav
            aria-label="Danh mục trên điện thoại"
            className="lg:hidden bg-[#6E1218] text-white border-t border-[#F5C663]/30 px-3 py-2 space-y-1"
          >
            {allLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 min-h-[44px] rounded-lg text-sm font-bold ${
                    item.isSelector
                      ? "bg-[#4A1A0C] border border-[#F5C663]/50 text-[#FFE7A8]"
                      : active
                        ? "bg-[#FAF3E3] !text-[#8E1B22] border-l-4 border-[#D97706]"
                        : "text-white hover:bg-[#8E1B22]"
                  }`}
                >
                  {item.isSelector && <Layers className="w-4 h-4 shrink-0" />}
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        )}
      </header>
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-3 sm:py-4 space-y-3">{children}</main>
      <footer className="max-w-6xl mx-auto px-3 sm:px-4 py-4 text-[#CFB48E] border-t border-[#5F3D23] no-print">
        {footerText ||
          tx(
            uiLang,
            "Kinh văn chữ Hán: CBETA 中華電子佛典協會 (bản dữ liệu CBETA 2026.R3), giấy phép CC BY-NC-SA 4.0, chỉ dùng phi thương mại.",
            "Chinese scripture texts: CBETA (Chinese Buddhist Electronic Text Association, version 2026.R3), CC BY-NC-SA 4.0, non-commercial use only.",
            "漢文經典來源：CBETA 中華電子佛典協會（版本 2026.R3），採用 CC BY-NC-SA 4.0 授權，僅供非營利研究使用。"
          )}
      </footer>
    </div>
  );
}
