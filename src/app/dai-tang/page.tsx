import type { Metadata } from "next";
import React from "react";
import { docMucLucDayDu } from "@/lib/cbeta-server";
import { TrangKho } from "@/components/TrangKho";
import { DaiTangList } from "@/components/DaiTangList";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Đại Tạng Kinh chữ Hán (26 Tạng CBETA) · Tuệ Minh", alternates: { canonical: "/dai-tang" } };

export default async function DaiTangPage({
  searchParams,
}: {
  searchParams: Promise<{ tang?: string; bo?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const muc = await docMucLucDayDu({ gomNhomB: true });
  return (
    <TrangKho tieuDe="Đại Tạng Kinh chữ Hán · 22 Tạng Nhóm A + 4 Tạng Nhóm B">
      {muc.length ? (
        <DaiTangList
          muc={muc}
          initialCanon={sp.tang?.toUpperCase() || "all"}
          initialBo={sp.bo ?? "all"}
          initialQuery={sp.q || ""}
        />
      ) : (
        <p>Chưa có bộ kinh nào được nhập.</p>
      )}
    </TrangKho>
  );
}
