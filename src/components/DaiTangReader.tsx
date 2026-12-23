"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  PanelRightClose,
  PanelRightOpen,
  ListTree,
  ArrowLeftRight,
  Star,
  X,
  Volume2,
  Square,
  Printer,
  Languages,
} from "lucide-react";
import { hasCjk, iastToDevanagari, normalizeSearchText, simpToTrad, tradToSimp } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import { tx, useUiLang } from "@/lib/ui-i18n";
import {
  addOrUpdateBookmark,
  DEFAULT_READER_PREFS,
  deleteBookmark,
  formatAllCbetaCitationStyles,
  formatCbetaPageRange,
  loadBookmarks,
  loadReaderPrefs,
  recordRecentRead,
  saveReaderPrefs,
  type BookmarkItem,
  type CitationStyle,
  type ReaderPrefs,
} from "@/lib/reader-prefs";
import type { CbetaTocNode } from "@/app/api/cbeta-toc/route";
import type { ParallelItem } from "@/app/api/parallels/route";
import type { Doan, MucKinh } from "@/lib/daitang";
import type { JuanNotesPayload } from "@/lib/cbeta-notes-server";
import type { DictionaryEntry } from "@/types/tueminh";
import { ReaderToolbar } from "./ReaderToolbar";
import { SelectionCiteBar } from "./SelectionCiteBar";
import { CbetaTocSidebar } from "./CbetaTocSidebar";
import { ParallelsPanel } from "./ParallelsPanel";
import { BookmarksPanel } from "./BookmarksPanel";
import { CbetaNoteText } from "./CbetaNoteText";

interface DaiTangReaderProps {
  kinh: MucKinh;
  quyen: number;
  doan: Doan[];
  juanNotes?: JuanNotesPayload | null;
  initialQuery?: string;
  dictionary: DictionaryEntry[];
}

interface SutraHitItem {
  work: string;
  juan: number;
  title: string;
  term_hits: number;
  href: string;
  kwics: { lb: string; kwic: string; href: string }[];
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function RenderKwic({ s }: { s: string }) {
  return (
    <>
      {s.split(/<mark>|<\/mark>/).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="bg-[#8E1B22] text-[#FFE7A8] px-0.5 rounded">
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

/** Rút ra các mã SuttaCentral UID tương ứng cho quyển hiện tại của kinh Hán (A-hàm & Taishō). */
function deriveSuttaCentralUids(workId: string, quyen: number, toc: CbetaTocNode[]): string[] {
  const agamaPrefix: Record<string, string> = {
    T0001: "da",
    T0026: "ma",
    T0099: "sa",
    T0100: "sa-2",
    T0101: "sa-3",
    T0125: "ea",
  };
  const prefix = agamaPrefix[workId];
  if (prefix) {
    const nums = new Set<number>();
    const walk = (nodes: CbetaTocNode[]) => {
      for (const n of nodes) {
        if (n.juan === quyen && typeof n.n === "number" && (n.type === "經" || !n.children)) {
          nums.add(n.n);
        }
        if (n.children) walk(n.children);
      }
    };
    walk(toc);
    const list = Array.from(nums).slice(0, 5);
    if (list.length > 0) {
      return list.map((num) => (prefix.includes("-") ? `${prefix}.${num}` : `${prefix}${num}`));
    }
    return [prefix === "da" ? `da${quyen}` : prefix === "ma" ? `ma${quyen}` : ""].filter(Boolean);
  }

  // Các kinh đơn lẻ trong Đại Chính Tạng (T0002..T1700) -> t<num>
  const m = workId.match(/^T0*(\d+)([A-Za-z]?)$/);
  if (m) {
    const num = Number(m[1]);
    if (num >= 2 && num <= 1700) {
      return [`t${num}${m[2].toLowerCase()}`];
    }
  }
  return [];
}

const LINE_HEIGHT_VAL: Record<ReaderPrefs["lineHeight"], number> = {
  compact: 1.65,
  normal: 2.0,
  relaxed: 2.4,
};

export function DaiTangReader({
  kinh,
  quyen,
  doan,
  juanNotes = null,
  initialQuery = "",
  dictionary,
}: DaiTangReaderProps) {
  const [uiLang] = useUiLang();
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [panelOpen, setPanelOpen] = useState(Boolean(initialQuery));
  const [panelTab, setPanelTab] = useState<"dict" | "search" | "parallels" | "bookmarks">(
    initialQuery ? "search" : "dict"
  );
  const [dictTerm, setDictTerm] = useState(initialQuery);

  // Tùy biến đọc kinh (閱讀設定)
  const [prefs, setPrefs] = useState<ReaderPrefs>(DEFAULT_READER_PREFS);
  // Mục lục Phẩm / Chương bên trái (目次)
  const [toc, setToc] = useState<CbetaTocNode[]>([]);
  const [tocLoading, setTocLoading] = useState(true);
  const [tocOpen, setTocOpen] = useState(false);

  // Bôi đen để Chép kèm trích dẫn (N3, S4: CBETA / APA / Chicago + Chép đường dẫn tới dòng) & Đánh dấu
  const [selectionState, setSelectionState] = useState<{
    text: string;
    lb: string;
    endLb?: string;
    citation: string;
    citationStyles: Record<CitationStyle, string>;
    lineUrl: string;
  } | null>(null);

  // N2: Khung hiệu chú đang mở (khung nhỏ cạnh chữ trên máy tính, khung trượt từ dưới lên trên điện thoại)
  const [activeFootnote, setActiveFootnote] = useState<{
    noteId: string;
    label: string;
    lb: string;
    starNo?: string;
    emendText?: string;
    rect: { top: number; bottom: number; left: number; right: number };
  } | null>(null);
  useEffect(() => {
    if (!activeFootnote) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveFootnote(null);
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-footnote-trigger]") || target?.closest("[data-footnote-popup]")) {
        return;
      }
      setActiveFootnote(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [activeFootnote]);

  // Đánh dấu & Ghi chú cá nhân (localStorage)
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);

  // Đối chiếu Kinh tương đương Bắc ↔ Nam truyền (Parallels)
  const [parallels, setParallels] = useState<ParallelItem[]>([]);
  const [parallelsLoading, setParallelsLoading] = useState(false);
  const [parallelSourceLabel, setParallelSourceLabel] = useState("");

  // Phiên âm Hán Việt
  const [showHv, setShowHv] = useState(false);
  const [hvLines, setHvLines] = useState<string[] | null>(null);
  const [hvSource, setHvSource] = useState<string>("");
  const [hvLoading, setHvLoading] = useState(false);

  // Nghe đọc kinh (Audio TTS)
  const [audioLang, setAudioLang] = useState<"hv" | "zh">("hv");
  const [audioRate, setAudioRate] = useState(0.95);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const speakingStopRef = useRef(false);

  // Kết quả tìm trong toàn bộ bộ kinh này (本經) qua /api/cbeta-search
  const [wholeSutraHits, setWholeSutraHits] = useState<SutraHitItem[]>([]);
  const [wholeSutraTotal, setWholeSutraTotal] = useState(0);
  const [wholeSutraLoading, setWholeSutraLoading] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  const articleRef = useRef<HTMLElement | null>(null);

  // Khởi tạo prefs, bookmarks và ghi Lịch sử vừa đọc
  useEffect(() => {
    setPrefs(loadReaderPrefs());
    setBookmarks(loadBookmarks());
    recordRecentRead({
      key: `cbeta:${kinh.id}`,
      kind: "cbeta",
      id: kinh.id,
      title: kinh.vn || kinh.han,
      subtitle: `${kinh.id} · ${kinh.han}`,
      juan: quyen,
      href: `/dai-tang/${kinh.id}?quyen=${quyen}`,
    });
  }, [kinh.id, kinh.vn, kinh.han, quyen]);

  const handlePrefsChange = (next: ReaderPrefs) => {
    setPrefs(next);
    saveReaderPrefs(next);
  };

  // B12: Khi bật Giản thể, đổi trọn cả tiêu đề kinh ở đầu trang, tác giả chữ Hán và tiêu đề thẻ trình duyệt
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.querySelectorAll<HTMLElement>("[data-han-trad]").forEach((el) => {
      const trad = el.getAttribute("data-han-trad") || "";
      el.textContent = prefs.hanScript === "simp" ? tradToSimp(trad) : trad;
    });
    const headerTitle = document.querySelector<HTMLElement>("header strong");
    if (headerTitle && kinh.han) {
      if (!kinh.vn) {
        headerTitle.textContent = prefs.hanScript === "simp" ? tradToSimp(kinh.han) : kinh.han;
      } else if (hasCjk(headerTitle.textContent || "")) {
        const orig = headerTitle.getAttribute("data-orig-title") || headerTitle.textContent || "";
        if (!headerTitle.getAttribute("data-orig-title")) headerTitle.setAttribute("data-orig-title", orig);
        headerTitle.textContent = prefs.hanScript === "simp" ? tradToSimp(orig) : orig;
      }
    }
    const baseTitle = `${kinh.vn || (prefs.hanScript === "simp" ? tradToSimp(kinh.han) : kinh.han)} (${kinh.id}) · Tuệ Minh`;
    document.title = prefs.hanScript === "simp" ? tradToSimp(baseTitle) : baseTitle;
  }, [prefs.hanScript, kinh.han, kinh.vn, kinh.id]);

  // Tải Mục lục Phẩm / Chương (目次) từ /api/cbeta-toc
  useEffect(() => {
    let active = true;
    setTocLoading(true);
    fetch(`/api/cbeta-toc?work=${encodeURIComponent(kinh.id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const nodes: CbetaTocNode[] = Array.isArray(d.toc) ? d.toc : [];
        setToc(nodes);
        // Tự mở mục lục trên màn hình rộng nếu bộ kinh có từ 2 mục phẩm/chương trở lên
        if (nodes.length >= 2 && typeof window !== "undefined" && window.innerWidth >= 1024) {
          setTocOpen(true);
        }
      })
      .catch(() => {
        if (active) setToc([]);
      })
      .finally(() => {
        if (active) setTocLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kinh.id]);

  // Tải Kinh tương đương Bắc ↔ Nam truyền (SuttaCentral Parallels)
  useEffect(() => {
    if (tocLoading) return;
    const uids = deriveSuttaCentralUids(kinh.id, quyen, toc);
    if (!uids.length) {
      setParallels([]);
      setParallelSourceLabel("");
      return;
    }
    let active = true;
    setParallelsLoading(true);
    setParallelSourceLabel(uids.map((u) => u.toUpperCase()).join(", "));
    fetch(`/api/parallels?uids=${encodeURIComponent(uids.join(","))}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setParallels(Array.isArray(d.parallels) ? d.parallels : []);
      })
      .catch(() => {
        if (active) setParallels([]);
      })
      .finally(() => {
        if (active) setParallelsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kinh.id, quyen, toc, tocLoading]);

  const ensureHanViet = async (): Promise<string[]> => {
    if (hvLines) return hvLines;
    setHvLoading(true);
    try {
      const texts = doan.map((d) => d.s.map(([, chu]) => chu).join(""));
      const res = await fetch("/api/han-viet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: texts }),
      });
      const data = await res.json();
      const arr = Array.isArray(data.readings) ? (data.readings as string[]) : [];
      setHvLines(arr);
      if (typeof data.source === "string" && data.source) {
        setHvSource(data.source);
      }
      return arr;
    } catch {
      return [];
    } finally {
      setHvLoading(false);
    }
  };

  const toggleHanViet = async () => {
    if (showHv) {
      setShowHv(false);
      return;
    }
    setShowHv(true);
    await ensureHanViet();
  };

  const stopReading = () => {
    speakingStopRef.current = true;
    setSpeakingIdx(null);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const startReading = async () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    stopReading();
    let list: string[];
    if (audioLang === "hv") {
      list = await ensureHanViet();
    } else {
      list = doan.map((d) => d.s.map(([, chu]) => chu).join(""));
    }
    if (!list.length) return;
    speakingStopRef.current = false;

    const speakAt = (idx: number) => {
      if (speakingStopRef.current || idx >= list.length) {
        setSpeakingIdx(null);
        return;
      }
      const txt = (list[idx] || "").trim();
      if (!txt) {
        speakAt(idx + 1);
        return;
      }
      setSpeakingIdx(idx);
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = audioLang === "hv" ? "vi-VN" : "zh-TW";
      u.rate = audioRate;
      u.onend = () => speakAt(idx + 1);
      u.onerror = () => setSpeakingIdx(null);
      window.speechSynthesis.speak(u);
    };
    speakAt(0);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Từ khóa chữ Hán phồn thể dùng để tô sáng trực tiếp trên kinh văn
  const highlightTerm = useMemo(() => {
    const raw = searchInput.trim();
    if (!raw) return "";
    if (hasCjk(raw)) return simpToTrad(raw);
    const resolved = resolveMultilingualQuery(raw, dictionary);
    return resolved.cjkQuery || "";
  }, [searchInput, dictionary]);

  const effectiveHighlight = useMemo(
    () => (prefs.hanScript === "simp" ? tradToSimp(highlightTerm) : highlightTerm),
    [highlightTerm, prefs.hanScript]
  );

  // Tính tất cả các dòng có khớp trong quyển hiện tại
  const inJuanMatches = useMemo(() => {
    if (!effectiveHighlight) return [];
    const list: { idx: number; lb: string; snippet: string }[] = [];
    let counter = 0;
    for (const d of doan) {
      for (const [dong, rawChu] of d.s) {
        const chu = prefs.hanScript === "simp" ? tradToSimp(rawChu) : rawChu;
        let pos = 0;
        while (pos < chu.length) {
          const found = chu.indexOf(effectiveHighlight, pos);
          if (found < 0) break;
          const start = Math.max(0, found - 10);
          const end = Math.min(chu.length, found + effectiveHighlight.length + 14);
          list.push({
            idx: counter++,
            lb: dong,
            snippet: chu.slice(start, end),
          });
          pos = found + effectiveHighlight.length;
        }
      }
    }
    return list;
  }, [doan, effectiveHighlight, prefs.hanScript]);

  const jumpToMatch = (idx: number) => {
    if (!inJuanMatches.length) return;
    const bounded = ((idx % inJuanMatches.length) + inJuanMatches.length) % inJuanMatches.length;
    setActiveMatchIdx(bounded);
    const el = articleRef.current?.querySelector(`mark[data-match-idx="${bounded}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  useEffect(() => {
    if (!initialQuery) return;
    setActiveMatchIdx(0);
    if (typeof window !== "undefined" && !window.location.hash && inJuanMatches.length > 0) {
      const el = articleRef.current?.querySelector(`mark[data-match-idx="0"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [initialQuery, inJuanMatches.length]);

  const searchWholeSutra = async (customTerm?: string) => {
    const raw = (customTerm ?? searchInput).trim();
    if (!raw) return;
    const term = hasCjk(raw) ? simpToTrad(raw) : resolveMultilingualQuery(raw, dictionary).cjkQuery;
    if (!term) return;

    setPanelOpen(true);
    setPanelTab("search");
    setWholeSutraLoading(true);
    try {
      const sp = new URLSearchParams({
        tab: "all",
        q: term,
        works: kinh.id,
        rows: "25",
        around: "25",
      });
      const res = await fetch(`/api/cbeta-search?${sp.toString()}`);
      const data = await res.json();
      setWholeSutraHits(data.results || []);
      setWholeSutraTotal(data.total_term_hits || 0);
    } catch {
      setWholeSutraHits([]);
    } finally {
      setWholeSutraLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      searchWholeSutra(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, kinh.id]);

  const buildSelectionPayload = (text: string, lb: string, endLb?: string) => {
    const cleanEndLb = endLb && endLb !== lb ? endLb : undefined;
    const citationStyles = formatAllCbetaCitationStyles({
      text,
      vol: kinh.vol,
      workId: kinh.id,
      lb,
      endLb: cleanEndLb,
      titleHan: kinh.han,
      titleVn: kinh.vn,
      juan: quyen,
      byline: kinh.tacGia,
    });
    const origin = typeof window !== "undefined" ? window.location.origin : "https://quanglam.net";
    const lineUrl = `${origin}/dai-tang/${kinh.id}?quyen=${quyen}${lb ? `#${lb}` : ""}`;
    return {
      text,
      lb,
      endLb: cleanEndLb,
      citation: citationStyles.cbeta,
      citationStyles,
      lineUrl,
    };
  };

  // Bôi đen đoạn kinh -> Hiện thanh Chép kèm trích dẫn (N3, S4: CBETA / APA / Chicago + Chép đường dẫn tới dòng) + Đánh dấu + Tra từ điển
  const handleTextSelection = () => {
    if (typeof window === "undefined") return;
    const selection = window.getSelection();
    const sel = selection?.toString().trim() || "";
    if (!sel) return;

    // S4: Tìm chính xác mã dòng đầu (startLb) và mã dòng cuối (endLb) chứa chữ thật sự được bôi chọn
    let startLb = doan[0]?.s[0]?.[0] || "";
    let endLb = startLb;
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const matchedLbs: string[] = [];
      const lbSpans = articleRef.current?.querySelectorAll<HTMLElement>("[data-lb]");
      if (lbSpans && lbSpans.length > 0) {
        lbSpans.forEach((span) => {
          try {
            if (!range.intersectsNode(span)) return;
            const spanRange = document.createRange();
            spanRange.selectNodeContents(span);
            if (range.compareBoundaryPoints(Range.START_TO_START, spanRange) > 0) {
              spanRange.setStart(range.startContainer, range.startOffset);
            }
            if (range.compareBoundaryPoints(Range.END_TO_END, spanRange) < 0) {
              spanRange.setEnd(range.endContainer, range.endOffset);
            }
            if (spanRange.toString().trim().length > 0) {
              const code = span.getAttribute("data-lb") || "";
              if (code) matchedLbs.push(code);
            }
          } catch {
            // Bỏ qua nếu range nằm ngoài span
          }
        });
      }
      if (matchedLbs.length > 0) {
        startLb = matchedLbs[0];
        endLb = matchedLbs[matchedLbs.length - 1];
      } else {
        const startNode = range.startContainer;
        const startEl = startNode.nodeType === 1 ? (startNode as Element) : startNode.parentElement;
        const startLbEl = startEl?.closest("[data-lb]");
        if (startLbEl) {
          startLb = startLbEl.getAttribute("data-lb") || startLb;
          endLb = startLb;
        }
        const endNode = range.endContainer;
        const endEl = endNode.nodeType === 1 ? (endNode as Element) : endNode.parentElement;
        const endLbEl = endEl?.closest("[data-lb]");
        if (endLbEl && range.endOffset > 0) {
          endLb = endLbEl.getAttribute("data-lb") || endLb;
        }
      }
    }

    setSelectionState(buildSelectionPayload(sel, startLb, endLb));

    // Nếu bôi đen cụm ngắn (1-16 ký tự) và panel đang mở ở tab Từ điển thì cập nhật luôn từ cần tra
    if (sel.length >= 1 && sel.length <= 16 && panelOpen && panelTab === "dict") {
      setDictTerm(sel);
    }
  };

  const handleCopyCitation = (textToCopy: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    }
  };

  const handleSaveBookmark = (quote: string, lb: string, citation: string, note: string) => {
    const next = addOrUpdateBookmark({
      kind: "cbeta",
      sutraId: kinh.id,
      sutraTitle: kinh.vn || kinh.han,
      juan: quyen,
      anchor: lb,
      quote: quote.slice(0, 300),
      citation,
      note,
      href: `/dai-tang/${kinh.id}?quyen=${quyen}#${lb}`,
    });
    setBookmarks(next);
  };

  const openFootnotePopup = (
    triggerEl: HTMLElement,
    payload: { noteId: string; label: string; lb: string; starNo?: string; emendText?: string }
  ) => {
    const rect = triggerEl.getBoundingClientRect();
    setActiveFootnote((cur) =>
      cur &&
      cur.noteId === payload.noteId &&
      cur.lb === payload.lb &&
      cur.label === payload.label &&
      cur.emendText === payload.emendText
        ? null
        : {
            ...payload,
            rect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
          }
    );
  };

  const bookmarkedAnchors = useMemo(
    () => new Set(bookmarks.filter((b) => b.sutraId === kinh.id && b.juan === quyen).map((b) => b.anchor)),
    [bookmarks, kinh.id, quyen]
  );

  // Tính tổng chiều dài mỗi mã dòng để căn chính xác hiệu chú khi một dòng chia qua 2 đoạn
  const lbLastChunkIdx = useMemo(() => {
    const last = new Map<string, string>();
    doan.forEach((d, x) => {
      d.s.forEach(([dong], y) => {
        last.set(dong, `${x}:${y}`);
      });
    });
    return last;
  }, [doan]);

  // Tra cứu Đại Từ Điển 5 ngữ Tuệ Minh cho dictTerm
  const dictMatches = useMemo(() => {
    const raw = dictTerm.trim();
    if (!raw) return [];
    const resolved = resolveMultilingualQuery(raw, dictionary);
    const qn = normalizeSearchText(raw);
    const terms = new Set([qn, ...resolved.expandedTerms].filter(Boolean));
    return dictionary.filter((d) => {
      const hay = normalizeSearchText(`${d.hv} ${d.han} ${d.hanSimp || ""} ${d.pali} ${d.sanskrit} ${d.en} ${d.vn}`);
      for (const t of terms) {
        if (hay.includes(t)) return true;
      }
      return false;
    });
  }, [dictTerm, dictionary]);

  const dictResolved = useMemo(() => resolveMultilingualQuery(dictTerm, dictionary), [dictTerm, dictionary]);

  const renderHighlighted = (chu: string, counterRef: { current: number }) => {
    if (!effectiveHighlight || !chu.includes(effectiveHighlight)) return chu;
    const parts = chu.split(new RegExp(`(${escapeRegExp(effectiveHighlight)})`, "g"));
    return parts.map((part, idx) => {
      if (part !== effectiveHighlight) return <React.Fragment key={idx}>{part}</React.Fragment>;
      const matchId = counterRef.current++;
      const isCurrent = matchId === activeMatchIdx;
      return (
        <mark
          key={idx}
          data-match-idx={matchId}
          className={`px-0.5 rounded transition ${
            isCurrent
              ? "bg-[#F5C663] text-[#2A170D] font-bold ring-2 ring-[#8E1B22]"
              : "bg-[#8E1B22] text-[#FFE7A8]"
          }`}
        >
          {part}
        </mark>
      );
    });
  };

  /** N2, S5: Gắn số hiệu chú [1], [2], [＊], [A1] và tô màu chữ CBETA đã sửa đúng từng chữ kể cả khi bật Giản thể có ký tự mở rộng (surrogate pair). */
  const renderLineWithNotes = (
    dong: string,
    rawChunk: string,
    displayChunk: string,
    lineStart: number,
    isLastChunk: boolean,
    counterRef: { current: number }
  ): React.ReactNode => {
    const lineNotes = prefs.showFootnotes && juanNotes ? juanNotes.byLine[dong] : undefined;
    if (!lineNotes || (!lineNotes.anchors.length && !lineNotes.emends.length)) {
      return renderHighlighted(displayChunk, counterRef);
    }

    const chunkLen = rawChunk.length;
    const rawChars = Array.from(rawChunk);
    const dispChars = Array.from(displayChunk);
    const rawCpLen = rawChars.length;
    const dispCpLen = dispChars.length;

    const mapPos = (rawUtf16Pos: number) => {
      const clamped = Math.max(0, Math.min(chunkLen, rawUtf16Pos));
      const cp = Array.from(rawChunk.slice(0, clamped)).length;
      if (rawCpLen === dispCpLen) {
        return Math.max(0, Math.min(dispCpLen, cp));
      }
      return Math.max(
        0,
        Math.min(dispCpLen, Math.round((cp / Math.max(1, rawCpLen)) * dispCpLen))
      );
    };

    const placedAnchors: { pos: number; anchor: (typeof lineNotes.anchors)[number] }[] = [];
    for (const a of lineNotes.anchors) {
      let rel = a.offset - lineStart;
      if (rel < 0 || rel > chunkLen || (rel === chunkLen && !isLastChunk)) {
        // Thử đối chiếu ngữ cảnh nếu R2 và CBETA chênh nhẹ 1–2 ký tự trong cùng dòng
        if (rel >= -2 && rel <= chunkLen + 2) {
          const probeBefore = a.before.slice(-2);
          const probeAfter = a.after.slice(0, 2);
          const combo = probeBefore + probeAfter;
          if (combo.length >= 2) {
            const idx = rawChunk.indexOf(combo);
            if (idx >= 0) {
              rel = idx + probeBefore.length;
            } else {
              continue;
            }
          } else {
            continue;
          }
        } else {
          continue;
        }
      } else if (a.after) {
        const probeAfter = a.after.slice(0, Math.min(2, a.after.length));
        if (probeAfter && rawChunk.slice(rel, rel + probeAfter.length) !== probeAfter) {
          const probeBefore = a.before.slice(-2);
          const combo = probeBefore + probeAfter;
          const idx = combo.length >= 2 ? rawChunk.indexOf(combo) : -1;
          if (idx >= 0) rel = idx + probeBefore.length;
        }
      }
      placedAnchors.push({ pos: mapPos(rel), anchor: a });
    }

    const placedEmends: { start: number; end: number; emend: (typeof lineNotes.emends)[number] }[] = [];
    for (const em of lineNotes.emends) {
      let s = em.start - lineStart;
      let e = em.end - lineStart;
      if (s < 0 || e > chunkLen || rawChunk.slice(s, e) !== em.text) {
        const idx = em.text ? rawChunk.indexOf(em.text, Math.max(0, s - 3)) : -1;
        if (idx >= 0) {
          s = idx;
          e = idx + em.text.length;
        } else {
          continue;
        }
      }
      const ds = mapPos(s);
      const de = mapPos(e);
      if (de > ds) placedEmends.push({ start: ds, end: de, emend: em });
    }

    if (!placedAnchors.length && !placedEmends.length) {
      return renderHighlighted(displayChunk, counterRef);
    }

    const cutSet = new Set<number>([0, dispCpLen]);
    placedAnchors.forEach((p) => cutSet.add(p.pos));
    placedEmends.forEach((p) => {
      cutSet.add(p.start);
      cutSet.add(p.end);
    });
    const cuts = Array.from(cutSet).sort((a, b) => a - b);

    const out: React.ReactNode[] = [];
    for (let i = 0; i < cuts.length; i++) {
      const pos = cuts[i];
      const anchorsHere = placedAnchors.filter((p) => p.pos === pos);
      for (let ai = 0; ai < anchorsHere.length; ai++) {
        const { anchor } = anchorsHere[ai];
        const isExpanded =
          activeFootnote?.noteId === anchor.noteId &&
          activeFootnote?.lb === dong &&
          activeFootnote?.label === anchor.label &&
          !activeFootnote?.emendText;
        out.push(
          <button
            key={`fn-${dong}-${pos}-${ai}`}
            type="button"
            data-footnote-trigger="1"
            data-note-id={anchor.noteId}
            data-note-label={`[${anchor.label}]`}
            aria-label={tx(uiLang, `Hiệu chú ${anchor.label}`, `Footnote ${anchor.label}`, `校註 ${anchor.label}`)}
            aria-expanded={isExpanded}
            onClick={(e) => {
              e.stopPropagation();
              openFootnotePopup(e.currentTarget, {
                noteId: anchor.noteId,
                label: anchor.label,
                lb: dong,
                starNo: anchor.starNo,
              });
            }}
            className={`cbeta-note-marker no-print ${anchor.isAdd ? "cbeta-note-marker-add" : ""}`}
          />
        );
      }

      if (i < cuts.length - 1) {
        const nextPos = cuts[i + 1];
        if (nextPos <= pos) continue;
        const slice = dispChars.slice(pos, nextPos).join("");
        const activeEm = placedEmends.find((em) => em.start <= pos && em.end >= nextPos);
        if (activeEm) {
          const emNoteId = activeEm.emend.noteId;
          const linkedAnchor = lineNotes.anchors.find((x) => x.noteId === emNoteId);
          out.push(
            <span
              key={`em-${dong}-${pos}-${nextPos}`}
              role="button"
              tabIndex={0}
              data-footnote-trigger="1"
              data-cbeta-emend="1"
              title={tx(
                uiLang,
                "Chữ CBETA đã sửa so với bản in (bấm xem chữ bản in gốc)",
                "CBETA emendation (click to see original print reading)",
                "CBETA 修訂字（點選查看原刊本）"
              )}
              onClick={(e) => {
                e.stopPropagation();
                openFootnotePopup(e.currentTarget, {
                  noteId: emNoteId,
                  label: linkedAnchor?.label || "CB",
                  lb: dong,
                  emendText: slice,
                });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }}
              className="cbeta-emend-text"
            >
              {renderHighlighted(slice, counterRef)}
            </span>
          );
        } else {
          out.push(<React.Fragment key={`tx-${dong}-${pos}-${nextPos}`}>{renderHighlighted(slice, counterRef)}</React.Fragment>);
        }
      }
    }

    return out;
  };

  const matchCounter = { current: 0 };
  const lbConsumed: Record<string, number> = {};
  const themeClass =
    prefs.theme === "white"
      ? "reader-surface-white"
      : prefs.theme === "dark"
        ? "reader-surface-dark"
        : "reader-surface-cream";

  // Tính cột lưới linh hoạt: [Mục lục trái 3] + [Kinh văn giữa] + [Khung phải 4]
  const articleColSpan =
    tocOpen && panelOpen
      ? "lg:col-span-5"
      : tocOpen
        ? "lg:col-span-9"
        : panelOpen
          ? "lg:col-span-8"
          : "lg:col-span-12";

  return (
    <div className="space-y-2.5 sm:space-y-3">
      {/* Thanh rút gọn cho điện thoại (D3): giữ dòng kinh đầu tiên hiện ngay màn hình đầu */}
      <div className="lg:hidden flex items-center gap-1.5 no-print">
        {(tocLoading || toc.length > 0) && (
          <button
            type="button"
            onClick={() => setTocOpen((o) => !o)}
            className={`px-2.5 min-h-[44px] rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer text-xs ${
              tocOpen ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-[#2A170D] border-[#5F3D23] text-[#F2BE5C]"
            }`}
          >
            <ListTree className="w-4 h-4" />
            <span>{tx(uiLang, "Mục lục", "Contents", "目次")}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setMobileToolsOpen((v) => !v)}
          className={`flex-1 px-2.5 min-h-[44px] rounded-lg border font-bold inline-flex items-center justify-center gap-1 cursor-pointer text-xs ${
            mobileToolsOpen ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-[#2A170D] border-[#5F3D23] text-[#F2BE5C]"
          }`}
        >
          <Languages className="w-4 h-4" />
          <span>
            {mobileToolsOpen
              ? tx(uiLang, "Thu gọn công cụ", "Hide tools", "收合工具")
              : tx(uiLang, "Cài đặt, Âm Hán Việt & Nghe", "Settings, Reading & Audio", "設定、讀音與朗讀")}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          className={`px-2.5 min-h-[44px] rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer text-xs ${
            panelOpen ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-[#2A170D] border-[#5F3D23] text-[#F2BE5C]"
          }`}
        >
          {panelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          <span>{tx(uiLang, "Tham khảo", "Reference", "參考")}</span>
        </button>
      </div>

      <div className={`${mobileToolsOpen ? "space-y-2.5" : "hidden lg:block lg:space-y-3"} no-print`}>
      {/* Thanh công cụ Tìm trong kinh này (本經) & Nút mở Mục lục / Khung tham khảo */}
      <div className="p-3 rounded-xl border border-[#5F3D23] bg-[#2A170D] flex flex-wrap items-center gap-2 no-print">
        {(tocLoading || toc.length > 0) && (
        <button
          type="button"
          onClick={() => setTocOpen((o) => !o)}
          className={`px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            tocOpen
              ? "bg-[#8E1B22] border-[#8E1B22] text-white"
              : "bg-[#1F120A] border-[#5F3D23] text-[#F2BE5C] hover:border-[#8E5B2D]"
          }`}
          title={tx(uiLang, "Bật / tắt Mục lục Phẩm & Chương bên trái", "Toggle Contents sidebar", "顯示或隱藏左側目次")}
        >
          <ListTree className="w-3.5 h-3.5" />
          <span>{tocLoading ? `${tx(uiLang, "Mục lục", "Contents", "目次")} (...)` : `${tx(uiLang, "Mục lục", "Contents", "目次")} (${toc.length})`}</span>
        </button>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            searchWholeSutra();
          }}
          className="flex flex-wrap items-center gap-2 flex-1 min-w-0 sm:min-w-56"
        >
          <div className="relative flex-1 min-w-0">
            <input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setActiveMatchIdx(0);
              }}
              placeholder={tx(uiLang, "Tìm trong kinh này...", "Find in this sutra...", "於本經搜尋...")}
              className="w-full px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC] text-sm sm:text-xs"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setWholeSutraHits([]);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#CFB48E] hover:text-white cursor-pointer"
                aria-label={tx(uiLang, "Xóa từ tìm kiếm", "Clear search", "清除搜尋")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-3 min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" /> {tx(uiLang, "Tìm trong kinh (本經)", "Find in sutra", "本經檢索")}
          </button>
        </form>

        {effectiveHighlight && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#432817] border border-[#8E5B2D] text-[#FFE7A8]">
            <span className="font-mono text-[11px]">
              {tx(uiLang, `Q.${quyen}:`, `Vol.${quyen}:`, `卷${quyen}：`)}{" "}
              {inJuanMatches.length
                ? `${activeMatchIdx + 1}/${inJuanMatches.length}`
                : tx(uiLang, "0 khớp", "0 matches", "0 筆符合")}
            </span>
            {inJuanMatches.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => jumpToMatch(activeMatchIdx - 1)}
                  className="p-0.5 rounded hover:bg-[#8E1B22] cursor-pointer"
                  title={tx(uiLang, "Vị trí trước", "Previous match", "上一筆")}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpToMatch(activeMatchIdx + 1)}
                  className="p-0.5 rounded hover:bg-[#8E1B22] cursor-pointer"
                  title={tx(uiLang, "Vị trí sau", "Next match", "下一筆")}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}

        {parallels.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setPanelOpen(true);
              setPanelTab("parallels");
            }}
            className={`px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${
              panelOpen && panelTab === "parallels"
                ? "bg-[#8E1B22] border-[#8E1B22] text-white"
                : "border-[#8E5B2D] bg-[#432817] hover:bg-[#8E1B22] hover:text-white text-[#8E1B22]"
            }`}
            title={tx(uiLang, "Xem danh sách kinh tương đương Bắc ↔ Nam truyền", "View parallel sutras", "查看南北傳對照經典")}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{tx(uiLang, "Đối chiếu", "Parallels", "對照")} ({parallels.length})</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          className={`px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            panelOpen
              ? "bg-[#8E1B22] border-[#8E1B22] text-white"
              : "bg-[#1F120A] border-[#5F3D23] text-[#F2BE5C] hover:border-[#E0A94A]"
          }`}
        >
          {panelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          <span>{tx(uiLang, "Tham khảo & Ghi chú", "Reference & Notes", "參考與筆記")}</span>
        </button>
      </div>

      {/* M6: Thông báo rõ ràng khi lọc/tìm trong quyển này không có kết quả */}
      {searchInput.trim() && inJuanMatches.length === 0 && (
        <div
          role="status"
          className="px-3 py-2 rounded-lg border border-[#D4B47C] bg-[#FFF8EB] text-[#7A3E00] text-xs font-semibold no-print"
        >
          {tx(
            uiLang,
            `Không tìm thấy “${searchInput.trim()}” trong quyển ${quyen} này.`,
            `No matches found for “${searchInput.trim()}” in fascicle ${quyen}.`,
            `本卷（第 ${quyen} 卷）中查無「${searchInput.trim()}」。`
          )}
        </div>
      )}

      {/* Thanh Tùy biến đọc kinh (閱讀設定) */}
      <div className="no-print">
        <ReaderToolbar
          prefs={prefs}
          onChange={handlePrefsChange}
          showHanScriptToggle
          showFootnotesToggle
          notesCount={juanNotes?.totalAnchors || 0}
        />
      </div>

      {/* Thanh tiện ích đọc kinh: Hiện âm Hán Việt · Nghe đọc Audio · In / Lưu PDF */}
      <div className="p-2.5 rounded-xl border border-[#5F3D23] bg-[#2A170D] flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleHanViet}
            disabled={hvLoading}
            className={`px-3 min-h-[44px] rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              showHv
                ? "bg-[#8E1B22] border-[#F5C663] text-white"
                : "bg-[#1F120A] border-[#5F3D23] text-[#F2BE5C] hover:border-[#E0A94A]"
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>
              {hvLoading
                ? tx(uiLang, "Đang phiên âm Hán Việt...", "Loading Sino-Vietnamese...", "正在轉換漢越音...")
                : showHv
                  ? tx(uiLang, "Ẩn âm Hán Việt", "Hide Sino-Vietnamese", "隱藏漢越音")
                  : tx(uiLang, "Hiện âm Hán Việt", "Show Sino-Vietnamese", "顯示漢越音")}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1F120A] border border-[#5F3D23]">
            {speakingIdx === null ? (
              <button
                type="button"
                onClick={startReading}
                className="px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> {tx(uiLang, "Nghe đọc kinh", "Listen", "朗讀經典")}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopReading}
                className="px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#8E1B22] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3" /> {tx(uiLang, "Dừng", "Stop", "停止")} ({speakingIdx + 1}/{doan.length})
              </button>
            )}
            <select
              value={audioLang}
              onChange={(e) => setAudioLang(e.target.value as "hv" | "zh")}
              className="px-2 min-h-[44px] sm:min-h-[34px] rounded border border-[#5F3D23] text-xs"
              aria-label={tx(uiLang, "Giọng đọc", "Voice", "朗讀語音")}
            >
              <option value="hv">{tx(uiLang, "Âm Hán Việt (vi)", "Sino-Vietnamese (vi)", "漢越音 (vi)")}</option>
              <option value="zh">{tx(uiLang, "Chữ Hán (zh)", "Chinese (zh)", "華語朗讀 (zh)")}</option>
            </select>
            <select
              value={audioRate}
              onChange={(e) => setAudioRate(Number(e.target.value))}
              className="px-2 min-h-[44px] sm:min-h-[34px] rounded border border-[#5F3D23] text-xs font-mono"
              aria-label={tx(uiLang, "Tốc độ đọc", "Reading speed", "語速")}
            >
              <option value={0.8}>0.8x</option>
              <option value={0.95}>1.0x</option>
              <option value={1.15}>1.2x</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-3 min-h-[44px] rounded-lg bg-[#1F120A] hover:bg-[#432817] border border-[#5F3D23] text-[#F2BE5C] font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" /> {tx(uiLang, "In / Lưu PDF", "Print / Save PDF", "列印 / 儲存 PDF")}
        </button>
      </div>

      <p className="text-[11px] text-[#CFB48E] no-print">
        {tx(
          uiLang,
          "Mẹo: Bấm Hiện âm Hán Việt để đọc phiên âm dưới từng câu; bôi đen đoạn kinh để Chép kèm trích dẫn chuẩn CBETA, lưu Ghi chú hoặc tra Đại Từ Điển 5 ngữ.",
          "Tip: Click Show Sino-Vietnamese for readings beneath each line; highlight any passage to copy with CBETA citation, save notes, or look up terms.",
          "提示：點選「顯示漢越音」可逐句對照讀音；選取經文即可複製 CBETA 引用、儲存筆記或查詢五語辭典。"
        )}
      </p>
      {showHv && (
        <p className="text-[11px] text-[#6B4A2E] bg-[#FFF8EB] border border-[#D8BE92] rounded-lg px-3 py-1.5 no-print">
          <strong>{tx(uiLang, "Nguồn âm Hán Việt:", "Sino-Vietnamese source:", "漢越音來源：")}</strong>{" "}
          {hvSource ||
            "Unicode Unihan kVietnamese (Hội Bảo tồn Di sản Chữ Nôm / Từ điển Hán Việt Thiều Chửu) & hiệu đính từ ghép Phật học"}
          .{" "}
          {tx(
            uiLang,
            "Chữ chưa có trong bảng nguồn được đánh dấu [?].",
            "Characters absent from the source are marked [?].",
            "來源未收錄之字標記為 [?]。"
          )}
        </p>
      )}
      </div>

      {/* Thanh nổi Chép kèm trích dẫn chuẩn học thuật khi bôi đen (N3, S1, S4) */}
      {selectionState && (
        <SelectionCiteBar
          selectedText={selectionState.text}
          citation={selectionState.citation}
          citationStyles={selectionState.citationStyles}
          lineUrl={selectionState.lineUrl}
          anchorLabel={`${kinh.id} · ${formatCbetaPageRange(selectionState.lb, selectionState.endLb) || `tr. ${selectionState.lb}`}`}
          onCopyCitation={(cit) => handleCopyCitation(cit || selectionState.citation)}
          onSaveBookmark={(note, cit) =>
            handleSaveBookmark(selectionState.text, selectionState.lb, cit || selectionState.citation, note)
          }
          onLookupDict={() => {
            setDictTerm(selectionState.text);
            setPanelOpen(true);
            setPanelTab("dict");
          }}
          onClose={() => setSelectionState(null)}
        />
      )}

      {/* Bố cục 3 cột: Mục lục trái (目次) + Kinh văn giữa + Khung Tra cứu/Đối chiếu/Ghi chú bên phải */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {tocOpen && (
          <div className="lg:col-span-3">
            <CbetaTocSidebar
              workId={kinh.id}
              currentJuan={quyen}
              toc={toc}
              loading={tocLoading}
              hanScript={prefs.hanScript}
              onClose={() => setTocOpen(false)}
            />
          </div>
        )}

        <article
          ref={articleRef}
          onMouseUp={handleTextSelection}
          onTouchEnd={handleTextSelection}
          style={{ fontSize: `${prefs.fontSize}px`, lineHeight: LINE_HEIGHT_VAL[prefs.lineHeight] }}
          className={`${articleColSpan} ${themeClass} han-text space-y-3 p-4 sm:p-6 ${selectionState ? "pb-60 md:pb-6" : ""} rounded-xl border transition-colors min-w-0`}
        >
          {doan.map((d, x) => {
            const firstLb = d.s[0][0];
            const lastLb = d.s[d.s.length - 1][0];
            const isBookmarked = bookmarkedAnchors.has(firstLb);
            const fullParaText = d.s.map(([, c]) => c).join("");
            const displayChunks = (() => {
              if (prefs.hanScript !== "simp") return d.s.map(([, c]) => c);
              const fullSimp = tradToSimp(fullParaText);
              const origChars = Array.from(fullParaText);
              const simpChars = Array.from(fullSimp);
              if (simpChars.length === origChars.length) {
                let off = 0;
                return d.s.map(([, c]) => {
                  const cpLen = Array.from(c).length;
                  const part = simpChars.slice(off, off + cpLen).join("");
                  off += cpLen;
                  return part;
                });
              }
              return d.s.map(([, c]) => tradToSimp(c));
            })();
            return (
              <div
                key={x}
                className={`rounded px-1.5 py-0.5 transition ${speakingIdx === x ? "para-highlight" : ""}`}
              >
                <p
                  className={`group relative pr-6 ${
                    d.k === "h" || d.k === "j"
                      ? "font-bold reader-heading"
                      : d.k === "b"
                        ? "text-right reader-muted"
                        : d.k === "v"
                          ? "pl-8"
                          : ""
                  }`}
                >
                  {prefs.showLineNumbers && (
                    <span className="line-anchor mr-2 select-none">{firstLb}</span>
                  )}
                  {d.s.map(([dong, rawChu], y) => {
                    const lineStart = lbConsumed[dong] || 0;
                    lbConsumed[dong] = lineStart + rawChu.length;
                    const isLastChunk = lbLastChunkIdx.get(dong) === `${x}:${y}`;
                    return (
                      <span
                        key={y}
                        id={lineStart === 0 ? dong : undefined}
                        data-lb={dong}
                        title={`${kinh.id}, tr. ${dong}`}
                        className="target:bg-[#8E1B22]/70 target:text-[#FFE7A8] target:px-0.5 rounded"
                      >
                        {renderLineWithNotes(dong, rawChu, displayChunks[y], lineStart, isLastChunk, matchCounter)}
                      </span>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      const snippet = fullParaText.slice(0, 160);
                      const endCode = fullParaText.length <= 160 ? lastLb : undefined;
                      setSelectionState(buildSelectionPayload(snippet, firstLb, endCode));
                    }}
                    className={`no-print absolute right-0 top-1 p-0.5 rounded transition cursor-pointer ${
                      isBookmarked
                        ? "text-[#D97706] opacity-100"
                        : "opacity-0 group-hover:opacity-70 hover:!opacity-100 text-[#B45309]"
                    }`}
                    title={tx(uiLang, "Chép trích dẫn / Đánh dấu đoạn này", "Copy citation / Bookmark paragraph", "複製引用／書籤此段")}
                    aria-label={tx(uiLang, "Đánh dấu đoạn kinh", "Bookmark paragraph", "書籤此段")}
                  >
                    <Star className={`w-3.5 h-3.5 ${isBookmarked ? "fill-[#D97706]" : ""}`} />
                  </button>
                </p>
                {showHv && hvLines?.[x] && (
                  <p className="sutra-serif text-sm leading-relaxed reader-muted pl-14 mt-0.5 italic">
                    {hvLines[x]}
                  </p>
                )}
              </div>
            );
          })}
        </article>

        {/* Khung bên phải: Từ điển 5 ngữ · Trong kinh · Đối chiếu Bắc-Nam · Đánh dấu & Ghi chú */}
        {panelOpen && (
          <aside className="lg:col-span-4 lg:sticky lg:top-4 rounded-xl border border-[#8E5B2D] bg-[#2A170D] p-3.5 space-y-3 text-xs max-h-[82vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-1.5 pb-2 border-b border-[#5F3D23]">
              <button
                type="button"
                onClick={() => setPanelTab("dict")}
                className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "dict" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Từ điển
              </button>
              <button
                type="button"
                onClick={() => setPanelTab("search")}
                className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "search" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <Search className="w-3.5 h-3.5" /> Trong kinh ({inJuanMatches.length})
              </button>
              <button
                type="button"
                onClick={() => setPanelTab("parallels")}
                className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "parallels" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Đối chiếu ({parallels.length})
              </button>
              <button
                type="button"
                onClick={() => setPanelTab("bookmarks")}
                className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "bookmarks" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <Star className="w-3.5 h-3.5" /> Ghi chú ({bookmarks.filter((b) => b.sutraId === kinh.id).length})
              </button>
            </div>

            {panelTab === "dict" && (
              <div className="space-y-3">
                <div className="flex gap-1.5">
                  <input
                    value={dictTerm}
                    onChange={(e) => setDictTerm(e.target.value)}
                    placeholder={tx(uiLang, "Bôi đen chữ trong kinh hoặc gõ từ cần tra...", "Highlight scripture text or type a term...", "反白經文或輸入欲查詞彙...")}
                    className="flex-1 px-2.5 min-h-[44px] sm:min-h-[34px] rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
                  />
                  {dictTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput(dictTerm);
                        searchWholeSutra(dictTerm);
                      }}
                      className="px-2.5 min-h-[44px] sm:min-h-[34px] rounded bg-[#432817] hover:bg-[#8E1B22] text-[#FFE7A8] font-bold cursor-pointer shrink-0"
                      title={tx(uiLang, "Tìm từ này trong bộ kinh hiện tại", "Search this term in current sutra", "在本經搜尋此詞")}
                    >
                      {tx(uiLang, "Tìm bản kinh", "Find in sutra", "本經搜尋")}
                    </button>
                  )}
                </div>

                {dictTerm.trim() && (dictResolved.equivalents.han.length > 0 || dictResolved.equivalents.en.length > 0) && (
                  <div className="p-2 rounded bg-[#432817] border border-[#E0A94A]/30 space-y-0.5 text-[11px]">
                    <div className="font-bold text-[#F2BE5C]">Đối chiếu 5 ngữ cho “{dictTerm.trim()}”:</div>
                    {dictResolved.equivalents.han.length > 0 && (
                      <div>Hán: <strong className="han-text text-[#FFE7A8]">{dictResolved.equivalents.han.slice(0, 4).join(" · ")}</strong></div>
                    )}
                    {dictResolved.equivalents.pali.length > 0 && (
                      <div>Pāli: <strong className="text-[#FFE7A8]">{dictResolved.equivalents.pali.slice(0, 3).join(" · ")}</strong></div>
                    )}
                    {dictResolved.equivalents.sanskrit.length > 0 && (
                      <div>Phạn: <strong className="text-[#FFE7A8]">{dictResolved.equivalents.sanskrit.slice(0, 3).join(" · ")}</strong></div>
                    )}
                    {dictResolved.equivalents.en.length > 0 && (
                      <div>Anh: <strong className="text-[#FFE7A8]">{dictResolved.equivalents.en.slice(0, 3).join(" · ")}</strong></div>
                    )}
                  </div>
                )}

                {dictMatches.length > 0 ? (
                  <div className="space-y-2">
                    <div className="font-bold text-[#F2BE5C]">Đại Từ Điển Tuệ Minh ({dictMatches.length} mục):</div>
                    {dictMatches.slice(0, 6).map((d) => (
                      <div key={d.id} className="p-2.5 rounded-lg bg-[#1F120A] border border-[#5F3D23] space-y-1">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <strong className="text-[#F2BE5C]">{d.hv}</strong>
                          <span className="han-text font-bold text-sm">{d.han}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 text-[11px]">
                          {d.pali && <span className="px-1.5 py-0.5 rounded bg-[#2A170D] text-[#FFE7A8]">Pāli: {d.pali}</span>}
                          {d.sanskrit && (
                            <span className="px-1.5 py-0.5 rounded bg-[#2A170D] text-[#FFE7A8]">
                              Phạn: {d.sanskrit} ({iastToDevanagari(d.sanskrit)})
                            </span>
                          )}
                          {d.en && <span className="px-1.5 py-0.5 rounded bg-[#432817] text-[#F3E6CC]">{d.en}</span>}
                        </div>
                        <p className="text-[#F3E6CC] leading-relaxed">{d.vn}</p>
                      </div>
                    ))}
                  </div>
                ) : dictTerm.trim() ? (
                  <p className="text-[#CFB48E]">Chưa có mục từ “{dictTerm.trim()}” trong Đại Từ Điển Tuệ Minh. Dùng liên kết từ điển học thuật bên dưới:</p>
                ) : (
                  <p className="text-[#CFB48E]">Bôi đen một cụm chữ Hán trong kinh văn rồi bấm “Tra từ điển” để tra cứu ngay tại đây.</p>
                )}

                {dictTerm.trim() && (
                  <div className="pt-2 border-t border-[#5F3D23] space-y-1.5">
                    <div className="font-bold text-[#CFB48E]">Tra cứu thêm trên kho từ điển học thuật:</div>
                    <div className="grid grid-cols-1 gap-1.5">
                      <a
                        href={`https://glossaries.dila.edu.tw/search?term=${encodeURIComponent(simpToTrad(dictTerm.trim()))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded bg-[#1F120A] hover:bg-[#432817] border border-[#5F3D23] flex justify-between items-center text-[#FFE7A8]"
                      >
                        <span>Từ điển Phật học DILA (Đinh Phúc Bảo &amp; DDB)</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <a
                        href={`/tra-cuu-cbeta?q=${encodeURIComponent(dictTerm.trim())}`}
                        className="px-2.5 py-1.5 rounded bg-[#1F120A] hover:bg-[#432817] border border-[#5F3D23] flex justify-between items-center text-[#FFE7A8]"
                      >
                        <span>Tra “{dictTerm.trim()}” trên toàn tạng CBETA</span>
                        <span>▸</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            {panelTab === "search" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="font-bold text-[#F2BE5C]">
                    Trong Quyển {quyen} ({inJuanMatches.length} vị trí):
                  </div>
                  {inJuanMatches.length > 0 ? (
                    <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                      {inJuanMatches.map((m) => (
                        <button
                          key={m.idx}
                          type="button"
                          onClick={() => jumpToMatch(m.idx)}
                          className={`w-full text-left px-2 py-1 rounded flex gap-2 cursor-pointer ${
                            m.idx === activeMatchIdx ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] hover:bg-[#432817]"
                          }`}
                        >
                          <span className="font-mono text-[#F2BE5C] shrink-0">{m.lb}</span>
                          <span className="han-text truncate">{m.snippet}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#CFB48E]">Không có kết quả trong quyển {quyen}.</p>
                  )}
                </div>

                <div className="pt-2 border-t border-[#5F3D23] space-y-1.5">
                  <div className="font-bold text-[#F2BE5C]">
                    Toàn bộ kinh {kinh.id} (本經{wholeSutraTotal ? ` · ${wholeSutraTotal} lần` : ""}):
                  </div>
                  {wholeSutraLoading ? (
                    <p className="text-[#CFB48E]">Đang tra trong toàn bộ kinh {kinh.id}...</p>
                  ) : wholeSutraHits.length > 0 ? (
                    <div className="space-y-2">
                      {wholeSutraHits.map((h, i) => (
                        <div key={`${h.juan}-${i}`} className="p-2 rounded bg-[#1F120A] border border-[#5F3D23] space-y-1">
                          <a href={h.href} className="font-bold text-[#FFE7A8] hover:underline block">
                            Quyển {h.juan} ({h.term_hits} lần) ▸
                          </a>
                          {h.kwics.slice(0, 4).map((k, j) => (
                            <a key={j} href={k.href} className="flex gap-2 text-[11px] hover:bg-[#432817] rounded px-1 py-0.5">
                              <span className="font-mono text-[#F2BE5C] shrink-0">{k.lb}</span>
                              <span className="han-text truncate">
                                <RenderKwic s={k.kwic} />
                              </span>
                            </a>
                          ))}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#CFB48E]">Nhập từ khóa rồi bấm “Tìm trong kinh (本經)” để tra xuyên suốt tất cả các quyển.</p>
                  )}
                </div>
              </div>
            )}

            {panelTab === "parallels" && (
              <ParallelsPanel
                loading={parallelsLoading}
                parallels={parallels}
                sourceLabel={parallelSourceLabel || `${kinh.id} Q.${quyen}`}
              />
            )}

            {panelTab === "bookmarks" && (
              <BookmarksPanel
                bookmarks={bookmarks}
                currentSutraId={kinh.id}
                onUpdateNote={(id, note) => {
                  const target = bookmarks.find((b) => b.id === id);
                  if (!target) return;
                  setBookmarks(addOrUpdateBookmark({ ...target, note }));
                }}
                onDelete={(id) => setBookmarks(deleteBookmark(id))}
              />
            )}
          </aside>
        )}
      </div>

      {/* N2: Khung hiệu chú khi bấm vào số [1], [2], [＊] hoặc chữ CBETA đã sửa */}
      {activeFootnote && juanNotes?.notes[activeFootnote.noteId] && (() => {
        const entry = juanNotes.notes[activeFootnote.noteId];
        const isDark = prefs.theme === "dark";
        const winW = typeof window !== "undefined" ? window.innerWidth : 1280;
        const winH = typeof window !== "undefined" ? window.innerHeight : 800;
        const popW = 356;
        const desktopLeft = Math.max(12, Math.min(winW - popW - 12, activeFootnote.rect.left - 24));
        const showAbove = activeFootnote.rect.bottom + 290 > winH && activeFootnote.rect.top > 240;
        const desktopTop = showAbove
          ? Math.max(12, activeFootnote.rect.top - 260)
          : Math.min(winH - 280, activeFootnote.rect.bottom + 8);

        const body = (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#D8C3A5]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-[#8E1B22] text-[#FFE7A8] font-mono font-bold text-[11px]">
                  [{activeFootnote.label}]
                </span>
                <span className={`font-bold ${isDark ? "text-[#F5C663]" : "text-[#8E1B22]"}`}>
                  {entry.isAdd
                    ? tx(uiLang, "Hiệu chú CBETA", "CBETA Note", "CBETA 校註")
                    : tx(uiLang, "Hiệu chú bản in", "Critical Footnote", "校勘註釋")}
                </span>
                <span className={`font-mono text-[11px] ${isDark ? "text-[#B8A38A]" : "text-[#5C4028]"}`}>
                  {kinh.id} · {activeFootnote.lb}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveFootnote(null)}
                aria-label={tx(uiLang, "Đóng hiệu chú", "Close footnote", "關閉校註")}
                className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg cursor-pointer ${
                  isDark ? "hover:bg-[#3F3126] text-[#EAE0D0]" : "hover:bg-[#EADAC0] text-[#5C4028]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(activeFootnote.emendText || entry.origReading) && (
              <div
                className={`p-2 rounded-lg border text-xs space-y-1 ${
                  isDark
                    ? "bg-[#1A1511] border-[#3F3126] text-[#EAE0D0]"
                    : "bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]"
                }`}
              >
                {activeFootnote.emendText && (
                  <div>
                    <span className="font-bold">
                      {tx(uiLang, "Chữ bản CBETA:", "CBETA reading:", "CBETA 修訂：")}
                    </span>{" "}
                    <span className="han-text font-bold">{activeFootnote.emendText}</span>
                  </div>
                )}
                {entry.origReading && (
                  <div>
                    <span className="font-bold">
                      {tx(uiLang, "Chữ bản in gốc:", "Original print:", "原刊本：")}
                    </span>{" "}
                    <span className="han-text font-semibold">
                      <CbetaNoteText text={entry.origReading} dark={isDark} />
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className={`han-text text-sm leading-relaxed ${isDark ? "text-[#EAE0D0]" : "text-[#23150B]"}`}>
              <CbetaNoteText text={entry.text} dark={isDark} />
            </div>

            <div className={`text-[11px] ${isDark ? "text-[#B8A38A]" : "text-[#5C4028]"}`}>
              {tx(
                uiLang,
                "Bấm vào kí hiệu 【大】【宋】【元】【明】【宮】... để xem tên bản in.",
                "Click sigla like 【大】【宋】【元】【明】 to view edition names.",
                "點選【大】【宋】【元】【明】等簡稱可查看版本名稱。"
              )}
            </div>
          </div>
        );

        return (
          <>
            {/* Nền mờ chỉ hiện trên điện thoại */}
            <div
              className="fixed inset-0 z-40 bg-black/45 md:hidden no-print"
              onClick={() => setActiveFootnote(null)}
              aria-hidden="true"
            />

            {/* Điện thoại: khung trượt từ dưới lên */}
            <div
              data-footnote-popup="1"
              role="dialog"
              aria-label={tx(uiLang, `Hiệu chú ${activeFootnote.label}`, `Footnote ${activeFootnote.label}`, `校註 ${activeFootnote.label}`)}
              className={`md:hidden fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t-2 p-4 pb-6 shadow-2xl max-h-[70vh] overflow-y-auto no-print ${
                isDark
                  ? "bg-[#211B16] border-[#E0A94A] text-[#EAE0D0]"
                  : "bg-[#FFFDF9] border-[#8E1B22] text-[#23150B]"
              }`}
            >
              <div className="w-10 h-1 rounded-full bg-[#C69B63] mx-auto mb-3" />
              {body}
            </div>

            {/* Máy tính: khung nhỏ cạnh chữ */}
            <div
              data-footnote-popup="1"
              role="dialog"
              aria-label={tx(uiLang, `Hiệu chú ${activeFootnote.label}`, `Footnote ${activeFootnote.label}`, `校註 ${activeFootnote.label}`)}
              style={{ top: `${desktopTop}px`, left: `${desktopLeft}px`, width: `${popW}px` }}
              className={`hidden md:block fixed z-50 max-w-[92vw] rounded-xl border-2 p-3.5 shadow-2xl max-h-[60vh] overflow-y-auto no-print ${
                isDark
                  ? "bg-[#211B16] border-[#E0A94A] text-[#EAE0D0]"
                  : "bg-[#FFFDF9] border-[#8E1B22] text-[#23150B]"
              }`}
            >
              {body}
            </div>
          </>
        );
      })()}
    </div>
  );
}
