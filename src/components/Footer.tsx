"use client";

import React from "react";

export function Footer() {
  return (
    <footer className="mt-auto bg-[#00843D] text-white border-t-4 border-[#4A1A0C]">
      <div className="max-w-[1340px] mx-auto px-4 py-6 flex flex-col md:flex-row items-center md:items-start justify-between gap-5">
        {/* Authentic 5-Color International Buddhist Flag (Cờ Phật giáo ngũ sắc) matching reference footer */}
        <div className="flex items-center gap-4">
          <div
            className="w-24 h-16 rounded-sm overflow-hidden border-2 border-white/80 shadow-md grid grid-cols-6 shrink-0"
            title="Cờ Phật giáo Quốc tế Ngũ sắc"
          >
            <div className="bg-[#0038A8]" />
            <div className="bg-[#FFD100]" />
            <div className="bg-[#D21034]" />
            <div className="bg-[#FFFFFF]" />
            <div className="bg-[#FF6F00]" />
            <div className="grid grid-rows-5">
              <div className="bg-[#0038A8]" />
              <div className="bg-[#FFD100]" />
              <div className="bg-[#D21034]" />
              <div className="bg-[#FFFFFF]" />
              <div className="bg-[#FF6F00]" />
            </div>
          </div>

          <div className="space-y-1 text-xs leading-relaxed">
            <div className="text-sm font-extrabold tracking-wide text-[#FFE7A8] uppercase">
              TRUNG TÂM BIÊN PHIÊN DỊCH PHẬT GIÁO TUỆ MINH
            </div>
            <div className="text-white/95">
              Cổng Thông tin Đại Tạng Kinh CBETA Việt Nam · Từ điển 5 Ngôn ngữ · Thư viện Sách Phật học &amp; Sách nói
            </div>
            <div className="text-white/85">
              Website chính thức: <strong>https://quanglam.net</strong> · Email: <strong>guanglin@phiendichphatgiao.com</strong>
            </div>
          </div>
        </div>

        <div className="text-xs text-white/90 md:text-right space-y-1">
          <div className="inline-block px-2.5 py-1 rounded bg-[#00642E] border border-[#F5C663]/40 font-semibold text-[#FFE7A8]">
            Nền Hán văn: CBETA 2026.R3 (Nhóm A · CC BY-NC-SA 4.0 · Phi lợi nhuận)
          </div>
          <div className="text-white/80">
            © 2026 Trung tâm Biên phiên dịch Phật giáo Tuệ Minh. Không quảng cáo thương mại.
          </div>
        </div>
      </div>
    </footer>
  );
}
