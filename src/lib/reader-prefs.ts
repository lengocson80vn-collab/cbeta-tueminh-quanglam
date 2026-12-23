/**
 * Quản lý cài đặt đọc kinh (閱讀設定), lịch sử vừa đọc (最近操作),
 * đánh dấu trang & ghi chú cá nhân (Bookmark & Notes) trong localStorage,
 * và định dạng trích dẫn học thuật chuẩn CBETA / SuttaCentral.
 */

import { CBETA_DATA_VERSION } from "@/lib/constants";

export type ReaderTheme = "cream" | "white" | "dark";
export type ReaderLineHeight = "compact" | "normal" | "relaxed";
export type HanScript = "trad" | "simp";
export type CitationStyle = "cbeta" | "apa" | "chicago";

export interface ReaderPrefs {
  fontSize: number; // 14..28 px
  lineHeight: ReaderLineHeight;
  showLineNumbers: boolean;
  showFootnotes: boolean;
  theme: ReaderTheme;
  hanScript: HanScript;
}

export const DEFAULT_READER_PREFS: ReaderPrefs = {
  fontSize: 18,
  lineHeight: "normal",
  showLineNumbers: true,
  showFootnotes: true,
  theme: "cream",
  hanScript: "trad",
};

export interface RecentReadItem {
  key: string; // e.g. "cbeta:T0262" or "pali:dn22"
  kind: "cbeta" | "pali";
  id: string; // T0262 or dn22
  title: string;
  subtitle?: string;
  juan?: number;
  href: string;
  visitedAt: number;
}

export interface BookmarkItem {
  id: string;
  kind: "cbeta" | "pali";
  sutraId: string;
  sutraTitle: string;
  juan?: number;
  anchor: string; // lb e.g. "0848c06" or segNum e.g. "1.2"
  quote: string;
  citation: string;
  note: string;
  href: string;
  createdAt: number;
  updatedAt: number;
}

const KEY_PREFS = "quanglam_reader_prefs_v1";
const KEY_RECENT = "quanglam_recent_reads_v1";
const KEY_BOOKMARKS = "quanglam_bookmarks_v1";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadReaderPrefs(): ReaderPrefs {
  if (typeof window === "undefined") return DEFAULT_READER_PREFS;
  const saved = safeParse<Partial<ReaderPrefs>>(window.localStorage.getItem(KEY_PREFS), {});
  return {
    fontSize: typeof saved.fontSize === "number" ? Math.min(28, Math.max(14, saved.fontSize)) : DEFAULT_READER_PREFS.fontSize,
    lineHeight: saved.lineHeight === "compact" || saved.lineHeight === "normal" || saved.lineHeight === "relaxed"
      ? saved.lineHeight
      : DEFAULT_READER_PREFS.lineHeight,
    showLineNumbers: typeof saved.showLineNumbers === "boolean" ? saved.showLineNumbers : DEFAULT_READER_PREFS.showLineNumbers,
    showFootnotes: typeof saved.showFootnotes === "boolean" ? saved.showFootnotes : DEFAULT_READER_PREFS.showFootnotes,
    theme: saved.theme === "cream" || saved.theme === "white" || saved.theme === "dark" ? saved.theme : DEFAULT_READER_PREFS.theme,
    hanScript: saved.hanScript === "trad" || saved.hanScript === "simp" ? saved.hanScript : DEFAULT_READER_PREFS.hanScript,
  };
}

export function saveReaderPrefs(prefs: ReaderPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY_PREFS, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}

export function loadRecentReads(): RecentReadItem[] {
  if (typeof window === "undefined") return [];
  const list = safeParse<RecentReadItem[]>(window.localStorage.getItem(KEY_RECENT), []);
  return Array.isArray(list) ? list.slice(0, 10) : [];
}

export function recordRecentRead(item: Omit<RecentReadItem, "visitedAt">): RecentReadItem[] {
  if (typeof window === "undefined") return [];
  const current = loadRecentReads();
  const next: RecentReadItem[] = [
    { ...item, visitedAt: Date.now() },
    ...current.filter((x) => x.key !== item.key),
  ].slice(0, 10);
  try {
    window.localStorage.setItem(KEY_RECENT, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearRecentReads(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY_RECENT);
  } catch {
    // ignore
  }
}

export function loadBookmarks(): BookmarkItem[] {
  if (typeof window === "undefined") return [];
  const list = safeParse<BookmarkItem[]>(window.localStorage.getItem(KEY_BOOKMARKS), []);
  return Array.isArray(list) ? list : [];
}

export function saveBookmarks(list: BookmarkItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY_BOOKMARKS, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function addOrUpdateBookmark(
  item: Omit<BookmarkItem, "id" | "createdAt" | "updatedAt"> & { id?: string }
): BookmarkItem[] {
  const list = loadBookmarks();
  const now = Date.now();
  if (item.id) {
    const updated = list.map((b) =>
      b.id === item.id ? { ...b, ...item, updatedAt: now } : b
    );
    saveBookmarks(updated);
    return updated;
  }
  const newItem: BookmarkItem = {
    ...item,
    id: `bm_${now}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
  };
  const next = [newItem, ...list].slice(0, 200);
  saveBookmarks(next);
  return next;
}

export function deleteBookmark(id: string): BookmarkItem[] {
  const next = loadBookmarks().filter((b) => b.id !== id);
  saveBookmarks(next);
  return next;
}

export interface CbetaCitationParams {
  text: string;
  vol: string;
  workId: string;
  lb: string;
  /** S4: Mã dòng cuối khi bôi đoạn dài qua nhiều dòng / cột / trang. */
  endLb?: string;
  titleHan?: string;
  titleVn?: string;
  juan?: number;
  byline?: string;
  style?: CitationStyle;
  version?: string;
}

/**
 * Chuẩn hóa số trang, cột, dòng theo chuẩn CBETA (N3):
 * 0848c06 -> 848c6, 0066c25 -> 66c25.
 */
export function formatCbetaPageLine(lb: string): string {
  const raw = String(lb || "").trim();
  if (!raw) return "";
  return raw.replace(/^0+(?=\d)/, "").replace(/([a-z])0+(\d+)/i, "$1$2");
}

function parseCbetaLb(lb: string): { page: string; col: string; line: string } | null {
  const raw = String(lb || "").trim();
  const m = raw.match(/^([a-zA-Z]?\d+)([a-zA-Z])(\d+)$/);
  if (!m) return null;
  return {
    page: m[1].replace(/^0+(?=\d)/, ""),
    col: m[2].toLowerCase(),
    line: m[3].replace(/^0+(?=\d)/, ""),
  };
}

/**
 * S4: Định dạng khoảng trang/cột/dòng chuẩn CBETA Online:
 * - Cùng dòng: p. 848c6
 * - Cùng trang, cùng cột, nhiều dòng: p. 848c11-12
 * - Cùng trang, khác cột: p. 848b29-c2
 * - Khác trang: pp. 848c28-849a2
 */
export function formatCbetaPageRange(startLb: string, endLb?: string): string {
  const sClean = formatCbetaPageLine(startLb);
  if (!sClean) return "";
  const eRaw = String(endLb || "").trim();
  const eClean = formatCbetaPageLine(eRaw);
  if (!eClean || eClean === sClean) {
    return `p. ${sClean}`;
  }
  const s = parseCbetaLb(startLb);
  const e = parseCbetaLb(eRaw);
  if (!s || !e) {
    return `p. ${sClean}-${eClean}`;
  }
  if (s.page === e.page) {
    if (s.col === e.col) {
      return `p. ${s.page}${s.col}${s.line}-${e.line}`;
    }
    return `p. ${s.page}${s.col}${s.line}-${e.col}${e.line}`;
  }
  return `pp. ${s.page}${s.col}${s.line}-${e.page}${e.col}${e.line}`;
}

/**
 * Định dạng trích dẫn đủ theo kiểu CBETA, APA, Chicago (N3, S4).
 * Mẫu CBETA: 《般若波羅蜜多心經》卷1：「般若」(CBETA 2026.R3, T08, no. 251, p. 848c6)
 */
export function formatCbetaCitation(params: CbetaCitationParams): string {
  const cleanText = params.text.replace(/\s+/g, "").trim();
  const numMatch = params.workId.match(/^[A-Z]+0*(\d+[A-Za-z]?)$/);
  const workNo = numMatch ? numMatch[1] : params.workId;
  const vol = (params.vol || params.workId.slice(0, 3)).trim();
  const pageRange = formatCbetaPageRange(params.lb, params.endLb);
  const version = params.version || CBETA_DATA_VERSION;
  const titleHan = (params.titleHan || "").trim();
  const juan = params.juan ?? 1;
  const bylineClean = (params.byline || "").replace(/[()（）]/g, " ").replace(/\s{2,}/g, " ").trim();
  const style: CitationStyle = params.style || "cbeta";

  const locator = `CBETA ${version}, ${vol}, no. ${workNo}${pageRange ? `, ${pageRange}` : ""}`;

  if (style === "apa") {
    const titlePart = titleHan ? `《${titleHan}》` : params.titleVn || params.workId;
    const authorPrefix = bylineClean ? `${bylineClean}, ` : "";
    return `“${cleanText}” (${authorPrefix}${titlePart}, quyển ${juan}, ${locator}).`;
  }

  if (style === "chicago") {
    const titlePart = titleHan ? `《${titleHan}》` : params.titleVn || params.workId;
    const authorPrefix = bylineClean ? `${bylineClean}, ` : "";
    return `“${cleanText}.” ${authorPrefix}${titlePart}, quyển ${juan}. ${locator}.`;
  }

  // Kiểu CBETA mặc định
  const head = titleHan ? `《${titleHan}》卷${juan}：` : `卷${juan}：`;
  return `${head}「${cleanText}」(${locator})`;
}

export function formatAllCbetaCitationStyles(
  params: Omit<CbetaCitationParams, "style">
): Record<CitationStyle, string> {
  return {
    cbeta: formatCbetaCitation({ ...params, style: "cbeta" }),
    apa: formatCbetaCitation({ ...params, style: "apa" }),
    chicago: formatCbetaCitation({ ...params, style: "chicago" }),
  };
}

/**
 * Định dạng trích dẫn chuẩn học thuật cho kinh Pāli – Anh (SuttaCentral / Mahāsaṅgīti).
 * Ví dụ: “Ekāyano ayaṃ, bhikkhave, maggo…” (DN 22, Mahāsatipaṭṭhānasutta, seg. 1.2, SuttaCentral)
 */
export function formatPaliCitation(params: {
  text: string;
  acronym: string;
  title?: string;
  segNum?: string;
  author?: string;
}): string {
  const cleanText = params.text.replace(/\s+/g, " ").trim();
  const parts = [params.acronym.trim()];
  if (params.title) parts.push(params.title.trim());
  if (params.segNum) parts.push(`seg. ${params.segNum}`);
  if (params.author) parts.push(params.author.trim());
  parts.push("SuttaCentral / quanglam.net");
  return `“${cleanText}” (${parts.join(", ")})`;
}
