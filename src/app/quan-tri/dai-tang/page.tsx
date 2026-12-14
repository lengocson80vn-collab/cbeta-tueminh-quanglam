import type { Metadata } from "next";
import { redirect } from "next/navigation";
import React from "react";
import { getSessionUser, hasRole } from "@/lib/guard";
import { TrangKho } from "@/components/TrangKho";
import { DaiTangAdmin } from "@/components/DaiTangAdmin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nhập kinh hàng loạt · Tuệ Minh", robots: { index: false, follow: false } };

export default async function NhapKinhPage() {
  if (!hasRole(await getSessionUser(), "admin")) redirect("/quan-tri");
  return (
    <TrangKho tieuDe="Quản trị · Nhập kinh hàng loạt">
      <a href="/quan-tri" className="text-[#F2BE5C] font-bold">← Khu quản trị</a>
      <DaiTangAdmin />
    </TrangKho>
  );
}
