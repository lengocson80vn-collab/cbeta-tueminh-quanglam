import React from "react";

/** Khung chung cho các trang Đại Tạng và Tra cứu CBETA. */
export function TrangKho({ tieuDe, children }: { tieuDe: string; children: React.ReactNode }) {
  return (
    <div className="flex-1 text-xs text-[#F3E6CC]">
      <header className="buddhist-banner-bg border-b-2 border-[#E0A94A] no-print">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <strong className="text-base text-[#FFE7A8]">{tieuDe}</strong>
          <nav className="flex flex-wrap gap-4 font-bold text-[#FFE7A8]">
            <a href="/">Trang chính</a>
            <a href="/dai-tang">Đại Tạng chữ Hán</a>
            <a href="/tra-cuu-cbeta">Tra cứu CBETA</a>
            <a href="/lo-trinh">Lộ trình &amp; So sánh</a>
            <a href="/huong-dan">Hướng dẫn</a>
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-4 space-y-3">{children}</main>
      <footer className="max-w-6xl mx-auto px-4 py-4 text-[#CFB48E] border-t border-[#5F3D23] no-print">
        Kinh văn chữ Hán: CBETA 中華電子佛典協會, giấy phép CC BY-NC-SA 4.0, chỉ dùng phi thương mại.
      </footer>
    </div>
  );
}
