import { NextResponse } from "next/server";
import { docMucLucDayDu } from "@/lib/cbeta-server";
import { simpToTrad } from "@/lib/indic";

const API = "https://cbdata.dila.edu.tw/stable/search";

interface KwicItem {
  lb: string;
  kwic: string;
  juan?: number;
}

interface CbetaHit {
  work: string;
  juan: number;
  title?: string;
  content?: string;
  byline?: string;
  term_hits?: number;
  kwics?: { results: KwicItem[] };
}

interface CbetaApiResponse {
  num_found?: number;
  total_term_hits?: number;
  results?: CbetaHit[];
  error?: unknown;
}

function buildCbetaQuery(kieu: string, q: string, q2: string, n: number) {
  const tu = (s: string) => `"${simpToTrad(s).replace(/"/g, "").trim()}"`;
  const nhieu = (s: string) => simpToTrad(s).split(/\s+/).filter(Boolean).map(tu);
  if (kieu === "va") return nhieu(q).join(" ");
  if (kieu === "hoac") return nhieu(q).join(" | ");
  if (kieu === "khong") return `${nhieu(q).join(" ")} ${nhieu(q2).map((t) => `!${t}`).join(" ")}`;
  if (kieu === "gan") return `${tu(q)} NEAR/${n} ${tu(q2)}`;
  return simpToTrad(q).trim();
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const qRaw = (sp.get("q") || "").trim().slice(0, 60);
  const q2Raw = (sp.get("q2") || "").trim().slice(0, 60);
  const kieu = sp.get("kieu") || "thuong";
  const n = Math.min(Math.max(Number(sp.get("n")) || 10, 1), 30);
  const rows = Math.min(Math.max(Number(sp.get("rows")) || 10, 1), 20);
  const start = Math.max(Number(sp.get("start")) || 0, 0);

  if (!qRaw || (kieu === "gan" && !q2Raw)) {
    return NextResponse.json({ num_found: 0, total_term_hits: 0, results: [] });
  }

  const cbetaQ = buildCbetaQuery(kieu, qRaw, q2Raw, n);
  const params = new URLSearchParams({
    q: cbetaQ,
    rows: String(rows),
    start: String(start),
  });

  const headers: Record<string, string> = {};
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) headers.Referer = site;
  const key = process.env.CBETA_API_KEY?.trim();
  if (key) headers.Authorization = `Bearer ${key}`;

  try {
    const endpoint = `${API}${kieu === "ten" ? "/title" : "/all_in_one"}?${params}`;
    const res = await fetch(endpoint, {
      headers,
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(18000),
    });
    if (res.status === 429) {
      return NextResponse.json(
        { error: "CBETA đang giới hạn số lần tìm, xin đợi một phút rồi thử lại." },
        { status: 429 }
      );
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `Máy tìm kiếm CBETA báo lỗi ${res.status}.` },
        { status: 502 }
      );
    }
    const data = (await res.json()) as CbetaApiResponse;
    const muc = await docMucLucDayDu({ gomNhomB: true });
    const mucMap = new Map(muc.map((m) => [m.id, m]));

    const results = (data.results || []).map((r) => {
      const juan = kieu === "ten" ? 1 : r.juan || 1;
      const local = mucMap.get(r.work);
      const canOpenLocal = Boolean(local && !local.chiMucLuc && local.juans.includes(juan));
      const baseHref = canOpenLocal
        ? `/dai-tang/${r.work}?quyen=${juan}`
        : `https://cbetaonline.dila.edu.tw/zh/${r.work}_${String(juan).padStart(3, "0")}`;

      return {
        work: r.work,
        juan,
        title: r.title || r.content || r.work,
        byline: r.byline || "",
        term_hits: r.term_hits || 0,
        href: baseHref,
        isExternal: !canOpenLocal,
        kwics: (r.kwics?.results || []).slice(0, 6).map((k) => ({
          lb: k.lb,
          kwic: k.kwic,
          href: canOpenLocal
            ? `/dai-tang/${r.work}?quyen=${juan}#${k.lb}`
            : `https://cbetaonline.dila.edu.tw/zh/${r.work}_${String(juan).padStart(3, "0")}#p${k.lb}`,
        })),
      };
    });

    return NextResponse.json({
      queryUsed: cbetaQ,
      num_found: data.num_found || 0,
      total_term_hits: data.total_term_hits || 0,
      results,
    });
  } catch {
    return NextResponse.json(
      { error: "Chưa liên lạc được với máy tìm kiếm CBETA, xin thử lại." },
      { status: 504 }
    );
  }
}
