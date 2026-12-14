import type { Metadata } from "next";
import React from "react";
import { docMucLuc } from "@/lib/daitang";
import { TrangKho } from "@/components/TrangKho";
import { DaiTangList } from "@/components/DaiTangList";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Đại Tạng Kinh chữ Hán · Tuệ Minh", alternates: { canonical: "/dai-tang" } };

export default async function DaiTangPage() {
  const muc = await docMucLuc();
  return (
    <TrangKho tieuDe="Đại Tạng Kinh chữ Hán">
      {muc.length ? <DaiTangList muc={muc} /> : <p>Chưa có bộ kinh nào được nhập.</p>}
    </TrangKho>
  );
}
