import { NextResponse } from "next/server";
import { DOMParser as LinkedomParser } from "linkedom";

const UA = "TueMinh-CBETA/1.0 (https://quanglam.net; non-profit Buddhist digital library)";
const parser = new LinkedomParser();

export interface OpenBookReadPayload {
  source: "wikisource-vi" | "wikisource-zh" | "archive";
  title: string;
  readKey: string;
  externalUrl: string;
  paragraphs: string[];
  /** Các chương / quyển con trên Wikisource (nếu trang hiện tại là mục lục của cả bộ sách). */
  subpages: { title: string; label: string }[];
  embedUrl?: string;
  description?: string;
  creator?: string;
  publisher?: string;
  year?: string;
  pdfUrl?: string;
}

async function readWikisource(lang: "vi" | "zh", title: string): Promise<OpenBookReadPayload | null> {
  const host = lang === "vi" ? "vi.wikisource.org" : "zh.wikisource.org";
  const params = new URLSearchParams({
    action: "parse",
    page: title,
    prop: "text|displaytitle|links",
    redirects: "1",
    format: "json",
    utf8: "1",
  });

  const res = await fetch(`https://${host}/w/api.php?${params.toString()}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    parse?: {
      title?: string;
      text?: { "*"?: string };
      links?: { ns: number; exists?: string; "*"?: string }[];
    };
    error?: unknown;
  };
  if (data.error || !data.parse?.text?.["*"]) return null;

  const resolvedTitle = data.parse.title || title;
  const html = data.parse.text["*"];
  const doc = parser.parseFromString(`<div>${html}</div>`, "text/html");

  // Loại bỏ các khối điều hướng / header / chú thích hệ thống của Wikisource
  for (const sel of [
    "script",
    "style",
    ".ws-noexport",
    ".noprint",
    ".mw-editsection",
    ".headertemplate",
    "#headerContainer",
    ".licenseContainer",
    "table.toc",
    ".toc",
  ]) {
    doc.querySelectorAll(sel).forEach((el: { remove: () => void }) => el.remove());
  }

  const paragraphs: string[] = [];
  const blocks = doc.querySelectorAll("h2, h3, h4, p, dd, blockquote, li");
  for (const el of blocks) {
    const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (txt.length < 3) continue;
    // Tránh lặp lại nội dung nếu <li> nằm lồng hoặc quá ngắn vô nghĩa
    if (paragraphs[paragraphs.length - 1] === txt) continue;
    paragraphs.push(txt);
    if (paragraphs.length >= 260) break;
  }

  // B20: Trích trang con (chương/quyển) theo ĐÚNG THỨ TỰ xuất hiện trong văn bản HTML (tránh thứ tự A-Z của prop=links) và loại trùng lặp
  const prefix = `${resolvedTitle}/`;
  const subpages: { title: string; label: string }[] = [];
  const seenSub = new Set<string>();
  const seenLabelNorm = new Set<string>();
  const existingLinks = new Set<string>(
    (data.parse.links || [])
      .filter((lk) => lk.ns === 0 && lk["*"] && lk.exists !== undefined)
      .map((lk) => lk["*"] as string)
  );

  // B20: Gộp 3 cặp phẩm trùng dị bản của Pháp Bảo Đàn Kinh (行由品/自序品, 疑問品/決疑品, 坐禪品/妙行品)
  const TANJING_GROUPS: [RegExp, string][] = [
    [/行由品|自序品/, "tanjing:1"],
    [/般若品/, "tanjing:2"],
    [/疑問品|決疑品/, "tanjing:3"],
    [/定慧品/, "tanjing:4"],
    [/坐禪品|妙行品/, "tanjing:5"],
    [/懺悔品/, "tanjing:6"],
    [/機緣品/, "tanjing:7"],
    [/頓漸品/, "tanjing:8"],
    [/宣詔品|護法品/, "tanjing:9"],
    [/付囑品/, "tanjing:10"],
  ];

  const pushSubpage = (target: string, anchorText?: string) => {
    const cleanTarget = target.replace(/_/g, " ").trim();
    if (!cleanTarget.startsWith(prefix)) return;
    if (existingLinks.size > 0 && !existingLinks.has(cleanTarget)) return;
    if (seenSub.has(cleanTarget)) return;
    const rawLabel = cleanTarget.slice(prefix.length).trim();
    const displayLabel = (anchorText || rawLabel).replace(/\s+/g, " ").trim();
    const normKey = rawLabel.replace(/\s+/g, "");
    if (seenLabelNorm.has(normKey)) return;
    const tanjingHit = TANJING_GROUPS.find(([re]) => re.test(rawLabel) || re.test(displayLabel));
    if (tanjingHit && seenLabelNorm.has(tanjingHit[1])) return;
    // Tránh trùng chương chuyển hướng cùng số phẩm (VD: 自序品第一 và 行由品第一)
    const chapterNumMatch = rawLabel.match(/第([一二三四五六七八九十百千\d]+)[品章卷回節]/);
    if (chapterNumMatch && seenLabelNorm.has(`num:${chapterNumMatch[1]}`)) return;
    seenSub.add(cleanTarget);
    seenLabelNorm.add(normKey);
    if (tanjingHit) seenLabelNorm.add(tanjingHit[1]);
    if (chapterNumMatch) seenLabelNorm.add(`num:${chapterNumMatch[1]}`);
    subpages.push({ title: cleanTarget, label: displayLabel || rawLabel });
  };

  for (const a of doc.querySelectorAll("a[href]")) {
    const href = String(a.getAttribute("href") || "");
    const m = href.match(/^\/wiki\/([^#?]+)/);
    if (!m) continue;
    try {
      const decoded = decodeURIComponent(m[1]).replace(/_/g, " ");
      pushSubpage(decoded, a.textContent || "");
    } catch {
      // ignore malformed uri
    }
  }

  // Bổ sung nếu có trang con trong prop=links chưa nằm trong danh sách thẻ <a>
  if (subpages.length === 0) {
    for (const lk of data.parse.links || []) {
      if (lk.ns !== 0 || !lk["*"] || lk.exists === undefined) continue;
      pushSubpage(lk["*"]);
    }
  }

  return {
    source: lang === "vi" ? "wikisource-vi" : "wikisource-zh",
    title: resolvedTitle,
    readKey: resolvedTitle,
    externalUrl: `https://${host}/wiki/${encodeURIComponent(resolvedTitle.replace(/ /g, "_"))}`,
    paragraphs,
    subpages: subpages.slice(0, 60),
  };
}

async function readArchiveMeta(id: string): Promise<OpenBookReadPayload | null> {
  if (!/^[a-zA-Z0-9._-]+$/.test(id)) return null;
  const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    metadata?: {
      title?: string | string[];
      creator?: string | string[];
      publisher?: string | string[];
      year?: string | number;
      date?: string;
      description?: string | string[];
    };
    files?: { name?: string; format?: string }[];
  };
  const m = data.metadata || {};
  const first = (v: unknown) => (Array.isArray(v) ? String(v[0] ?? "") : String(v ?? "")).trim();
  const title = first(m.title) || id;
  const descRaw = first(m.description).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const pdfFile = (data.files || []).find(
    (f) => f.name && /\.pdf$/i.test(f.name) && !/_text\.pdf$/i.test(f.name)
  );

  return {
    source: "archive",
    title,
    readKey: id,
    externalUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
    embedUrl: `https://archive.org/embed/${encodeURIComponent(id)}`,
    description: descRaw || undefined,
    creator: first(m.creator) || undefined,
    publisher: first(m.publisher) || undefined,
    year: first(m.year) || first(m.date).slice(0, 4) || undefined,
    pdfUrl: pdfFile?.name ? `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(pdfFile.name)}` : undefined,
    paragraphs: descRaw ? [descRaw] : [],
    subpages: [],
  };
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const source = sp.get("source") || "";
  const key = (sp.get("key") || "").trim();

  if (!key) {
    return NextResponse.json({ error: "Thiếu mã hoặc tên sách cần đọc." }, { status: 400 });
  }

  try {
    if (source === "wikisource-vi" || source === "wikisource-zh") {
      const lang = source === "wikisource-vi" ? "vi" : "zh";
      const payload = await readWikisource(lang, key);
      if (!payload) {
        return NextResponse.json({ error: "Không tải được toàn văn từ Wikisource." }, { status: 404 });
      }
      return NextResponse.json(payload);
    }

    if (source === "archive") {
      const payload = await readArchiveMeta(key);
      if (!payload) {
        return NextResponse.json({ error: "Không tải được hồ sơ sách từ Internet Archive." }, { status: 404 });
      }
      return NextResponse.json(payload);
    }

    return NextResponse.json({ error: "Nguồn đọc không được hỗ trợ." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Lỗi kết nối khi tải nội dung sách mở." }, { status: 504 });
  }
}
