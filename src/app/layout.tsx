import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://quanglam.net";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "CBETA Tuệ Minh (quanglam.net) — Đại Tạng Kinh Việt Nam · Từ Điển 5 Ngữ · Thư Viện & Sách Nói",
  description:
    "Trung tâm Biên phiên dịch Phật giáo Tuệ Minh (quanglam.net): Đại Tạng Kinh mở CBETA (Pāli–Hán–Việt), Tuệ Minh Phật Học Đại Từ Điển, Công cụ Tra cứu Học giả, Thư viện Sách Phật học Online và Sách nói 5 ngôn ngữ.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "CBETA Tuệ Minh — Đại Tạng Kinh Điện Tử Việt Nam (quanglam.net)",
    description:
      "Tra cứu Đại Tạng Kinh Pāli – Phạn – Hán – Việt, Tuệ Minh Phật Học Đại Từ Điển 5 ngôn ngữ, Công cụ Trích dẫn Học giả và Thư viện Sách nói.",
    url: SITE_URL,
    siteName: "CBETA Tuệ Minh · quanglam.net",
    locale: "vi_VN",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#F5C663]/35 selection:text-[#F3E6CC]">
        {children}
      </body>
    </html>
  );
}
