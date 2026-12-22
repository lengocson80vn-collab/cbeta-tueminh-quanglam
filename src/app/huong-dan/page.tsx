import type { Metadata } from "next";
import React from "react";
import { TrangKho } from "@/components/TrangKho";
import { HuongDanContent } from "@/components/HuongDanContent";

export const metadata: Metadata = {
  title: "Giới thiệu & Hướng dẫn Tra cứu · Tuệ Minh (quanglam.net)",
  description:
    "Cẩm nang hướng dẫn chi tiết cách sử dụng và tra cứu Đại Tạng Kinh 5 ngôn ngữ (Việt, Trung, Pāli, Phạn, Anh) trên quanglam.net.",
  alternates: { canonical: "/huong-dan" },
};

export default function HuongDanPage() {
  return (
    <TrangKho tieuDe="Giới thiệu & Hướng dẫn Sử dụng · Tra cứu quanglam.net">
      <HuongDanContent />
    </TrangKho>
  );
}
