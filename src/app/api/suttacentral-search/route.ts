import { NextResponse } from "next/server";

const SC_API = "https://suttacentral.net/api/search/instant";
const SC_ORIGIN = "https://suttacentral.net";

interface ScDictDetail {
  dictname?: string;
  word?: string;
  grammar?: string;
  definition?: string | string[];
}

interface ScRawHit {
  acronym?: string | null;
  uid?: string | null;
  lang?: string | null;
  full_lang?: string | null;
  author?: string | null;
  name?: string | null;
  heading?: { title?: string; division?: string };
  url?: string | null;
  is_root?: boolean | null;
  highlight?: {
    content?: string[];
    detail?: ScDictDetail[];
  };
}

interface ScApiResponse {
  total?: number;
  hits?: ScRawHit[];
}

/** Chuyển snippet HTML của SuttaCentral thành văn bản an toàn chỉ giữ thẻ <mark>. */
function cleanScSnippet(raw: string): string {
  return String(raw || "")
    .replace(/<a[^>]*><span class="reference">([^<]+)<\/span><\/a>/gi, "[$1] ")
    .replace(/<strong[^>]*class="[^"]*highlight[^"]*"[^>]*>(.*?)<\/strong>/gi, "<mark>$1</mark>")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<(?!\/?mark\b)[^>]+>/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 80);
  const lang = ["en", "pli", "vi"].includes(sp.get("lang") || "") ? sp.get("lang")! : "en";
  const limit = Math.min(Math.max(Number(sp.get("limit")) || 10, 1), 20);
  const offset = Math.max(Number(sp.get("offset")) || 0, 0);

  if (!q) {
    return NextResponse.json({ total: 0, dictionary: [], results: [] });
  }

  const params = new URLSearchParams({
    query: q,
    limit: String(limit),
    offset: String(offset),
    language: lang,
  });

  try {
    const res = await fetch(`${SC_API}?${params.toString()}`, {
      headers: { "User-Agent": "TueMinh-CBETA/1.0" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: `SuttaCentral báo lỗi ${res.status}.` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as ScApiResponse;
    const dictionary: { word: string; grammar: string; definition: string; href: string }[] = [];
    const results: {
      acronym: string;
      uid: string;
      title: string;
      author: string;
      lang: string;
      fullLang: string;
      isRoot: boolean;
      href: string;
      snippets: string[];
    }[] = [];

    for (const h of data.hits || []) {
      const href = h.url ? (h.url.startsWith("http") ? h.url : `${SC_ORIGIN}${h.url}`) : SC_ORIGIN;

      if (h.highlight?.detail?.length) {
        for (const d of h.highlight.detail) {
          if (!d.word) continue;
          const def = Array.isArray(d.definition) ? d.definition.join("; ") : String(d.definition || "");
          dictionary.push({
            word: d.word,
            grammar: d.grammar || "",
            definition: def,
            href,
          });
        }
        continue;
      }

      if (!h.uid && !h.heading?.title) continue;
      const snippets = (h.highlight?.content || [])
        .map(cleanScSnippet)
        .filter(Boolean)
        .slice(0, 4);

      results.push({
        acronym: h.acronym || h.uid || "",
        uid: h.uid || "",
        title: h.heading?.title || h.name || h.uid || "",
        author: h.author || "",
        lang: h.lang || lang,
        fullLang: h.full_lang || lang.toUpperCase(),
        isRoot: Boolean(h.is_root),
        href,
        snippets,
      });
    }

    return NextResponse.json({
      queryUsed: q,
      lang,
      total: data.total || 0,
      dictionary: dictionary.slice(0, 5),
      results,
    });
  } catch {
    return NextResponse.json(
      { error: "Chưa liên lạc được với SuttaCentral, xin thử lại." },
      { status: 504 }
    );
  }
}
