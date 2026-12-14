"use client";

import React from "react";

export function Footer() {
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
              TRUNG TÂM BIÊN PHIÊN DỊCH PHẬT GIÁO TUỆ MINH
            </div>
            <div className="text-[#FFE7A8]/95">
              Bản quyền Web: <strong className="text-white">thầy Thích Quảng Lâm</strong> · Email:{" "}
              <a href="mailto:thichquanglam@gmail.com" className="font-bold text-[#F5C663] hover:underline">
                thichquanglam@gmail.com
              </a>
            </div>
            <div className="text-white/85">
              Website chính thức: <strong>https://quanglam.net</strong> · Đại Tạng Kinh CBETA Việt Nam · Từ điển 5 Ngữ &amp; Sách nói
            </div>
          </div>
        </div>

        <div className="text-xs text-white/90 md:text-right space-y-1.5">
          <div className="inline-block px-3 py-1 rounded bg-[#8E1B22] border border-[#F5C663]/50 font-semibold text-[#FFE7A8]">
            Nền Hán văn: CBETA 2026.R3 (Nhóm A · CC BY-NC-SA 4.0 · Phi lợi nhuận)
          </div>
          <div className="text-[#FFE7A8]/80">
            © 2026 Bản quyền Web: <strong>thầy Thích Quảng Lâm</strong> (thichquanglam@gmail.com). Không quảng cáo thương mại.
          </div>
        </div>
      </div>
    </footer>
  );
}
