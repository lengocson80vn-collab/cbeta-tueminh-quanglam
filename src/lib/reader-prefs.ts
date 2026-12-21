/**
 * Quản lý cài đặt đọc kinh (閱讀設定), lịch sử vừa đọc (最近操作),
 * đánh dấu trang & ghi chú cá nhân (Bookmark & Notes) trong localStorage,
 * và định dạng trích dẫn học thuật chuẩn CBETA / SuttaCentral.
 */

export type ReaderTheme = "cream" | "white" | "dark";
export type ReaderLineHeight = "compact" | "normal" | "relaxed";
export type HanScript = "trad" | "simp";

export interface ReaderPrefs {
  fontSize: number; // 14..28 px
  lineHeight: ReaderLineHeight;
  showLineNumbers: boolean;
  theme: ReaderTheme;
  hanScript: HanScript;
}

export const DEFAULT_READER_PREFS: ReaderPrefs = {
  fontSize: 18,
  lineHeight: "normal",
  showLineNumbers: true,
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

/**
 * Định dạng trích dẫn chuẩn học thuật CBETA (引用複製).
 * Ví dụ: 「觀自在菩薩，行深般若波羅蜜多時」（CBETA, T08, no. 251, p. 848c06）
 */
export function formatCbetaCitation(params: {
  text: string;
  vol: string;
  workId: string;
  lb: string;
}): string {
  const cleanText = params.text.replace(/\s+/g, "").trim();
  // T0251 -> 251, T0220a -> 220a, X0001 -> 1
  const numMatch = params.workId.match(/^[A-Z]+0*(\d+[A-Za-z]?)$/);
  const workNo = numMatch ? numMatch[1] : params.workId;
  // 0848c06 -> 848c06 (bỏ số 0 thừa ở đầu trang theo chuẩn CBETA)
  const cleanLb = params.lb.replace(/^0+(?=\d)/, "");
  const source = `CBETA, ${params.vol || params.workId.slice(0, 3)}, no. ${workNo}${cleanLb ? `, p. ${cleanLb}` : ""}`;
  return `「${cleanText}」（${source}）`;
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
