"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, BookOpen, ChevronLeft, ChevronRight, PanelRightClose, PanelRightOpen, X } from "lucide-react";
import { iastToDevanagari, normalizeSearchText } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import type { DictionaryEntry } from "@/types/tueminh";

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

  // Ánh xạ vị trí ký tự đã bỏ dấu về chuỗi gốc (từng ký tự 1-1 cho Latin/IAST)
  const chars = Array.from(text);
  const normChars = chars.map((c) => normalizeSearchText(c));
  // Ghép vị trí bắt đầu của từng ký tự gốc trong chuỗi chuẩn hoá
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
  const [dictTerm, setDictTerm] = useState(initialQuery);

  const articleRef = useRef<HTMLElement | null>(null);
  const normQuery = useMemo(() => normalizeSearchText(searchInput.trim()), [searchInput]);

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
    const sel = window.getSelection()?.toString().trim() || "";
    if (sel.length >= 2 && sel.length <= 40) {
      setDictTerm(sel);
      setPanelOpen(true);
    }
  };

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

  return (
    <div className="space-y-3">
      {/* Thông tin kinh */}
      <div className="p-3.5 rounded-xl border border-[#5F3D23] bg-[#2A170D] space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="font-mono font-bold text-[#F2BE5C] text-sm">{acronym || uid.toUpperCase()}</span>{" "}
            <strong className="text-base text-[#FFE7A8]">{translatedTitle || originalTitle}</strong>
            {originalTitle && translatedTitle && originalTitle !== translatedTitle && (
              <span className="text-[#CFB48E]"> · {originalTitle}</span>
            )}
          </div>
          <span className="text-[11px] text-[#CFB48E]">
            {author ? `Dịch giả: ${author} · ` : ""}Pāli gốc: Mahāsaṅgīti (CC0)
          </span>
        </div>
        {blurb && <p className="text-[#CFB48E] text-xs italic">{blurb}</p>}
      </div>

      {/* Thanh công cụ chế độ đọc + Tìm trong bài kinh + Mở từ điển */}
      <div className="p-3 rounded-xl border border-[#5F3D23] bg-[#2A170D] flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["bilingual", "Song ngữ Pāli – Anh"],
              ["pali", "Chỉ Pāli gốc"],
              ["en", "Chỉ tiếng Anh"],
            ] as [typeof viewMode, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`px-2.5 py-1.5 rounded-lg font-bold cursor-pointer ${
                viewMode === m ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] border border-[#5F3D23] text-[#F3E6CC]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {(viewMode === "bilingual" || viewMode === "pali") && (
          <label className="flex items-center gap-1 text-[#F2BE5C] font-semibold cursor-pointer px-1">
            <input type="checkbox" checked={showDeva} onChange={(e) => setShowDeva(e.target.checked)} className="accent-[#8E1B22]" />
            <span>Kèm Devanāgarī</span>
          </label>
        )}

        <div className="relative flex-1 min-w-44">
          <Search className="w-3.5 h-3.5 text-[#CFB48E] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setActiveMatchIdx(0);
            }}
            placeholder="Tìm trong bài kinh này (Pāli hoặc English)..."
            className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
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

        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${
            panelOpen ? "bg-[#432817] border-[#F5C663] text-[#FFE7A8]" : "bg-[#1F120A] border-[#5F3D23] text-[#F2BE5C]"
          }`}
        >
          {panelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          <span>Từ điển 5 ngữ</span>
        </button>
      </div>

      <p className="text-[11px] text-[#CFB48E]">
        Mẹo: Bôi đen bất kỳ từ <strong>Pāli</strong> hoặc <strong>English</strong> nào trong kinh để tra ngay <strong>Đại Từ Điển 5 ngữ Tuệ Minh</strong> bên phải mà không cần rời khỏi trang quanglam.net.
      </p>

      {/* Nội dung bài kinh + Khung Từ điển 5 ngữ bên phải */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <article
          ref={articleRef}
          onMouseUp={handleSelection}
          className={`${panelOpen ? "lg:col-span-8" : "lg:col-span-12"} space-y-2.5`}
        >
          {segments.map((seg) => {
            const segNum = seg.id.includes(":") ? seg.id.split(":")[1] : seg.id;
            const isHeading = segNum.startsWith("0.");
            return (
              <div
                key={seg.id}
                id={segNum}
                className={`p-3 rounded-xl border border-[#5F3D23]/70 ${
                  isHeading ? "bg-[#432817]/70 text-center" : "bg-[#1F120A]/70"
                } target:border-[#F5C663] target:bg-[#432817]`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-[10px] text-[#F2BE5C] shrink-0 pt-1 select-none">{segNum}</span>
                  <div className={`flex-1 ${viewMode === "bilingual" && !isHeading ? "grid grid-cols-1 md:grid-cols-2 gap-3" : "space-y-1"}`}>
                    {(viewMode === "bilingual" || viewMode === "pali") && seg.pali && (
                      <div className={isHeading ? "font-bold text-[#F2BE5C] text-base" : "text-[#FFE7A8] text-sm leading-relaxed"}>
                        {highlightNormalized(seg.pali, normQuery.length >= 2 ? normQuery : "", counterRef, activeMatchIdx)}
                        {showDeva && (
                          <div className="text-xs text-[#CFB48E] mt-1">{iastToDevanagari(seg.pali)}</div>
                        )}
                      </div>
                    )}
                    {(viewMode === "bilingual" || viewMode === "en") && seg.en && (
                      <div className={isHeading ? "font-bold text-[#F3E6CC] text-base" : "text-[#F3E6CC] text-sm leading-relaxed"}>
                        {highlightNormalized(seg.en, normQuery.length >= 2 ? normQuery : "", counterRef, activeMatchIdx)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </article>

        {panelOpen && (
          <aside className="lg:col-span-4 lg:sticky lg:top-4 rounded-xl border border-[#8E5B2D] bg-[#2A170D] p-3.5 space-y-3 text-xs max-h-[82vh] overflow-y-auto">
            <div className="font-bold text-[#F2BE5C] flex items-center gap-1.5 pb-2 border-b border-[#5F3D23]">
              <BookOpen className="w-3.5 h-3.5" /> Tra cứu Đại Từ Điển 5 ngữ Tuệ Minh
            </div>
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
                  : "Bôi đen một từ Pāli hoặc English trong bài kinh để tra cứu đối chiếu 5 ngữ ngay tại đây."}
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
          </aside>
        )}
      </div>
    </div>
  );
}
