import type { Metadata } from "next";
import { notFound } from "next/navigation";
import React from "react";
import { CANONS_GROUP_B } from "@/lib/constants";
import { docMucLucDayDu, docQuyenDayDu } from "@/lib/cbeta-server";
import { TrangKho } from "@/components/TrangKho";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ quyen?: string }> };

const cbetaOnlineUrl = (id: string, quyen: number) =>
  `https://cbetaonline.dila.edu.tw/zh/${encodeURIComponent(id)}_${String(quyen).padStart(3, "0")}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const m = (await docMucLucDayDu({ gomNhomB: true })).find((x) => x.id === id);
  return { title: m ? `${m.vn || m.han} (${m.id}) · Tuệ Minh` : "Kinh · Tuệ Minh" };
}

export default async function KinhPage({ params, searchParams }: Props) {
  const { id } = await params;
  const m = (await docMucLucDayDu({ gomNhomB: true })).find((x) => x.id === id);
  if (!m) notFound();
  const quyen = Number((await searchParams).quyen) || m.juans[0] || 1;

  if (m.chiMucLuc) {
    const thongTinTang = CANONS_GROUP_B.find((c) => c.code === m.canon);
    const urlChinh = cbetaOnlineUrl(m.id, quyen);
    return (
      <TrangKho tieuDe={m.vn || m.han}>
        <p className="text-[#CFB48E]">
          <span className="font-mono text-[#F2BE5C]">{m.id}</span> · <span className="han-text">{m.han}</span> · {m.tacGia} ·{" "}
          {m.vol} · bản CBETA ngày {m.ngay}
        </p>

        <div className="rounded-xl border border-[#8E5B2D] bg-[#2A170D] p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#4A1C1C] text-[#FFE7A8] text-xs font-bold">
              Nhóm B · Bảo hộ bản quyền
            </span>
            {thongTinTang && (
              <span className="text-xs text-[#CFB48E]">
                {thongTinTang.name} (<span className="han-text">{thongTinTang.han}</span>)
              </span>
            )}
          </div>

          <p className="text-sm leading-relaxed text-[#F3E6CC]">
            Tác phẩm thuộc <strong>Nhóm B của CBETA</strong> (không nằm trong giấy phép mở CC BY-NC-SA 4.0). Để tôn trọng bản quyền của{" "}
            <strong className="text-[#F2BE5C]">{thongTinTang?.copyright || "tác giả và đơn vị xuất bản"}</strong>, trang Tuệ Minh chỉ hiển thị mục lục tra cứu và không sao lưu toàn văn; kính mời đọc trực tiếp bản chính thức trên <strong>CBETA Online</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={urlChinh}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white text-sm font-bold"
            >
              Đọc Quyển {quyen} trên CBETA Online ↗
            </a>
            <a
              href={`/dai-tang?tang=${m.canon}`}
              className="px-3.5 py-2 rounded-lg border border-[#5F3D23] hover:border-[#E0A94A] text-sm text-[#F2BE5C]"
            >
              ← Xem toàn bộ Tạng {m.canon}
            </a>
          </div>

          {m.juans.length > 1 && (
            <div className="pt-3 border-t border-[#5F3D23] space-y-2">
              <div className="text-xs font-bold text-[#CFB48E]">
                Mở nhanh từng quyển trên CBETA Online ({m.juans.length} quyển):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {m.juans.map((n) => (
                  <a
                    key={n}
                    href={cbetaOnlineUrl(m.id, n)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-2.5 py-1 rounded border text-xs font-mono ${
                      n === quyen
                        ? "bg-[#8E1B22] border-[#F5C663] text-[#FFE7A8] font-bold"
                        : "bg-[#1F120A] border-[#5F3D23] text-[#F3E6CC] hover:border-[#E0A94A]"
                    }`}
                  >
                    Q.{n} ↗
                  </a>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-[#CFB48E]">
            Thông tin bản quyền chính thức:{" "}
            <a
              href="https://www.cbeta.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-[#F2BE5C]"
            >
              cbeta.org/copyright ↗
            </a>
          </p>
        </div>
      </TrangKho>
    );
  }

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
