import type { Metadata } from "next";
import React from "react";
import { docMucLucDayDu } from "@/lib/cbeta-server";
import { hasCjk, simpToTrad } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import { loadDb } from "@/lib/store";
import { TrangKho } from "@/components/TrangKho";
import { TermStatsChart, type TermStatsFacets } from "@/components/TermStatsChart";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tra cứu toàn tạng CBETA (5 ngôn ngữ) · Tuệ Minh", alternates: { canonical: "/tra-cuu-cbeta" } };

/** Máy tìm kiếm công khai của CBETA (CBData API), cùng nguồn với CBETA Online. */
const API = "https://cbdata.dila.edu.tw/stable/search";
const MOI_TRANG = 10;

type Kwic = { lb: string; kwic: string; juan?: number };
type KetQua = {
  work: string;
  juan: number;
  title?: string;
  content?: string;
  byline?: string;
  term_hits?: number;
  kwics?: { results: Kwic[] };
};
type TraLoi = { num_found?: number; total_term_hits?: number; results?: KetQua[]; error?: unknown };

async function hoi<T = TraLoi>(url: string): Promise<T> {
  const headers: Record<string, string> = {};
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) headers.Referer = site;
  const key = process.env.CBETA_API_KEY?.trim();
  if (key) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(url, { headers, next: { revalidate: 86400 }, signal: AbortSignal.timeout(20000) });
  if (res.status === 429) return { error: "CBETA đang giới hạn số lần tìm, xin đợi một phút rồi thử lại." } as T;
  if (!res.ok) return { error: `Máy tìm kiếm CBETA báo lỗi ${res.status}.` } as T;
  return res.json() as Promise<T>;
}

/** Ghép câu hỏi theo cú pháp của CBETA: mỗi từ phải để trong ngoặc kép. */
function cauHoi(kieu: string, q: string, q2: string, n: number) {
  const tu = (s: string) => `"${simpToTrad(s).replace(/"/g, "").trim()}"`;
  const nhieu = (s: string) => simpToTrad(s).split(/\s+/).filter(Boolean).map(tu);
  if (kieu === "va") return nhieu(q).join(" ");
  if (kieu === "hoac") return nhieu(q).join(" | ");
  if (kieu === "khong") return `${nhieu(q).join(" ")} ${nhieu(q2).map((t) => `!${t}`).join(" ")}`;
  if (kieu === "gan") return `${tu(q)} NEAR/${n} ${tu(q2)}`;
  return simpToTrad(q).trim();
}

/** Chỉ cho phép thẻ <mark> mà CBETA dùng để tô từ tìm được. */
function To({ s }: { s: string }) {
  return (
    <>
      {s.split(/<mark>|<\/mark>/).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : <React.Fragment key={i}>{p}</React.Fragment>))}
    </>
  );
}

export default async function TraCuuPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 60);
  const q2 = (sp.q2 || "").trim().slice(0, 60);
  const kieu = sp.kieu || "thuong";
  const n = Math.min(Math.max(Number(sp.n) || 7, 1), 30);
  const trang = Math.max(Number(sp.trang) || 1, 1);

  const db = q ? await loadDb() : null;
  const res1 = q ? resolveMultilingualQuery(q, db?.dictionary || []) : null;
  const res2 = q2 ? resolveMultilingualQuery(q2, db?.dictionary || []) : null;
  const qCbeta = res1?.cjkQuery || (hasCjk(q) ? simpToTrad(q) : q);
  const q2Cbeta = res2?.cjkQuery || (hasCjk(q2) ? simpToTrad(q2) : q2);

  let data: TraLoi | null = null;
  let facets: TermStatsFacets | null = null;
  let trongKho = new Map<string, number[]>();
  if (qCbeta && (kieu !== "gan" || q2Cbeta)) {
    const queryStr = cauHoi(kieu, qCbeta, q2Cbeta, n);
    const tham = new URLSearchParams({ q: queryStr, rows: String(MOI_TRANG), start: String((trang - 1) * MOI_TRANG) });
    try {
      const [mainRes, facetRes, muc] = await Promise.all([
        hoi<TraLoi>(`${API}${kieu === "ten" ? "/title" : "/all_in_one"}?${tham}`),
        kieu !== "ten"
          ? hoi<TermStatsFacets & { error?: unknown }>(`${API}/facet?${new URLSearchParams({ q: queryStr })}`).catch(() => null)
          : Promise.resolve(null),
        docMucLucDayDu({ gomNhomB: true }),
      ]);
      if (kieu === "ten" && Array.isArray(mainRes.results)) {
        // B7: Khi tìm tên kinh, lấy danh sách rộng hơn (nếu trang 1) để ưu tiên Tạng T và kinh gốc lên trên sớ giải
        const broadRes =
          trang === 1
            ? await hoi<TraLoi>(`${API}/title?${new URLSearchParams({ q: queryStr, rows: "300", start: "0" })}`).catch(() => mainRes)
            : mainRes;
        const pool = Array.isArray(broadRes.results) && broadRes.results.length ? broadRes.results : mainRes.results;
        const isComm = (t: string) =>
          /(?:疏|鈔|抄|註|注|解|記|義|科|纂|略|演|述|講義|玄義|文句|直解|集註|會解|箋|釋|補註|指歸|宗鏡|懸談)$/.test(
            t.trim()
          );
        const rankItem = (r: KetQua) => {
          const title = String(r.title || r.content || "");
          let score = 0;
          if (r.work.startsWith("T")) score += 60;
          else if (r.work.startsWith("N")) score += 30;
          else if (r.work.startsWith("X")) score += 10;
          if (!isComm(title)) score += 50;
          if (/經$/.test(title.trim())) score += 25;
          score -= Math.min(title.length, 30);
          return score;
        };
        const sorted = [...pool].sort((a, b) => rankItem(b) - rankItem(a) || a.work.localeCompare(b.work, "en", { numeric: true }));
        data = {
          ...mainRes,
          num_found: broadRes.num_found ?? mainRes.num_found,
          results: trang === 1 ? sorted.slice(0, MOI_TRANG) : sorted,
        };
      } else {
        data = mainRes;
      }
      if (facetRes && !facetRes.error) {
        facets = facetRes;
      }
      trongKho = new Map(muc.map((m) => [m.id, m.juans]));
    } catch {
      data = { error: "Chưa liên lạc được với máy tìm kiếm CBETA, xin thử lại." };
    }
  }

  /** Kinh đã có trong kho thì mở tại đây (kèm tô sáng từ khóa), chưa có thì mở ở CBETA Online. */
  const qLink = qCbeta ? `&q=${encodeURIComponent(qCbeta)}` : "";
  const duongDan = (work: string, juan: number, lb?: string) =>
    trongKho.get(work)?.includes(juan)
      ? `/dai-tang/${work}?quyen=${juan}${qLink}${lb ? `#${lb}` : ""}`
      : `https://cbetaonline.dila.edu.tw/zh/${work}_${String(juan).padStart(3, "0")}${lb ? `#p${lb}` : ""}`;

  const link = (t: number) => `?${new URLSearchParams({ q, q2, kieu, n: String(n), trang: String(t) })}`;

  return (
    <TrangKho tieuDe="Tra cứu toàn tạng CBETA · Đa ngữ (Hán · Việt · Pāli · Phạn · Anh)">
      <form className="p-4 rounded-xl border border-[#5F3D23] bg-[#2A170D] space-y-2">
        <div className="flex flex-wrap gap-2">
          <select name="kieu" defaultValue={kieu} className="px-2 py-2 rounded border border-[#5F3D23]">
            <option value="thuong">Tìm đúng cụm từ</option>
            <option value="va">VÀ (có đủ các từ, cách nhau dấu cách)</option>
            <option value="hoac">HOẶC (một trong các từ)</option>
            <option value="khong">KHÔNG (ô 1 có, ô 2 không)</option>
            <option value="gan">Gần nhau (NEAR)</option>
            <option value="ten">Tìm tên kinh</option>
          </select>
          <input name="q" defaultValue={q} maxLength={60} required placeholder="Ô 1: 如是我聞, 观世音, Paññā, Śūnyatā, प्रज्ञा, Emptiness..." className="flex-1 min-w-44 px-3 py-2 rounded border border-[#5F3D23] han-text" />
          <input name="q2" defaultValue={q2} maxLength={60} placeholder="Ô 2: cho KHÔNG và NEAR" className="flex-1 min-w-44 px-3 py-2 rounded border border-[#5F3D23] han-text" />
          <label className="flex items-center gap-1">
            cách tối đa
            <input name="n" type="number" min={1} max={30} defaultValue={n} className="w-16 px-2 py-2 rounded border border-[#5F3D23]" />
            chữ
          </label>
          <button className="px-5 py-2 rounded bg-[#8E1B22] text-white font-bold cursor-pointer">Tìm</button>
        </div>
        <p className="text-[#CFB48E]">
          Hỗ trợ gõ chữ Hán Phồn thể, Giản thể (tự chuyển Phồn thể), hoặc thuật ngữ Tiếng Việt, Pāli, Phạn (IAST / Devanāgarī), Tiếng Anh (tự ánh xạ sang chữ Hán để tra toàn tạng CBETA).
        </p>
        {((q && qCbeta !== q) || (q2 && q2Cbeta !== q2)) && (
          <p className="text-xs text-[#7D181E] font-semibold">
            Đã chuyển sang chữ Hán để tra CBETA:
            {q && qCbeta !== q && (
              <>
                {" "}Ô 1 “{q}” → <strong className="han-text text-[#8E1B22]">{qCbeta}</strong>
              </>
            )}
            {q && qCbeta !== q && q2 && q2Cbeta !== q2 ? " ·" : ""}
            {q2 && q2Cbeta !== q2 && (
              <>
                {" "}Ô 2 “{q2}” → <strong className="han-text text-[#8E1B22]">{q2Cbeta}</strong>
              </>
            )}
          </p>
        )}
      </form>

      {data?.error ? <p className="text-red-300">{typeof data.error === "string" ? data.error : "CBETA không hiểu câu tìm này."}</p> : null}
      {data && !data.error && (
        <>
          {facets && <TermStatsChart term={qCbeta} facets={facets} />}
          <p className="font-bold">
            {kieu === "ten" ? `${data.num_found ?? 0} tên kinh` : `${data.num_found ?? 0} quyển có kết quả`}
            {data.total_term_hits ? ` · ${data.total_term_hits} lần xuất hiện` : ""}
          </p>
          {(data.results || []).map((r, i) => (
            <div key={i} className="p-3 rounded-lg border border-[#5F3D23] bg-[#2A170D] space-y-1">
              <a href={duongDan(r.work, kieu === "ten" ? 1 : r.juan)} className="font-bold text-sm">
                <span className="font-mono text-[#F2BE5C]">{r.work}</span> <span className="han-text">{r.title || r.content}</span>
                {kieu !== "ten" && <span className="text-[#CFB48E]"> · quyển {r.juan}{r.term_hits ? ` · ${r.term_hits} lần` : ""}</span>}
              </a>
              <div className="text-[#CFB48E]">{r.byline}</div>
              {(r.kwics?.results || []).slice(0, 8).map((k, j) => (
                <a key={j} href={duongDan(r.work, r.juan, k.lb)} className="flex gap-3 hover:bg-[#432817] rounded px-1">
                  <span className="font-mono text-[#F2BE5C] shrink-0">{k.lb}</span>
                  <span className="han-text text-sm"><To s={k.kwic} /></span>
                </a>
              ))}
            </div>
          ))}
          <div className="flex gap-3">
            {trang > 1 && <a className="px-3 py-1.5 rounded border border-[#5F3D23]" href={link(trang - 1)}>◂ Trang trước</a>}
            {(data.num_found ?? 0) > trang * MOI_TRANG && <a className="px-3 py-1.5 rounded border border-[#5F3D23]" href={link(trang + 1)}>Trang sau ▸</a>}
          </div>
        </>
      )}
    </TrangKho>
  );
}
