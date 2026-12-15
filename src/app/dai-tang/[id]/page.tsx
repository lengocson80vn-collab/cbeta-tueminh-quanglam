import type { Metadata } from "next";
import { notFound } from "next/navigation";
import React from "react";
import { docMucLucDayDu, docQuyenDayDu } from "@/lib/cbeta-server";
import { TrangKho } from "@/components/TrangKho";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ quyen?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const m = (await docMucLucDayDu()).find((x) => x.id === id);
  return { title: m ? `${m.vn || m.han} (${m.id}) · Tuệ Minh` : "Kinh · Tuệ Minh" };
}

export default async function KinhPage({ params, searchParams }: Props) {
  const { id } = await params;
  const m = (await docMucLucDayDu()).find((x) => x.id === id);
  if (!m) notFound();
  const quyen = Number((await searchParams).quyen) || m.juans[0] || 1;
  const doan = m.juans.includes(quyen) ? await docQuyenDayDu(m, quyen) : null;
  const i = m.juans.indexOf(quyen);
  const link = (n: number) => `/dai-tang/${m.id}?quyen=${n}`;

  const thanhQuyen = (
    <div className="flex flex-wrap items-center gap-2">
      {i > 0 && <a className="px-3 py-1.5 rounded border border-[#5F3D23]" href={link(m.juans[i - 1])}>◂ Quyển trước</a>}
      <form action={`/dai-tang/${m.id}`} className="flex gap-1">
        <select name="quyen" defaultValue={quyen} className="px-2 py-1.5 rounded border border-[#5F3D23]">
          {m.juans.map((n) => (
            <option key={n} value={n}>Quyển {n}</option>
          ))}
        </select>
        <button className="px-3 py-1.5 rounded bg-[#8E1B22] text-white font-bold cursor-pointer">Mở</button>
      </form>
      {i >= 0 && i < m.juans.length - 1 && <a className="px-3 py-1.5 rounded border border-[#5F3D23]" href={link(m.juans[i + 1])}>Quyển sau ▸</a>}
    </div>
  );

  return (
    <TrangKho tieuDe={m.vn || m.han}>
      <p className="text-[#CFB48E]">
        <span className="font-mono text-[#F2BE5C]">{m.id}</span> · <span className="han-text">{m.han}</span> · {m.tacGia} ·{" "}
        {m.vol} · bản CBETA ngày {m.ngay}
      </p>
      {thanhQuyen}
      {doan ? (
        <article className="han-text text-lg leading-loose space-y-3">
          {doan.map((d, x) => (
            <p key={x} className={d.k === "h" || d.k === "j" ? "font-bold text-[#F2BE5C]" : d.k === "b" ? "text-right text-[#CFB48E]" : d.k === "v" ? "pl-8" : ""}>
              <span className="line-anchor mr-2 select-none">{d.s[0][0]}</span>
              {d.s.map(([dong, chu], y) => (
                <span key={y} id={dong} title={`${m.id}, tr. ${dong}`} className="target:bg-[#8E1B22]">
                  {chu}
                </span>
              ))}
            </p>
          ))}
        </article>
      ) : (
        <p>Không mở được quyển này.</p>
      )}
      {thanhQuyen}
    </TrangKho>
  );
}
