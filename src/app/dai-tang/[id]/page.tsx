import type { Metadata } from "next";
import { notFound } from "next/navigation";
import React from "react";
import { CANONS_GROUP_B } from "@/lib/constants";
import { formatBylineLabel } from "@/lib/cbeta-labels";
import { docMucLucDayDu, docQuyenDayDu } from "@/lib/cbeta-server";
import { fetchJuanNotes } from "@/lib/cbeta-notes-server";
import { loadDb } from "@/lib/store";
import { TrangKho } from "@/components/TrangKho";
import { DaiTangReader } from "@/components/DaiTangReader";
import { DaiTangJuanBar } from "@/components/DaiTangJuanBar";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ quyen?: string; q?: string }> };

const cbetaOnlineUrl = (id: string, quyen: number) =>
  `https://cbetaonline.dila.edu.tw/zh/${encodeURIComponent(id)}_${String(quyen).padStart(3, "0")}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const m = (await docMucLucDayDu({ gomNhomB: true })).find((x) => x.id === id);
  return { title: m ? `${m.vn || m.han} (${m.id}) · Tuệ Minh` : "Kinh · Tuệ Minh" };
}

export default async function KinhPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const m = (await docMucLucDayDu({ gomNhomB: true })).find((x) => x.id === id);
  if (!m) notFound();
  const quyen = Number(sp.quyen) || m.juans[0] || 1;
  const initialQuery = (sp.q || "").trim();
  const thongTinNhomB = CANONS_GROUP_B.find((c) => c.code === m.canon);

  const [doan, juanNotes, db] = await Promise.all([
    m.juans.includes(quyen) ? docQuyenDayDu(m, quyen) : Promise.resolve(null),
    m.juans.includes(quyen) ? fetchJuanNotes(m.id, quyen) : Promise.resolve(null),
    loadDb(),
  ]);
  const formattedAuthor = m.tacGia ? formatBylineLabel(m.tacGia) : "";

  const thanhQuyen = (
    <DaiTangJuanBar
      sutraId={m.id}
      juans={m.juans}
      currentJuan={quyen}
      initialQuery={initialQuery}
    />
  );

  return (
    <TrangKho tieuDe={m.vn || m.han}>
      <p className="text-[#CFB48E] text-[11px] sm:text-xs leading-snug">
        <span className="font-mono text-[#F2BE5C]">{m.id}</span> ·{" "}
        <span className="han-text" data-han-trad={m.han}>{m.han}</span>
        {formattedAuthor ? (
          <>
            {" "}· <span data-han-trad={formattedAuthor}>{formattedAuthor}</span>
          </>
        ) : null}
        {" "}· {m.vol}
      </p>
      {thongTinNhomB && (
        <div className="px-3 py-2 rounded-lg border border-[#8E5B2D] bg-[#432817] text-xs flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>{thongTinNhomB.name}</strong> (<span className="han-text">{thongTinNhomB.han}</span>) · Bản quyền tác giả:{" "}
            <strong className="text-[#F2BE5C]">{thongTinNhomB.copyright}</strong> (phục vụ nghiên cứu phi thương mại).
          </span>
          <a
            href={cbetaOnlineUrl(m.id, quyen)}
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold text-[#F2BE5C] shrink-0"
          >
            Xem bản gốc CBETA ↗
          </a>
        </div>
      )}
      {thanhQuyen}
      {doan ? (
        <DaiTangReader
          kinh={m}
          quyen={quyen}
          doan={doan}
          juanNotes={juanNotes}
          initialQuery={initialQuery}
          dictionary={db.dictionary}
        />
      ) : (
        <p>Không mở được quyển này.</p>
      )}
      {thanhQuyen}
    </TrangKho>
  );
}
