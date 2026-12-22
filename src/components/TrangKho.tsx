"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const LINKS: [string, string][] = [
  ["/", "Trang chính"],
  ["/dai-tang", "Đại Tạng chữ Hán"],
  ["/tra-cuu-cbeta", "Tra cứu CBETA"],
  ["/lo-trinh", "Lộ trình & So sánh"],
  ["/huong-dan", "Hướng dẫn"],
];

/** Khung chung cho các trang Đại Tạng, Tra cứu CBETA, Kinh Pāli, Lộ trình và Hướng dẫn. */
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
  const pathname = usePathname() || "";

  return (
    <div className="flex-1 text-xs text-[#F3E6CC]">
      <header className="buddhist-banner-bg border-b-2 border-[#E0A94A] no-print">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-2">
          <strong className="text-sm sm:text-base text-[#FFE7A8] leading-snug line-clamp-2 min-w-0">
            {tieuDe}
          </strong>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Mở danh mục điều hướng"
            className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] border border-[#F5C663]/60 text-[#FFE7A8] text-xs font-bold shrink-0 cursor-pointer"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>Menu</span>
          </button>

          <nav aria-label="Điều hướng" className="hidden lg:flex flex-wrap items-center gap-1 font-bold">
            {LINKS.map(([href, label]) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <a
                  key={href}
                  href={href}
                  className={`px-3 py-2 rounded transition ${
                    active
                      ? "bg-[#FAF3E3] !text-[#8E1B22] shadow-xs"
                      : "text-[#FFE7A8] hover:bg-[#70141A]"
                  }`}
                >
                  {label}
                </a>
              );
            })}
          </nav>
        </div>

        {menuOpen && (
          <nav
            aria-label="Danh mục trên điện thoại"
            className="lg:hidden bg-[#6E1218] border-t border-[#F5C663]/30 px-3 py-2 space-y-1"
          >
            {LINKS.map(([href, label]) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center px-3 min-h-[44px] rounded-lg text-sm font-bold ${
                    active
                      ? "bg-[#FAF3E3] !text-[#8E1B22] border-l-4 border-[#D97706]"
                      : "text-[#FFE7A8] hover:bg-[#8E1B22]"
                  }`}
                >
                  {label}
                </a>
              );
            })}
          </nav>
        )}
      </header>
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-3 sm:py-4 space-y-3">{children}</main>
      <footer className="max-w-6xl mx-auto px-3 sm:px-4 py-4 text-[#CFB48E] border-t border-[#5F3D23] no-print">
        {footerText || "Kinh văn chữ Hán: CBETA 中華電子佛典協會, giấy phép CC BY-NC-SA 4.0, chỉ dùng phi thương mại."}
      </footer>
    </div>
  );
}
