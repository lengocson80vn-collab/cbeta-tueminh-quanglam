import { NextResponse } from "next/server";
import { hasCjk } from "@/lib/indic";
import { FEATURED_OPEN_BOOKS, type OpenBookSource, type OpenLibraryBook } from "@/lib/open-library";

const UA = "TueMinh-CBETA/1.0 (https://quanglam.net; non-profit Buddhist digital library)";

function stripTags(s: string): string {
  return String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    // A4: Loại bỏ mã số nội bộ (urn:, oclc:, id:, call number) dính vào mô tả
    .replace(/\b(?:urn:[a-z0-9:_-]+|oclc[:\s]*\d+|lccn[:\s]*[a-z0-9-]+|ark:\/[^\s]+|access-restricted-item[^\s]*)\b/gi, " ")
    .replace(/^\s*(?:\d{4,}|\[\d+\]|ID[:\s]*[A-Za-z0-9_-]+)\s*[-:·]?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

const LANG_NAME_VI: Record<string, string> = {
  vi: "Tiếng Việt",
  vie: "Tiếng Việt",
  vietnamese: "Tiếng Việt",
  en: "Tiếng Anh",
  eng: "Tiếng Anh",
  english: "Tiếng Anh",
  zh: "Hán văn",
  chi: "Hán văn",
  zho: "Hán văn",
  chinese: "Hán văn",
  fr: "Tiếng Pháp",
  fre: "Tiếng Pháp",
  fra: "Tiếng Pháp",
  french: "Tiếng Pháp",
  de: "Tiếng Đức",
  ger: "Tiếng Đức",
  deu: "Tiếng Đức",
  ja: "Tiếng Nhật",
  jpn: "Tiếng Nhật",
  pi: "Tiếng Pāli",
  pli: "Tiếng Pāli",
  sa: "Tiếng Phạn",
  san: "Tiếng Phạn",
};

function formatLangVi(raw: unknown, fallback: string): string {
  const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const mapped: string[] = [];
  for (const item of arr) {
    const key = String(item || "").trim().toLowerCase();
    if (!key) continue;
    const vi = LANG_NAME_VI[key] || String(item).trim();
    if (!mapped.includes(vi)) mapped.push(vi);
  }
  return mapped.slice(0, 2).join(", ") || fallback;
}

function firstStr(v: unknown, fallback = ""): string {
  if (Array.isArray(v)) return String(v[0] ?? fallback).trim();
  if (v === null || v === undefined) return fallback;
  return String(v).trim();
}

async function fetchJsonSafe<T>(url: string, timeoutMs = 10000): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function searchInternetArchive(q: string, lang: string, limit: number): Promise<OpenLibraryBook[]> {
  const safeQ = q.replace(/["()]/g, " ").trim();
  if (!safeQ) return [];

  // Giữ kết quả thuộc mediatype:texts và lọc thêm ngôn ngữ nếu người dùng chọn
  const parts = [`(${safeQ})`, "mediatype:(texts)"];
  if (lang === "vi") parts.push("(language:Vietnamese OR language:vie)");
  else if (lang === "zh") parts.push("(language:Chinese OR language:chi OR language:zho)");
  else if (lang === "en") parts.push("(language:English OR language:eng)");

  const params = new URLSearchParams({
    q: parts.join(" AND "),
    rows: String(limit),
    page: "1",
    output: "json",
  });
  for (const fl of ["identifier", "title", "creator", "publisher", "year", "date", "language", "description", "downloads", "subject"]) {
    params.append("fl[]", fl);
  }
  params.append("sort[]", "downloads desc");

  interface IaDoc {
    identifier?: string;
    title?: string | string[];
    creator?: string | string[];
    publisher?: string | string[];
    year?: string | number;
    date?: string;
    language?: string | string[];
    description?: string | string[];
    downloads?: number;
    subject?: string | string[];
  }

  const data = await fetchJsonSafe<{ response?: { docs?: IaDoc[] } }>(
    `https://archive.org/advancedsearch.php?${params.toString()}`,
    10000
  );

  const docs = data?.response?.docs || [];
  return docs
    .filter((d) => Boolean(d.identifier))
    .map((d): OpenLibraryBook => {
      const id = String(d.identifier);
      const title = firstStr(d.title, id);
      const author = firstStr(d.creator, "Khuyết danh / Nhiều tác giả");
      const publisher = firstStr(d.publisher, "Internet Archive");
      const yearRaw = firstStr(d.year || (d.date ? String(d.date).slice(0, 4) : ""), "");
      const year = /^\d{4}$/.test(yearRaw) ? yearRaw : "";
      const language = formatLangVi(
        d.language,
        lang === "vi" ? "Tiếng Việt" : lang === "zh" ? "Hán văn" : lang === "en" ? "Tiếng Anh" : "Đa ngữ"
      );
      const desc = stripTags(firstStr(d.description, "")).slice(0, 260);
      const topic = firstStr(d.subject, "Thư viện Mở Internet Archive");
      return {
        id: `ia:${id}`,
        source: "archive",
        sourceLabel: "Internet Archive (BookReader)",
        title,
        author,
        publisher,
        year,
        language,
        isbn: `ARCHIVE-${id}`,
        topic,
        summary: desc || "Ấn phẩm số hóa từ Internet Archive, hỗ trợ đọc lật trang trực tiếp trên trình đọc BookReader.",
        coverUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`,
        readableMode: "archive-embed",
        readKey: id,
        externalUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
        downloads: typeof d.downloads === "number" ? d.downloads : undefined,
      };
    });
}

async function searchWikisource(
  q: string,
  wikiLang: "vi" | "zh",
  limit: number
): Promise<OpenLibraryBook[]> {
  if (!q.trim()) return [];
  const host = wikiLang === "vi" ? "vi.wikisource.org" : "zh.wikisource.org";
  const params = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: q,
    srnamespace: "0",
    srlimit: String(limit),
    format: "json",
    utf8: "1",
  });

  interface WsHit {
    pageid: number;
    title: string;
    snippet?: string;
    wordcount?: number;
  }

  const data = await fetchJsonSafe<{ query?: { search?: WsHit[] } }>(
    `https://${host}/w/api.php?${params.toString()}`,
    9000
  );

  const hits = data?.query?.search || [];
  return hits.map((h): OpenLibraryBook => {
    const cleanSnippet = stripTags(h.snippet || "");
    const encodedTitle = encodeURIComponent(h.title.replace(/ /g, "_"));
    const source: OpenBookSource = wikiLang === "vi" ? "wikisource-vi" : "wikisource-zh";
    return {
      id: `${source}:${h.pageid}`,
      source,
      sourceLabel: wikiLang === "vi" ? "Wikisource Việt" : "Wikisource Trung",
      title: h.title,
      author: wikiLang === "vi" ? "Tư liệu Wikisource Tiếng Việt" : "Tư liệu Wikisource Tiếng Trung",
      publisher: wikiLang === "vi" ? "Wikisource Tiếng Việt" : "Wikisource Tiếng Trung",
      year: "",
      language: wikiLang === "vi" ? "Tiếng Việt" : "Hán văn",
      isbn: `WIKISOURCE-${wikiLang.toUpperCase()}-${h.pageid}`,
      topic: wikiLang === "vi" ? "Văn bản Phật học Tiếng Việt" : "Kinh Luận Hán văn",
      summary: cleanSnippet
        ? `${cleanSnippet}...`
        : "Văn bản từ Wikisource, hỗ trợ đọc trực tiếp trên giao diện Giấy cổ và nghe Sách nói.",
      readableMode: "wikisource",
      readKey: h.title,
      externalUrl: `https://${host}/wiki/${encodedTitle}`,
    };
  });
}

async function searchOpenLibrary(q: string, limit: number): Promise<OpenLibraryBook[]> {
  if (!q.trim()) return [];
  const params = new URLSearchParams({
    q,
    limit: String(limit),
    fields: "key,title,author_name,first_publish_year,publisher,isbn,cover_i,language,subject,ia,ebook_access",
  });

  interface OlDoc {
    key?: string;
    title?: string;
    author_name?: string[];
    first_publish_year?: number;
    publisher?: string[];
    isbn?: string[];
    cover_i?: number;
    language?: string[];
    subject?: string[];
    ia?: string[];
    ebook_access?: string;
  }

  const data = await fetchJsonSafe<{ docs?: OlDoc[] }>(
    `https://openlibrary.org/search.json?${params.toString()}`,
    10000
  );

  const docs = data?.docs || [];
  return docs
    .filter((d) => Boolean(d.key && d.title))
    .map((d): OpenLibraryBook => {
      const workKey = String(d.key);
      const iaId = d.ia?.[0] || "";
      const canEmbedIa = Boolean(iaId && (d.ebook_access === "public" || d.ebook_access === "borrowable"));
      const isbn = d.isbn?.[0] || `OPENLIB-${workKey.replace(/^\/works\//, "")}`;
      const coverUrl = d.cover_i
        ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`
        : iaId
          ? `https://archive.org/services/img/${encodeURIComponent(iaId)}`
          : undefined;
      const subjects = (d.subject || []).slice(0, 3).join(" · ");

      return {
        id: `ol:${workKey}`,
        source: "openlibrary",
        sourceLabel: canEmbedIa ? "Open Library · Có bản đọc IA" : "Open Library (Thư mục & ISBN)",
        title: String(d.title),
        author: (d.author_name || []).slice(0, 2).join(", ") || "Chưa rõ tác giả",
        publisher: d.publisher?.[0] || "Open Library",
        year: d.first_publish_year ? String(d.first_publish_year) : "",
        language: formatLangVi(d.language, "Đa ngữ"),
        isbn,
        topic: d.subject?.[0] || "Thư mục Phật học Quốc tế",
        summary: subjects
          ? `Chủ đề: ${subjects}. ${canEmbedIa ? "Có sẵn bản số hóa đọc trực tiếp qua Internet Archive." : "Hồ sơ thư mục chuẩn ISBN hỗ trợ xuất trích dẫn APA, Chicago, BibTeX."}`
          : "Hồ sơ thư mục sách từ Open Library hỗ trợ trích dẫn học thuật chuẩn ISBN.",
        coverUrl,
        readableMode: canEmbedIa ? "archive-embed" : "metadata-only",
        readKey: canEmbedIa ? iaId : workKey,
        externalUrl: `https://openlibrary.org${workKey}`,
      };
    });
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 120);
  const source = (sp.get("source") || "all") as "all" | OpenBookSource;
  const lang = (sp.get("lang") || "all") as "all" | "vi" | "zh" | "en";
  const limit = Math.min(Math.max(Number(sp.get("limit")) || 8, 2), 18);

  // Nếu chưa nhập từ khóa -> trả về Tủ sách Kinh điển Chọn lọc (lọc theo nguồn/ngôn ngữ nếu có)
  if (!q) {
    const filtered = FEATURED_OPEN_BOOKS.filter((b) => {
      if (source !== "all" && b.source !== source) return false;
      if (lang === "vi" && !b.language.toLowerCase().includes("việt")) return false;
      if (lang === "zh" && !b.language.toLowerCase().includes("hán") && !b.language.toLowerCase().includes("trung")) return false;
      if (lang === "en" && !b.language.toLowerCase().includes("anh")) return false;
      return true;
    });
    return NextResponse.json({
      query: "",
      featured: true,
      books: filtered,
      counts: {
        archive: filtered.filter((b) => b.source === "archive").length,
        wikisourceVi: filtered.filter((b) => b.source === "wikisource-vi").length,
        wikisourceZh: filtered.filter((b) => b.source === "wikisource-zh").length,
        openlibrary: filtered.filter((b) => b.source === "openlibrary").length,
      },
    });
  }

  const isCjk = hasCjk(q);
  const perSource = source === "all" ? Math.min(6, limit) : limit;

  const wantArchive = source === "all" || source === "archive";
  const wantWsVi = source === "wikisource-vi" || (source === "all" && !isCjk && lang !== "zh" && lang !== "en");
  const wantWsZh = source === "wikisource-zh" || (source === "all" && (isCjk || lang === "zh"));
  const wantOl = source === "all" || source === "openlibrary";

  const [iaBooks, wsViBooks, wsZhBooks, olBooks] = await Promise.all([
    wantArchive ? searchInternetArchive(q, lang, perSource) : Promise.resolve([]),
    wantWsVi ? searchWikisource(q, "vi", perSource) : Promise.resolve([]),
    wantWsZh ? searchWikisource(q, "zh", perSource) : Promise.resolve([]),
    wantOl ? searchOpenLibrary(q, perSource) : Promise.resolve([]),
  ]);

  // Xen kẽ kết quả để người đọc thấy đa dạng nguồn (Wikisource toàn văn -> Archive BookReader -> Open Library)
  const books: OpenLibraryBook[] = [...wsViBooks, ...wsZhBooks, ...iaBooks, ...olBooks];

  return NextResponse.json({
    query: q,
    featured: false,
    books,
    counts: {
      archive: iaBooks.length,
      wikisourceVi: wsViBooks.length,
      wikisourceZh: wsZhBooks.length,
      openlibrary: olBooks.length,
    },
  });
}
