"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, BookOpen, ChevronLeft, ChevronRight, ExternalLink, PanelRightClose, PanelRightOpen, X } from "lucide-react";
import { hasCjk, iastToDevanagari, normalizeSearchText, simpToTrad } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import type { Doan, MucKinh } from "@/lib/daitang";
import type { DictionaryEntry } from "@/types/tueminh";

interface DaiTangReaderProps {
  kinh: MucKinh;
  quyen: number;
  doan: Doan[];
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

export function DaiTangReader({
  kinh,
  quyen,
  doan,
  initialQuery = "",
  dictionary,
}: DaiTangReaderProps) {
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [panelOpen, setPanelOpen] = useState(Boolean(initialQuery));
  const [panelTab, setPanelTab] = useState<"search" | "dict">(initialQuery ? "search" : "dict");
  const [dictTerm, setDictTerm] = useState(initialQuery);

  // Kết quả tìm trong toàn bộ bộ kinh này (本經) qua /api/cbeta-search
  const [wholeSutraHits, setWholeSutraHits] = useState<SutraHitItem[]>([]);
  const [wholeSutraTotal, setWholeSutraTotal] = useState(0);
  const [wholeSutraLoading, setWholeSutraLoading] = useState(false);

  const articleRef = useRef<HTMLElement | null>(null);

  // Từ khóa chữ Hán phồn thể dùng để tô sáng trực tiếp trên kinh văn
  const highlightTerm = useMemo(() => {
    const raw = searchInput.trim();
    if (!raw) return "";
    if (hasCjk(raw)) return simpToTrad(raw);
    const resolved = resolveMultilingualQuery(raw, dictionary);
    return resolved.cjkQuery || "";
  }, [searchInput, dictionary]);

  // Tính tất cả các dòng có khớp trong quyển hiện tại
  const inJuanMatches = useMemo(() => {
    if (!highlightTerm) return [];
    const list: { idx: number; lb: string; snippet: string }[] = [];
    let counter = 0;
    for (const d of doan) {
      for (const [dong, chu] of d.s) {
        let pos = 0;
        while (pos < chu.length) {
          const found = chu.indexOf(highlightTerm, pos);
          if (found < 0) break;
          const start = Math.max(0, found - 10);
          const end = Math.min(chu.length, found + highlightTerm.length + 14);
          list.push({
            idx: counter++,
            lb: dong,
            snippet: chu.slice(start, end),
          });
          pos = found + highlightTerm.length;
        }
      }
    }
    return list;
  }, [doan, highlightTerm]);

  // Cuộn tới kết quả khớp đang chọn
  const jumpToMatch = (idx: number) => {
    if (!inJuanMatches.length) return;
    const bounded = ((idx % inJuanMatches.length) + inJuanMatches.length) % inJuanMatches.length;
    setActiveMatchIdx(bounded);
    const el = articleRef.current?.querySelector(`mark[data-match-idx="${bounded}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // Khi mở trang từ kết quả tìm kiếm có #lb hoặc ?q=, tự cuộn nhẹ tới vị trí khớp đầu tiên nếu không có hash
  useEffect(() => {
    if (!initialQuery) return;
    setActiveMatchIdx(0);
    if (typeof window !== "undefined" && !window.location.hash && inJuanMatches.length > 0) {
      const el = articleRef.current?.querySelector(`mark[data-match-idx="0"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [initialQuery, inJuanMatches.length]);

  // Hàm tìm trong toàn bộ bộ kinh này (本經) qua API CBETA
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

  // Tự động tra toàn bộ kinh khi mở từ kết quả tìm kiếm có ?q=
  useEffect(() => {
    if (initialQuery) {
      searchWholeSutra(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, kinh.id]);

  // Bôi đen chữ trên kinh văn -> tự động đưa vào khung tra Từ điển 5 ngữ
  const handleTextSelection = () => {
    if (typeof window === "undefined") return;
    const sel = window.getSelection()?.toString().trim() || "";
    if (sel.length >= 1 && sel.length <= 24) {
      setDictTerm(sel);
      setPanelOpen(true);
      setPanelTab("dict");
    }
  };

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

  // Render chữ với <mark> tô sáng và gán chỉ số tuần tự
  const renderHighlighted = (chu: string, counterRef: { current: number }) => {
    if (!highlightTerm || !chu.includes(highlightTerm)) return chu;
    const parts = chu.split(new RegExp(`(${escapeRegExp(highlightTerm)})`, "g"));
    return parts.map((part, idx) => {
      if (part !== highlightTerm) return <React.Fragment key={idx}>{part}</React.Fragment>;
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

  const matchCounter = { current: 0 };

  return (
    <div className="space-y-3">
      {/* Thanh công cụ Tìm trong kinh này (本經) & Nút mở khung Từ điển */}
      <div className="p-3 rounded-xl border border-[#5F3D23] bg-[#2A170D] flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            searchWholeSutra();
          }}
          className="flex flex-wrap items-center gap-2 flex-1 min-w-60"
        >
          <div className="relative flex-1 min-w-48">
            <input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setActiveMatchIdx(0);
              }}
              placeholder="Tìm trong kinh này (Hán Phồn/Giản, Việt, Pāli, Phạn, Anh)..."
              className="w-full px-3 py-1.5 rounded-lg border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC] text-xs"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setWholeSutraHits([]);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#CFB48E] hover:text-white cursor-pointer"
                aria-label="Xóa từ tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" /> Tìm trong kinh này (本經)
          </button>
        </form>

        {/* Điều hướng vị trí khớp ngay trong quyển đang đọc */}
        {highlightTerm && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#432817] border border-[#8E5B2D] text-[#FFE7A8]">
            <span className="font-mono text-[11px]">
              Quyển {quyen}: {inJuanMatches.length ? `${activeMatchIdx + 1}/${inJuanMatches.length}` : "0 khớp"}
            </span>
            {inJuanMatches.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => jumpToMatch(activeMatchIdx - 1)}
                  className="p-0.5 rounded hover:bg-[#8E1B22] cursor-pointer"
                  title="Vị trí trước"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpToMatch(activeMatchIdx + 1)}
                  className="p-0.5 rounded hover:bg-[#8E1B22] cursor-pointer"
                  title="Vị trí sau"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            panelOpen
              ? "bg-[#432817] border-[#F5C663] text-[#FFE7A8]"
              : "bg-[#1F120A] border-[#5F3D23] text-[#F2BE5C] hover:border-[#E0A94A]"
          }`}
        >
          {panelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          <span>Tra từ điển &amp; Tham khảo</span>
        </button>
      </div>

      <p className="text-[11px] text-[#CFB48E]">
        Mẹo: Bôi đen bất kỳ từ chữ Hán nào trong kinh văn bên dưới để tra nhanh <strong>Đại Từ Điển 5 ngữ Tuệ Minh</strong> và các từ điển Phật học (Đinh Phúc Bảo, DDB).
      </p>

      {/* Bố cục Đọc kinh + Khung Tra cứu bên phải (參考資料查詢) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <article
          ref={articleRef}
          onMouseUp={handleTextSelection}
          className={`${panelOpen ? "lg:col-span-8" : "lg:col-span-12"} han-text text-lg leading-loose space-y-3 p-4 rounded-xl border border-[#5F3D23]/70 bg-[#1F120A]/60`}
        >
          {doan.map((d, x) => (
            <p
              key={x}
              className={
                d.k === "h" || d.k === "j"
                  ? "font-bold text-[#F2BE5C]"
                  : d.k === "b"
                    ? "text-right text-[#CFB48E]"
                    : d.k === "v"
                      ? "pl-8"
                      : ""
              }
            >
              <span className="line-anchor mr-2 select-none">{d.s[0][0]}</span>
              {d.s.map(([dong, chu], y) => (
                <span key={y} id={dong} title={`${kinh.id}, tr. ${dong}`} className="target:bg-[#8E1B22]/70 target:px-0.5 rounded">
                  {renderHighlighted(chu, matchCounter)}
                </span>
              ))}
            </p>
          ))}
        </article>

        {/* Khung bên phải: Tra từ điển 5 ngữ & Kết quả tìm trong kinh này */}
        {panelOpen && (
          <aside className="lg:col-span-4 lg:sticky lg:top-4 rounded-xl border border-[#8E5B2D] bg-[#2A170D] p-3.5 space-y-3 text-xs max-h-[82vh] overflow-y-auto">
            <div className="flex gap-1.5 pb-2 border-b border-[#5F3D23]">
              <button
                type="button"
                onClick={() => setPanelTab("dict")}
                className={`flex-1 py-1.5 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "dict" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Từ điển 5 ngữ
              </button>
              <button
                type="button"
                onClick={() => setPanelTab("search")}
                className={`flex-1 py-1.5 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  panelTab === "search" ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E]"
                }`}
              >
                <Search className="w-3.5 h-3.5" /> Trong kinh ({inJuanMatches.length})
              </button>
            </div>

            {panelTab === "dict" && (
              <div className="space-y-3">
                <div className="flex gap-1.5">
                  <input
                    value={dictTerm}
                    onChange={(e) => setDictTerm(e.target.value)}
                    placeholder="Bôi đen chữ trong kinh hoặc gõ từ cần tra..."
                    className="flex-1 px-2.5 py-1.5 rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
                  />
                  {dictTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput(dictTerm);
                        searchWholeSutra(dictTerm);
                      }}
                      className="px-2.5 py-1.5 rounded bg-[#432817] hover:bg-[#8E1B22] text-[#FFE7A8] font-bold cursor-pointer shrink-0"
                      title="Tìm từ này trong bộ kinh hiện tại"
                    >
                      Tìm bản kinh
                    </button>
                  )}
                </div>

                {/* Ánh xạ nhanh nếu có */}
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

                {/* Kết quả từ Đại Từ Điển 5 ngữ Tuệ Minh */}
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
                  <p className="text-[#CFB48E]">Chưa có mục từ “{dictTerm.trim()}” trong Đại Từ Điển Tuệ Minh — dùng liên kết từ điển học thuật bên dưới:</p>
                ) : (
                  <p className="text-[#CFB48E]">Bôi đen một cụm chữ Hán trong kinh văn để tra cứu ngay tại đây.</p>
                )}

                {/* Liên kết tham khảo từ điển học thuật chuẩn CBETA */}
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
                {/* Vị trí khớp trong quyển hiện tại */}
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

                {/* Kết quả trong toàn bộ bộ kinh này (本經) qua CBETA */}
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
                    <p className="text-[#CFB48E]">Nhập từ khóa rồi bấm “Tìm trong kinh này (本經)” để tra xuyên suốt tất cả các quyển.</p>
                  )}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
