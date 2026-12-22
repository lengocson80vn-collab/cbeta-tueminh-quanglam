import { CATALOG_MAP } from "@/lib/cbeta-server";
import { replaceCbetaIds } from "@/lib/cbeta-gaiji";
import { formatBylineLabel, formatCategoryLabel, formatDynastyEra, formatDynastyLabel, formatDynastyVnOnly } from "@/lib/cbeta-labels";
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
  is_bilara_text?: boolean | null;
  highlight?: { content?: string[] };
}

interface BilaraPayload {
  root_text?: Record<string, string>;
  translation_text?: Record<string, string>;
  keys_order?: string[];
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

/** A14: Làm sạch tên tác giả từ CBETA, bỏ mã A000123 và mọi cặp ngoặc rỗng () / （）. */
function cleanAuthorName(raw: string): string {
  return String(raw || "")
    .replace(/A\d+/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/（\s*）/g, "")
    .replace(/,\s*,/g, ",")
    .replace(/\s+/g, " ")
    .replace(/^[,;\s]+|[,;\s]+$/g, "")
    .trim();
}

function detectViChars(s: string): boolean {
  return /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(s);
}

function detectPaliCharsOrTerms(s: string): boolean {
  if (/[āīūṭḍṇṅñṃṁḥḷ]/i.test(s)) return true;
  return /\b(eva[mṃ]|bhikkhave|bhagav[aā]|sutta|dhamma|nibb[aā]na|dukkha|anatt[aā]|sati|pa[nñ][nñ][aā]|tath[aā]gata|sam[aā]dhi|jh[aā]na|khandha|sa[nṅ]kh[aā]r[aā]|pa[tṭ]iccasamupp[aā]da|s[aā]vatthiya[mṃ]|jetavane|sabbe|anicc[aā]|kull[uū]pama)\b/i.test(
    s
  );
}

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

async function queryCbetaOnline(
  cjkQuery: string,
  isTermMapped = false,
  originalQuery = ""
): Promise<PassageVerificationResult[]> {
  const cjkClean = cleanCjkOnly(cjkQuery);
  if (cjkClean.length < 2) return [];

  const headers = cbetaHeaders();
  const requests: Promise<{ kind: "similar" | "all"; data: { results?: CbetaHit[] } | null }>[] = [];

  if (cjkClean.length > 8 && !isTermMapped) {
    const simParams = new URLSearchParams({ q: cjkClean.slice(0, 80), rows: "8", start: "0" });
    requests.push(
      fetchJsonSafe<{ results?: CbetaHit[] }>(`${CBETA_API}/similar?${simParams}`, headers, 10000).then((data) => ({
        kind: "similar",
        data,
      }))
    );
  }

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
      const titleHan = replaceCbetaIds(r.title || cat?.han || r.work);
      const titleVn = cat?.vn ? `${r.work} · ${cat.vn}` : `${r.work} · ${titleHan}`;
      const { vol, num } = parseVolAndNum(r.work, r.linehead);
      const pageHuman = formatLbHuman(lb);
      const rawAuthor = cleanAuthorName(r.byline || r.creators_with_id || cat?.tacGia || "");
      const author = rawAuthor ? formatBylineLabel(rawAuthor) : "Chư Tổ / Dịch giả Đại Tạng Kinh";
      const dynasty = (r.time_dynasty || r.dynasty || "").trim();
      // A14, C4 & T3: Không lấy năm sinh–năm mất của tác giả; ghi Đời Đường (唐) và không tạo ngoặc lồng ngoặc trong APA
      const yearStr = formatDynastyEra(dynasty);
      const apaYearStr = formatDynastyVnOnly(dynasty);
      const dynastyLabel = dynasty ? formatDynastyLabel(dynasty) : "";
      const category = r.category ? formatCategoryLabel(r.category) : cat?.bo || "Đại Tạng Kinh CBETA";

      const rawSnippet = r.highlight || firstKwic?.kwic || r.content || titleHan;
      const snippet = replaceCbetaIds(stripHtmlTags(rawSnippet));

      // A14: Độ khớp phải tính theo đúng độ dài câu dán vào.
      // Nếu khớp nhờ dịch từ khóa sang chữ Hán (VD: câu Pāli dài -> chỉ khớp 2 chữ 無常),
      // ghi "Khớp theo thuật ngữ" (matchMode: "term"), KHÔNG ghi 100%, và xếp sau khớp trực tiếp.
      const rawScore = scorePassageMatch(cjkClean, snippet);
      if (rawScore < 25) continue;
      const origLen = Math.max(originalQuery.trim().length, cjkClean.length);
      const score = isTermMapped
        ? Math.min(55, Math.max(25, Math.round((cjkClean.length / Math.max(origLen, 6)) * 100)))
        : rawScore;

      const qParam = encodeURIComponent(exactTerm.slice(0, 30));
      const href = `/dai-tang/${encodeURIComponent(r.work)}?quyen=${juan}&q=${qParam}${lb ? `#${lb}` : ""}`;
      const lbShort = lb.replace(/^0+/, "");
      const lbCite = lbShort ? `, p. ${lbShort}` : "";
      const safeBibKey = `cbeta_${r.work.toLowerCase().replace(/[^a-z0-9]/g, "_")}_${lb || `j${juan}`}`;
      const authorWithDynasty =
        dynastyLabel && !author.includes(dynasty) ? `${author} · ${dynastyLabel}` : author;

      out.push({
        sourceType: "cbeta-online",
        sourceBadge: "Đại Tạng Kinh CBETA (26 Tạng)",
        score,
        matchMode: isTermMapped ? "term" : "exact",
        title: titleVn,
        subtitle: `${titleHan} · Quyển ${juan} · ${category}`,
        location: `${vol}, số ${num} · Quyển ${juan} · ${pageHuman}${lb ? ` [${lb}]` : ""}`,
        author: authorWithDynasty,
        publisher: "CBETA Online / Trung tâm Biên phiên dịch Phật giáo Tuệ Minh",
        year: yearStr,
        isbn: `CBETA-${r.work}-j${juan}${lbShort ? `-p.${lbShort}` : ""}`,
        matchedField: isTermMapped
          ? `Khớp theo thuật ngữ: ${cjkClean}`
          : item.kind === "similar"
            ? "CBETA Tìm câu tương đồng"
            : "CBETA Toàn tạng",
        snippet,
        sutraId: r.work,
        href,
        isExternal: false,
        isPrimarySource: !isTermMapped,
        cites: {
          cbeta: `《${titleHan}》${cat?.vn ? `, ${cat.vn}` : ""}, Quyển ${juan} (CBETA, ${vol}, no. ${num}${lbCite}).`,
          apa: `${author}. (${apaYearStr}). ${cat?.vn || titleHan} [${titleHan}], Quyển ${juan}, ${vol}, số ${num}${lbShort ? `, tr. ${lbShort}` : ""}. Đại Tạng Kinh CBETA.`,
          chicago: `${author}. ${cat?.vn || titleHan} [${titleHan}]. Đại Tạng Kinh CBETA, ${vol}, số ${num}, Quyển ${juan}, ${pageHuman}.`,
          bib: `@incollection{${safeBibKey},\n  title={${cat?.vn ? `${cat.vn} (${titleHan})` : titleHan}},\n  author={${author}},\n  booktitle={CBETA Chinese Electronic Tripitaka},\n  volume={${vol}},\n  number={${num}},\n  pages={${lbShort || `juan ${juan}`}},\n  year={${dynasty || "n.d."}}\n}`,
        },
      });
    }
  }

  return out.sort((a, b) => b.score - a.score).slice(0, 10);
}

const SC_LANG_LABEL: Record<string, string> = {
  vi: "Tiếng Việt · Nikāya",
  pli: "Pāli gốc · Mahāsaṅgīti",
  en: "Tiếng Anh · SuttaCentral",
};

/**
 * A14: Khi SuttaCentral không trả highlight.content (phổ biến với kinh Bilara như Dhp 273–289),
 * tải phân đoạn Bilara để trích đúng câu khớp và mã kinh cụ thể (VD: Dhp 277).
 */
async function extractBilaraMatchedPassage(
  uid: string,
  authorUid: string,
  matchQuery: string
): Promise<{ snippet: string; segId: string; verseAcronym?: string; score: number } | null> {
  const bilara = await fetchJsonSafe<BilaraPayload>(
    `${SC_ORIGIN}/api/bilarasuttas/${encodeURIComponent(uid)}/${encodeURIComponent(authorUid || "ms")}`,
    { "User-Agent": "TueMinh-CBETA/1.0" },
    7000
  );
  if (!bilara?.keys_order?.length) return null;

  const root = bilara.root_text || {};
  const trans = bilara.translation_text || {};

  let bestScore = 0;
  let bestKey = "";
  let bestSnippet = "";

  for (let i = 0; i < bilara.keys_order.length; i++) {
    const k = bilara.keys_order[i];
    const rTxt = stripHtmlTags(root[k] || "");
    const tTxt = stripHtmlTags(trans[k] || "");
    const combined = `${rTxt} ${tTxt}`.trim();
    if (!combined) continue;

    // Kiểm tra cả câu đơn và ghép 2 dòng kế tiếp (kệ Pháp Cú chia từng dòng :1, :2, :3, :4)
    const prefix = k.split(":")[0];
    const sameVerseLines: string[] = [];
    for (let j = i; j < Math.min(bilara.keys_order.length, i + 4); j++) {
      const kj = bilara.keys_order[j];
      if (kj.split(":")[0] !== prefix) break;
      const line = stripHtmlTags(root[kj] || trans[kj] || "");
      if (line) sameVerseLines.push(line);
    }
    const verseText = sameVerseLines.join(" ");
    const sc = Math.max(scorePassageMatch(matchQuery, rTxt), scorePassageMatch(matchQuery, tTxt), scorePassageMatch(matchQuery, verseText));
    if (sc > bestScore) {
      bestScore = sc;
      bestKey = k;
      bestSnippet = verseText || rTxt || tTxt;
      if (sc === 100) break;
    }
  }

  if (!bestKey || bestScore < 40) return null;
  const versePrefix = bestKey.split(":")[0];
  let verseAcronym: string | undefined;
  const dhpM = versePrefix.match(/^dhp(\d+)$/i);
  if (dhpM) verseAcronym = `Dhp ${dhpM[1]}`;
  else if (versePrefix && versePrefix.toLowerCase() !== uid.toLowerCase()) {
    verseAcronym = versePrefix.toUpperCase();
  }

  return { snippet: bestSnippet, segId: bestKey, verseAcronym, score: bestScore };
}

/** Tải bản dịch tiếng Việt (Thích Minh Châu) từ SuttaCentral nếu có để trích câu tiếng Việt khớp. */
async function extractViSuttaPassage(uid: string, viQuery: string): Promise<string | null> {
  const data = await fetchJsonSafe<{ text?: string }>(
    `${SC_ORIGIN}/api/suttas/${encodeURIComponent(uid)}/minh_chau?lang=vi`,
    { "User-Agent": "TueMinh-CBETA/1.0" },
    7000
  );
  if (!data?.text) return null;
  const plain = stripHtmlTags(data.text);
  const sentences = plain.split(/(?<=[.!?])\s+/);
  let best = "";
  let bestScore = 0;
  for (const s of sentences) {
    if (s.length < 15) continue;
    const sc = scorePassageMatch(viQuery, s);
    if (sc > bestScore) {
      bestScore = sc;
      best = s;
      if (sc === 100) break;
    }
  }
  return bestScore >= 50 ? best.slice(0, 320) : null;
}

async function querySuttaCentral(
  rawQuery: string,
  mappedQueries: { pali: string[]; en: string[] }
): Promise<{ results: PassageVerificationResult[]; langs: string[] }> {
  const scQuery = compactQueryForSc(rawQuery);
  if (scQuery.length < 3) return { results: [], langs: [] };

  const isVi = detectViChars(rawQuery);
  const isPali = detectPaliCharsOrTerms(rawQuery);

  const tasks: { query: string; lang: string; isMappedFallback?: boolean }[] = [];
  if (isVi) {
    tasks.push({ query: scQuery, lang: "vi" });
    if (isPali) tasks.push({ query: scQuery, lang: "pli" });
  } else if (isPali) {
    tasks.push({ query: scQuery, lang: "pli" });
    tasks.push({ query: scQuery, lang: "en" });
  } else {
    tasks.push({ query: scQuery, lang: "en" });
    tasks.push({ query: scQuery, lang: "vi" });
  }

  const runTasks = async (list: typeof tasks) =>
    Promise.all(
      list.map(async (t) => {
        const params = new URLSearchParams({
          query: t.query,
          limit: "6",
          offset: "0",
          language: t.lang,
        });
        const data = await fetchJsonSafe<{ hits?: ScRawHit[] }>(
          `${SC_API}?${params.toString()}`,
          { "User-Agent": "TueMinh-CBETA/1.0" },
          9000
        );
        return { ...t, hits: data?.hits || [] };
      })
    );

  let responses = await runTasks(tasks);
  const langs = Array.from(new Set(tasks.map((t) => t.lang)));

  // A14: Nếu truy vấn tiếng Việt (VD: "ví dụ chiếc bè") không có kết quả trực tiếp trên SuttaCentral (vi),
  // ánh xạ sang thuật ngữ Pāli / Anh tương ứng (VD: "simile of the raft" / "kullūpama") để truy kinh Pāli liên quan.
  const totalDirect = responses.reduce((acc, r) => acc + r.hits.filter((h) => !h.is_article && h.uid).length, 0);
  if (totalDirect === 0 && (mappedQueries.en.length > 0 || mappedQueries.pali.length > 0)) {
    const fbTasks: typeof tasks = [];
    if (mappedQueries.en[0]) fbTasks.push({ query: mappedQueries.en[0], lang: "en", isMappedFallback: true });
    if (mappedQueries.pali[0]) fbTasks.push({ query: mappedQueries.pali[0], lang: "pli", isMappedFallback: true });
    if (fbTasks.length) {
      const fbRes = await runTasks(fbTasks);
      responses = [...responses, ...fbRes];
      fbTasks.forEach((t) => {
        if (!langs.includes(t.lang)) langs.push(t.lang);
      });
    }
  }

  const seen = new Set<string>();
  const rawCandidates: {
    hit: ScRawHit;
    lang: string;
    queryUsed: string;
    isMappedFallback?: boolean;
  }[] = [];

  for (const { lang, hits, query: qUsed, isMappedFallback } of responses) {
    for (const h of hits) {
      if (!h.uid && !h.heading?.title) continue;
      if (h.is_article) continue;
      const uid = h.uid || "";
      const hitLang = h.lang || lang;
      const author = h.author || (h.is_root ? "Mahāsaṅgīti Tipiṭaka (Pāli gốc)" : "SuttaCentral");
      const key = `${uid}_${hitLang}_${h.author_uid || author}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rawCandidates.push({ hit: h, lang: hitLang, queryUsed: qUsed, isMappedFallback });
    }
  }

  // Giải mã câu khớp thật từ Bilara / bản Việt cho các kết quả thiếu highlight.content (giới hạn 5 kết quả đầu)
  const out: PassageVerificationResult[] = [];
  const enriched = await Promise.all(
    rawCandidates.slice(0, 8).map(async (c, idx) => {
      const h = c.hit;
      const uid = h.uid || "";
      const hitLang = c.lang;
      const author = cleanAuthorName(h.author || "") || (h.is_root ? "Mahāsaṅgīti Tipiṭaka (Pāli gốc)" : "SuttaCentral");
      let acronym = h.acronym || uid.toUpperCase();
      const title = h.heading?.title || h.name || acronym;
      const snippets = (h.highlight?.content || []).map(stripHtmlTags).filter(Boolean);
      let snippet = snippets[0] || "";
      let directScore = snippet ? scorePassageMatch(rawQuery, snippet) : 0;
      let termScore = snippet && c.isMappedFallback ? scorePassageMatch(c.queryUsed, snippet) : 0;
      let segAnchor = "";

      // Nếu thiếu trích đoạn câu khớp và là kinh Bilara (như Dhp 273–289), lấy câu khớp trực tiếp từ Bilara
      if ((!snippet || directScore < 80) && uid && idx < 5 && (h.is_bilara_text || hitLang === "pli" || hitLang === "en")) {
        const bilaraHit = await extractBilaraMatchedPassage(
          uid,
          h.author_uid || (hitLang === "pli" ? "ms" : "sujato"),
          c.isMappedFallback ? c.queryUsed : rawQuery
        );
        if (bilaraHit) {
          const bDirect = scorePassageMatch(rawQuery, bilaraHit.snippet);
          const bTerm = c.isMappedFallback ? scorePassageMatch(c.queryUsed, bilaraHit.snippet) : 0;
          if (bDirect >= directScore || (c.isMappedFallback && bTerm >= termScore)) {
            snippet = bilaraHit.snippet;
            directScore = Math.max(directScore, bDirect);
            termScore = Math.max(termScore, bTerm);
            segAnchor = bilaraHit.segId.includes(":") ? bilaraHit.segId.split(":")[1] : "";
            if (bilaraHit.verseAcronym) acronym = bilaraHit.verseAcronym;
          }
        }
      }

      // Nếu người dùng hỏi bằng tiếng Việt qua ánh xạ, cố gắng trích thêm câu tiếng Việt (HT. Thích Minh Châu)
      if (isVi && c.isMappedFallback && uid && idx < 3) {
        const viLine = await extractViSuttaPassage(uid, rawQuery);
        if (viLine) {
          snippet = snippet ? `${viLine} (${snippet})` : viLine;
          directScore = Math.max(directScore, scorePassageMatch(rawQuery, viLine));
        }
      }

      if (!snippet) {
        directScore = scorePassageMatch(rawQuery, title);
        termScore = c.isMappedFallback ? scorePassageMatch(c.queryUsed, title) : 0;
        snippet = title;
      }

      // A14: Nếu chỉ khớp nhờ dịch 1 thuật ngữ sang Pāli/Anh (isMappedFallback và không khớp nguyên câu gốc),
      // ghi "Khớp theo thuật ngữ" (matchMode: "term"), KHÔNG ghi 100%, và tính điểm tỉ lệ theo độ dài câu dán vào.
      const isTermHit = Boolean(c.isMappedFallback && directScore < 60);
      let score: number;
      if (isTermHit) {
        if (termScore < 40) return null;
        score = Math.min(55, Math.max(25, Math.round((c.queryUsed.length / Math.max(rawQuery.trim().length, 10)) * 100)));
      } else {
        score = directScore;
        if (score < 30) return null;
      }

      const canReadOnSite = Boolean(uid && /^[a-z0-9._-]+$/i.test(uid));
      const internalParams = new URLSearchParams({ q: c.queryUsed });
      if (h.author_uid) internalParams.set("author", h.author_uid);
      const externalHref = h.url ? (h.url.startsWith("http") ? h.url : `${SC_ORIGIN}${h.url}`) : SC_ORIGIN;
      const href = canReadOnSite
        ? `/kinh-pali/${encodeURIComponent(uid)}?${internalParams.toString()}${segAnchor ? `#${segAnchor}` : ""}`
        : externalHref;

      const langName = SC_LANG_LABEL[hitLang] || h.full_lang || hitLang.toUpperCase();
      const safeBibKey = `sc_${uid.toLowerCase().replace(/[^a-z0-9]/g, "_")}_${hitLang}`;

      const item: PassageVerificationResult = {
        sourceType: "suttacentral",
        sourceBadge: `Kinh tạng Pāli · SuttaCentral (${hitLang.toUpperCase()})`,
        score,
        matchMode: isTermHit ? "term" : "exact",
        title: `${acronym} · ${title}`,
        subtitle: `${langName}${h.heading?.division ? ` · ${h.heading.division}` : ""}`,
        location: `Mã kinh ${acronym}, UID ${uid || "N/A"} · SuttaCentral`,
        author,
        publisher: "SuttaCentral / Kinh tạng Pāli và Nikāya",
        year: h.is_root ? "Pāli Canon, Mahāsaṅgīti" : "Ấn bản số SuttaCentral",
        isbn: `SUTTACENTRAL-${uid || acronym}-${hitLang}`,
        matchedField: isTermHit ? `Khớp theo thuật ngữ: ${c.queryUsed}` : `SuttaCentral · ${langName}`,
        snippet,
        href,
        isExternal: !canReadOnSite,
        isPrimarySource: !isTermHit && (Boolean(h.is_root) || hitLang === "pli" || !c.isMappedFallback),
        cites: {
          cbeta: `${acronym}, ${title}, ${author}, SuttaCentral (${SC_ORIGIN}/${uid}/${hitLang}${h.author_uid ? `/${h.author_uid}` : ""}).`,
          apa: `${author}. ${title} [${acronym}, ${langName}]. SuttaCentral. ${SC_ORIGIN}/${uid}`,
          chicago: `${author}. "${title} [${acronym}]." SuttaCentral. Truy cập từ ${SC_ORIGIN}/${uid}.`,
          bib: `@misc{${safeBibKey},\n  title={${title} (${acronym})},\n  author={${author}},\n  howpublished={SuttaCentral},\n  url={${SC_ORIGIN}/${uid}}\n}`,
        },
      };
      return item;
    })
  );

  for (const item of enriched) {
    if (item) out.push(item);
  }

  return {
    results: out.sort((a, b) => {
      const aTerm = a.matchMode === "term" ? 1 : 0;
      const bTerm = b.matchMode === "term" ? 1 : 0;
      if (aTerm !== bTerm) return aTerm - bTerm;
      if (b.score !== a.score) return b.score - a.score;
      return (b.isPrimarySource ? 1 : 0) - (a.isPrimarySource ? 1 : 0);
    }),
    langs,
  };
}

/**
 * Truy tìm xuất xứ liên hợp 3 tầng:
 * 1. Kho nội bộ Tuệ Minh (Kinh + Thư viện Sách)
 * 2. Toàn tạng CBETA Online (26 Tạng · 4.921 bộ)
 * 3. Toàn bộ Kinh tạng Pāli và Nikāya trên SuttaCentral (Việt · Pāli · Anh)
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

  const resolved = resolveMultilingualQuery(query, db.dictionary);

  let cbetaQueryUsed = "";
  let cbetaIsTermMapped = false;
  if (wantCbeta) {
    if (hasCjk(query)) {
      cbetaQueryUsed = cleanCjkOnly(query);
    } else if (resolved.cjkQuery) {
      cbetaQueryUsed = cleanCjkOnly(resolved.cjkQuery);
      cbetaIsTermMapped = true;
    }
  }

  const hasLatin = /[a-zA-Zăâđêôơưāīūṭḍṇṅñśṣṃṁḥḷ]/i.test(query);
  const shouldCallSc = wantPali && (hasLatin || scope === "pali");

  const [cbetaMatches, scRes] = await Promise.all([
    cbetaQueryUsed.length >= 2 ? queryCbetaOnline(cbetaQueryUsed, cbetaIsTermMapped, query) : Promise.resolve([]),
    shouldCallSc
      ? querySuttaCentral(query, { pali: resolved.equivalents.pali, en: resolved.equivalents.en })
      : Promise.resolve({ results: [], langs: [] }),
  ]);

  const queryIsPali = detectPaliCharsOrTerms(query);
  const queryIsVi = detectViChars(query) && !queryIsPali;

  const combined = [...scRes.results, ...cbetaMatches, ...localMatches].sort((a, b) => {
    const aTerm = a.matchMode === "term" ? 1 : 0;
    const bTerm = b.matchMode === "term" ? 1 : 0;
    if (aTerm !== bTerm) return aTerm - bTerm;
    if (b.score !== a.score) return b.score - a.score;
    // Khi cùng điểm (VD 100%), ưu tiên nguồn gốc nguyên bản lên trên trích dẫn tham khảo phụ
    const pa = a.isPrimarySource ? 1 : 0;
    const pb = b.isPrimarySource ? 1 : 0;
    if (pb !== pa) return pb - pa;
    if (queryIsPali) {
      if (a.sourceType === "suttacentral" && b.sourceType !== "suttacentral") return -1;
      if (b.sourceType === "suttacentral" && a.sourceType !== "suttacentral") return 1;
    } else if (queryIsVi) {
      const aLocal = a.sourceType === "book" || a.sourceType === "canon" ? 1 : 0;
      const bLocal = b.sourceType === "book" || b.sourceType === "canon" ? 1 : 0;
      if (bLocal !== aLocal) return bLocal - aLocal;
    }
    return 0;
  });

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
