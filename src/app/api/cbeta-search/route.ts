import { NextResponse } from "next/server";
import { docMucLucDayDu } from "@/lib/cbeta-server";
import { replaceCbetaIds } from "@/lib/cbeta-gaiji";
import { simpToTrad } from "@/lib/indic";

const API = "https://cbdata.dila.edu.tw/stable/search";

interface KwicItem {
  lb: string;
  kwic: string;
  juan?: number;
}

interface CbetaHit {
  work: string;
  juan?: number;
  title?: string;
  content?: string;
  byline?: string;
  category?: string;
  time_dynasty?: string;
  time_from?: number;
  time_to?: number;
  term_hits?: number;
  kwics?: { results: KwicItem[] };
  // Notes fields
  note_place?: string;
  lb?: string;
  n?: string;
  // Similar fields
  linehead?: string;
  score?: number;
  highlight?: string;
  creators_with_id?: string;
  dynasty?: string;
}

interface CbetaApiResponse {
  num_found?: number;
  total_term_hits?: number;
  results?: CbetaHit[];
  error?: unknown;
}

const ALLOWED_ORDERS = new Set(["term_hits", "work", "time_from", "time_to", "canon_order"]);

function buildCbetaQuery(kieu: string, q: string, q2: string, n: number) {
  const tu = (s: string) => `"${simpToTrad(s).replace(/"/g, "").trim()}"`;
  const nhieu = (s: string) => simpToTrad(s).split(/\s+/).filter(Boolean).map(tu);
  if (kieu === "va") return nhieu(q).join(" ");
  if (kieu === "hoac") return nhieu(q).join(" | ");
  if (kieu === "khong") return `${nhieu(q).join(" ")} ${nhieu(q2).map((t) => `!${t}`).join(" ")}`;
  if (kieu === "gan") return `${tu(q)} NEAR/${n} ${tu(q2)}`;
  return simpToTrad(q).trim();
}

function cbetaHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) headers.Referer = site;
  const key = process.env.CBETA_API_KEY?.trim();
  if (key) headers.Authorization = `Bearer ${key}`;
  return headers;
}

async function fetchJsonSafe<T>(url: string, timeoutMs = 15000): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: cbetaHeaders(),
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const tab = sp.get("tab") || "all"; // all | notes | similar | title
  const qRaw = (sp.get("q") || "").trim().slice(0, 80);
  const q2Raw = (sp.get("q2") || "").trim().slice(0, 60);
  const kieu = sp.get("kieu") || "thuong";
  const n = Math.min(Math.max(Number(sp.get("n")) || 10, 1), 30);
  const rows = Math.min(Math.max(Number(sp.get("rows")) || 10, 1), 50);
  const start = Math.max(Number(sp.get("start")) || 0, 0);
  const around = Math.min(Math.max(Number(sp.get("around")) || 30, 10), 100);
  const order = ALLOWED_ORDERS.has(sp.get("order") || "") ? sp.get("order")! : "";
  const withMeta = sp.get("withMeta") === "1";

  // Phạm vi & Facet lọc
  const canon = (sp.get("canon") || "").trim();
  const category = (sp.get("category") || "").trim();
  const creator = (sp.get("creator") || "").trim();
  const dynasty = (sp.get("dynasty") || "").trim();
  const works = (sp.get("works") || "").trim();

  if (!qRaw || (kieu === "gan" && !q2Raw)) {
    return NextResponse.json({ num_found: 0, total_term_hits: 0, results: [] });
  }

  const cbetaQ = tab === "similar" ? simpToTrad(qRaw).trim() : buildCbetaQuery(kieu, qRaw, q2Raw, n);

  if (tab === "similar" && cbetaQ.length <= 8) {
    return NextResponse.json({
      queryUsed: cbetaQ,
      num_found: 0,
      results: [],
      hint: "Tìm câu tương đồng CBETA cần chuỗi chữ Hán dài hơn 8 ký tự (ví dụ: 觀自在菩薩行深般若波羅蜜多時).",
    });
  }

  const params = new URLSearchParams({
    q: cbetaQ,
    rows: String(rows),
    start: String(start),
  });
  if (tab === "all") params.set("around", String(around));
  if (order && tab === "all") params.set("order", order);
  if (canon) params.set("canon", canon);
  if (category) params.set("category", category);
  if (creator) params.set("creator", creator);
  if (dynasty) params.set("dynasty", dynasty);
  if (works) params.set("works", works);

  const pathMap: Record<string, string> = {
    all: "/all_in_one",
    notes: "/notes",
    similar: "/similar",
    title: "/title",
  };
  const endpointPath = pathMap[tab] || "/all_in_one";

  try {
    const mainReq = fetch(`${API}${endpointPath}?${params}`, {
      headers: cbetaHeaders(),
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(20000),
    });

    // Gọi song song facet, dị thể tự (variants) và từ đồng nghĩa (synonym) khi cần
    const facetParams = new URLSearchParams({ q: cbetaQ });
    if (canon) facetParams.set("canon", canon);
    if (category) facetParams.set("category", category);
    if (creator) facetParams.set("creator", creator);
    if (dynasty) facetParams.set("dynasty", dynasty);
    if (works) facetParams.set("works", works);

    const plainTerm = simpToTrad(qRaw).trim();
    const shouldFetchVariants = withMeta && tab === "all" && kieu === "thuong" && plainTerm.length <= 15;

    const [mainRes, facetRaw, variantsRaw, synonymsRaw, muc] = await Promise.all([
      mainReq,
      withMeta && tab === "all"
        ? fetchJsonSafe<{
            canon?: { canon: string; canon_name: string; docs: number; hits: number }[];
            category?: { category_id: number; category_name: string; docs: number; hits: number }[];
            creator?: { creator_id: string; creator_name: string; docs: number; hits: number }[];
            dynasty?: { dynasty: string; docs: number; hits: number }[];
            work?: { work: string; title: string; docs: number; hits: number }[];
          }>(`${API}/facet?${facetParams}`)
        : Promise.resolve(null),
      shouldFetchVariants
        ? fetchJsonSafe<{ results?: { q: string; hits: number }[] }>(
            `${API}/variants?${new URLSearchParams({ q: plainTerm })}`,
            8000
          )
        : Promise.resolve(null),
      shouldFetchVariants
        ? fetchJsonSafe<{ results?: string[] }>(
            `${API}/synonym?${new URLSearchParams({ q: plainTerm })}`,
            8000
          )
        : Promise.resolve(null),
      docMucLucDayDu({ gomNhomB: true }),
    ]);

    if (mainRes.status === 429) {
      return NextResponse.json(
        { error: "CBETA đang giới hạn số lần tìm, xin đợi một phút rồi thử lại." },
        { status: 429 }
      );
    }
    if (!mainRes.ok) {
      return NextResponse.json(
        { error: `Máy tìm kiếm CBETA báo lỗi ${mainRes.status}.` },
        { status: 502 }
      );
    }

    const data = (await mainRes.json()) as CbetaApiResponse;
    if (data.error) {
      return NextResponse.json(
        { error: typeof data.error === "string" ? data.error : "CBETA không hiểu câu tìm này." },
        { status: 400 }
      );
    }

    const mucMap = new Map(muc.map((m) => [m.id, m]));

    const qParam = plainTerm ? `&q=${encodeURIComponent(plainTerm)}` : "";
    const makeHref = (work: string, juan: number, lb?: string) => {
      const local = mucMap.get(work);
      const canOpenLocal = Boolean(local && !local.chiMucLuc && local.juans.includes(juan));
      return {
        isExternal: !canOpenLocal,
        href: canOpenLocal
          ? `/dai-tang/${work}?quyen=${juan}${qParam}${lb ? `#${lb}` : ""}`
          : `https://cbetaonline.dila.edu.tw/zh/${work}_${String(juan).padStart(3, "0")}${lb ? `#p${lb}` : ""}`,
      };
    };

    const results = (data.results || []).map((r) => {
      const juan = tab === "title" ? 1 : r.juan || 1;
      const lbFromLinehead = r.linehead?.match(/_p([0-9a-z]+)$/i)?.[1] || r.lb || "";
      const mainLink = makeHref(r.work, juan, lbFromLinehead || undefined);

      return {
        work: r.work,
        juan,
        title: replaceCbetaIds(r.title || r.content || r.work),
        byline: r.byline || r.creators_with_id || "",
        category: r.category || "",
        dynasty: r.time_dynasty || r.dynasty || "",
        timeFrom: r.time_from ?? null,
        timeTo: r.time_to ?? null,
        term_hits: r.term_hits || 0,
        href: mainLink.href,
        isExternal: mainLink.isExternal,
        // Notes / Similar extra fields
        notePlace: r.note_place || "",
        lb: lbFromLinehead,
        content: replaceCbetaIds(r.content || ""),
        score: r.score ?? null,
        highlight: replaceCbetaIds(r.highlight || ""),
        kwics: (r.kwics?.results || []).slice(0, 8).map((k) => {
          const kl = makeHref(r.work, juan, k.lb);
          return {
            lb: k.lb,
            kwic: replaceCbetaIds(k.kwic),
            href: kl.href,
          };
        }),
      };
    });

    const byHitsDesc = <T extends { hits: number }>(arr?: T[]) =>
      [...(arr || [])].sort((a, b) => (b.hits || 0) - (a.hits || 0));

    const facets = facetRaw
      ? {
          canon: byHitsDesc(facetRaw.canon),
          category: byHitsDesc(facetRaw.category),
          work: byHitsDesc(facetRaw.work).slice(0, 50),
          creator: byHitsDesc(facetRaw.creator).slice(0, 100),
          dynasty: byHitsDesc(facetRaw.dynasty),
        }
      : undefined;

    return NextResponse.json({
      queryUsed: cbetaQ,
      num_found: data.num_found || 0,
      total_term_hits: typeof data.total_term_hits === "number" ? data.total_term_hits : null,
      results,
      facets,
      variants: (variantsRaw?.results || []).filter((v) => v.q !== plainTerm && v.hits > 0).slice(0, 10),
      synonyms: (synonymsRaw?.results || []).filter((s) => s !== plainTerm).slice(0, 15),
    });
  } catch {
    return NextResponse.json(
      { error: "Chưa liên lạc được với máy tìm kiếm CBETA, xin thử lại." },
      { status: 504 }
    );
  }
}
