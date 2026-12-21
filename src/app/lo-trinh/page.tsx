import type { Metadata } from "next";
import React from "react";
import { TrangKho } from "@/components/TrangKho";
import { StudyPathAndCompare } from "@/components/StudyPathAndCompare";

export const metadata: Metadata = {
  title: "Lộ trình Đọc kinh & So sánh Hán – Pāli – Phạn · Tuệ Minh (quanglam.net)",
  description:
    "Góc Lộ trình Đọc kinh 3 bậc theo 5 truyền thống cho người mới và Bảng so sánh thuật ngữ Phật học Nam truyền (Pāli) – Bắc truyền (Hán · Phạn).",
  alternates: { canonical: "/lo-trinh" },
};

export default function LoTrinhPage() {
  return (
    <TrangKho tieuDe="Lộ trình Đọc kinh cho Người mới & So sánh Hán – Pāli – Phạn">
      <StudyPathAndCompare />
    </TrangKho>
  );
}
