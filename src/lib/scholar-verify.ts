import { CATALOG_MAP } from "@/lib/cbeta-server";
import { hasCjk, simpToTrad } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import { scorePassageMatch, verifyPassageInDb, type PassageVerificationResult } from "@/lib/search";
import type { TueMinhDatabase } from "@/types/tueminh";

export type VerifyScope = "all" | "canon" | "books" | "cbeta" | "pali";

export interface VerifyResponsePayload {
  matches: PassageVerificationResult[];
  meta: {
    query: string;
    scope: VerifyScope;
    counts: {
      localCanon: number;
      localBooks: number;
      cbeta: number;
      suttacentral: number;
    };
    cbetaQueryUsed?: string;
    scLangsQueried?: string[];
  };
}

const CBETA_API = "https://cbdata.dila.edu.tw/stable/search";
const SC_API = "https://suttacentral.net/api/search/instant";
const SC_ORIGIN = "https://suttacentral.net";

interface CbetaHit {
  work: string;
  juan?: number;
  title?: string;
  content?: string;
  byline?: string;
  category?: string;
  time_dynasty?: string;
  dynasty?: string;
  time_from?: number;
  time_to?: number;
  term_hits?: number;
  linehead?: string;
  lb?: string;
  score?: number;
  highlight?: string;
  creators_with_id?: string;
  kwics?: { results?: { lb: string; kwic: string; juan?: number }[] };
}

interface ScRawHit {
  acronym?: string | null;
  uid?: string | null;
  lang?: string | null;
  full_lang?: string | null;
  author?: string | null;
  author_uid?: string | null;
  name?: string | null;
  heading?: { title?: string; division?: string };
  url?: string | null;
  is_root?: boolean | null;
  is_article?: boolean | null;
  highlight?: { content?: string[] };
}

function cbetaHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) headers.Referer = site;
  const key = process.env.CBETA_API_KEY?.trim();
  if (key) headers.Authorization = `Bearer ${key}`;
  return headers;
}

function stripHtmlTags(raw: string): string {
  return String(raw || "")
    .replace(/<a[^>]*><span class="reference">([^<]+)<\/span><\/a>/gi, "[$1] ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function formatLbHuman(lb: string): string {
  const m = lb.match(/^0*(\d+)([a-c])(\d+)$/i);
  return m ? `Trang ${m[1]}, cột ${m[2]}, dòng ${m[3]}` : lb ? `Mã dòng ${lb}` : "Toàn quyển";
}

function parseVolAndNum(work: string, linehead?: string): { vol: string; num: string } {
  const lh = linehead?.match(/^([A-Z]{1,2}\d{2,3})n([0-9A-Za-z]+)/);
  if (lh) return { vol: lh[1], num: lh[2].replace(/^0+/, "") || lh[2] };
  const cat = CATALOG_MAP.get(work);
  const firstFile = cat?.tep?.[0] || "";
  const fm = firstFile.match(/^([A-Z]{1,2}\d{2,3})n([0-9A-Za-z]+)/);
  if (fm) return { vol: fm[1], num: fm[2].replace(/^0+/, "") || fm[2] };
  const wm = work.match(/^([A-Z]{1,2})0*([0-9A-Za-z]+)$/);
  return { vol: wm ? wm[1] : work.slice(0, 1), num: wm ? wm[2] : work };
}

function cleanCjkOnly(s: string): string {
  return simpToTrad(s).replace(/[^\u3400-\u9fff]/g, "");
}

function detectViChars(s: string): boolean {
  return /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(s);
}

function detectPaliCharsOrTerms(s: string): boolean {
  if (/[āīūṭḍṇṅñṃṁḥḷ]/i.test(s)) return true;
  return /\b(eva[mṃ]|bhikkhave|bhagav[aā]|sutta|dhamma|nibb[aā]na|dukkha|anatt[aā]|sati|pa[nñ][nñ][aā]|tath[aā]gata|sam[aā]dhi|jh[aā]na|khandha|sa[nṅ]kh[aā]r[aā]|pa[tṭ]iccasamupp[aā]da|s[aā]vatthiya[mṃ]|jetavane)\b/i.test(s);
}

/** Rút gọn truy vấn dài thành chuỗi tối ưu cho API tìm kiếm SuttaCentral (<= 75 ký tự, trọn từ). */
function compactQueryForSc(raw: string): string {
  const cleaned = raw
    .replace(/[“”"'()\[\]（）「」『』.,;:!?—–\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= 75) return cleaned;
  const words = cleaned.split(" ");
  let out = "";
  for (const w of words) {
    if ((out + " " + w).trim().length > 75) break;
    out = (out + " " + w).trim();
  }
  return out || cleaned.slice(0, 75);
}

async function fetchJsonSafe<T>(url: string, headers: Record<string, string>, timeoutMs = 10000): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers,
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function queryCbetaOnline(rawQuery: string, cjkQuery: string): Promise<PassageVerificationResult[]> {
  const cjkClean = cleanCjkOnly(cjkQuery);
  if (cjkClean.length < 2) return [];

  const headers = cbetaHeaders();
  const requests: Promise<{ kind: "similar" | "all"; data: { results?: CbetaHit[] } | null }>[] = [];

  // Chuỗi Hán dài > 8 chữ: dùng /similar (tìm câu tương đồng chuyên dụng của CBETA)
  if (cjkClean.length > 8) {
    const simParams = new URLSearchParams({ q: cjkClean.slice(0, 80), rows: "8", start: "0" });
    requests.push(
      fetchJsonSafe<{ results?: CbetaHit[] }>(`${CBETA_API}/similar?${simParams}`, headers, 10000).then((data) => ({
        kind: "similar",
        data,
      }))
    );
  }

  // Cụm ngắn hoặc bổ sung đối chiếu chính xác với /all_in_one
  const exactTerm = cjkClean.length <= 36 ? cjkClean : cjkClean.slice(0, 24);
  const allParams = new URLSearchParams({ q: exactTerm, rows: "6", start: "0", around: "40" });
  requests.push(
    fetchJsonSafe<{ results?: CbetaHit[] }>(`${CBETA_API}/all_in_one?${allParams}`, headers, 10000).then((data) => ({
      kind: "all",
      data,
    }))
  );

  const settled = await Promise.all(requests);
  const seen = new Set<string>();
  const out: PassageVerificationResult[] = [];

  for (const item of settled) {
    const hits = item.data?.results || [];
    for (const r of hits) {
      if (!r.work) continue;
      const juan = r.juan || 1;
      const firstKwic = r.kwics?.results?.[0];
      const lb =
        r.linehead?.match(/_p([0-9a-z]+)$/i)?.[1] ||
        r.lb ||
        firstKwic?.lb ||
        "";
      const dedupeKey = `${r.work}_${juan}_${lb || "0"}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const cat = CATALOG_MAP.get(r.work);
      const titleHan = r.title || cat?.han || r.work;
      const titleVn = cat?.vn ? `${r.work} · ${cat.vn}` : `${r.work} · ${titleHan}`;
      const { vol, num } = parseVolAndNum(r.work, r.linehead);
      const pageHuman = formatLbHuman(lb);
      const author = (r.byline || r.creators_with_id || cat?.tacGia || "Chư Tổ / Dịch giả Đại Tạng Kinh")
        .replace(/A\d+/g, "")
        .replace(/\s+/g, " ")
        .trim();
      const dynasty = r.time_dynasty || r.dynasty || "";
      const yearStr = r.time_from
        ? `${r.time_from}${r.time_to && r.time_to !== r.time_from ? `–${r.time_to}` : ""} CN${dynasty ? ` (${dynasty})` : ""}`
        : dynasty || "Đại Tạng Kinh CBETA";
      const category = r.category || cat?.bo || "Đại Tạng Kinh CBETA";

      const rawSnippet = r.highlight || firstKwic?.kwic || r.content || titleHan;
      const snippet = stripHtmlTags(rawSnippet);

      // Tính độ khớp thực tế kết hợp điểm CBETA
      const textScore = scorePassageMatch(cjkClean, snippet);
      const score =
        item.kind === "similar"
          ? Math.max(textScore, Math.min(99, Math.round(r.score ? Math.min(99, r.score) : 82)))
          : Math.max(textScore, snippet.includes(exactTerm) ? 98 : 76);

      const qParam = encodeURIComponent(exactTerm.slice(0, 30));
      const href = `/dai-tang/${encodeURIComponent(r.work)}?quyen=${juan}&q=${qParam}${lb ? `#${lb}` : ""}`;
      const lbCite = lb ? `, p. ${lb}` : "";
      const safeBibKey = `cbeta_${r.work.toLowerCase().replace(/[^a-z0-9]/g, "_")}_${lb || `j${juan}`}`;

      out.push({
        sourceType: "cbeta-online",
        sourceBadge: "Đại Tạng Kinh CBETA (26 Tạng)",
        score,
        title: titleVn,
        subtitle: `${titleHan} · Quyển ${juan} · ${category}`,
        location: `${vol}, số ${num} · Quyển ${juan} · ${pageHuman}${lb ? ` [${lb}]` : ""}`,
        author: dynasty && !author.includes(dynasty) ? `${author} (${dynasty})` : author,
        publisher: "CBETA Online / Trung tâm Biên phiên dịch Phật giáo Tuệ Minh",
        year: yearStr,
        isbn: `CBETA-${r.work}-j${juan}${lb ? `-p.${lb}` : ""}`,
        matchedField: item.kind === "similar" ? "CBETA Tìm câu tương đồng (Hán)" : "CBETA Toàn tạng (Hán)",
        snippet,
        sutraId: r.work,
        href,
        isExternal: false,
        cites: {
          cbeta: `《${titleHan}》${cat?.vn ? ` (${cat.vn})` : ""} Quyển ${juan} (CBETA, ${vol}, no. ${num}${lbCite}).`,
          apa: `${author}. (${yearStr}). ${cat?.vn || titleHan} (${titleHan}), Quyển ${juan}, ${vol}, số ${num}${lb ? `, tr. ${lb}` : ""}. Đại Tạng Kinh CBETA.`,
          chicago: `${author}. ${cat?.vn || titleHan} [${titleHan}]. Đại Tạng Kinh CBETA, ${vol}, số ${num}, Quyển ${juan}, ${pageHuman}.`,
          bib: `@incollection{${safeBibKey},\n  title={${cat?.vn ? `${cat.vn} (${titleHan})` : titleHan}},\n  author={${author}},\n  booktitle={CBETA Chinese Electronic Tripitaka},\n  volume={${vol}},\n  number={${num}},\n  pages={${lb || `juan ${juan}`}},\n  year={${r.time_from || "n.d."}}\n}`,
        },
      });
    }
  }

  return out.sort((a, b) => b.score - a.score).slice(0, 10);
}

const SC_LANG_LABEL: Record<string, string> = {
  vi: "Tiếng Việt (Nikāya)",
  pli: "Pāli gốc (Mahāsaṅgīti)",
  en: "Tiếng Anh (SuttaCentral)",
};

async function querySuttaCentral(rawQuery: string): Promise<{ results: PassageVerificationResult[]; langs: string[] }> {
  const scQuery = compactQueryForSc(rawQuery);
  if (scQuery.length < 3) return { results: [], langs: [] };

  const isVi = detectViChars(rawQuery);
  const isPali = detectPaliCharsOrTerms(rawQuery);

  let langs: string[];
  if (isVi) {
    langs = isPali ? ["vi", "pli"] : ["vi"];
  } else if (isPali) {
    langs = ["pli", "en"];
  } else {
    langs = ["vi", "en"];
  }

  const responses = await Promise.all(
    langs.map(async (lang) => {
      const params = new URLSearchParams({
        query: scQuery,
        limit: "6",
        offset: "0",
        language: lang,
      });
      const data = await fetchJsonSafe<{ hits?: ScRawHit[] }>(
        `${SC_API}?${params.toString()}`,
        { "User-Agent": "TueMinh-CBETA/1.0" },
        9000
      );
      return { lang, hits: data?.hits || [] };
    })
  );

  const seen = new Set<string>();
  const out: PassageVerificationResult[] = [];

  for (const { lang, hits } of responses) {
    for (const h of hits) {
      if (!h.uid && !h.heading?.title) continue;
      if (h.is_article) continue;
      const uid = h.uid || "";
      const hitLang = h.lang || lang;
      const author = h.author || (h.is_root ? "Mahāsaṅgīti Tipiṭaka (Pāli gốc)" : "SuttaCentral");
      const key = `${uid}_${hitLang}_${h.author_uid || author}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const acronym = h.acronym || uid.toUpperCase();
      const title = h.heading?.title || h.name || acronym;
      const snippets = (h.highlight?.content || []).map(stripHtmlTags).filter(Boolean);
      const snippet = snippets[0] || title;

      const textScore = scorePassageMatch(rawQuery, `${title} ${snippets.join(" ")}`);
      const score = Math.max(textScore, snippets.length > 0 ? 74 : 58);

      const canReadOnSite = Boolean(uid && /^[a-z0-9._-]+$/i.test(uid));
      const internalParams = new URLSearchParams({ q: scQuery });
      if (h.author_uid) internalParams.set("author", h.author_uid);
      const externalHref = h.url ? (h.url.startsWith("http") ? h.url : `${SC_ORIGIN}${h.url}`) : SC_ORIGIN;
      const href = canReadOnSite ? `/kinh-pali/${encodeURIComponent(uid)}?${internalParams.toString()}` : externalHref;

      const langName = SC_LANG_LABEL[hitLang] || h.full_lang || hitLang.toUpperCase();
      const safeBibKey = `sc_${uid.toLowerCase().replace(/[^a-z0-9]/g, "_")}_${hitLang}`;

      out.push({
        sourceType: "suttacentral",
        sourceBadge: `Kinh tạng Pāli · SuttaCentral (${hitLang.toUpperCase()})`,
        score,
        title: `${acronym} · ${title}`,
        subtitle: `${langName}${h.heading?.division ? ` · ${h.heading.division}` : ""}`,
        location: `Mã kinh ${acronym} (UID: ${uid || "N/A"}) · SuttaCentral`,
        author,
        publisher: "SuttaCentral / Kinh tạng Pāli–Nikāya",
        year: h.is_root ? "Pāli Canon (Mahāsaṅgīti)" : "Ấn bản số SuttaCentral",
        isbn: `SUTTACENTRAL-${uid || acronym}-${hitLang}`,
        matchedField: `SuttaCentral (${langName})`,
        snippet,
        href,
        isExternal: !canReadOnSite,
        cites: {
          cbeta: `${acronym} (${title}), ${author}, SuttaCentral (${SC_ORIGIN}/${uid}/${hitLang}${h.author_uid ? `/${h.author_uid}` : ""}).`,
          apa: `${author}. ${title} (${acronym}) [${langName}]. SuttaCentral. ${SC_ORIGIN}/${uid}`,
          chicago: `${author}. "${title} (${acronym})." SuttaCentral. Truy cập từ ${SC_ORIGIN}/${uid}.`,
          bib: `@misc{${safeBibKey},\n  title={${title} (${acronym})},\n  author={${author}},\n  howpublished={SuttaCentral},\n  url={${SC_ORIGIN}/${uid}}\n}`,
        },
      });
    }
  }

  return { results: out.sort((a, b) => b.score - a.score).slice(0, 10), langs };
}

/**
 * Truy tìm xuất xứ liên hợp 3 tầng:
 * 1. Kho nội bộ Tuệ Minh (Kinh + Thư viện Sách)
 * 2. Toàn tạng CBETA Online (26 Tạng · 4.921 bộ)
 * 3. Toàn bộ Kinh tạng Pāli–Nikāya trên SuttaCentral (Việt · Pāli · Anh)
 */
export async function verifyPassageFederated(
  db: TueMinhDatabase,
  queryRaw: string,
  scope: VerifyScope = "all"
): Promise<VerifyResponsePayload> {
  const query = queryRaw.trim();
  const localScope: "all" | "canon" | "books" | null =
    scope === "all"
      ? "all"
      : scope === "canon"
        ? "canon"
        : scope === "books"
          ? "books"
          : null;

  const localMatches = localScope ? verifyPassageInDb(db, query, localScope) : [];

  const wantCbeta = scope === "all" || scope === "canon" || scope === "cbeta";
  const wantPali = scope === "all" || scope === "canon" || scope === "pali";

  // Xác định chuỗi Hán cho CBETA (trực tiếp hoặc ánh xạ từ thuật ngữ Việt/Pāli/Anh)
  let cbetaQueryUsed = "";
  if (wantCbeta) {
    if (hasCjk(query)) {
      cbetaQueryUsed = cleanCjkOnly(query);
    } else {
      const resolved = resolveMultilingualQuery(query, db.dictionary);
      if (resolved.cjkQuery) cbetaQueryUsed = cleanCjkOnly(resolved.cjkQuery);
    }
  }

  // Gọi SuttaCentral khi chuỗi có ký tự Latin (Việt / Pāli / Anh) hoặc phạm vi chọn riêng Pāli
  const hasLatin = /[a-zA-Zăâđêôơưāīūṭḍṇṅñśṣṃṁḥḷ]/i.test(query);
  const shouldCallSc = wantPali && (hasLatin || scope === "pali");

  const [cbetaMatches, scRes] = await Promise.all([
    cbetaQueryUsed.length >= 2 ? queryCbetaOnline(query, cbetaQueryUsed) : Promise.resolve([]),
    shouldCallSc ? querySuttaCentral(query) : Promise.resolve({ results: [], langs: [] }),
  ]);

  const combined = [...localMatches, ...cbetaMatches, ...scRes.results].sort((a, b) => b.score - a.score);

  const localCanon = localMatches.filter((m) => m.sourceType === "canon").length;
  const localBooks = localMatches.filter((m) => m.sourceType === "book").length;

  return {
    matches: combined.slice(0, 24),
    meta: {
      query,
      scope,
      counts: {
        localCanon,
        localBooks,
        cbeta: cbetaMatches.length,
        suttacentral: scRes.results.length,
      },
      cbetaQueryUsed: cbetaQueryUsed || undefined,
      scLangsQueried: scRes.langs.length ? scRes.langs : undefined,
    },
  };
}
