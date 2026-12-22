"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  PanelRightClose,
  PanelRightOpen,
  ArrowLeftRight,
  Star,
  X,
  Volume2,
  Square,
  Printer,
} from "lucide-react";
import { iastToDevanagari, normalizeSearchText } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import {
  addOrUpdateBookmark,
  DEFAULT_READER_PREFS,
  deleteBookmark,
  formatPaliCitation,
  loadBookmarks,
  loadReaderPrefs,
  recordRecentRead,
  saveReaderPrefs,
  type BookmarkItem,
  type ReaderPrefs,
} from "@/lib/reader-prefs";
import type { ParallelItem } from "@/app/api/parallels/route";
import type { DictionaryEntry } from "@/types/tueminh";
import { ReaderToolbar } from "./ReaderToolbar";
import { SelectionCiteBar } from "./SelectionCiteBar";
import { ParallelsPanel } from "./ParallelsPanel";
import { BookmarksPanel } from "./BookmarksPanel";

export interface PaliSegment {
  id: string;
  pali: string;
  en: string;
  ref?: string;
}

interface PaliReaderProps {
  uid: string;
  acronym: string;
  originalTitle: string;
  translatedTitle: string;
  author: string;
  blurb: string;
  segments: PaliSegment[];
  initialQuery?: string;
  dictionary: DictionaryEntry[];
}

const LINE_HEIGHT_VAL: Record<ReaderPrefs["lineHeight"], number> = {
  compact: 1.55,
  normal: 1.85,
  relaxed: 2.2,
};

/** Tô sáng mọi đoạn khớp không phân biệt dấu Pāli/IAST (ví dụ satipatthana khớp satipaṭṭhāna). */
function highlightNormalized(
  text: string,
  normQuery: string,
  counterRef: { current: number },
  activeIdx: number
): React.ReactNode {
  if (!normQuery || !text) return text;
  const normText = normalizeSearchText(text);
  if (!normText.includes(normQuery)) return text;

  const chars = Array.from(text);
  const normChars = chars.map((c) => normalizeSearchText(c));
  const flatNorm: string[] = [];
  const origIndexOfNorm: number[] = [];
  for (let i = 0; i < normChars.length; i++) {
    for (const nc of normChars[i]) {
      flatNorm.push(nc);
      origIndexOfNorm.push(i);
    }
  }
  const flatStr = flatNorm.join("");
  const spans: [number, number][] = [];
  let pos = 0;
  while (pos < flatStr.length) {
    const idx = flatStr.indexOf(normQuery, pos);
    if (idx < 0) break;
    const startOrig = origIndexOfNorm[idx];
    const endNormIdx = Math.min(flatStr.length - 1, idx + normQuery.length - 1);
    const endOrig = origIndexOfNorm[endNormIdx] + 1;
    spans.push([startOrig, endOrig]);
    pos = idx + normQuery.length;
  }
  if (!spans.length) return text;

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  spans.forEach(([s, e], k) => {
    if (s > cursor) nodes.push(<React.Fragment key={`t-${k}`}>{chars.slice(cursor, s).join("")}</React.Fragment>);
    const mid = counterRef.current++;
    const isCurrent = mid === activeIdx;
    nodes.push(
      <mark
        key={`m-${k}`}
        data-match-idx={mid}
        className={`px-0.5 rounded ${
          isCurrent
            ? "bg-[#F5C663] text-[#2A170D] font-bold ring-2 ring-[#8E1B22]"
            : "bg-[#8E1B22] text-[#FFE7A8]"
        }`}
      >
        {chars.slice(s, e).join("")}
      </mark>
    );
    cursor = e;
  });
  if (cursor < chars.length) {
    nodes.push(<React.Fragment key="tail">{chars.slice(cursor).join("")}</React.Fragment>);
  }
  return nodes;
}

export function PaliReader({
  uid,
  acronym,
  originalTitle,
  translatedTitle,
  author,
  blurb,
  segments,
  initialQuery = "",
  dictionary,
}: PaliReaderProps) {
  const [viewMode, setViewMode] = useState<"bilingual" | "pali" | "en">("bilingual");
  const [showDeva, setShowDeva] = useState(false);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [panelOpen, setPanelOpen] = useState(Boolean(initialQuery));
  const [panelTab, setPanelTab] = useState<"dict" | "parallels" | "bookmarks">("dict");
  const [dictTerm, setDictTerm] = useState(initialQuery);
  const [audioLang, setAudioLang] = useState<"en" | "pali">("en");
  const [audioRate, setAudioRate] = useState(0.95);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const stopRef = useRef(false);

  const stopReading = () => {
    stopRef.current = true;
    setSpeakingIdx(null);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const startReading = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    stopReading();
    stopRef.current = false;
    const speakAt = (idx: number) => {
      if (stopRef.current || idx >= segments.length) {
        setSpeakingIdx(null);
        return;
      }
      const seg = segments[idx];
      const txt = audioLang === "en" ? seg.en : iastToDevanagari(seg.pali);
      if (!txt?.trim()) {
        speakAt(idx + 1);
        return;
      }
      setSpeakingIdx(idx);
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = audioLang === "en" ? "en-US" : "hi-IN";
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

  // Tùy biến đọc kinh (閱讀設定)
  const [prefs, setPrefs] = useState<ReaderPrefs>(DEFAULT_READER_PREFS);
  // Bôi đen Chép kèm trích dẫn (引用複製)
  const [selectionState, setSelectionState] = useState<{
    text: string;
    segNum: string;
    citation: string;
  } | null>(null);
  // Đánh dấu & Ghi chú cá nhân
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  // Đối chiếu Kinh tương đương Bắc truyền ↔ Nam truyền
  const [parallels, setParallels] = useState<ParallelItem[]>([]);
  const [parallelsLoading, setParallelsLoading] = useState(false);

  const articleRef = useRef<HTMLElement | null>(null);
  const normQuery = useMemo(() => normalizeSearchText(searchInput.trim()), [searchInput]);

  useEffect(() => {
    setPrefs(loadReaderPrefs());
    setBookmarks(loadBookmarks());
    recordRecentRead({
      key: `pali:${uid}`,
      kind: "pali",
      id: uid,
      title: `${acronym || uid.toUpperCase()} · ${translatedTitle || originalTitle || uid}`,
      subtitle: originalTitle || "Kinh Pāli – English",
      href: `/kinh-pali/${encodeURIComponent(uid)}`,
    });
  }, [uid, acronym, originalTitle, translatedTitle]);

  useEffect(() => {
    let active = true;
    setParallelsLoading(true);
    fetch(`/api/parallels?uid=${encodeURIComponent(uid)}`)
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
  }, [uid]);

  const handlePrefsChange = (next: ReaderPrefs) => {
    setPrefs(next);
    saveReaderPrefs(next);
  };

  // Đếm tổng số đoạn có khớp trong bài kinh
  const matchCount = useMemo(() => {
    if (!normQuery || normQuery.length < 2) return 0;
    let count = 0;
    for (const seg of segments) {
      const check = (txt: string) => {
        const nt = normalizeSearchText(txt);
        let p = 0;
        while (p < nt.length) {
          const i = nt.indexOf(normQuery, p);
          if (i < 0) break;
          count++;
          p = i + normQuery.length;
        }
      };
      if (viewMode === "bilingual" || viewMode === "pali") check(seg.pali);
      if (viewMode === "bilingual" || viewMode === "en") check(seg.en);
    }
    return count;
  }, [segments, normQuery, viewMode]);

  const jumpToMatch = (idx: number) => {
    if (!matchCount) return;
    const bounded = ((idx % matchCount) + matchCount) % matchCount;
    setActiveMatchIdx(bounded);
    const el = articleRef.current?.querySelector(`mark[data-match-idx="${bounded}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  useEffect(() => {
    if (!initialQuery || !matchCount) return;
    setActiveMatchIdx(0);
    const el = articleRef.current?.querySelector(`mark[data-match-idx="0"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [initialQuery, matchCount]);

  const handleSelection = () => {
    if (typeof window === "undefined") return;
    const selection = window.getSelection();
    const sel = selection?.toString().trim() || "";
    if (!sel) return;

    let segNum = "";
    if (selection && selection.rangeCount > 0) {
      const startNode = selection.getRangeAt(0).startContainer;
      const el = startNode.nodeType === 1 ? (startNode as Element) : startNode.parentElement;
      const segEl = el?.closest("[data-seg]");
      if (segEl) {
        segNum = segEl.getAttribute("data-seg") || "";
      }
    }

    const citation = formatPaliCitation({
      text: sel,
      acronym: acronym || uid.toUpperCase(),
      title: originalTitle || translatedTitle,
      segNum,
      author: author || undefined,
    });
    setSelectionState({ text: sel, segNum, citation });

    if (sel.length >= 2 && sel.length <= 36 && panelOpen && panelTab === "dict") {
      setDictTerm(sel);
    }
  };

  const handleCopyCitation = (textToCopy: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    }
  };

  const handleSaveBookmark = (quote: string, segNum: string, citation: string, note: string) => {
    const next = addOrUpdateBookmark({
      kind: "pali",
      sutraId: uid,
      sutraTitle: `${acronym || uid.toUpperCase()} · ${originalTitle || translatedTitle}`,
      anchor: segNum || "0",
      quote: quote.slice(0, 300),
      citation,
      note,
      href: `/kinh-pali/${encodeURIComponent(uid)}${segNum ? `#${segNum}` : ""}`,
    });
    setBookmarks(next);
  };

  const bookmarkedAnchors = useMemo(
    () => new Set(bookmarks.filter((b) => b.sutraId === uid).map((b) => b.anchor)),
    [bookmarks, uid]
  );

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
  const counterRef = { current: 0 };

  const themeClass =
    prefs.theme === "white"
      ? "reader-surface-white"
      : prefs.theme === "dark"
        ? "reader-surface-dark"
        : "reader-surface-cream";

  return (
    <div className="space-y-2.5 sm:space-y-3">
      {/* Thông tin kinh (gọn trên điện thoại để thấy ngay dòng kinh đầu tiên) */}
      <div className="p-2.5 sm:p-3.5 rounded-xl border border-[#5F3D23] bg-[#2A170D] space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-1.5">
          <div>
            <span className="font-mono font-bold text-[#F2BE5C] text-sm">{acronym || uid.toUpperCase()}</span>{" "}
            <strong className="text-sm sm:text-base text-[#FFE7A8]">{translatedTitle || originalTitle}</strong>
            {originalTitle && translatedTitle && originalTitle !== translatedTitle && (
              <span className="text-[#CFB48E]"> · {originalTitle}</span>
            )}
          </div>
          <span className="text-[11px] text-[#CFB48E]">
            {author ? `Dịch giả: ${author} · ` : ""}Pāli gốc: Mahāsaṅgīti (CC0)
          </span>
        </div>
        {blurb && <p className={`text-[#CFB48E] text-xs italic ${mobileToolsOpen ? "block" : "hidden lg:block"}`}>{blurb}</p>}
      </div>

      {/* Thanh rút gọn cho điện thoại (D3) */}
      <div className="lg:hidden flex items-center gap-1.5 no-print">
        <button
          type="button"
          onClick={() => setMobileToolsOpen((v) => !v)}
          className={`flex-1 px-3 min-h-[44px] rounded-lg border font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer text-xs ${
            mobileToolsOpen ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-[#2A170D] border-[#5F3D23] text-[#F2BE5C]"
          }`}
        >
          <span>{mobileToolsOpen ? "Thu gọn cài đặt đọc" : "Cài đặt, Ngôn ngữ & Nghe đọc"}</span>
        </button>
        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          className={`px-3 min-h-[44px] rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer text-xs ${
            panelOpen ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-[#2A170D] border-[#5F3D23] text-[#F2BE5C]"
          }`}
        >
          {panelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          <span>Tham khảo</span>
        </button>
      </div>

      <div className={`${mobileToolsOpen ? "space-y-2.5" : "hidden lg:block lg:space-y-3"} no-print`}>
      {/* Thanh công cụ chế độ đọc + Tìm trong bài kinh + Đối chiếu + Mở từ điển */}
      <div className="p-3 rounded-xl border border-[#5F3D23] bg-[#2A170D] flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["bilingual", "Song ngữ Pāli và Anh"],
              ["pali", "Chỉ Pāli gốc"],
              ["en", "Chỉ tiếng Anh"],
            ] as [typeof viewMode, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`px-3 min-h-[44px] sm:min-h-[36px] rounded-lg font-bold cursor-pointer ${
                viewMode === m ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] border border-[#5F3D23] text-[#F3E6CC]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {(viewMode === "bilingual" || viewMode === "pali") && (
          <label className="flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] text-[#F2BE5C] font-semibold cursor-pointer px-1">
            <input type="checkbox" checked={showDeva} onChange={(e) => setShowDeva(e.target.checked)} className="accent-[#8E1B22]" />
            <span>Kèm Devanāgarī</span>
          </label>
        )}

        <div className="relative flex-1 min-w-0 sm:min-w-44">
          <Search className="w-3.5 h-3.5 text-[#CFB48E] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setActiveMatchIdx(0);
            }}
            placeholder="Tìm trong bài kinh..."
            className="w-full pl-8 pr-7 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC] text-sm sm:text-xs"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#CFB48E] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {normQuery.length >= 2 && (
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#432817] border border-[#8E5B2D] text-[#FFE7A8]">
            <span className="font-mono text-[11px]">
              {matchCount ? `${activeMatchIdx + 1}/${matchCount}` : "0 khớp"}
            </span>
            {matchCount > 0 && (
              <>
                <button type="button" onClick={() => jumpToMatch(activeMatchIdx - 1)} className="p-0.5 hover:bg-[#8E1B22] rounded cursor-pointer">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => jumpToMatch(activeMatchIdx + 1)} className="p-0.5 hover:bg-[#8E1B22] rounded cursor-pointer">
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
            title="Xem danh sách kinh tương đương Hán và Pāli"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Đối chiếu Hán và Pāli ({parallels.length})</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          className={`px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${
            panelOpen ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-[#1F120A] border-[#5F3D23] text-[#F2BE5C]"
          }`}
        >
          {panelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          <span>Tham khảo &amp; Ghi chú</span>
        </button>
      </div>

      {/* Thanh Tùy biến đọc kinh (閱讀設定) */}
      <div className="no-print">
        <ReaderToolbar prefs={prefs} onChange={handlePrefsChange} lineNumberLabel="Mã đoạn" />
      </div>

      {/* Thanh Nghe đọc kinh (Audio) & In / Lưu PDF */}
      <div className="p-2.5 rounded-xl border border-[#5F3D23] bg-[#2A170D] flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          {speakingIdx === null ? (
            <button
              type="button"
              onClick={startReading}
              className="px-3 min-h-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> Nghe đọc kinh
            </button>
          ) : (
            <button
              type="button"
              onClick={stopReading}
              className="px-3 min-h-[44px] rounded-lg bg-[#8E1B22] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Square className="w-3 h-3" /> Dừng ({speakingIdx + 1}/{segments.length})
            </button>
          )}
          <select
            value={audioLang}
            onChange={(e) => setAudioLang(e.target.value as "en" | "pali")}
            className="px-2 min-h-[44px] rounded border border-[#5F3D23] text-xs"
            aria-label="Giọng đọc"
          >
            <option value="en">Tiếng Anh (English)</option>
            <option value="pali">Tiếng Pāli (Devanāgarī)</option>
          </select>
          <select
            value={audioRate}
            onChange={(e) => setAudioRate(Number(e.target.value))}
            className="px-2 min-h-[44px] rounded border border-[#5F3D23] text-xs font-mono"
            aria-label="Tốc độ đọc"
          >
            <option value={0.8}>0.8x</option>
            <option value={0.95}>1.0x</option>
            <option value={1.15}>1.2x</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-3 min-h-[44px] rounded-lg bg-[#1F120A] hover:bg-[#432817] border border-[#5F3D23] text-[#F2BE5C] font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" /> In / Lưu PDF
        </button>
      </div>
      </div>

      {/* Thanh nổi Chép kèm trích dẫn khi bôi đen */}
      {selectionState && (
        <SelectionCiteBar
          selectedText={selectionState.text}
          citation={selectionState.citation}
          anchorLabel={`${acronym || uid.toUpperCase()}${selectionState.segNum ? ` · seg. ${selectionState.segNum}` : ""}`}
          onCopyCitation={() => handleCopyCitation(selectionState.citation)}
          onSaveBookmark={(note) =>
            handleSaveBookmark(selectionState.text, selectionState.segNum, selectionState.citation, note)
          }
          onLookupDict={() => {
            setDictTerm(selectionState.text);
            setPanelOpen(true);
            setPanelTab("dict");
          }}
          onClose={() => setSelectionState(null)}
        />
      )}

      <p className="text-[11px] text-[#CFB48E] no-print">
        Mẹo: Bôi đen bất kỳ đoạn <strong>Pāli</strong> hoặc <strong>English</strong> nào để <strong>Chép kèm trích dẫn chuẩn học thuật</strong>, lưu <strong>Đánh dấu &amp; Ghi chú (⭐)</strong> hoặc tra <strong>Đại Từ Điển 5 ngữ</strong>.
      </p>

      {/* Nội dung bài kinh + Khung Từ điển / Đối chiếu Hán-Pāli / Ghi chú bên phải */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <article
          ref={articleRef}
          onMouseUp={handleSelection}
          style={{ fontSize: `${prefs.fontSize}px`, lineHeight: LINE_HEIGHT_VAL[prefs.lineHeight] }}
          className={`${panelOpen ? "lg:col-span-8" : "lg:col-span-12"} ${themeClass} p-3 sm:p-4 rounded-xl border space-y-2.5 transition-colors`}
        >
          {segments.map((seg, segIdx) => {
            const segNum = seg.id.includes(":") ? seg.id.split(":")[1] : seg.id;
            const isHeading = segNum.startsWith("0.");
            const isBookmarked = bookmarkedAnchors.has(segNum);
            return (
              <div
                key={seg.id}
                id={segNum}
                data-seg={segNum}
                className={`group relative p-3 rounded-xl border reader-card ${
                  speakingIdx === segIdx
                    ? "para-highlight"
                    : isHeading
                      ? "reader-card-head text-center"
                      : ""
                } target:border-[#8E1B22] target:ring-2 target:ring-[#8E1B22]/40`}
              >
                <div className="flex items-start gap-2.5 pr-6">
                  {prefs.showLineNumbers && (
                    <span className="line-anchor shrink-0 pt-1 select-none">{segNum}</span>
                  )}
                  <div className={`flex-1 ${viewMode === "bilingual" && !isHeading ? "grid grid-cols-1 md:grid-cols-2 gap-3" : "space-y-1"}`}>
                    {(viewMode === "bilingual" || viewMode === "pali") && seg.pali && (
                      <div className={isHeading ? "font-bold reader-heading" : "reader-pali pali-text"}>
                        {highlightNormalized(seg.pali, normQuery.length >= 2 ? normQuery : "", counterRef, activeMatchIdx)}
                        {showDeva && (
                          <div className="text-xs reader-muted mt-1">{iastToDevanagari(seg.pali)}</div>
                        )}
                      </div>
                    )}
                    {(viewMode === "bilingual" || viewMode === "en") && seg.en && (
                      <div className={isHeading ? "font-bold reader-en" : "reader-en"}>
                        {highlightNormalized(seg.en, normQuery.length >= 2 ? normQuery : "", counterRef, activeMatchIdx)}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const snippet = [seg.pali, seg.en].filter(Boolean).join(" / ").slice(0, 220);
                    const cit = formatPaliCitation({
                      text: snippet,
                      acronym: acronym || uid.toUpperCase(),
                      title: originalTitle || translatedTitle,
                      segNum,
                      author: author || undefined,
                    });
                    setSelectionState({ text: snippet, segNum, citation: cit });
                  }}
                  className={`absolute right-2 top-2.5 p-1 rounded transition cursor-pointer ${
                    isBookmarked
                      ? "text-[#D97706] opacity-100"
                      : "opacity-0 group-hover:opacity-70 hover:!opacity-100 text-[#B45309]"
                  }`}
                  title="Chép trích dẫn / Đánh dấu đoạn này"
                  aria-label="Đánh dấu đoạn kinh"
                >
                  <Star className={`w-3.5 h-3.5 ${isBookmarked ? "fill-[#D97706]" : ""}`} />
                </button>
              </div>
            );
          })}
        </article>

        {panelOpen && (
          <aside className="lg:col-span-4 lg:sticky lg:top-4 rounded-xl border border-[#8E5B2D] bg-[#2A170D] p-3.5 space-y-3 text-xs max-h-[82vh] overflow-y-auto">
            <div className="grid grid-cols-3 gap-1 pb-2 border-b border-[#5F3D23]">
              <button
                type="button"
                onClick={() => setPanelTab("dict")}
                className={`py-1.5 px-1.5 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "dict" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Từ điển
              </button>
              <button
                type="button"
                onClick={() => setPanelTab("parallels")}
                className={`py-1.5 px-1.5 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "parallels" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Đối chiếu ({parallels.length})
              </button>
              <button
                type="button"
                onClick={() => setPanelTab("bookmarks")}
                className={`py-1.5 px-1.5 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "bookmarks" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <Star className="w-3.5 h-3.5" /> Ghi chú ({bookmarks.filter((b) => b.sutraId === uid).length})
              </button>
            </div>

            {panelTab === "dict" && (
              <div className="space-y-3">
                <input
                  value={dictTerm}
                  onChange={(e) => setDictTerm(e.target.value)}
                  placeholder="Bôi đen từ Pāli / English hoặc gõ từ cần tra..."
                  className="w-full px-2.5 py-1.5 rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
                />

                {dictTerm.trim() && (dictResolved.equivalents.han.length > 0 || dictResolved.equivalents.pali.length > 0) && (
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
                ) : (
                  <p className="text-[#CFB48E]">
                    {dictTerm.trim()
                      ? `Chưa có mục từ “${dictTerm.trim()}” trong Đại Từ Điển Tuệ Minh.`
                      : "Bôi đen một từ Pāli hoặc English trong bài kinh rồi bấm “Tra từ điển” để tra cứu đối chiếu 5 ngữ ngay tại đây."}
                  </p>
                )}

                {dictResolved.cjkQuery && (
                  <a
                    href={`/tra-cuu-cbeta?q=${encodeURIComponent(dictResolved.cjkQuery)}`}
                    className="block px-2.5 py-2 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold text-center"
                  >
                    Đối chiếu “{dictResolved.cjkQuery}” trên Toàn tạng CBETA ▸
                  </a>
                )}
              </div>
            )}

            {panelTab === "parallels" && (
              <ParallelsPanel
                loading={parallelsLoading}
                parallels={parallels}
                sourceLabel={`${acronym || uid.toUpperCase()} (${originalTitle || translatedTitle})`}
              />
            )}

            {panelTab === "bookmarks" && (
              <BookmarksPanel
                bookmarks={bookmarks}
                currentSutraId={uid}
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
    </div>
  );
}
