"use client";

import React, { useEffect, useRef, useState } from "react";
import { Headphones, Share2, Download, Quote, Bookmark, AlertCircle, Eye, Settings2, PanelLeft, PanelRight } from "lucide-react";
import { hasCjk, simpToTrad, stripDiacritics } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import { recordRecentRead } from "@/lib/reader-prefs";
import { formatDynastyLabel } from "@/lib/cbeta-labels";
import type { MemberAccount, ReadMode, SutraWork, TueMinhDatabase } from "@/types/tueminh";

interface ReaderViewProps {
  db: TueMinhDatabase;
  sutraId: string;
  user: MemberAccount | null;
  onSelectSutra: (sid: string, pid?: string) => void;
  onOpenStudio: (sid: string) => void;
  onOpenSocialFor: (sid: string, quote?: string) => void;
  onOpenGreatDict: (q: string) => void;
  onListenSutra: (sutra: SutraWork) => void;
  onDbUpdated: (db: TueMinhDatabase) => void;
  onOpenAuth: () => void;
  adminArea?: boolean;
  showToast: (msg: string) => void;
}

export function ReaderView({
  db,
  sutraId,
  user,
  onSelectSutra,
  adminArea = false,
  onOpenStudio,
  onOpenSocialFor,
  onOpenGreatDict,
  onListenSutra,
  onDbUpdated,
  onOpenAuth,
  showToast,
}: ReaderViewProps) {
  const sutra = db.sutras[sutraId] || Object.values(db.sutras)[0];
  const [simpleMode, setSimpleMode] = useState(false);
  const [readMode, setReadMode] = useState<ReadMode>("trilingual");
  const [transId, setTransId] = useState(sutra.translations[0]?.id || "");
  const [showToc, setShowToc] = useState(true);
  const [showRef, setShowRef] = useState(true);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [mobileRefOpen, setMobileRefOpen] = useState(false);
  const [tocTab, setTocTab] = useState<"index" | "juan">("index");
  const [refTab, setRefTab] = useState<"dict" | "compare" | "ngram" | "member">("dict");
  const [selectedParaId, setSelectedParaId] = useState<string>(sutra.paragraphs[0]?.id || "");
  const [refQuery, setRefQuery] = useState("Bát-nhã");
  const [inSutraFilter, setInSutraFilter] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const [eyeCare, setEyeCare] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [opts, setOpts] = useState({
    lineAnchors: true,
    collation: true,
    punctuation: true,
    gatha2Col: true,
    vnNotes: true,
  });
  const [popupInfo, setPopupInfo] = useState<{ title: string; body: string } | null>(null);
  const [reportAnchor, setReportAnchor] = useState<string | null>(null);
  const [reportDesc, setReportDesc] = useState("");
  const [ngramState, setNgramState] = useState<{
    loading: boolean;
    term: string;
    totalHits: number;
    dynasties: { name: string; hits: number }[];
    error?: string;
  }>({ loading: false, term: "", totalHits: 0, dynasties: [] });

  // B13: Ghi vào danh sách Vừa đọc khi mở kinh trong Đọc Kinh
  useEffect(() => {
    setSelectedParaId(sutra.paragraphs[0]?.id || "");
    recordRecentRead({
      key: `reader:${sutra.id}`,
      kind: "cbeta",
      id: sutra.id,
      title: sutra.titleVn,
      subtitle: `${sutra.id} · ${sutra.titleHan}`,
      juan: sutra.currentJuan || 1,
      href: `/?view=reader&kinh=${encodeURIComponent(sutra.id)}`,
    });
  }, [sutra]);

  // C1: Đóng hộp Hiển thị khi bấm ra ngoài và đóng mọi hộp khi nhấn Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowSettings(false);
        setPopupInfo(null);
        setReportAnchor(null);
        setMobileTocOpen(false);
        setMobileRefOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (showSettings && settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setShowSettings(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [showSettings]);

  useEffect(() => {
    if (refTab !== "ngram") return;
    const raw = refQuery.trim();
    if (!raw) {
      setNgramState({ loading: false, term: "", totalHits: 0, dynasties: [] });
      return;
    }
    const resolved = resolveMultilingualQuery(raw, db.dictionary);
    const cjk = resolved.cjkQuery || (hasCjk(raw) ? simpToTrad(raw) : "");
    if (!cjk) {
      setNgramState({ loading: false, term: raw, totalHits: 0, dynasties: [] });
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setNgramState((prev) => ({ ...prev, loading: true, term: cjk, error: undefined }));
      const sp = new URLSearchParams({ tab: "all", kieu: "thuong", q: cjk, rows: "1", withMeta: "1" });
      fetch(`/api/cbeta-search?${sp.toString()}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => {
          const dyn: { name: string; hits: number }[] = Array.isArray(d?.facets?.dynasty)
            ? d.facets.dynasty.map((x: { dynasty?: string; hits?: number }) => ({
                name: formatDynastyLabel(x.dynasty),
                hits: Number(x.hits || 0),
              }))
            : [];
          setNgramState({
            loading: false,
            term: cjk,
            totalHits: Number(d?.total_term_hits || d?.num_found || 0),
            dynasties: dyn,
            error: d?.error ? String(d.error) : undefined,
          });
        })
        .catch((e) => {
          if (e?.name !== "AbortError") {
            setNgramState({ loading: false, term: cjk, totalHits: 0, dynasties: [], error: "Chưa tải được thống kê CBETA." });
          }
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [refTab, refQuery, db.dictionary]);

  const activeTr = sutra.translations.find((t) => t.id === transId) || sutra.translations[0] || null;
  const selectedPara = sutra.paragraphs.find((p) => p.id === selectedParaId) || sutra.paragraphs[0];

  const toggleBookmark = async (paraId: string, anchor: string, hv: string) => {
    if (!user) {
      showToast("Đăng nhập Hội viên để lưu dấu trang kinh!");
      onOpenAuth();
      return;
    }
    const res = await fetch("/api/admin/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_bookmark",
        sutraId: sutra.id,
        paraId,
        anchor,
        label: `${sutra.id} · ${sutra.titleVn}`,
        note: hv.slice(0, 65) + "…",
      }),
    });
    const data = await res.json();
    if (data.db) {
      onDbUpdated(data.db);
      showToast("Đã cập nhật Dấu trang Hội viên!");
    }
  };

  const submitErrorReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportAnchor || !reportDesc.trim()) return;
    const res = await fetch("/api/admin/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "report_error",
        sutraId: sutra.id,
        anchor: reportAnchor,
        email: user?.email || "docgia@tueminh.vn",
        type: "Độc giả báo lỗi hiệu đính",
        desc: reportDesc.trim(),
      }),
    });
    const data = await res.json();
    if (data.db) {
      onDbUpdated(data.db);
      setReportAnchor(null);
      setReportDesc("");
      showToast("Đã gửi báo lỗi dòng kinh vào hàng đợi Quản trị Admin!");
    }
  };

  const copyCite = (anchor?: string) => {
    const rawAnchor = anchor || sutra.paragraphs[0]?.anchor || "";
    const cleanAnchor = rawAnchor.replace(/^0+(?=\d)/, "");
    const str = `《${sutra.titleHan}》(${sutra.titleVn}) Quyển ${sutra.currentJuan} (CBETA 2026.R3 / Tuệ Minh 2026.1, ${sutra.vol}, no. ${sutra.num}, p. ${cleanAnchor}).`;
    navigator.clipboard?.writeText(str).catch(() => {});
    setPopupInfo({ title: "Trích dẫn Học thuật chuẩn CBETA & Tuệ Minh", body: str });
    showToast("Đã sao chép Trích dẫn chuẩn!");
  };

  const exportTxt = () => {
    const content = sutra.paragraphs
      .map((p) => `[${p.anchor}]\nPāli: ${p.pali || ""}\nHán: ${p.han}\nHán–Việt: ${p.hv}\nViệt: ${activeTr?.paragraphs[p.id]?.text || ""}\n`)
      .join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sutra.id}_TueMinh.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Đã tải xuống ${sutra.id}_TueMinh.txt`);
  };

  const qn = stripDiacritics(inSutraFilter.trim());
  const visibleParas = sutra.paragraphs.filter((p) => {
    if (!qn) return true;
    const vn = activeTr?.paragraphs[p.id]?.text || "";
    return stripDiacritics(`${p.pali || ""} ${p.han} ${p.hv} ${vn}`).includes(qn);
  });

  const refQn = stripDiacritics(refQuery.trim());
  const dictHits = db.dictionary.filter(
    (d) => !refQn || stripDiacritics(`${d.han} ${d.hv} ${d.pali} ${d.sanskrit} ${d.en} ${d.vn}`).includes(refQn)
  );

  return (
    <div className="flex-1 flex flex-col min-h-[72vh]">
      {/* Top Reader Metadata & Mode Bar */}
      <div className="bg-white border-b border-[#5F3D23] px-3 sm:px-4 py-2 sm:py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.innerWidth < 1024) {
                setMobileTocOpen((v) => !v);
              } else {
                setShowToc((v) => !v);
              }
            }}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] cursor-pointer shrink-0"
            title="Ẩn/hiện Mục lục"
            aria-label="Mở Mục lục"
          >
            <PanelLeft className="w-4 h-4 text-[#F2BE5C]" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#432817] text-[#F2BE5C] font-bold shrink-0">
                {sutra.id}
              </span>
              <h1 className="text-sm sm:text-base font-extrabold sutra-serif text-[#F3E6CC] leading-snug break-words">
                {sutra.titleVn}
              </h1>
            </div>
            <div className="text-xs text-[#CFB48E] leading-snug break-words mt-0.5">
              {sutra.titleHan}
              {sutra.paliParallel ? ` · ${sutra.paliParallel}` : ""} · {sutra.translator}
            </div>
          </div>
        </div>

        {/* Mobile compact 1-row controls (D3): keeps scripture visible on first screen */}
        <div className="lg:hidden flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMobileToolsOpen((v) => !v)}
            className={`flex-1 px-3 min-h-[44px] rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              mobileToolsOpen ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-[#2A170D] border-[#5F3D23] text-[#F2BE5C]"
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span>{mobileToolsOpen ? "Thu gọn cài đặt" : "Cài đặt, Chế độ đọc & Nghe"}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileRefOpen((v) => !v)}
            className={`px-3 min-h-[44px] rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
              mobileRefOpen ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-[#2A170D] border-[#5F3D23] text-[#F2BE5C]"
            }`}
          >
            <PanelRight className="w-4 h-4" />
            <span>Tra cứu</span>
          </button>
        </div>

        <div className={`${mobileToolsOpen ? "flex" : "hidden lg:flex"} flex-wrap items-center gap-2 text-xs`}>
          <div className="inline-flex flex-wrap rounded-lg border border-[#5F3D23] bg-[#2A170D] p-0.5">
            <button
              type="button"
              onClick={() => setSimpleMode(true)}
              className={`px-2.5 min-h-[44px] lg:min-h-[32px] rounded font-semibold cursor-pointer ${
                simpleMode ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
              }`}
            >
              Đọc đơn giản
            </button>
            <button
              type="button"
              onClick={() => setSimpleMode(false)}
              className={`px-2.5 min-h-[44px] lg:min-h-[32px] rounded font-semibold cursor-pointer ${
                !simpleMode ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
              }`}
            >
              Học thuật
            </button>
          </div>

          <div className="flex flex-wrap rounded-lg border border-[#5F3D23] bg-[#2A170D] p-0.5 gap-0.5 max-w-full">
            {(
              [
                ["vn", "Chỉ Việt"],
                ["parallel", "Hán và Việt"],
                ["trilingual", "Pāli, Hán, Việt"],
                ["interlinear", "Xen kẽ Hán, Âm, Việt"],
                ["han", "Hán & Phiên âm"],
              ] as [ReadMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setReadMode(m)}
                className={`px-2.5 min-h-[44px] lg:min-h-[32px] rounded font-semibold cursor-pointer ${
                  readMode === m ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={activeTr?.id || ""}
            onChange={(e) => setTransId(e.target.value)}
            disabled={!sutra.translations.length}
            className="w-full sm:w-auto max-w-full px-2.5 min-h-[44px] lg:min-h-[34px] rounded border border-[#5F3D23] bg-white text-xs"
          >
            {sutra.translations.length ? (
              sutra.translations.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.label}
                </option>
              ))
            ) : (
              <option value="">Chưa có bản Việt dịch</option>
            )}
          </select>
        </div>
      </div>

      {/* Secondary Action Toolbar */}
      <div className={`${mobileToolsOpen ? "flex" : "hidden lg:flex"} bg-[#2A170D] border-b border-[#5F3D23] px-3 sm:px-4 py-2 flex-wrap items-center justify-between gap-2 text-xs`}>
        <div ref={settingsRef} className="flex flex-wrap items-center gap-1.5 relative">
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="inline-flex items-center gap-1 px-3 min-h-[44px] lg:min-h-[34px] rounded border border-[#5F3D23] bg-white hover:border-[#E0A94A] font-medium cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#F2BE5C]" /> Hiển thị
          </button>

          {showSettings && (
            <div className="absolute left-0 top-12 lg:top-10 z-40 w-72 max-w-[90vw] rounded-xl bg-white border border-[#5F3D23] shadow-xl p-3.5 space-y-2">
              <div className="font-bold text-[#F2BE5C] pb-1 border-b border-[#5F3D23]">Cài đặt hiển thị CBETA</div>
              {(
                [
                  ["lineAnchors", "Mã dòng gốc [0748c20]"],
                  ["collation", "Hiệu khám / Khảo dị"],
                  ["punctuation", "Dấu câu Hán văn"],
                  ["gatha2Col", "Kệ tụng xếp 2 cột"],
                  ["vnNotes", "Chú thích Việt ①"],
                ] as [keyof typeof opts, string][]
              ).map(([k, label]) => (
                <label key={k} className="flex justify-between items-center min-h-[36px] cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={opts[k]}
                    onChange={(e) => setOpts((o) => ({ ...o, [k]: e.target.checked }))}
                    className="accent-[#8E1B22]"
                  />
                </label>
              ))}
              <div className="flex justify-between items-center pt-1 border-t border-[#5F3D23]">
                <span>Cỡ chữ ({fontSize}px)</span>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setFontSize((f) => Math.max(16, f - 1))} className="min-h-[44px] min-w-[44px] rounded border cursor-pointer font-bold">A-</button>
                  <button type="button" onClick={() => setFontSize((f) => Math.min(24, f + 1))} className="min-h-[44px] min-w-[44px] rounded border cursor-pointer font-bold">A+</button>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setEyeCare((v) => !v)}
            className={`inline-flex items-center gap-1 px-3 min-h-[44px] lg:min-h-[34px] rounded border cursor-pointer font-semibold ${
              eyeCare ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-white border-[#5F3D23] text-[#23150B]"
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Giấy cổ
          </button>

          {!simpleMode && (
            <>
              <button
                type="button"
                onClick={exportTxt}
                className="inline-flex items-center gap-1 px-3 min-h-[44px] lg:min-h-[34px] rounded border border-[#5F3D23] bg-white hover:border-[#E0A94A] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Xuất file
              </button>
              <button
                type="button"
                onClick={() => copyCite()}
                className="inline-flex items-center gap-1 px-3 min-h-[44px] lg:min-h-[34px] rounded border border-[#5F3D23] bg-white hover:border-[#E0A94A] cursor-pointer"
              >
                <Quote className="w-3.5 h-3.5" /> Trích dẫn CBETA
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onListenSutra(sutra)}
            className="inline-flex items-center gap-1 px-3 min-h-[44px] lg:min-h-[34px] rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer"
          >
            <Headphones className="w-3.5 h-3.5" /> Nghe kinh (5 ngữ)
          </button>

          {!simpleMode && adminArea && (
            <button
              type="button"
              onClick={() => onOpenSocialFor(sutra.id)}
              className="inline-flex items-center gap-1 px-3 min-h-[44px] lg:min-h-[34px] rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" /> Đăng MXH 3 ngữ
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <input
            value={inSutraFilter}
            onChange={(e) => setInSutraFilter(e.target.value)}
            placeholder="Lọc chữ trong kinh..."
            className="flex-1 sm:w-44 min-h-[44px] lg:min-h-[34px] px-2.5 rounded border border-[#5F3D23] bg-white"
          />
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.innerWidth < 1280) {
                setMobileRefOpen((v) => !v);
              } else {
                setShowRef((v) => !v);
              }
            }}
            className="inline-flex items-center gap-1 px-3 min-h-[44px] lg:min-h-[34px] rounded border border-[#5F3D23] bg-white hover:border-[#E0A94A] font-medium cursor-pointer shrink-0"
          >
            <PanelRight className="w-3.5 h-3.5 text-[#F2BE5C]" /> Tra cứu &amp; N-gram
          </button>
        </div>
      </div>

      {/* 3-Column Reading Body */}
      <div className="flex-1 flex min-h-0 overflow-x-hidden w-full">
        {/* Left TOC (ngăn kéo trên màn hình nhỏ, cột cố định trên màn hình lớn) */}
        {(showToc || mobileTocOpen) && (
          <aside
            className={`${
              mobileTocOpen
                ? "fixed inset-0 z-50 bg-black/55 flex lg:static lg:bg-transparent lg:w-52 lg:shrink-0"
                : "hidden lg:flex lg:w-52 lg:shrink-0"
            }`}
            onClick={() => setMobileTocOpen(false)}
          >
            <div
              className="w-72 max-w-[85vw] lg:w-full h-full border-r border-[#5F3D23] bg-[#2A170D] flex flex-col text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="lg:hidden flex items-center justify-between px-3 py-2 border-b border-[#5F3D23] bg-white">
                <strong className="text-sm text-[#8E1B22]">Mục lục kinh</strong>
                <button
                  type="button"
                  onClick={() => setMobileTocOpen(false)}
                  className="px-3 min-h-[44px] min-w-[44px] rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
                >
                  Đóng
                </button>
              </div>
              <div className="flex border-b border-[#5F3D23] font-bold">
                <button
                  type="button"
                  onClick={() => setTocTab("index")}
                  className={`flex-1 min-h-[44px] lg:min-h-[36px] border-b-2 cursor-pointer ${
                    tocTab === "index" ? "border-[#E0A94A] text-[#F2BE5C]" : "border-transparent text-[#CFB48E]"
                  }`}
                >
                  Mục lục
                </button>
                <button
                  type="button"
                  onClick={() => setTocTab("juan")}
                  className={`flex-1 min-h-[44px] lg:min-h-[36px] border-b-2 cursor-pointer ${
                    tocTab === "juan" ? "border-[#E0A94A] text-[#F2BE5C]" : "border-transparent text-[#CFB48E]"
                  }`}
                >
                  Quyển ({sutra.juans})
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {tocTab === "index"
                  ? sutra.toc.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setMobileTocOpen(false);
                          const el = document.querySelector(`[data-para-id="${item.id}"]`);
                          el?.scrollIntoView({ behavior: "smooth", block: "center" });
                        }}
                        className={`w-full text-left px-2 py-2 min-h-[40px] rounded hover:bg-[#432817] cursor-pointer ${
                          item.level === 0 ? "font-bold text-[#F2BE5C]" : "pl-4 text-[#F3E6CC]"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))
                  : Array.from({ length: Math.min(sutra.juans, 10) }, (_, i) => (
                      <div key={i} className="px-2 py-1.5 text-[#CFB48E]">
                        Quyển {i + 1}
                      </div>
                    ))}
              </div>
            </div>
          </aside>
        )}

        {/* Center Reading Canvas */}
        <div className={`flex-1 overflow-y-auto p-4 sm:p-5 min-w-0 ${eyeCare ? "eye-care-surface" : "bg-[#2A170D]"}`}>
          <div className="max-w-5xl mx-auto space-y-4">
            {visibleParas.map((p) => {
              const vnObj = activeTr?.paragraphs[p.id];
              const isBm = Boolean(user) && db.bookmarks.some((b) => b.sutraId === sutra.id && b.paraId === p.id);
              const isSelected = selectedPara?.id === p.id;
              const cleanHan = opts.punctuation ? p.han : p.han.replace(/[，。、；：！？「」『』]/g, "");

              const hanBlock = (
                <div className="han-text leading-relaxed break-words" style={{ fontSize }}>
                  {p.type === "gatha" && p.hanLines && opts.gatha2Col ? (
                    <div className="gatha-two-col font-medium">
                      {p.hanLines.map((l, idx) => (
                        <span key={idx}>{opts.punctuation ? l : l.replace(/[，。]/g, "")}</span>
                      ))}
                    </div>
                  ) : (
                    <span>
                      {p.gaijiDemo && cleanHan.includes(p.gaijiDemo) ? (
                        <>
                          {cleanHan.split(p.gaijiDemo)[0]}
                          <span
                            className="gaiji-chip"
                            onClick={() =>
                              setPopupInfo({
                                title: `Chữ hiếm Gaiji: ${p.gaijiDemo}`,
                                body: `Công thức tổ chữ IDS ${p.gaijiDemo} tương đương chữ 罣 (CBETA Supplement).`,
                              })
                            }
                          >
                            {p.gaijiDemo}
                          </span>
                          {cleanHan.split(p.gaijiDemo)[1]}
                        </>
                      ) : (
                        cleanHan
                      )}
                    </span>
                  )}
                  {opts.collation &&
                    p.collations.map((c, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPopupInfo({ title: `Hiệu khám ${c.marker}`, body: `${c.target}: ${c.detail}` })}
                        className="collation-btn"
                      >
                        {c.marker}
                      </button>
                    ))}
                </div>
              );

              const hvBlock = (
                <div className="sutra-serif italic text-[#CFB48E] break-words" style={{ fontSize: Math.max(13, fontSize - 2) }}>
                  <strong>Hán Việt:</strong> {p.hv}
                </div>
              );

              const paliBlock = (
                <div className="pali-text leading-relaxed break-words" style={{ fontSize: Math.max(13, fontSize - 1) }}>
                  <div className="text-[11px] font-bold text-[#F2BE5C] uppercase mb-0.5">Pāli / Phạn</div>
                  <div>{p.pali || p.sanskrit || "—"}</div>
                </div>
              );

              const vnBlock = vnObj?.text ? (
                <div className="sutra-serif leading-relaxed whitespace-pre-line break-words" style={{ fontSize }}>
                  {vnObj.text}
                  {opts.vnNotes && vnObj.note && (
                    <button
                      type="button"
                      onClick={() => setPopupInfo({ title: "Chú thích Dịch giả", body: vnObj.note || "" })}
                      className="ml-1 text-xs font-bold text-[#F2BE5C] hover:underline cursor-pointer"
                    >
                      ①
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-xs italic text-[#CFB48E]">
                  [Chưa có Việt dịch{adminArea && (
                    <>
                      {" — "}
                      <button type="button" onClick={() => onOpenStudio(sutra.id)} className="text-[#F2BE5C] font-semibold underline cursor-pointer">
                        Mở Studio / Nạp file Word (.docx)
                      </button>
                    </>
                  )}]
                </div>
              );

              return (
                <article
                  key={p.id}
                  data-para-id={p.id}
                  onClick={() => setSelectedParaId(p.id)}
                  className={`rounded-xl p-4 border bg-white shadow-xs space-y-2.5 min-w-0 transition ${
                    isSelected ? "border-[#D97706] ring-1 ring-[#D97706]/40" : "border-[#5F3D23]"
                  }`}
                >
                  <div className="flex flex-wrap justify-between items-center gap-2 text-xs pb-2 border-b border-[#5F3D23]">
                    {opts.lineAnchors && !simpleMode ? (
                      <span className="line-anchor">[{p.anchor}]</span>
                    ) : (
                      <span />
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleBookmark(p.id, p.anchor, p.hv)}
                        className={`inline-flex items-center justify-center gap-1 px-3 min-h-[44px] min-w-[44px] rounded-lg border cursor-pointer ${
                          isBm ? "bg-[#FFE7A8]/50 border-[#D97706] text-[#8E1B22] font-bold" : "border-[#5F3D23] text-[#CFB48E]"
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" /> {isBm ? "Đã lưu" : "Lưu"}
                      </button>
                      {!simpleMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => copyCite(p.anchor)}
                            className="inline-flex items-center justify-center px-3 min-h-[44px] min-w-[44px] rounded-lg border border-[#5F3D23] text-[#CFB48E] hover:border-[#E0A94A] cursor-pointer"
                          >
                            Trích dẫn
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportAnchor(p.anchor)}
                            className="inline-flex items-center justify-center gap-1 px-3 min-h-[44px] min-w-[44px] rounded-lg border border-[#5F3D23] text-[#F2BE5C] hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                          >
                            <AlertCircle className="w-3.5 h-3.5" /> Báo lỗi
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {readMode === "vn" && vnBlock}
                  {readMode === "han" && (
                    <div className="space-y-1.5">
                      {hanBlock}
                      {hvBlock}
                    </div>
                  )}
                  {readMode === "interlinear" && (
                    <div className="space-y-2">
                      {hanBlock}
                      {hvBlock}
                      <div className="pt-2 border-t border-dashed border-[#5F3D23]">{vnBlock}</div>
                    </div>
                  )}
                  {readMode === "parallel" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="min-w-0 md:pr-3 md:border-r border-[#5F3D23]">{hanBlock}</div>
                      <div className="min-w-0">{vnBlock}</div>
                    </div>
                  )}
                  {readMode === "trilingual" && (
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                      <div className="min-w-0 xl:pr-3 xl:border-r border-[#5F3D23]">{paliBlock}</div>
                      <div className="min-w-0 xl:pr-3 xl:border-r border-[#5F3D23]">
                        <div className="text-[11px] font-bold text-[#F2BE5C] uppercase mb-0.5">Hán văn</div>
                        {hanBlock}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#F2BE5C] uppercase mb-0.5">Việt dịch</div>
                        {vnBlock}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            <div className="pt-3 border-t border-[#5F3D23] text-xs text-[#CFB48E] flex flex-wrap justify-between gap-2">
              <span>
                Nguồn Hán văn: <strong>CBETA 2026.R3</strong> ({sutra.baseEdition}). Giấy phép CC BY-NC-SA 4.0 (Phi lợi nhuận).
              </span>
              <span>{activeTr ? activeTr.label : "Nền Hán + Phiên âm"}</span>
            </div>
          </div>
        </div>

        {/* Right Reference Sidebar (ngăn kéo trên màn hình nhỏ, cột cố định trên xl+) */}
        {(showRef || mobileRefOpen) && (
          <aside
            className={`${
              mobileRefOpen
                ? "fixed inset-0 z-50 bg-black/55 flex justify-end xl:static xl:bg-transparent xl:w-72 xl:shrink-0"
                : "hidden xl:flex xl:w-72 xl:shrink-0"
            }`}
            onClick={() => setMobileRefOpen(false)}
          >
            <div
              className="w-80 max-w-[90vw] xl:w-full h-full border-l border-[#5F3D23] bg-white flex flex-col text-xs min-w-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-3 border-b border-[#5F3D23] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold text-[#F2BE5C] uppercase">Tra cứu Tham khảo</div>
                  <button
                    type="button"
                    onClick={() => setMobileRefOpen(false)}
                    className="xl:hidden px-3 min-h-[44px] min-w-[44px] rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
                <input
                  value={refQuery}
                  onChange={(e) => setRefQuery(e.target.value)}
                  placeholder="Tra Pāli, Phạn, Hán, Việt..."
                  className="w-full px-2.5 min-h-[44px] xl:min-h-[34px] rounded border border-[#5F3D23] bg-[#2A170D]"
                />
              </div>

              <div className="flex border-b border-[#5F3D23] bg-[#2A170D] overflow-x-auto whitespace-nowrap">
                {(
                  [
                    ["dict", "Từ điển"],
                    ["compare", "So sánh"],
                    ["ngram", "N-gram"],
                    ["member", "Dấu trang"],
                  ] as [typeof refTab, string][]
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setRefTab(tab)}
                    className={`px-3 min-h-[44px] xl:min-h-[36px] font-bold border-b-2 cursor-pointer ${
                      refTab === tab ? "border-[#E0A94A] text-[#F2BE5C]" : "border-transparent text-[#CFB48E]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {refTab === "dict" && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-[#CFB48E]">Khớp {dictHits.length} mục từ</span>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileRefOpen(false);
                          onOpenGreatDict(refQuery);
                        }}
                        className="text-[#F2BE5C] font-bold hover:underline cursor-pointer min-h-[36px]"
                      >
                        Mở Đại Từ Điển ▸
                      </button>
                    </div>
                    {dictHits.slice(0, 6).map((d) => (
                      <div key={d.id} className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
                        <div className="flex justify-between font-bold">
                          <span className="text-[#F2BE5C]">{d.hv}</span>
                          <span className="han-text">{d.han}</span>
                        </div>
                        {((d.pali && d.pali !== "—") || (d.sanskrit && d.sanskrit !== "—")) && (
                          <div className="text-[#CFB48E]">
                            {d.pali && d.pali !== "—" ? <><strong>Pāli:</strong> {d.pali}</> : null}
                            {d.pali && d.pali !== "—" && d.sanskrit && d.sanskrit !== "—" ? " · " : null}
                            {d.sanskrit && d.sanskrit !== "—" ? <><strong>Phạn:</strong> {d.sanskrit}</> : null}
                          </div>
                        )}
                        {d.en && d.en !== "—" && <div className="italic text-[#CFB48E]">EN: {d.en}</div>}
                        <div>{d.vn}</div>
                      </div>
                    ))}
                  </>
                )}

                {refTab === "ngram" && (
                  <div className="space-y-2.5">
                    <div className="font-bold text-[#F2BE5C]">
                      Tần suất theo Triều đại trong toàn tạng CBETA: “{refQuery || "Bát-nhã"}”
                      {ngramState.term && ngramState.term !== refQuery.trim() && (
                        <span className="han-text"> ({ngramState.term})</span>
                      )}
                    </div>
                    {ngramState.loading ? (
                      <div className="text-[#CFB48E]">Đang tải số liệu thật từ CBETA...</div>
                    ) : ngramState.error ? (
                      <div className="text-[#991B1B]">{ngramState.error}</div>
                    ) : ngramState.dynasties.length > 0 ? (
                      <>
                        <div className="text-[11px] text-[#CFB48E]">
                          Tổng cộng: <strong>{ngramState.totalHits.toLocaleString("vi-VN")}</strong> lượt xuất hiện
                        </div>
                        {(() => {
                          const maxHits = Math.max(...ngramState.dynasties.map((d) => d.hits), 1);
                          return ngramState.dynasties.slice(0, 10).map((item) => (
                            <div key={item.name} className="space-y-1">
                              <div className="flex justify-between gap-2">
                                <span className="truncate">{item.name === "unknown" ? "Chưa rõ" : item.name}</span>
                                <span className="font-mono font-bold text-[#F2BE5C] shrink-0">
                                  {item.hits.toLocaleString("vi-VN")}
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#E5D3B3] overflow-hidden">
                                <div
                                  className="h-full bg-[#8E1B22] rounded-full"
                                  style={{ width: `${Math.max(3, Math.round((item.hits / maxHits) * 100))}%` }}
                                />
                              </div>
                            </div>
                          ));
                        })()}
                      </>
                    ) : (
                      <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] text-[#CFB48E]">
                        Không có dữ liệu thống kê trong CBETA cho từ khóa “{refQuery || ""}”.
                      </div>
                    )}
                  </div>
                )}

                {refTab === "member" &&
                  (user && db.bookmarks.length ? (
                    db.bookmarks.map((b, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setMobileRefOpen(false);
                          onSelectSutra(b.sutraId, b.paraId);
                        }}
                        className="w-full text-left p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer"
                      >
                        <div className="font-bold text-[#F2BE5C]">{b.label} [{b.anchor}]</div>
                        <div className="text-[#CFB48E]">{b.note}</div>
                      </button>
                    ))
                  ) : (
                    <div className="text-[#CFB48E]">Chưa có dấu trang nào.</div>
                  ))}

                {refTab === "compare" && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-[#F2BE5C]">
                      Đoạn đang chọn: [{selectedPara?.anchor || "—"}]
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                      <strong className="text-[#F2BE5C]">Pāli:</strong> {selectedPara?.pali || "Chưa có dữ liệu"}
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                      <strong className="text-[#F2BE5C]">Phạn:</strong> {selectedPara?.sanskrit || "Chưa có dữ liệu"}
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] han-text">
                      <strong>Hán:</strong> {selectedPara?.han}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Note / Cite Modal */}
      {popupInfo && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setPopupInfo(null)}>
          <div className="max-w-lg w-full rounded-xl bg-white border border-[#5F3D23] shadow-2xl overflow-hidden text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-2.5 bg-[#8E1B22] text-white font-bold flex justify-between">
              <span>{popupInfo.title}</span>
              <button type="button" onClick={() => setPopupInfo(null)} className="cursor-pointer">×</button>
            </div>
            <div className="p-4 leading-relaxed font-mono bg-[#2A170D]">{popupInfo.body}</div>
          </div>
        </div>
      )}

      {/* Error Report Modal */}
      {reportAnchor && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setReportAnchor(null)}>
          <div className="max-w-md w-full rounded-xl bg-white border border-[#5F3D23] shadow-2xl overflow-hidden text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-2.5 bg-[#8E1B22] text-white font-bold flex justify-between">
              <span>Báo lỗi hiệu đính tại dòng [{reportAnchor}]</span>
              <button type="button" onClick={() => setReportAnchor(null)} className="cursor-pointer">×</button>
            </div>
            <form onSubmit={submitErrorReport} className="p-4 space-y-3">
              <textarea
                rows={3}
                required
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                placeholder="Mô tả lỗi chính tả, khảo dị hoặc đề xuất hiệu đính..."
                className="w-full p-2.5 rounded-lg border border-[#5F3D23]"
              />
              <button type="submit" className="w-full py-2 rounded-lg bg-[#8E1B22] text-white font-bold cursor-pointer">
                Gửi vào hàng đợi duyệt của Admin
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
