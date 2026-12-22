import type { Metadata } from "next";
import React from "react";
import { docMucLucDayDu } from "@/lib/cbeta-server";
import { replaceCbetaIds } from "@/lib/cbeta-gaiji";
import { formatBylineLabel, formatCategoryLabel, formatDynastyLabel } from "@/lib/cbeta-labels";
import { hasCjk, simpToTrad } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import { loadDb } from "@/lib/store";
import { TrangKho } from "@/components/TrangKho";
import { TermStatsChart, type TermStatsFacets } from "@/components/TermStatsChart";
import { TraCuuFormClient, TraCuuPagerClient, TraCuuSummaryClient } from "@/components/TraCuuCbetaClient";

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
  category?: string;
  time_dynasty?: string;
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

/** Chỉ cho phép thẻ <mark> mà CBETA dùng để tô từ tìm được, đồng thời chuyển mã ghép chữ hiếm sang chữ chuẩn (C3). */
function To({ s }: { s: string }) {
  const clean = replaceCbetaIds(s);
  return (
    <>
      {clean.split(/<mark>|<\/mark>/).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : <React.Fragment key={i}>{p}</React.Fragment>))}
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
    <TrangKho tieuDe="Tra cứu toàn tạng CBETA · Đa ngữ (Hán, Việt, Pāli, Phạn, Anh)">
      <TraCuuFormClient q={q} q2={q2} kieu={kieu} n={n} qCbeta={qCbeta} q2Cbeta={q2Cbeta} />

      {data?.error ? <p className="text-red-300">{typeof data.error === "string" ? data.error : "CBETA không hiểu câu tìm này."}</p> : null}
      {data && !data.error && (
        <>
          {facets && <TermStatsChart term={qCbeta} facets={facets} />}
          <TraCuuSummaryClient kieu={kieu} numFound={data.num_found ?? 0} totalHits={data.total_term_hits} />
          {(data.results || []).map((r, i) => (
            <div key={i} className="p-3 rounded-lg border border-[#5F3D23] bg-[#2A170D] space-y-1">
              <a href={duongDan(r.work, kieu === "ten" ? 1 : r.juan)} className="font-bold text-sm">
                <span className="font-mono text-[#F2BE5C]">{r.work}</span>{" "}
                <span className="han-text">{replaceCbetaIds(r.title || r.content || "")}</span>
                {kieu !== "ten" && <span className="text-[#CFB48E]"> · Q.{r.juan}{r.term_hits ? ` · ${r.term_hits}×` : ""}</span>}
              </a>
              <div className="text-[#CFB48E] text-xs">
                {[
                  r.category ? formatCategoryLabel(r.category) : "",
                  r.byline ? formatBylineLabel(r.byline) : r.time_dynasty ? formatDynastyLabel(r.time_dynasty) : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              {(r.kwics?.results || []).slice(0, 8).map((k, j) => (
                <a key={j} href={duongDan(r.work, r.juan, k.lb)} className="flex gap-3 hover:bg-[#432817] rounded px-1">
                  <span className="font-mono text-[#F2BE5C] shrink-0">{k.lb}</span>
                  <span className="han-text text-sm"><To s={k.kwic} /></span>
                </a>
              ))}
            </div>
          ))}
          <TraCuuPagerClient
            trang={trang}
            hasNext={(data.num_found ?? 0) > trang * MOI_TRANG}
            prevHref={link(trang - 1)}
            nextHref={link(trang + 1)}
          />
        </>
      )}
    </TrangKho>
  );
}
