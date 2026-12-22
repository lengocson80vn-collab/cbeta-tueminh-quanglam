"use client";

import React from "react";
import { I18N } from "@/lib/constants";
import type { UILang } from "@/types/tueminh";

export function Footer({ uiLang = "vi" }: { uiLang?: UILang }) {
  const t = I18N[uiLang] || I18N.vi;
  const subLine =
    uiLang === "en"
      ? "Official site: https://quanglam.net · CBETA Vietnam Canon · 5-Language Dictionary & Audio"
      : uiLang === "zh"
        ? "官方網站：https://quanglam.net · 越南大藏經數位平台 · 五語辭典與有聲書"
        : "Website chính thức: https://quanglam.net · Đại Tạng Kinh CBETA Việt Nam · Từ điển 5 Ngữ & Sách nói";
  const licenseLine =
    uiLang === "en"
      ? "Chinese Canon: CBETA 2026.R3 (Group A: 22 Canons, 4,806 Works · CC BY-NC-SA 4.0 · Non-profit)"
      : uiLang === "zh"
        ? "漢文底本：CBETA 2026.R3（A 組 22 藏 4,806 部 · CC BY-NC-SA 4.0 · 非營利）"
        : "Nền Hán văn: CBETA 2026.R3 (Nhóm A: 22 Tạng, 4.806 bộ · CC BY-NC-SA 4.0 · Phi lợi nhuận)";

  return (
    <footer className="mt-auto buddhist-banner-bg text-white border-t-4 border-[#D97706]">
      <div className="max-w-[1340px] mx-auto px-4 py-6 flex flex-col md:flex-row items-center md:items-start justify-between gap-5">
        <div className="flex items-center gap-4">
          {/* Circular Crimson & Lotus Gold Emblem */}
          <div className="w-14 h-14 rounded-full bg-[#8E1B22] border-2 border-[#F5C663] shadow-lg flex items-center justify-center shrink-0">
            <svg viewBox="0 0 64 64" className="w-10 h-10 text-[#FFE7A8]" fill="none">
              <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 2" />
              <path d="M32 13C26 23 25 33 32 45C39 33 38 23 32 13Z" fill="currentColor" fillOpacity="0.92" />
              <path d="M32 45C22 39 16 31 15 21C23 24 28 33 32 45Z" fill="currentColor" fillOpacity="0.72" />
              <path d="M32 45C42 39 48 31 49 21C41 24 36 33 32 45Z" fill="currentColor" fillOpacity="0.72" />
              <path d="M14 47H50" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>

          <div className="space-y-1 text-xs leading-relaxed">
            <div className="text-sm font-extrabold tracking-wide text-[#F5C663] uppercase sutra-serif">
              {t.org_top}
            </div>
            <div className="text-[#FFE7A8]/95">
              {uiLang === "en" ? "Website copyright: " : uiLang === "zh" ? "網站版權：" : "Bản quyền Web: "}
              <strong className="text-white">Thích Quảng Lâm</strong> · Email:{" "}
              <a href="mailto:thichquanglam@gmail.com" className="font-bold text-[#F5C663] hover:underline">
                thichquanglam@gmail.com
              </a>
            </div>
            <div className="text-white/85">{subLine}</div>
          </div>
        </div>

        <div className="text-xs text-white/90 md:text-right space-y-1.5">
          <div className="inline-block px-3 py-1 rounded bg-[#8E1B22] border border-[#F5C663]/50 font-semibold text-[#FFE7A8]">
            {licenseLine}
          </div>
          <div className="text-[#FFE7A8]/80">
            {uiLang === "en" ? (
              <>© 2026 Website copyright: <strong>Thích Quảng Lâm</strong> (thichquanglam@gmail.com). Non-commercial, ad-free.</>
            ) : uiLang === "zh" ? (
              <>© 2026 網站版權：<strong>Thích Quảng Lâm</strong>（thichquanglam@gmail.com）。無商業廣告。</>
            ) : (
              <>© 2026 Bản quyền Web: <strong>Thích Quảng Lâm</strong> (thichquanglam@gmail.com). Không quảng cáo thương mại.</>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
