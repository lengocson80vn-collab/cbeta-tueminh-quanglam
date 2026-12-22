"use client";

import React, { useEffect, useState } from "react";
import {
  Search,
  BookOpen,
  ExternalLink,
  ArrowLeft,
  Headphones,
  Quote,
  Eye,
  Globe,
  FileDown,
  Loader2,
  BookMarked,
} from "lucide-react";
import {
  CURATED_BUDDHIST_SHELVES,
  FEATURED_OPEN_BOOKS,
  type OpenBookSource,
  type OpenLibraryBook,
} from "@/lib/open-library";
import type { OpenBookReadPayload } from "@/app/api/open-library/read/route";
import type { AudioTrackPayload } from "./AudioPlayerBar";
import type { AudioLang, LibraryBook } from "@/types/tueminh";
import { hasCjk, stripDiacritics } from "@/lib/indic";
import { tx, useUiLang } from "@/lib/ui-i18n";

interface OpenLibraryPanelProps {
  onListenBook: (book: LibraryBook) => void;
  onPlayAudioTrack?: (track: AudioTrackPayload) => void;
  showToast: (msg: string) => void;
}

const SOURCE_BADGE_STYLE: Record<OpenBookSource, string> = {
  "wikisource-vi": "bg-emerald-900/80 text-emerald-200 border border-emerald-500/40",
  "wikisource-zh": "bg-amber-900/80 text-amber-200 border border-amber-500/40",
  archive: "bg-[#8E1B22] text-white border border-[#E0A94A]/40",
  openlibrary: "bg-sky-900/80 text-sky-200 border border-sky-500/40",
};

export function OpenLibraryPanel({ onListenBook, onPlayAudioTrack, showToast }: OpenLibraryPanelProps) {
  const [uiLang] = useUiLang();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | OpenBookSource>("all");
  const [lang, setLang] = useState<"all" | "vi" | "zh" | "en">("all");
  const [activeShelf, setActiveShelf] = useState("featured");
  const [books, setBooks] = useState<OpenLibraryBook[]>(FEATURED_OPEN_BOOKS);
  const [loading, setLoading] = useState(false);
  const [searchedLabel, setSearchedLabel] = useState("Tủ sách Kinh điển Chọn lọc");

  // Reader state
  const [activeBook, setActiveBook] = useState<OpenLibraryBook | null>(null);
  const [readData, setReadData] = useState<OpenBookReadPayload | null>(null);
  const [readLoading, setReadLoading] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  const [textFilter, setTextFilter] = useState("");
  const [eyeCare, setEyeCare] = useState(false);
  const [citeBook, setCiteBook] = useState<OpenLibraryBook | null>(null);

  useEffect(() => {
    if (!citeBook) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCiteBook(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [citeBook]);

  const runSearch = async (opts?: {
    q?: string;
    src?: "all" | OpenBookSource;
    lg?: "all" | "vi" | "zh" | "en";
    shelfId?: string;
    label?: string;
  }) => {
    const qVal = (opts?.q ?? query).trim();
    const srcVal = opts?.src ?? source;
    const lgVal = opts?.lg ?? lang;
    if (opts?.shelfId !== undefined) setActiveShelf(opts.shelfId);

    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: qVal,
        source: srcVal,
        lang: lgVal,
        limit: "10",
      });
      const res = await fetch(`/api/open-library/search?${params.toString()}`);
      if (!res.ok) throw new Error("Không tải được kết quả từ thư viện mở.");
      const data = await res.json();
      setBooks(data.books || []);
      setSearchedLabel(
        opts?.label ||
          (qVal ? `Kết quả tìm kiếm mở cho “${qVal}”` : "Tủ sách Kinh điển Chọn lọc")
      );
    } catch {
      showToast("Chưa kết nối được thư viện mở, vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const openBookReader = async (bk: OpenLibraryBook, overrideReadKey?: string) => {
    setActiveBook(bk);
    setTextFilter("");
    setReadError(null);

    if (bk.readableMode === "metadata-only") {
      setReadData(null);
      return;
    }

    const apiSource = bk.readableMode === "archive-embed" ? "archive" : bk.source;
    const keyToRead = overrideReadKey || bk.readKey;

    setReadLoading(true);
    try {
      const params = new URLSearchParams({ source: apiSource, key: keyToRead });
      const res = await fetch(`/api/open-library/read?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setReadError(data.error || "Không tải được nội dung sách.");
        setReadData(null);
      } else {
        setReadData(data as OpenBookReadPayload);
      }
    } catch {
      setReadError("Lỗi mạng khi tải nội dung sách mở.");
      setReadData(null);
    } finally {
      setReadLoading(false);
    }
  };

  // B21: Nghe tại chỗ, chọn đúng giọng theo ngôn ngữ của đoạn, tên sách chỉ đọc một lần
  const listenWikisource = () => {
    if (!activeBook || !readData || !readData.paragraphs.length) {
      showToast("Chưa có văn bản để đọc sách nói.");
      return;
    }
    const bookTitle = readData.title || activeBook.title;
    const sampleText = readData.paragraphs.slice(0, 3).join(" ");
    const detectedLang: AudioLang =
      activeBook.source === "wikisource-zh" || hasCjk(sampleText)
        ? "zh"
        : /anh|english|eng/i.test(activeBook.language)
          ? "en"
          : "vi";

    if (onPlayAudioTrack) {
      onPlayAudioTrack({
        title: bookTitle,
        initialLang: detectedLang,
        segments: readData.paragraphs.slice(0, 60).map((text, idx) => {
          const spoken = idx === 0 ? `${bookTitle}。 ${text}` : text;
          return {
            label: `Đoạn ${idx + 1}`,
            vi: detectedLang === "vi" ? spoken : text,
            zh: detectedLang === "zh" ? spoken : text,
            en: detectedLang === "en" ? spoken : text,
            pali: text,
            sanskrit: text,
          };
        }),
      });
      return;
    }

    const syntheticBook: LibraryBook = {
      id: activeBook.id,
      title: bookTitle,
      author: activeBook.author,
      translator: activeBook.sourceLabel,
      publisher: activeBook.publisher,
      place: "Thư viện Mở Quốc tế",
      year: Number(activeBook.year.replace(/\D/g, "")) || 2026,
      edition: activeBook.sourceLabel,
      isbn: activeBook.isbn,
      totalPages: readData.paragraphs.length,
      language: activeBook.language,
      topic: activeBook.topic,
      summary: activeBook.summary,
      pages: readData.paragraphs.slice(0, 60).map((text, idx) => ({
        page: idx + 1,
        chapter: idx === 0 ? bookTitle : `Đoạn ${idx + 1}`,
        text,
        zh: detectedLang === "zh" ? text : undefined,
        en: detectedLang === "en" ? text : undefined,
      })),
    };
    onListenBook(syntheticBook);
  };

  const downloadBib = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "application/x-bibtex;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Đã tải file BibTeX (.bib)!");
  };

  // CHẾ ĐỘ ĐỌC SÁCH MỞ TRỰC TIẾP
  if (activeBook) {
    const filteredParas = (readData?.paragraphs || []).filter(
      (p) => !textFilter.trim() || stripDiacritics(p).includes(stripDiacritics(textFilter))
    );
    const displayYear = (readData?.year || activeBook.year || "").trim();

    return (
      <div className="space-y-3">
        <div className="rounded-xl bg-white border border-[#5F3D23] px-4 py-3 flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveBook(null);
                setReadData(null);
                setReadError(null);
              }}
              className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[36px] rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] font-semibold cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Kệ sách mở
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${SOURCE_BADGE_STYLE[activeBook.source]}`}>
                  {activeBook.sourceLabel}
                </span>
                <span className="font-extrabold text-sm sutra-serif break-words">
                  {readData?.title || activeBook.title}
                </span>
              </div>
              <div className="text-[#CFB48E] break-words">
                {readData?.creator || activeBook.author} · {readData?.publisher || activeBook.publisher}
                {displayYear ? ` (${displayYear})` : ""}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeBook.readableMode === "wikisource" && (
              <>
                <input
                  value={textFilter}
                  onChange={(e) => setTextFilter(e.target.value)}
                  placeholder="Tìm trong văn bản..."
                  className="w-40 px-2.5 py-1 rounded border border-[#5F3D23] bg-[#2A170D]"
                />
                <button
                  type="button"
                  onClick={() => setEyeCare((v) => !v)}
                  className={`inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[34px] rounded border cursor-pointer font-semibold ${
                    eyeCare ? "bg-[#8E1B22] border-[#8E1B22] text-white" : "bg-white border-[#5F3D23] text-[#23150B]"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" /> Giấy cổ
                </button>
                <button
                  type="button"
                  onClick={listenWikisource}
                  disabled={!readData?.paragraphs.length}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#D97706] hover:bg-[#B45309] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  <Headphones className="w-3.5 h-3.5" /> Nghe Sách nói
                </button>
              </>
            )}
            {readData?.pdfUrl && (
              <a
                href={readData.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E0A94A]/50 bg-[#2A170D] text-[#F2BE5C] font-bold"
              >
                <FileDown className="w-3.5 h-3.5" /> Tải PDF gốc
              </a>
            )}
            <button
              type="button"
              onClick={() => setCiteBook(activeBook)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
            >
              <Quote className="w-3.5 h-3.5" /> APA / BibTeX
            </button>
            <a
              href={readData?.externalUrl || activeBook.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Nguồn gốc
            </a>
          </div>
        </div>

        {/* Nội dung trình đọc */}
        {activeBook.readableMode === "archive-embed" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <aside className="lg:col-span-3 space-y-3">
              <div className="rounded-xl bg-white border border-[#5F3D23] p-3.5 space-y-2">
                <div className="font-extrabold text-[#F2BE5C] uppercase pb-1.5 border-b border-[#5F3D23]">
                  Hồ sơ Thư mục
                </div>
                {activeBook.coverUrl && (
                  <img
                    src={activeBook.coverUrl}
                    alt={activeBook.title}
                    className="w-28 h-40 object-cover rounded-md border border-[#5F3D23] mx-auto"
                  />
                )}
                <div><strong>Tác giả:</strong> {readData?.creator || activeBook.author}</div>
                <div><strong>NXB / Nguồn:</strong> {readData?.publisher || activeBook.publisher}</div>
                <div><strong>Năm XB:</strong> {readData?.year || activeBook.year}</div>
                <div><strong>Ngôn ngữ:</strong> {activeBook.language}</div>
                <div className="font-mono text-[#CFB48E] break-all">Mã: {activeBook.isbn}</div>
                {(readData?.description || activeBook.summary) && (
                  <p className="text-[#CFB48E] leading-relaxed pt-1 border-t border-[#5F3D23]">
                    {readData?.description || activeBook.summary}
                  </p>
                )}
              </div>
            </aside>
            <div className="lg:col-span-9 rounded-xl bg-white border border-[#5F3D23] overflow-hidden shadow-xs">
              <div className="px-4 py-2 bg-[#2A170D] border-b border-[#5F3D23] flex justify-between items-center text-[#CFB48E]">
                <span>Trình đọc lật trang Internet Archive BookReader (nhúng trực tiếp)</span>
                <a
                  href={`https://archive.org/details/${encodeURIComponent(activeBook.readKey)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F2BE5C] font-bold hover:underline inline-flex items-center gap-1"
                >
                  Mở toàn màn hình <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <iframe
                src={`https://archive.org/embed/${encodeURIComponent(activeBook.readKey)}`}
                title={activeBook.title}
                className="w-full h-[680px] border-0 bg-[#1a120b]"
                allowFullScreen
              />
            </div>
          </div>
        ) : activeBook.readableMode === "wikisource" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <aside className="lg:col-span-3 space-y-3">
              {readData && readData.subpages.length > 0 && (
                <div className="rounded-xl bg-white border border-[#5F3D23] p-3.5 space-y-1.5 max-h-[420px] overflow-y-auto">
                  <div className="font-extrabold text-[#F2BE5C] uppercase pb-1.5 border-b border-[#5F3D23]">
                    Mục lục Chương / Quyển ({readData.subpages.length})
                  </div>
                  {readData.subpages.map((sp) => (
                    <button
                      key={sp.title}
                      type="button"
                      onClick={() => openBookReader(activeBook, sp.title)}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-[#432817] text-[#F3E6CC] cursor-pointer truncate block"
                      title={sp.label}
                    >
                      ▸ {sp.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="rounded-xl bg-white border border-[#5F3D23] p-3.5 space-y-1.5">
                <div className="font-extrabold text-[#F2BE5C] uppercase pb-1.5 border-b border-[#5F3D23]">
                  Hồ sơ Thư mục
                </div>
                <div><strong>Tác giả:</strong> {activeBook.author}</div>
                <div><strong>Nguồn:</strong> {activeBook.publisher}</div>
                <div><strong>Ngôn ngữ:</strong> {activeBook.language}</div>
                <div><strong>Bản quyền:</strong> Phạm vi công cộng (Public Domain)</div>
                {readData && readData.readKey !== activeBook.readKey && (
                  <button
                    type="button"
                    onClick={() => openBookReader(activeBook, activeBook.readKey)}
                    className="mt-2 w-full py-1.5 rounded bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] font-bold cursor-pointer"
                  >
                    ← Quay về trang Mục lục chính
                  </button>
                )}
              </div>
            </aside>

            <div
              className={`lg:col-span-9 rounded-xl border border-[#5F3D23] p-5 sm:p-7 space-y-3 ${
                eyeCare ? "eye-care-surface" : "bg-white"
              }`}
            >
              {readLoading ? (
                <div className="py-12 text-center text-[#CFB48E] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#F2BE5C]" />
                  <span>Đang tải toàn văn từ Wikisource...</span>
                </div>
              ) : readError ? (
                <div className="py-10 text-center space-y-2">
                  <div className="text-[#F2BE5C] font-bold">{readError}</div>
                  <a
                    href={activeBook.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#8E1B22] text-white font-bold"
                  >
                    Đọc trực tiếp trên Wikisource <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : !filteredParas.length ? (
                <div className="py-8 text-center text-[#CFB48E]">
                  Trang này là trang Mục lục tổng hợp. Hãy chọn một chương ở cột <strong>Mục lục Chương / Quyển</strong> bên trái để đọc toàn văn.
                </div>
              ) : (
                filteredParas.map((p, idx) => (
                  <p key={idx} className="sutra-serif text-sm sm:text-base leading-loose">
                    {p}
                  </p>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-white border border-[#5F3D23] p-6 space-y-3">
            <h3 className="text-base font-extrabold sutra-serif text-[#F3E6CC]">{activeBook.title}</h3>
            <p className="text-[#CFB48E] leading-relaxed">{activeBook.summary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
              <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                <div className="text-[#CFB48E]">Tác giả</div>
                <div className="font-bold mt-0.5">{activeBook.author}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                <div className="text-[#CFB48E]">NXB / Năm</div>
                <div className="font-bold mt-0.5">{activeBook.publisher} ({activeBook.year})</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                <div className="text-[#CFB48E]">ISBN</div>
                <div className="font-mono font-bold mt-0.5">{activeBook.isbn}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={activeBook.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#8E1B22] text-white font-bold"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Xem / Mượn sách tại Open Library
              </a>
              <button
                type="button"
                onClick={() => setCiteBook(activeBook)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E0A94A] bg-[#2A170D] font-bold cursor-pointer"
              >
                <Quote className="w-3.5 h-3.5" /> Xuất trích dẫn APA / BibTeX
              </button>
            </div>
          </div>
        )}

        {citeBook && renderCiteModal(citeBook, () => setCiteBook(null), downloadBib, showToast)}
      </div>
    );
  }

  // CHẾ ĐỘ KỆ SÁCH MỞ QUỐC TẾ
  return (
    <div className="space-y-4">
      {/* Thanh tìm kiếm liên hợp kho mở */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch({ shelfId: "" });
        }}
        className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-extrabold text-[#F2BE5C]">
            <Globe className="w-4 h-4" />
            <span>{tx(uiLang, "Tìm kiếm & Đọc trực tiếp từ Kho Sách Phật Học Mở Toàn Cầu", "Search & Read from Global Open Buddhist Libraries", "檢索與線上閱讀全球開放佛學圖書館")}</span>
          </div>
          <span className="text-[11px] text-[#CFB48E]">
            {tx(
              uiLang,
              "Internet Archive (BookReader) · Wikisource Việt & Trung (Toàn văn + Sách nói) · Open Library (ISBN)",
              "Internet Archive (BookReader) · Wikisource (Full text + Audio) · Open Library (ISBN)",
              "Internet Archive · 維基文庫（全文與朗讀）· Open Library（ISBN）"
            )}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tx(uiLang, "Tên sách, tác giả...", "Book title, author...", "書名、作者...")}
            className="w-full sm:flex-1 min-w-0 sm:min-w-[220px] px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] text-sm sm:text-xs"
          />
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as "all" | OpenBookSource)}
            className="w-full sm:w-auto max-w-full px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D]"
          >
            <option value="all">{tx(uiLang, "Tất cả kho mở (4 nguồn)", "All open libraries (4)", "全部開放圖書館（4 來源）")}</option>
            <option value="archive">Internet Archive (BookReader)</option>
            <option value="wikisource-vi">{tx(uiLang, "Wikisource Tiếng Việt", "Vietnamese Wikisource", "越文維基文庫")}</option>
            <option value="wikisource-zh">{tx(uiLang, "Wikisource Tiếng Trung", "Chinese Wikisource", "中文維基文庫")}</option>
            <option value="openlibrary">Open Library (ISBN)</option>
          </select>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as "all" | "vi" | "zh" | "en")}
            className="w-full sm:w-auto max-w-full px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D]"
          >
            <option value="all">{tx(uiLang, "Mọi ngôn ngữ", "All languages", "所有語言")}</option>
            <option value="vi">{tx(uiLang, "Tiếng Việt", "Vietnamese", "越文")}</option>
            <option value="zh">{tx(uiLang, "Hán văn", "Chinese", "漢文")}</option>
            <option value="en">{tx(uiLang, "Tiếng Anh", "English", "英文")}</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>{loading ? tx(uiLang, "Đang tìm...", "Searching...", "搜尋中...") : tx(uiLang, "Tìm sách mở", "Search books", "搜尋書籍")}</span>
          </button>
        </div>

        {/* Tủ sách Phật học tuyển chọn sẵn */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[#CFB48E] font-semibold inline-flex items-center gap-1">
            <BookMarked className="w-3.5 h-3.5 text-[#F2BE5C]" /> {tx(uiLang, "Tủ sách tuyển chọn:", "Curated shelves:", "精選書架：")}
          </span>
          {CURATED_BUDDHIST_SHELVES.map((sh) => (
            <button
              key={sh.id}
              type="button"
              onClick={() => {
                setQuery(sh.query);
                setSource(sh.source);
                setLang(sh.lang);
                runSearch({
                  q: sh.query,
                  src: sh.source,
                  lg: sh.lang,
                  shelfId: sh.id,
                  label: `${sh.label}: ${sh.description}`,
                });
              }}
              className={`px-3 min-h-[44px] sm:min-h-[34px] rounded-full border cursor-pointer transition-colors ${
                activeShelf === sh.id
                  ? "bg-[#8E1B22] text-white border-[#E0A94A] font-bold"
                  : "bg-[#2A170D] border-[#5F3D23] text-[#CFB48E] hover:border-[#E0A94A]"
              }`}
              title={sh.description}
            >
              {sh.label}
            </button>
          ))}
        </div>
      </form>

      <div className="flex flex-wrap justify-between items-center gap-2 px-1 text-[#CFB48E]">
        <span>
          <strong className="text-[#F2BE5C]">{searchedLabel}</strong> ({books.length} {tx(uiLang, "ấn phẩm", "titles", "冊")})
        </span>
      </div>

      {/* Lưới sách mở */}
      {loading ? (
        <div className="rounded-xl bg-white border border-[#5F3D23] p-10 text-center text-[#CFB48E] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#F2BE5C]" />
          <span>{tx(uiLang, "Đang tìm sách từ Internet Archive, Wikisource & Open Library...", "Searching Internet Archive, Wikisource & Open Library...", "正在檢索 Internet Archive、維基文庫與 Open Library...")}</span>
        </div>
      ) : !books.length ? (
        <div className="rounded-xl bg-white border border-[#5F3D23] p-8 text-center text-[#F2BE5C] font-semibold">
          {tx(uiLang, "Không tìm thấy ấn phẩm phù hợp. Hãy thử từ khóa ngắn hơn hoặc chọn một Tủ sách tuyển chọn ở trên.", "No matching books found. Try a shorter query or select a curated shelf above.", "查無符合書籍，請嘗試較短關鍵字或點選上方精選書架。")}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {books.map((bk) => {
            const hasRealIsbn = Boolean(
              bk.isbn &&
                !/^(WIKISOURCE|ARCHIVE|OPENLIB|OL|CBETA|SUTTACENTRAL)-/i.test(bk.isbn.trim()) &&
                /\d/.test(bk.isbn)
            );
            const isChapteredWork =
              bk.readableMode === "wikisource" &&
              (/壇經|Đàn Kinh|法寶壇經|大乘起信論|金剛經/i.test(`${bk.title} ${bk.readKey}`) || bk.id === "ws-zh-tanjing");
            return (
            <div
              key={bk.id}
              className="rounded-xl bg-white border border-[#5F3D23] hover:border-[#E0A94A] p-4 flex flex-col justify-between gap-3 shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  {bk.coverUrl ? (
                    <img
                      src={bk.coverUrl}
                      alt={bk.title}
                      loading="lazy"
                      className="w-14 h-20 object-cover rounded-md border border-[#F5C663]/50 shrink-0 bg-[#2A170D]"
                    />
                  ) : (
                    <div className="w-14 h-20 rounded-md buddhist-banner-bg border border-[#F5C663]/60 p-1.5 flex flex-col justify-between shrink-0 shadow">
                      <span className="font-mono text-[9px] truncate text-[#FFE7A8]">{bk.language}</span>
                      <span className="sutra-serif font-bold text-[11px] leading-tight line-clamp-3 text-[#FFE7A8]">
                        {bk.title.split(" ").slice(0, 3).join(" ")}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[10px] ${SOURCE_BADGE_STYLE[bk.source]}`}>
                      {bk.sourceLabel}
                    </span>
                    <h3 className="text-sm font-extrabold sutra-serif text-[#F3E6CC] leading-snug line-clamp-2">
                      {bk.title}
                    </h3>
                    <div className="text-[#CFB48E] truncate">
                      {tx(uiLang, "Tác giả:", "Author:", "作者：")} <strong>{bk.author}</strong>
                    </div>
                  </div>
                </div>
                <p className="text-[#CFB48E] leading-relaxed line-clamp-3">{bk.summary}</p>
                <div className="pt-1.5 border-t border-[#5F3D23] text-[#CFB48E] space-y-0.5">
                  <div className="truncate">
                    {tx(uiLang, "Nguồn:", "Source:", "來源：")} <strong>{bk.publisher}</strong>
                    {bk.year && bk.year.trim() ? ` (${bk.year.trim()})` : ""}
                  </div>
                  <div className="text-[11px] truncate">
                    {hasRealIsbn ? (
                      <>
                        <span className="font-mono">ISBN: {bk.isbn}</span> · {bk.language}
                      </>
                    ) : (
                      <span>{bk.language}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-1.5 pt-2 border-t border-[#5F3D23]">
                <button
                  type="button"
                  onClick={() => openBookReader(bk)}
                  className="flex-1 min-h-[44px] sm:min-h-[36px] py-1.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {isChapteredWork
                    ? tx(uiLang, "Đọc theo chương", "Read by chapter", "按章節閱讀")
                    : bk.readableMode === "wikisource"
                      ? tx(uiLang, "Đọc Toàn văn", "Read full text", "閱讀全文")
                      : bk.readableMode === "archive-embed"
                        ? tx(uiLang, "Đọc BookReader", "Open BookReader", "線上閱讀")
                        : tx(uiLang, "Xem Hồ sơ", "View record", "檢視書目")}
                </button>
                <button
                  type="button"
                  onClick={() => setCiteBook(bk)}
                  className="px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] font-semibold cursor-pointer"
                  title={tx(uiLang, "Xuất trích dẫn APA / Chicago / BibTeX", "Export APA / Chicago / BibTeX", "匯出 APA / Chicago / BibTeX 引用")}
                >
                  {tx(uiLang, "Trích dẫn", "Cite", "引用")}
                </button>
                <a
                  href={bk.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] inline-flex items-center justify-center"
                  title={tx(uiLang, "Mở trang gốc", "Open original source", "開啟原始來源")}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {citeBook && renderCiteModal(citeBook, () => setCiteBook(null), downloadBib, showToast)}
    </div>
  );
}

function renderCiteModal(
  bk: OpenLibraryBook,
  onClose: () => void,
  downloadBib: (filename: string, content: string) => void,
  showToast: (msg: string) => void
) {
  const apa = `${bk.author}. (${bk.year}). ${bk.title}. ${bk.publisher}. ${bk.externalUrl}`;
  const chi = `${bk.author}. ${bk.title}. ${bk.publisher}, ${bk.year}. ${bk.externalUrl}.`;
  const bibKey = bk.id.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 32);
  const bib = `@book{${bibKey},\n  title={${bk.title}},\n  author={${bk.author}},\n  publisher={${bk.publisher}},\n  year={${bk.year}},\n  isbn={${bk.isbn}},\n  url={${bk.externalUrl}}\n}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="max-w-xl w-full rounded-xl bg-white border border-[#5F3D23] shadow-2xl overflow-hidden text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#8E1B22] text-white font-bold flex justify-between">
          <span className="truncate pr-2">Hồ sơ Thư mục &amp; Trích dẫn: {bk.title}</span>
          <button type="button" onClick={onClose} className="cursor-pointer shrink-0">
            ×
          </button>
        </div>
        <div className="p-4 space-y-3">
          <div className="space-y-1">
            <div className="font-bold text-[#F2BE5C]">Chuẩn APA (7th):</div>
            <div className="p-2.5 rounded bg-[#2A170D] font-mono break-words">{apa}</div>
          </div>
          <div className="space-y-1">
            <div className="font-bold text-[#F2BE5C]">Chuẩn Chicago:</div>
            <div className="p-2.5 rounded bg-[#2A170D] font-mono break-words">{chi}</div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(apa).catch(() => {});
                onClose();
                showToast("Đã sao chép trích dẫn APA!");
              }}
              className="flex-1 py-2 rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
            >
              Sao chép APA
            </button>
            <button
              type="button"
              onClick={() => {
                downloadBib(`${bibKey}.bib`, bib);
                onClose();
              }}
              className="px-4 py-2 rounded border border-[#5F3D23] bg-[#2A170D] font-mono font-bold cursor-pointer"
            >
              Tải .BibTeX
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
