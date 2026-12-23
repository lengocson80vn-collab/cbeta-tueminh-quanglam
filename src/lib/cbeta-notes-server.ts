import { parseHTML } from "linkedom";
import { replaceCbetaIds } from "@/lib/cbeta-gaiji";

export interface JuanNoteEntry {
  id: string;
  text: string;
  isAdd?: boolean;
  origReading?: string;
}

export interface JuanNoteAnchor {
  noteId: string;
  label: string;
  offset: number;
  before: string;
  after: string;
  isStar?: boolean;
  isAdd?: boolean;
  starNo?: string;
}

export interface JuanEmendation {
  start: number;
  end: number;
  text: string;
  noteId: string;
}

export interface JuanLineNotes {
  anchors: JuanNoteAnchor[];
  emends: JuanEmendation[];
}

export interface JuanNotesPayload {
  notes: Record<string, JuanNoteEntry>;
  byLine: Record<string, JuanLineNotes>;
  totalAnchors: number;
}

const CBDATA_JUANS_API = "https://cbdata.dila.edu.tw/stable/juans";

function cbetaHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) headers.Referer = site;
  const key = process.env.CBETA_API_KEY?.trim();
  if (key) headers.Authorization = `Bearer ${key}`;
  return headers;
}

function deriveNoteLabel(noteId: string, cls: string): { label: string; isStar: boolean; isAdd: boolean } {
  const isStar = /\bstar\b/.test(cls);
  const isAdd = /\badd\b/.test(cls) || noteId.startsWith("cb_note_");
  if (isStar) return { label: "＊", isStar: true, isAdd };
  if (isAdd) {
    const m = noteId.match(/(\d+)$/);
    return { label: m ? `A${Number(m[1])}` : "A", isStar: false, isAdd: true };
  }
  const taisho = noteId.match(/^n\d{4}(\d{3})([a-z]?)$/i);
  if (taisho) {
    return { label: `${Number(taisho[1])}${taisho[2] || ""}`, isStar: false, isAdd: false };
  }
  const tail = noteId.match(/(\d{1,4})([a-z]?)$/i);
  if (tail) {
    return { label: `${Number(tail[1])}${tail[2] || ""}`, isStar: false, isAdd: false };
  }
  return { label: "*", isStar: false, isAdd: false };
}

/** Rút phần chữ bản in gốc từ câu hiệu chú khi CBETA đã sửa (có 【CB】). */
function extractOrigReading(noteText: string): string | undefined {
  if (!noteText.includes("【CB】")) return undefined;
  const withoutCf = noteText.replace(/\s*\(cf\.[^)]*\)\s*$/i, "").trim();
  const segments = withoutCf.split(/[，；]/).map((s) => s.trim()).filter(Boolean);
  const origSeg =
    segments.find((s) => /【(?:大|原|底|卍續|嘉興|房山|磧|金|麗|永北|龍|南傳)】/.test(s) && !s.includes("【CB】")) ||
    segments.find((s) => !s.includes("【CB】"));
  return origSeg || undefined;
}

export function parseCbetaJuanHtmlNotes(html: string): JuanNotesPayload {
  const { document } = parseHTML(html);
  const notes: Record<string, JuanNoteEntry> = {};

  // 1. Trích toàn bộ nội dung chú thích trong #back
  const backEl = document.getElementById("back");
  if (backEl) {
    const footnoteEls = backEl.querySelectorAll(".footnote");
    for (const el of footnoteEls) {
      const id = (el.getAttribute("id") || "").trim();
      if (!id) continue;
      const rawText = (el.textContent || "").replace(/\s+/g, " ").trim();
      const text = replaceCbetaIds(rawText);
      const cls = el.getAttribute("class") || "";
      const isAdd = /\badd\b/.test(cls) || id.startsWith("cb_note_");
      notes[id] = {
        id,
        text,
        isAdd,
        origReading: extractOrigReading(text),
      };
    }
  }

  // 2. Duyệt #body theo từng dòng (lb) để xác định đúng vị trí [1], [2], [＊], [A1] và chữ CBETA đã sửa
  const bodyEl = document.getElementById("body") || document.body;
  const byLine: Record<string, JuanLineNotes> = {};
  let totalAnchors = 0;

  if (!bodyEl) return { notes, byLine, totalAnchors };

  let curLb = "";
  let curText = "";
  let pendingAnchors: JuanNoteAnchor[] = [];
  let lastAnchor: { lb: string; offset: number; noteId: string } | null = null;

  const ensureLine = (lb: string): JuanLineNotes => {
    if (!byLine[lb]) byLine[lb] = { anchors: [], emends: [] };
    return byLine[lb];
  };

  const switchLine = (lb: string) => {
    if (!lb || lb === curLb) return;
    curLb = lb;
    curText = "";
    pendingAnchors = [];
  };

  const appendText = (raw: string) => {
    const clean = replaceCbetaIds(raw.replace(/[\r\n\t]+/g, ""));
    if (!clean) return;
    curText += clean;
    if (pendingAnchors.length) {
      const stillPending: JuanNoteAnchor[] = [];
      for (const a of pendingAnchors) {
        a.after = (a.after + clean).slice(0, 6);
        if (a.after.length < 4) stillPending.push(a);
      }
      pendingAnchors = stillPending;
    }
  };

  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      if (curLb) appendText(node.nodeValue || "");
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    const cls = el.getAttribute("class") || "";

    if (tag === "script" || tag === "style") return;
    if (/\b(?:lineInfo|facsimile|gaijiInfo)\b/.test(cls)) return;

    if (tag === "span" && /\blb\b/.test(cls)) {
      const idAttr = el.getAttribute("id") || "";
      const m = idAttr.match(/_p([0-9a-z]+)$/i);
      if (m) switchLine(m[1]);
      return;
    }

    if (tag === "a" && /\bnoteAnchor\b/.test(cls)) {
      const href = el.getAttribute("href") || "";
      const noteId = href.replace(/^#/, "").trim();
      if (curLb && noteId && notes[noteId]) {
        const { label, isStar, isAdd } = deriveNoteLabel(noteId, cls);
        const anchor: JuanNoteAnchor = {
          noteId,
          label,
          offset: curText.length,
          before: curText.slice(-4),
          after: "",
          isStar,
          isAdd,
          starNo: el.getAttribute("data-star-no") || undefined,
        };
        ensureLine(curLb).anchors.push(anchor);
        pendingAnchors.push(anchor);
        lastAnchor = { lb: curLb, offset: curText.length, noteId };
        totalAnchors++;
      }
      return;
    }

    if (tag === "span" && /\bcbeta\b/.test(cls)) {
      const startLb = curLb;
      const startOff = curText.length;
      for (const child of Array.from(el.childNodes)) walk(child);
      if (startLb && curLb === startLb && curText.length > startOff) {
        const text = curText.slice(startOff);
        const lineData = ensureLine(startLb);
        const linkedNoteId =
          (lastAnchor && lastAnchor.lb === startLb && Math.abs(lastAnchor.offset - startOff) <= 1
            ? lastAnchor.noteId
            : lineData.anchors[lineData.anchors.length - 1]?.noteId) || "";
        if (linkedNoteId && notes[linkedNoteId]) {
          lineData.emends.push({
            start: startOff,
            end: curText.length,
            text,
            noteId: linkedNoteId,
          });
        }
      }
      return;
    }

    if (tag === "span" && /\bt\b/.test(cls)) {
      const lAttr = el.getAttribute("l");
      if (lAttr && !curLb) switchLine(lAttr);
    }

    for (const child of Array.from(el.childNodes)) walk(child);
  };

  walk(bodyEl);
  return { notes, byLine, totalAnchors };
}

/** Tải hiệu chú & chữ CBETA đã sửa cho 1 quyển từ CBETA Data API (không ghi/đổi kho R2). */
export async function fetchJuanNotes(workId: string, juan: number): Promise<JuanNotesPayload | null> {
  try {
    const url = `${CBDATA_JUANS_API}?work=${encodeURIComponent(workId)}&juan=${encodeURIComponent(String(juan))}`;
    const res = await fetch(url, {
      headers: cbetaHeaders(),
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: string[] };
    const html = data.results?.[0];
    if (!html) return null;
    return parseCbetaJuanHtmlNotes(html);
  } catch {
    return null;
  }
}
