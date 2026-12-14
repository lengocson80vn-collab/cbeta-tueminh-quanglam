"use client";

import React, { useState } from "react";
import { Headphones, Share2, Download, Quote, Bookmark, AlertCircle, Eye, Settings2, PanelLeft, PanelRight } from "lucide-react";
import { stripDiacritics } from "@/lib/indic";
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
  showToast: (msg: string) => void;
}

export function ReaderView({
  db,
  sutraId,
  user,
  onSelectSutra,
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
  const [tocTab, setTocTab] = useState<"index" | "juan">("index");
  const [refTab, setRefTab] = useState<"dict" | "compare" | "ngram" | "member" | "ai">("dict");
  const [refQuery, setRefQuery] = useState("Bát-nhã");
  const [inSutraFilter, setInSutraFilter] = useState("");
  const [showSettings, setShowSettings] = useState(false);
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

  const activeTr = sutra.translations.find((t) => t.id === transId) || sutra.translations[0] || null;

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
    const str = `《${sutra.titleHan}》(${sutra.titleVn}) Quyển ${sutra.currentJuan} (CBETA 2026.R3 / Tuệ Minh 2026.1, ${sutra.vol}, no. ${sutra.num}, p. ${anchor || sutra.paragraphs[0].anchor}).`;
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
      <div className="bg-white border-b border-[#DCE3DE] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setShowToc((v) => !v)}
            className="p-1.5 rounded border border-[#DCE3DE] bg-[#F7F8F5] hover:border-[#00843D] cursor-pointer"
            title="Ẩn/hiện Mục lục"
          >
            <PanelLeft className="w-4 h-4 text-[#00843D]" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#E8F5EE] text-[#00843D] font-bold">
                {sutra.id}
              </span>
              <h1 className="text-sm sm:text-base font-extrabold sutra-serif text-[#1F2924] truncate">
                {sutra.titleVn}
              </h1>
            </div>
            <div className="text-xs text-[#5C6B62] truncate">
              {sutra.titleHan} · {sutra.paliParallel || ""} · {sutra.translator}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-lg border border-[#DCE3DE] bg-[#F7F8F5] p-0.5">
            <button
              type="button"
              onClick={() => setSimpleMode(true)}
              className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                simpleMode ? "bg-[#00843D] text-white" : "text-[#5C6B62]"
              }`}
            >
              Đọc đơn giản
            </button>
            <button
              type="button"
              onClick={() => setSimpleMode(false)}
              className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                !simpleMode ? "bg-[#00843D] text-white" : "text-[#5C6B62]"
              }`}
            >
              Học thuật
            </button>
          </div>

          <div className="inline-flex rounded-lg border border-[#DCE3DE] bg-[#F7F8F5] p-0.5 overflow-x-auto max-w-full">
            {(
              [
                ["vn", "Chỉ Việt"],
                ["parallel", "Hán – Việt"],
                ["trilingual", "Pāli – Hán – Việt"],
                ["interlinear", "Xen kẽ Hán–Âm–Việt"],
                ["han", "Hán & Phiên âm"],
              ] as [ReadMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setReadMode(m)}
                className={`px-2 py-1 rounded font-semibold whitespace-nowrap cursor-pointer ${
                  readMode === m ? "bg-[#00843D] text-white" : "text-[#5C6B62]"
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
            className="px-2 py-1.5 rounded border border-[#DCE3DE] bg-white max-w-[180px]"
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
      <div className="bg-[#F7F8F5] border-b border-[#DCE3DE] px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5 relative">
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DCE3DE] bg-white hover:border-[#00843D] font-medium cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#00843D]" /> Hiển thị
          </button>

          {showSettings && (
            <div className="absolute left-0 top-9 z-40 w-72 rounded-xl bg-white border border-[#DCE3DE] shadow-xl p-3.5 space-y-2">
              <div className="font-bold text-[#00843D] pb-1 border-b border-[#E8ECE9]">Cài đặt hiển thị CBETA</div>
              {(
                [
                  ["lineAnchors", "Mã dòng gốc [0748c20]"],
                  ["collation", "Hiệu khám / Khảo dị"],
                  ["punctuation", "Dấu câu Hán văn"],
                  ["gatha2Col", "Kệ tụng xếp 2 cột"],
                  ["vnNotes", "Chú thích Việt ①"],
                ] as [keyof typeof opts, string][]
              ).map(([k, label]) => (
                <label key={k} className="flex justify-between items-center cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={opts[k]}
                    onChange={(e) => setOpts((o) => ({ ...o, [k]: e.target.checked }))}
                    className="accent-[#00843D]"
                  />
                </label>
              ))}
              <div className="flex justify-between items-center pt-1 border-t border-[#E8ECE9]">
                <span>Cỡ chữ ({fontSize}px)</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setFontSize((f) => Math.max(13, f - 1))} className="px-2 py-0.5 rounded border cursor-pointer">−</button>
                  <button type="button" onClick={() => setFontSize((f) => Math.min(24, f + 1))} className="px-2 py-0.5 rounded border cursor-pointer">+</button>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setEyeCare((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border cursor-pointer ${
              eyeCare ? "bg-[#F6EFE0] border-[#D97706] text-[#92400E] font-bold" : "bg-white border-[#DCE3DE]"
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Giấy cổ
          </button>

          {!simpleMode && (
            <>
              <button
                type="button"
                onClick={exportTxt}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DCE3DE] bg-white hover:border-[#00843D] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Xuất file
              </button>
              <button
                type="button"
                onClick={() => copyCite()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DCE3DE] bg-white hover:border-[#00843D] cursor-pointer"
              >
                <Quote className="w-3.5 h-3.5" /> Trích dẫn CBETA
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onListenSutra(sutra)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#00843D] hover:bg-[#006830] text-white font-semibold cursor-pointer"
          >
            <Headphones className="w-3.5 h-3.5" /> Nghe kinh (5 ngữ: Việt·Trung·Anh·Pāli·Phạn)
          </button>

          {!simpleMode && (
            <button
              type="button"
              onClick={() => onOpenSocialFor(sutra.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" /> Đăng MXH 3 ngữ
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            value={inSutraFilter}
            onChange={(e) => setInSutraFilter(e.target.value)}
            placeholder="Lọc chữ trong kinh..."
            className="w-36 sm:w-44 px-2.5 py-1 rounded border border-[#DCE3DE] bg-white"
          />
          <button
            type="button"
            onClick={() => setShowRef((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DCE3DE] bg-white hover:border-[#00843D] font-medium cursor-pointer"
          >
            <PanelRight className="w-3.5 h-3.5 text-[#00843D]" /> Tra cứu &amp; N-gram
          </button>
        </div>
      </div>

      {/* 3-Column Reading Body */}
      <div className="flex-1 flex min-h-0 overflow-x-hidden w-full">
        {/* Left TOC */}
        {showToc && (
          <aside className="hidden lg:flex w-52 shrink-0 border-r border-[#DCE3DE] bg-[#F7F8F5] flex-col text-xs">
            <div className="flex border-b border-[#DCE3DE] font-bold">
              <button
                type="button"
                onClick={() => setTocTab("index")}
                className={`flex-1 py-2 border-b-2 cursor-pointer ${
                  tocTab === "index" ? "border-[#00843D] text-[#00843D]" : "border-transparent text-[#5C6B62]"
                }`}
              >
                Mục lục
              </button>
              <button
                type="button"
                onClick={() => setTocTab("juan")}
                className={`flex-1 py-2 border-b-2 cursor-pointer ${
                  tocTab === "juan" ? "border-[#00843D] text-[#00843D]" : "border-transparent text-[#5C6B62]"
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
                        const el = document.querySelector(`[data-para-id="${item.id}"]`);
                        el?.scrollIntoView({ behavior: "smooth", block: "center" });
                      }}
                      className={`w-full text-left px-2 py-1.5 rounded hover:bg-[#E8F5EE] cursor-pointer ${
                        item.level === 0 ? "font-bold text-[#00843D]" : "pl-4 text-[#1F2924]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))
                : Array.from({ length: Math.min(sutra.juans, 10) }, (_, i) => (
                    <div key={i} className="px-2 py-1 text-[#5C6B62]">
                      Quyển {i + 1}
                    </div>
                  ))}
            </div>
          </aside>
        )}

        {/* Center Reading Canvas */}
        <div className={`flex-1 overflow-y-auto p-4 sm:p-5 min-w-0 ${eyeCare ? "eye-care-surface" : "bg-[#F7F8F5]"}`}>
          <div className="max-w-5xl mx-auto space-y-4">
            {visibleParas.map((p) => {
              const vnObj = activeTr?.paragraphs[p.id];
              const isBm = db.bookmarks.some((b) => b.sutraId === sutra.id && b.paraId === p.id);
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
                <div className="sutra-serif italic text-[#5C6B62] break-words" style={{ fontSize: Math.max(13, fontSize - 2) }}>
                  <strong>Hán–Việt:</strong> {p.hv}
                </div>
              );

              const paliBlock = (
                <div className="pali-text leading-relaxed break-words" style={{ fontSize: Math.max(13, fontSize - 1) }}>
                  <div className="text-[11px] font-bold text-[#00843D] uppercase mb-0.5">Pāli / Phạn</div>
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
                      className="ml-1 text-xs font-bold text-[#00843D] hover:underline cursor-pointer"
                    >
                      ①
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-xs italic text-[#5C6B62]">
                  [Chưa có Việt dịch —{" "}
                  <button type="button" onClick={() => onOpenStudio(sutra.id)} className="text-[#00843D] font-semibold underline cursor-pointer">
                    Mở Studio / Nạp file Word (.docx)
                  </button>
                  ]
                </div>
              );

              return (
                <article
                  key={p.id}
                  data-para-id={p.id}
                  className="rounded-xl p-4 border border-[#DCE3DE] bg-white shadow-xs space-y-2.5 min-w-0"
                >
                  <div className="flex justify-between items-center text-xs pb-1.5 border-b border-[#EEF2EF]">
                    {opts.lineAnchors && !simpleMode ? (
                      <span className="line-anchor">[{p.anchor}]</span>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleBookmark(p.id, p.anchor, p.hv)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer ${
                          isBm ? "bg-[#FFE7A8]/50 border-[#D97706] text-[#92400E] font-bold" : "border-[#DCE3DE] text-[#5C6B62]"
                        }`}
                      >
                        <Bookmark className="w-3 h-3" /> {isBm ? "Đã lưu" : "Lưu"}
                      </button>
                      {!simpleMode && (
                        <>
                          <button
                            type="button"
                            onClick={() => copyCite(p.anchor)}
                            className="px-2 py-0.5 rounded border border-[#DCE3DE] text-[#5C6B62] hover:border-[#00843D] cursor-pointer"
                          >
                            Trích dẫn
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportAnchor(p.anchor)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#DCE3DE] text-[#8E1B22] hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                          >
                            <AlertCircle className="w-3 h-3" /> Báo lỗi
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
                      <div className="pt-2 border-t border-dashed border-[#DCE3DE]">{vnBlock}</div>
                    </div>
                  )}
                  {readMode === "parallel" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="min-w-0 md:pr-3 md:border-r border-[#E8ECE9]">{hanBlock}</div>
                      <div className="min-w-0">{vnBlock}</div>
                    </div>
                  )}
                  {readMode === "trilingual" && (
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                      <div className="min-w-0 xl:pr-3 xl:border-r border-[#E8ECE9]">{paliBlock}</div>
                      <div className="min-w-0 xl:pr-3 xl:border-r border-[#E8ECE9]">
                        <div className="text-[11px] font-bold text-[#00843D] uppercase mb-0.5">Hán văn</div>
                        {hanBlock}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#8E1B22] uppercase mb-0.5">Việt dịch</div>
                        {vnBlock}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            <div className="pt-3 border-t border-[#DCE3DE] text-xs text-[#5C6B62] flex flex-wrap justify-between gap-2">
              <span>
                Nguồn Hán văn: <strong>CBETA 2026.R3</strong> ({sutra.baseEdition}) — CC BY-NC-SA 4.0 (Phi lợi nhuận).
              </span>
              <span>{activeTr ? activeTr.label : "Nền Hán + Phiên âm"}</span>
            </div>
          </div>
        </div>

        {/* Right Reference Sidebar */}
        {showRef && (
          <aside className="hidden xl:flex w-72 shrink-0 border-l border-[#DCE3DE] bg-white flex-col text-xs min-w-0">
            <div className="p-3 border-b border-[#DCE3DE] space-y-2">
              <div className="font-extrabold text-[#00843D] uppercase">Tra cứu Tham khảo</div>
              <input
                value={refQuery}
                onChange={(e) => setRefQuery(e.target.value)}
                placeholder="Tra Pāli / Phạn / Hán / Việt..."
                className="w-full px-2.5 py-1.5 rounded border border-[#DCE3DE] bg-[#F7F8F5]"
              />
            </div>

            <div className="flex border-b border-[#DCE3DE] bg-[#F7F8F5] overflow-x-auto whitespace-nowrap">
              {(
                [
                  ["dict", "Từ điển"],
                  ["compare", "So sánh"],
                  ["ngram", "N-gram"],
                  ["member", "Dấu trang"],
                  ["ai", "AI"],
                ] as [typeof refTab, string][]
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRefTab(tab)}
                  className={`px-2.5 py-2 font-bold border-b-2 cursor-pointer ${
                    refTab === tab ? "border-[#00843D] text-[#00843D]" : "border-transparent text-[#5C6B62]"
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
                    <span className="text-[#5C6B62]">Khớp {dictHits.length} mục từ</span>
                    <button
                      type="button"
                      onClick={() => onOpenGreatDict(refQuery)}
                      className="text-[#00843D] font-bold hover:underline cursor-pointer"
                    >
                      Mở Đại Từ Điển ▸
                    </button>
                  </div>
                  {dictHits.slice(0, 6).map((d) => (
                    <div key={d.id} className="p-2.5 rounded-lg bg-[#F7F8F5] border border-[#DCE3DE] space-y-1">
                      <div className="flex justify-between font-bold">
                        <span className="text-[#00843D]">{d.hv}</span>
                        <span className="han-text">{d.han}</span>
                      </div>
                      <div className="text-[#5C6B62]">
                        <strong>Pāli:</strong> {d.pali} · <strong>Phạn:</strong> {d.sanskrit}
                      </div>
                      <div className="italic text-[#5C6B62]">EN: {d.en}</div>
                      <div>{d.vn}</div>
                    </div>
                  ))}
                </>
              )}

              {refTab === "ngram" && (
                <div className="space-y-2.5">
                  <div className="font-bold text-[#8E1B22]">Biểu đồ Tần suất N-gram theo Triều đại — “{refQuery || "Bát-nhã"}”</div>
                  {[
                    ["Đông Hán (25–220)", 32],
                    ["Diêu Tần (384–417)", 88],
                    ["Nhà Đường (618–907)", 100],
                    ["Nhà Tống (960–1279)", 64],
                  ].map(([era, pct]) => (
                    <div key={era as string} className="space-y-1">
                      <div className="flex justify-between">
                        <span>{era}</span>
                        <span className="font-mono font-bold text-[#00843D]">{(pct as number) * 10}</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E8ECE9] overflow-hidden">
                        <div className="h-full bg-[#00843D] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {refTab === "member" &&
                (db.bookmarks.length ? (
                  db.bookmarks.map((b, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onSelectSutra(b.sutraId, b.paraId)}
                      className="w-full text-left p-2.5 rounded-lg bg-[#F7F8F5] border border-[#DCE3DE] hover:border-[#00843D] cursor-pointer"
                    >
                      <div className="font-bold text-[#00843D]">{b.label} [{b.anchor}]</div>
                      <div className="text-[#5C6B62]">{b.note}</div>
                    </button>
                  ))
                ) : (
                  <div className="text-[#5C6B62]">Chưa có dấu trang nào.</div>
                ))}

              {refTab === "compare" && (
                <div className="space-y-2">
                  <div className="p-2.5 rounded-lg bg-[#F7F8F5] border border-[#DCE3DE]">
                    <strong className="text-[#00843D]">Pāli:</strong> {sutra.paragraphs[0]?.pali || "—"}
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F7F8F5] border border-[#DCE3DE]">
                    <strong className="text-[#8E1B22]">Phạn:</strong> {sutra.paragraphs[0]?.sanskrit || "—"}
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#F7F8F5] border border-[#DCE3DE] han-text">
                    <strong>Hán:</strong> {sutra.paragraphs[0]?.han}
                  </div>
                </div>
              )}

              {refTab === "ai" && (
                <div className="p-3 rounded-lg bg-[#E8F5EE] border border-[#00843D]/30 space-y-1.5">
                  <div className="font-bold text-[#00843D]">Trợ lý AI Phật điển Ba Ngữ</div>
                  <p className="text-[#1F2924] leading-relaxed">
                    Miễn phí tra cứu đối chiếu ngữ nghĩa Pāli – Phạn – Hán – Việt với trích dẫn chính xác mã dòng CBETA 2026.R3.
                  </p>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Note / Cite Modal */}
      {popupInfo && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setPopupInfo(null)}>
          <div className="max-w-lg w-full rounded-xl bg-white border border-[#DCE3DE] shadow-2xl overflow-hidden text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-2.5 bg-[#00843D] text-white font-bold flex justify-between">
              <span>{popupInfo.title}</span>
              <button type="button" onClick={() => setPopupInfo(null)} className="cursor-pointer">×</button>
            </div>
            <div className="p-4 leading-relaxed font-mono bg-[#F7F8F5]">{popupInfo.body}</div>
          </div>
        </div>
      )}

      {/* Error Report Modal */}
      {reportAnchor && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setReportAnchor(null)}>
          <div className="max-w-md w-full rounded-xl bg-white border border-[#DCE3DE] shadow-2xl overflow-hidden text-xs" onClick={(e) => e.stopPropagation()}>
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
                className="w-full p-2.5 rounded-lg border border-[#DCE3DE]"
              />
              <button type="submit" className="w-full py-2 rounded-lg bg-[#00843D] text-white font-bold cursor-pointer">
                Gửi vào hàng đợi duyệt của Admin
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
