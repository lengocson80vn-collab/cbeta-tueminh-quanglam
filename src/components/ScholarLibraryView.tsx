"use client";

import { EditModal } from "./EditModal";
import { OpenLibraryPanel } from "./OpenLibraryPanel";
import type { AudioTrackPayload } from "./AudioPlayerBar";
import React, { useEffect, useState } from "react";
import { Search, Headphones, BookOpen, Quote, ArrowLeft, Eye, Upload, Globe, Library } from "lucide-react";
import { hasCjk, stripDiacritics } from "@/lib/indic";
import { extractDocxParagraphs } from "@/lib/docx";
import { verifyPassageInDb, type PassageVerificationResult } from "@/lib/search";
import { tx, useUiLang } from "@/lib/ui-i18n";
import type { LibraryBook, MemberAccount, TueMinhDatabase } from "@/types/tueminh";

interface VerifyMeta {
  counts?: {
    localCanon: number;
    localBooks: number;
    cbeta: number;
    suttacentral: number;
  };
  cbetaQueryUsed?: string;
  scLangsQueried?: string[];
}

interface ScholarLibraryViewProps {
  adminArea?: boolean;
  db: TueMinhDatabase;
  initialTab: "finder" | "library" | "addbook";
  initialBookId: string | null;
  user: MemberAccount | null;
  onJumpSutra: (sid: string, pid?: string) => void;
  onListenBook: (book: LibraryBook) => void;
  onPlayAudioTrack?: (track: AudioTrackPayload) => void;
  onDbUpdated: (db: TueMinhDatabase) => void;
  onOpenAuth: () => void;
  showToast: (msg: string) => void;
}

export function ScholarLibraryView({
  adminArea = false,
  db,
  initialTab,
  initialBookId,
  user,
  onJumpSutra,
  onListenBook,
  onPlayAudioTrack,
  onDbUpdated,
  onOpenAuth,
  showToast,
}: ScholarLibraryViewProps) {
  const [uiLang] = useUiLang();
  const [tab, setTab] = useState<"finder" | "library" | "addbook">(initialTab);
  const [pfQuery, setPfQuery] = useState("");
  const [pfScope, setPfScope] = useState<"all" | "canon" | "cbeta" | "pali" | "books">("all");
  const [pfSourceFilter, setPfSourceFilter] = useState<"all" | "cbeta-online" | "suttacentral" | "local">("all");
  const [pfMatches, setPfMatches] = useState<PassageVerificationResult[] | null>(null);
  const [pfMeta, setPfMeta] = useState<VerifyMeta | null>(null);
  const [pfLoading, setPfLoading] = useState(false);

  // Library state: chọn giữa Kho Sách Mở Quốc tế và Kệ sách nội bộ Tuệ Minh
  const [libMode, setLibMode] = useState<"open" | "local">(initialBookId ? "local" : "open");
  const [libSearch, setLibSearch] = useState("");
  const [editBook, setEditBook] = useState<LibraryBook | null>(null);
  const canEdit = adminArea && (user?.role === "admin" || user?.role === "editor");
  const [libTopic, setLibTopic] = useState("all");
  const [activeBookId, setActiveBookId] = useState<string | null>(initialBookId);
  const [bookSearch, setBookSearch] = useState("");
  const [bookTheme, setBookTheme] = useState<"cream" | "white" | "dark">("cream");
  const [citeBookModal, setCiteBookModal] = useState<{ book: LibraryBook; page?: number } | null>(null);

  React.useEffect(() => {
    if (!citeBookModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCiteBookModal(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [citeBookModal]);

  // Upload book form
  const [abTitle, setAbTitle] = useState("Nhập Môn Đối Chiếu A-hàm và Nikāya");
  const [abAuthor, setAbAuthor] = useState("Thích Quảng Lâm (Chủ biên)");
  const [abPub, setAbPub] = useState("NXB Hồng Đức · Trung tâm Tuệ Minh");
  const [abYear, setAbYear] = useState(2026);
  const [abIsbn, setAbIsbn] = useState("978-604-398-412-5");
  const [abTopic, setAbTopic] = useState("Đối chiếu Pāli và Hán");
  const [abSummary, setAbSummary] = useState(
    "Hướng dẫn phương pháp so sánh văn bản giữa tứ bộ A-hàm Hán tạng (CBETA) và ngũ bộ Nikāya tiếng Pāli dành cho Tăng Ni và nhà nghiên cứu."
  );
  const [abChap, setAbChap] = useState("Chương 1: Phương pháp đối chiếu Pāli và Hán");
  const [abPage, setAbPage] = useState(25);
  const [abContent, setAbContent] = useState(
    "Phương pháp đối chiếu song song A-hàm (Hán tạng) và Nikāya (Pāli) giúp nhà nghiên cứu nhận diện rõ tầng văn bản nguyên thủy nhất của lời Phật dạy.\nKhi tra cứu trích dẫn học thuật, học giả cần ghi rõ mã tạng CBETA (số tập, số kinh, trang, cột, dòng) song song với ký hiệu Nikāya và số trang bản in."
  );

  const runVerify = async (qOverride?: string, scopeOverride?: typeof pfScope) => {
    const q = (qOverride ?? pfQuery).trim();
    const sc = scopeOverride ?? pfScope;
    const minLen = hasCjk(q) ? 2 : 3;
    if (q.length < minLen) {
      showToast("Vui lòng nhập hoặc dán ít nhất 2 chữ Hán hoặc 3 ký tự để truy tìm xuất xứ!");
      return;
    }
    setPfLoading(true);
    setPfSourceFilter("all");
    const fallbackScope: "all" | "canon" | "books" = sc === "books" ? "books" : sc === "all" ? "all" : "canon";
    try {
      const params = new URLSearchParams({ q, scope: sc });
      const res = await fetch(`/api/scholar/verify?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPfMatches(data.matches || []);
        setPfMeta(data.meta || null);
      } else {
        setPfMatches(verifyPassageInDb(db, q, fallbackScope));
        setPfMeta(null);
      }
    } catch {
      setPfMatches(verifyPassageInDb(db, q, fallbackScope));
      setPfMeta(null);
    } finally {
      setPfLoading(false);
    }
  };

  const downloadBib = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "application/x-bibtex;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Đã tải file BibTeX (.bib) cho Zotero / EndNote / LaTeX!");
  };

  const handleBookDocx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const paras = await extractDocxParagraphs(f);
      setAbContent(paras.join("\n"));
      showToast(`Đã đọc ${paras.length} đoạn từ file “${f.name}”!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lỗi đọc file .docx");
    }
    e.target.value = "";
  };

  const handlePublishBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || (user.role !== "admin" && user.role !== "editor")) {
      showToast("Cần đăng nhập quyền Admin / Dịch giả để xuất bản sách mới!");
      onOpenAuth();
      return;
    }
    const res = await fetch("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: abTitle,
        author: abAuthor,
        publisher: abPub,
        year: abYear,
        isbn: abIsbn,
        topic: abTopic,
        summary: abSummary,
        chapter: abChap,
        startPage: abPage,
        content: abContent,
        publisherName: user.name,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Lỗi xuất bản sách");
      return;
    }
    onDbUpdated(data.db);
    setActiveBookId(data.book.id);
    setTab("library");
    showToast(`Đã đưa “${data.book.title}” lên Thư viện Online & lập chỉ mục Học giả!`);
  };

  const sendBook = async (method: "PUT" | "DELETE", payload: Record<string, string>) => {
    const res = await fetch("/api/books", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Chưa lưu được, vui lòng thử lại.");
      return false;
    }
    onDbUpdated(data.db);
    showToast(method === "PUT" ? "Đã lưu thay đổi." : "Đã xoá sách.");
    return true;
  };

  const deleteBook = async (book: LibraryBook) => {
    if (!window.confirm(`Xoá hẳn sách “${book.title}”? Không lấy lại được.`)) return;
    if (await sendBook("DELETE", { id: book.id })) setActiveBookId(null);
  };

  const adminButtons = (book: LibraryBook) =>
    canEdit && (
      <>
        <button type="button" onClick={() => setEditBook(book)} className="px-2.5 py-1.5 rounded-lg border border-[#E0A94A] font-bold cursor-pointer">
          Sửa
        </button>
        <button type="button" onClick={() => deleteBook(book)} className="px-2.5 py-1.5 rounded-lg border border-red-400 text-red-300 font-bold cursor-pointer">
          Xoá
        </button>
      </>
    );

  const filteredBooks = db.books.filter((bk) => {
    if (libTopic !== "all" && bk.topic !== libTopic) return false;
    const q = stripDiacritics(libSearch.trim());
    if (!q) return true;
    return stripDiacritics(
      `${bk.title} ${bk.author} ${bk.publisher} ${bk.isbn} ${bk.year} ${bk.summary} ${bk.pages.map((p) => p.text).join(" ")}`
    ).includes(q);
  });

  const activeBook = db.books.find((b) => b.id === activeBookId) || null;

  return (
    <div className="max-w-[1340px] w-full mx-auto px-4 py-5 space-y-4 text-xs">
      {/* Top Bar */}
      <div className="rounded-xl bg-white border border-[#5F3D23] p-4 sm:p-5 flex flex-wrap justify-between items-center gap-3 shadow-xs">
        <div>
          <span className="px-2 py-0.5 rounded bg-[#8E1B22] text-white font-bold uppercase text-[10px]">
            {tx(uiLang, "Không gian Học giả Nghiên cứu & Thư viện Số", "Scholarly Research & Digital Library", "佛學研究空間與數位圖書館")}
          </span>
          <h1 className="text-lg sm:text-xl font-extrabold sutra-serif text-[#F3E6CC] mt-1">
            {tx(uiLang, "Truy Tìm Xuất Xứ Đoạn Kinh & Thư Viện Sách Phật Học Online", "Passage Finder & Online Buddhist Library", "經文出處考據與線上佛學圖書館")}
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:inline-flex gap-1.5 w-full sm:w-auto rounded-lg border border-[#5F3D23] bg-[#2A170D] p-1">
          <button
            type="button"
            onClick={() => setTab("finder")}
            className={`px-3 min-h-[44px] sm:min-h-[38px] rounded-md font-bold cursor-pointer text-left sm:text-center leading-snug ${
              tab === "finder" ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
            }`}
          >
            {tx(uiLang, "1. Truy tìm Xuất xứ Đoạn kinh", "1. Passage Finder", "1. 經文出處考據")}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("library");
              setActiveBookId(null);
            }}
            className={`px-3 min-h-[44px] sm:min-h-[38px] rounded-md font-bold cursor-pointer text-left sm:text-center leading-snug ${
              tab === "library" ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
            }`}
          >
            {tx(uiLang, `2. Thư viện Sách Online (${db.books.length} + Kho Mở)`, `2. Online Library (${db.books.length} + Open)`, `2. 線上圖書館（${db.books.length} + 開放館藏）`)}
          </button>
          {canEdit && (
          <button
            type="button"
            onClick={() => setTab("addbook")}
            className={`px-3 min-h-[44px] sm:min-h-[38px] rounded-md font-bold cursor-pointer text-left sm:text-center leading-snug ${
              tab === "addbook" ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
            }`}
          >
            3. Đưa Sách mới vào Kho (Admin)
          </button>
          )}
        </div>
      </div>

      {/* TAB 1: PASSAGE VERIFIER (LIÊN HỢP: TUỆ MINH + CBETA 26 TẠNG + SUTTACENTRAL PĀLI) */}
      {tab === "finder" && (
        <div className="space-y-4">
          <div className="rounded-xl bg-white border border-[#5F3D23] p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <strong className="text-sm text-[#F2BE5C]">
                {tx(uiLang, "Dán một đoạn kinh hoặc câu trích dẫn (Hán, Việt, Pāli, Anh):", "Paste a scripture passage or quote (Chinese, Vietnamese, Pāli, English):", "貼上經文或引文（漢、越、巴利、英文）：")}
              </strong>
              <select
                value={pfScope}
                onChange={(e) => setPfScope(e.target.value as typeof pfScope)}
                className="w-full sm:w-auto max-w-full min-h-[44px] sm:min-h-[38px] px-2.5 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] text-xs"
              >
                <option value="all">{tx(uiLang, "Quét tất cả (CBETA + Pāli + Sách)", "Search all (CBETA + Pāli + Books)", "全部檢索（CBETA + 巴利 + 書籍）")}</option>
                <option value="canon">{tx(uiLang, "Chỉ Đại Tạng Kinh (CBETA + Pāli)", "Scriptures only (CBETA + Pāli)", "僅檢索大藏經（CBETA + 巴利）")}</option>
                <option value="cbeta">{tx(uiLang, "Chỉ CBETA (26 Tạng · 4.921 bộ)", "CBETA only (26 Canons · 4,921 works)", "僅 CBETA（26 藏 · 4,921 部）")}</option>
                <option value="pali">{tx(uiLang, "Chỉ Kinh Pāli Nikāya (SuttaCentral)", "Pāli Nikāya only (SuttaCentral)", "僅巴利尼柯耶（SuttaCentral）")}</option>
                <option value="books">{tx(uiLang, "Chỉ Kệ sách Tuệ Minh", "Tue Minh Bookshelf only", "僅慧明書架")}</option>
              </select>
            </div>

            <textarea
              rows={3}
              value={pfQuery}
              onChange={(e) => setPfQuery(e.target.value)}
              placeholder={tx(uiLang, "Dán câu kinh (Hán, Việt, Pāli hoặc Anh)...", "Paste passage (Chinese, Vi, Pāli, or En)...", "貼上經句（漢、越、巴利或英文）...")}
              className="w-full p-3 rounded-lg border border-[#5F3D23] bg-[#2A170D] sutra-serif text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#8E1B22]"
            />

            <div className="flex flex-wrap justify-between items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[#CFB48E] font-semibold">{tx(uiLang, "Thử dán mẫu:", "Sample quotes:", "範例測試：")}</span>
                {[
                  { lbl: tx(uiLang, "Pháp Hoa (Hán CBETA)", "Lotus Sutra (CBETA)", "法華經（CBETA）"), txt: "諸佛世尊唯以一大事因緣故出現於世" },
                  { lbl: tx(uiLang, "Tâm Kinh (Hán CBETA)", "Heart Sutra (CBETA)", "心經（CBETA）"), txt: "照見五蘊皆空，度一切苦厄" },
                  { lbl: tx(uiLang, "Nikāya (Việt · SuttaCentral)", "Nikāya (Vietnamese)", "尼柯耶（越文）"), txt: "ví dụ chiếc bè" },
                  { lbl: tx(uiLang, "Pāli gốc (SuttaCentral)", "Pāli root (SuttaCentral)", "巴利原典（SuttaCentral）"), txt: "Sabbe saṅkhārā aniccā ti" },
                  { lbl: tx(uiLang, "Sách: Khảo luận Bát-nhã", "Book: Prajñā Treatise", "書籍：般若論述"), txt: "tánh không không phải là hư vô đoạn diệt mà là duyên khởi vô tự tánh" },
                ].map((sm) => (
                  <button
                    key={sm.lbl}
                    type="button"
                    onClick={() => {
                      setPfQuery(sm.txt);
                      runVerify(sm.txt);
                    }}
                    className="px-3 min-h-[44px] sm:min-h-[32px] rounded-full bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer"
                  >
                    {sm.lbl}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => runVerify()}
                disabled={pfLoading}
                className="inline-flex items-center gap-1.5 px-5 min-h-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer disabled:opacity-60"
              >
                <Search className="w-4 h-4" />
                <span>
                  {pfLoading
                    ? tx(uiLang, "Đang đối chiếu liên tạng...", "Verifying across canons...", "正在跨藏比對中...")
                    : tx(uiLang, "Truy tìm Xuất xứ & Trích dẫn", "Verify Origin & Citations", "考據出處與生成引用")}
                </span>
              </button>
            </div>
          </div>

          {pfMatches === null ? (
            <div className="rounded-xl bg-white border border-[#5F3D23] p-6 text-center text-[#CFB48E] space-y-1.5">
              <div>
                {tx(
                  uiLang,
                  "Dán đoạn văn bất kỳ (chữ Hán Phồn/Giản, tiếng Việt Nikāya, Pāli hoặc tiếng Anh) vào khung trên hoặc nhấn một nút mẫu.",
                  "Paste any passage (Traditional/Simplified Chinese, Vietnamese Nikāya, Pāli, or English) above or pick a sample quote.",
                  "請於上方貼上任意經文（繁／簡體中文、越文尼柯耶、巴利文或英文），或點選範例按鈕。"
                )}
              </div>
              <div className="text-[11px]">
                {tx(
                  uiLang,
                  "Hệ thống tự động quét đồng thời Toàn tạng CBETA (26 Tạng · 4.921 bộ), Kinh tạng Pāli và Nikāya (SuttaCentral) và Kho Sách Tuệ Minh để trả về đúng số trang, cột, dòng và trích dẫn CBETA / APA / Chicago / BibTeX.",
                  "Simultaneously scans all 26 CBETA canons (4,921 works), Pāli Nikāyas (SuttaCentral), and Tue Minh Library to return exact page/column/line citations in CBETA, APA, Chicago, and BibTeX.",
                  "系統同步掃描 CBETA 全藏（26 藏 · 4,921 部）、巴利尼柯耶（SuttaCentral）與慧明書庫，回傳精確頁欄行號及 CBETA / APA / Chicago / BibTeX 引用格式。"
                )}
              </div>
            </div>
          ) : !pfMatches.length ? (
            <div className="rounded-xl bg-white border border-[#5F3D23] p-6 text-center text-[#F2BE5C] font-semibold">
              {tx(
                uiLang,
                "Không tìm thấy đoạn văn khớp trong các kho đã chọn. Hãy thử rút gọn còn 1 câu ngắn hoặc đổi phạm vi quét.",
                "No matching passages found in the selected corpora. Try a shorter clause or broaden the scope.",
                "在選定書庫中查無符合段落，請縮短檢索句或切換搜尋範圍。"
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Thanh thống kê & lọc nhanh theo nguồn */}
              <div className="rounded-xl bg-white border border-[#5F3D23] px-4 py-2.5 flex flex-wrap justify-between items-center gap-2">
                <div className="text-[#CFB48E]">
                  {tx(uiLang, "Tìm thấy", "Found", "共找到")} <strong className="text-[#F2BE5C]">{pfMatches.length}</strong>{" "}
                  {tx(uiLang, "xuất xứ khớp", "matching sources", "筆相符出處")}
                  {pfMeta?.cbetaQueryUsed ? (
                    <span className="ml-2 text-[11px]">
                      · CBETA: <span className="font-mono text-[#F3E6CC]">{pfMeta.cbetaQueryUsed}</span>
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: "all" as const, lbl: `${tx(uiLang, "Tất cả", "All", "全部")} (${pfMatches.length})` },
                    {
                      key: "cbeta-online" as const,
                      lbl: `CBETA (${pfMatches.filter((x) => x.sourceType === "cbeta-online").length})`,
                    },
                    {
                      key: "suttacentral" as const,
                      lbl: `Pāli · SuttaCentral (${pfMatches.filter((x) => x.sourceType === "suttacentral").length})`,
                    },
                    {
                      key: "local" as const,
                      lbl: `${tx(uiLang, "Kho Tuệ Minh", "Tue Minh", "慧明書庫")} (${pfMatches.filter((x) => x.sourceType === "canon" || x.sourceType === "book").length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setPfSourceFilter(f.key)}
                      className={`px-3 min-h-[44px] sm:min-h-[32px] rounded-full border cursor-pointer ${
                        pfSourceFilter === f.key
                          ? "bg-[#8E1B22] text-white border-[#E0A94A] font-bold"
                          : "bg-[#2A170D] border-[#5F3D23] text-[#CFB48E] hover:border-[#E0A94A]"
                      }`}
                    >
                      {f.lbl}
                    </button>
                  ))}
                </div>
              </div>

              {pfMatches
                .filter((m) => {
                  if (pfSourceFilter === "all") return true;
                  if (pfSourceFilter === "local") return m.sourceType === "canon" || m.sourceType === "book";
                  return m.sourceType === pfSourceFilter;
                })
                .map((m, idx) => {
                  const badgeText =
                    m.sourceBadge ||
                    (m.sourceType === "cbeta-online"
                      ? "Đại Tạng Kinh CBETA (26 Tạng)"
                      : m.sourceType === "suttacentral"
                        ? "Kinh tạng Pāli · SuttaCentral"
                        : m.sourceType === "canon"
                          ? "Đại Tạng Kinh Tuệ Minh"
                          : "Thư viện Sách Phật học");
                  const badgeClass =
                    m.sourceType === "suttacentral"
                      ? "bg-emerald-900/90 text-emerald-100 border border-emerald-500/40"
                      : m.sourceType === "cbeta-online"
                        ? "bg-amber-900/90 text-amber-100 border border-amber-500/40"
                        : "bg-[#8E1B22] text-white";

                  return (
                    <div key={idx} className="rounded-xl bg-white border border-[#5F3D23] p-4 sm:p-5 space-y-3 shadow-xs">
                      <div className="flex flex-wrap justify-between items-start gap-2 pb-2.5 border-b border-[#5F3D23]">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded font-bold ${badgeClass}`}>
                              {badgeText}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#432817] text-[#F2BE5C] font-bold">
                              {m.matchMode === "term"
                                ? (() => {
                                    const termClean = m.matchedField
                                      .replace(/^Khớp theo thuật ngữ\s*:?\s*/i, "")
                                      .replace(/^\(|\)$/g, "")
                                      .trim();
                                    return tx(
                                      uiLang,
                                      `Khớp theo thuật ngữ: ${termClean || m.matchedField}`,
                                      `Term match: ${termClean || m.matchedField}`,
                                      `術語比對：${termClean || m.matchedField}`
                                    );
                                  })()
                                : tx(
                                    uiLang,
                                    `Độ khớp ${m.score}% · ${m.matchedField}`,
                                    `${m.score}% match · ${m.matchedField}`,
                                    `吻合度 ${m.score}% · ${m.matchedField}`
                                  )}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold sutra-serif text-[#F3E6CC] mt-1">{m.title}</h3>
                          <div className="text-[#CFB48E]">{m.subtitle}</div>
                        </div>

                        {m.href ? (
                          <a
                            href={m.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 min-h-[44px] sm:min-h-[36px] inline-flex items-center rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
                          >
                            {tx(uiLang, "Mở đúng trang gốc ▸", "Open source page ▸", "開啟原典位置 ▸")}
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (m.sourceType === "canon" && m.sutraId) onJumpSutra(m.sutraId, m.paraId);
                              else if (m.bookId) {
                                setLibMode("local");
                                setActiveBookId(m.bookId);
                                setTab("library");
                              }
                            }}
                            className="px-3.5 min-h-[44px] sm:min-h-[36px] inline-flex items-center rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
                          >
                            {tx(uiLang, "Mở đúng trang gốc ▸", "Open source page ▸", "開啟原典位置 ▸")}
                          </button>
                        )}
                      </div>

                      {/* Scholarly Bibliographic Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        <div className="p-2.5 rounded-lg bg-[#FFF8EB] border border-[#D4B47C] text-[#23150B]">
                          <div className="text-[#6B4A2E] font-medium">
                            {tx(uiLang, "Vị trí chính xác (Số trang / Cột / Dòng)", "Exact Location (Page / Column / Line)", "精確位置（頁 / 欄 / 行）")}
                          </div>
                          <div className="font-bold text-[#8E1B22] mt-0.5">{m.location}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                          <div className="text-[#CFB48E]">{tx(uiLang, "Tác giả / Dịch giả", "Author / Translator", "作者 / 譯者")}</div>
                          <div className="font-bold mt-0.5">{m.author}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                          <div className="text-[#CFB48E]">{tx(uiLang, "Nhà xuất bản / Nguồn tạng", "Publisher / Canon", "出版社 / 典藏來源")}</div>
                          <div className="font-bold mt-0.5">{m.publisher}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                          <div className="text-[#CFB48E]">{tx(uiLang, "Năm xuất bản / Niên đại", "Year / Era", "出版年份 / 朝代")}</div>
                          <div className="font-bold mt-0.5">{m.year}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] sm:col-span-2">
                          <div className="text-[#CFB48E]">{tx(uiLang, "Mã định danh chuẩn / ISBN", "Standard Identifier / ISBN", "標準編號 / ISBN")}</div>
                          <div className="font-mono font-semibold mt-0.5">{m.isbn}</div>
                        </div>
                      </div>

                      <div
                        className={`p-3 rounded-lg bg-[#2A170D] border-l-4 border-[#E0A94A] text-sm leading-relaxed ${
                          m.sourceType === "suttacentral" ? "pali-text" : m.sourceType === "cbeta-online" ? "han-text" : "sutra-serif"
                        }`}
                      >
                        “{m.snippet}”
                      </div>

                      <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
                        <span className="font-bold text-[#CFB48E]">
                          {tx(uiLang, "Sao chép trích dẫn học thuật cho bài nghiên cứu:", "Copy academic citation:", "複製學術引用格式：")}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {(["cbeta", "apa", "chicago"] as const).map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(m.cites[fmt]).catch(() => {});
                                showToast(tx(uiLang, `Đã sao chép trích dẫn chuẩn ${fmt.toUpperCase()}!`, `Copied ${fmt.toUpperCase()} citation!`, `已複製 ${fmt.toUpperCase()} 引用格式！`));
                              }}
                              className="px-3 min-h-[44px] sm:min-h-[34px] rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] font-bold uppercase cursor-pointer"
                            >
                              {fmt === "cbeta" && m.sourceType === "suttacentral" ? "NIKĀYA" : fmt}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => downloadBib(`trich_dan_${idx + 1}.bib`, m.cites.bib)}
                            className="px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#8E1B22] text-white font-mono font-bold cursor-pointer"
                          >
                            {tx(uiLang, "Tải .BibTeX", "Download .BibTeX", "下載 .BibTeX")}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ONLINE BUDDHIST BOOK LIBRARY & BOOK READER */}
      {tab === "library" && (
        <div className="space-y-4">
          {/* Thanh chuyển đổi giữa Thư viện Mở Quốc tế và Kệ sách nội bộ Tuệ Minh */}
          {!activeBook && (
            <div className="rounded-xl bg-white border border-[#5F3D23] p-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="grid grid-cols-1 sm:inline-flex gap-1 w-full sm:w-auto rounded-lg border border-[#5F3D23] bg-[#2A170D] p-1">
                <button
                  type="button"
                  onClick={() => setLibMode("open")}
                  className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] sm:min-h-[36px] rounded-md font-bold cursor-pointer text-left leading-snug ${
                    libMode === "open" ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span>{tx(uiLang, "Thư viện Mở Quốc tế (Archive · Wikisource)", "Open International Library (Archive · Wikisource)", "國際開放圖書館（Archive · 維基文庫）")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLibMode("local")}
                  className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] sm:min-h-[36px] rounded-md font-bold cursor-pointer text-left leading-snug ${
                    libMode === "local" ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
                  }`}
                >
                  <Library className="w-3.5 h-3.5 shrink-0" />
                  <span>{tx(uiLang, `Kệ sách Tuệ Minh (${db.books.length})`, `Tue Minh Bookshelf (${db.books.length})`, `慧明書架（${db.books.length}）`)}</span>
                </button>
              </div>
              <span className="text-[11px] text-[#CFB48E] px-1">
                {libMode === "open"
                  ? tx(uiLang, "Đọc trực tiếp ấn phẩm Phật học quốc tế và tra cứu thư mục ISBN", "Read international Buddhist books online and check ISBN metadata", "線上閱讀國際佛學書籍並查閱 ISBN 書目")
                  : tx(uiLang, "Ấn phẩm biên soạn, đối chiếu song ngữ và sách nói 5 ngôn ngữ", "Edited works, bilingual studies, and 5-language audiobooks", "慧明編譯著作、雙語對照與五語有聲書")}
              </span>
            </div>
          )}

          {libMode === "open" && !activeBook ? (
            <OpenLibraryPanel onListenBook={onListenBook} onPlayAudioTrack={onPlayAudioTrack} showToast={showToast} />
          ) : !activeBook ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-white border border-[#5F3D23] p-3.5 sm:p-4 flex flex-col sm:flex-row flex-wrap gap-2">
              <input
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder={tx(uiLang, "Tên sách, tác giả...", "Book title, author...", "書名、作者...")}
                className="w-full sm:flex-1 min-w-0 px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] text-sm sm:text-xs"
              />
              <select
                value={libTopic}
                onChange={(e) => setLibTopic(e.target.value)}
                className="w-full sm:w-auto max-w-full px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D]"
              >
                <option value="all">{tx(uiLang, "Tất cả Chủ đề", "All Topics", "全部主題")}</option>
                <option value="Nghiên cứu Kinh điển">{tx(uiLang, "Nghiên cứu Kinh điển", "Scripture Studies", "經典研究")}</option>
                <option value="Đối chiếu Pāli và Hán">{tx(uiLang, "Đối chiếu Pāli và Hán", "Pāli & Chinese Comparison", "巴漢對照")}</option>
                <option value="Thiền học & Thực hành">{tx(uiLang, "Thiền học & Thực hành", "Meditation & Practice", "禪學與實修")}</option>
                <option value="Lịch sử Phật giáo">{tx(uiLang, "Lịch sử Phật giáo", "Buddhist History", "佛教史")}</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBooks.map((bk) => {
                const isPartial = bk.pages.length < bk.totalPages;
                return (
                <div
                  key={bk.id}
                  className="rounded-xl bg-white border border-[#5F3D23] hover:border-[#E0A94A] p-4 flex flex-col justify-between gap-3 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-20 rounded-md buddhist-banner-bg border border-[#F5C663]/60 p-1.5 flex flex-col justify-between shrink-0 shadow">
                        <span className="font-mono text-[10px] text-[#FFE7A8]">{bk.year}</span>
                        <span className="sutra-serif font-bold text-[11px] leading-tight line-clamp-3 text-[#FFE7A8]">
                          {bk.title.split(" ").slice(0, 3).join(" ")}
                        </span>
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <span className="px-2 py-0.5 rounded-full bg-[#432817] text-[#F2BE5C] font-bold text-[10px]">
                          {bk.topic}
                        </span>
                        <h3 className="text-sm font-extrabold sutra-serif text-[#F3E6CC] leading-snug pt-0.5">
                          {bk.title}
                        </h3>
                        <div className="text-[#CFB48E]">
                          Tác giả: <strong>{bk.author}</strong>
                        </div>
                      </div>
                    </div>
                    <p className="text-[#CFB48E] leading-relaxed">{bk.summary}</p>
                    <div className="pt-1.5 border-t border-[#5F3D23] text-[#CFB48E] space-y-0.5">
                      <div>
                        NXB: <strong>{bk.publisher}</strong> ({bk.place}, {bk.year}) ·{" "}
                        <strong>{isPartial ? `Trích ${bk.pages.length} đoạn` : `${bk.pages.length} trang`}</strong>
                      </div>
                      <div className="font-mono">ISBN: {bk.isbn}</div>
                    </div>
                  </div>

                  <div className="flex gap-1.5 pt-2 border-t border-[#5F3D23]">
                    <button
                      type="button"
                      onClick={() => setActiveBookId(bk.id)}
                      className="flex-1 min-h-[44px] sm:min-h-[36px] py-1.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Đọc Online
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveBookId(bk.id);
                        onListenBook(bk);
                      }}
                      className="px-3 min-h-[44px] sm:min-h-[36px] py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Headphones className="w-3.5 h-3.5" /> Nghe
                    </button>
                    <button
                      type="button"
                      onClick={() => setCiteBookModal({ book: bk })}
                      className="px-3 min-h-[44px] sm:min-h-[36px] py-1.5 rounded-lg border border-[#5F3D23] bg-[#2A170D] font-semibold cursor-pointer"
                    >
                      Chi tiết
                    </button>
                    {adminButtons(bk)}
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl bg-white border border-[#5F3D23] px-4 py-3 flex flex-wrap justify-between items-center gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveBookId(null)}
                  className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[36px] rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] font-semibold cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Kệ sách
                </button>
                <div className="min-w-0">
                  <div className="font-extrabold text-sm sutra-serif break-words">{activeBook.title}</div>
                  <div className="text-[#CFB48E] break-words">
                    {activeBook.author} · {activeBook.publisher} ({activeBook.year}) · ISBN {activeBook.isbn}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder="Tìm trong sách..."
                  className="w-40 px-2.5 min-h-[44px] sm:min-h-[34px] rounded border border-[#5F3D23] bg-[#2A170D]"
                />
                <div className="inline-flex items-center rounded border border-[#D4B47C] bg-[#FAF4E8] p-0.5 text-xs">
                  {(
                    [
                      ["cream", tx(uiLang, "Giấy kem", "Cream", "米色紙")],
                      ["white", tx(uiLang, "Trắng tinh", "White", "純白")],
                      ["dark", tx(uiLang, "Ban đêm", "Dark", "夜間")],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setBookTheme(val)}
                      className={`inline-flex items-center gap-1 px-2.5 min-h-[44px] sm:min-h-[32px] rounded font-semibold cursor-pointer ${
                        bookTheme === val
                          ? "bg-[#8E1B22] text-white shadow-xs"
                          : "text-[#4A250E] hover:bg-[#EFE2C6]"
                      }`}
                    >
                      {val === "cream" && <Eye className="w-3.5 h-3.5" />}
                      {lbl}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onListenBook(activeBook)}
                  className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#D97706] hover:bg-[#B45309] text-white font-bold cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5" /> Nghe Sách nói
                </button>
                <button
                  type="button"
                  onClick={() => setCiteBookModal({ book: activeBook })}
                  className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
                >
                  <Quote className="w-3.5 h-3.5" /> APA / BibTeX
                </button>
                {adminButtons(activeBook)}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <aside className="lg:col-span-3 space-y-3">
                <div className="rounded-xl bg-white border border-[#5F3D23] p-3.5 space-y-1.5">
                  <div className="font-extrabold text-[#F2BE5C] uppercase pb-1.5 border-b border-[#5F3D23]">
                    Mục lục Sách
                  </div>
                  {(() => {
                    // B22: Gộp các dòng mục lục "(tiếp theo)" trùng lặp liên tiếp thành 1 mục có khoảng trang
                    const groups: { title: string; startPage: number; endPage: number }[] = [];
                    for (const pg of activeBook.pages) {
                      const base = pg.chapter.replace(/\s*\(tiếp theo\)\s*$/i, "").trim();
                      const last = groups[groups.length - 1];
                      if (last && last.title === base) {
                        last.endPage = pg.page;
                      } else {
                        groups.push({ title: base, startPage: pg.page, endPage: pg.page });
                      }
                    }
                    return groups.map((g) => (
                      <button
                        key={`${g.title}-${g.startPage}`}
                        type="button"
                        onClick={() => {
                          const el = document.querySelector(`[data-book-page="${g.startPage}"]`);
                          el?.scrollIntoView({ behavior: "smooth", block: "center" });
                        }}
                        className="w-full text-left px-2 py-2 min-h-[40px] rounded hover:bg-[#432817] flex justify-between gap-2 cursor-pointer"
                      >
                        <span className="break-words">{g.title}</span>
                        <span className="font-mono font-bold text-[#F2BE5C] shrink-0">
                          {g.startPage === g.endPage ? `tr.${g.startPage}` : `tr.${g.startPage}–${g.endPage}`}
                        </span>
                      </button>
                    ));
                  })()}
                </div>

                <div className="rounded-xl bg-white border border-[#5F3D23] p-3.5 space-y-1.5">
                  <div className="font-extrabold text-[#F2BE5C] uppercase pb-1.5 border-b border-[#5F3D23]">
                    Hồ sơ Thư mục
                  </div>
                  <div><strong>Tác giả:</strong> {activeBook.author}</div>
                  <div><strong>NXB:</strong> {activeBook.publisher} ({activeBook.place})</div>
                  <div><strong>Năm XB:</strong> {activeBook.year} · {activeBook.edition}</div>
                  <div>
                    <strong>Nội dung hiện có:</strong>{" "}
                    {activeBook.pages.length < activeBook.totalPages
                      ? `Trích ${activeBook.pages.length} đoạn`
                      : `${activeBook.pages.length} trang`}
                  </div>
                  <div className="font-mono text-[#CFB48E]">ISBN: {activeBook.isbn}</div>
                </div>
              </aside>

              <div
                className={`lg:col-span-9 rounded-xl border p-4 sm:p-7 space-y-5 ${
                  bookTheme === "dark"
                    ? "bg-[#1C1410] border-[#4A3525] text-[#F5EAD6]"
                    : bookTheme === "white"
                      ? "bg-[#FFFFFF] border-[#E0CFA9] text-[#1E140C]"
                      : "bg-[#FAF3E3] border-[#DFC9A4] text-[#23150B]"
                }`}
              >
                {(() => {
                  const matchedPages = activeBook.pages.filter(
                    (pg) =>
                      !bookSearch.trim() ||
                      stripDiacritics(`${pg.chapter} ${pg.text} trang ${pg.page}`).includes(stripDiacritics(bookSearch))
                  );
                  if (bookSearch.trim() && matchedPages.length === 0) {
                    return (
                      <div role="status" className="rounded-xl border border-[#D4B47C] bg-[#FFF8EB] p-4 text-sm font-semibold text-[#7A3E00]">
                        {tx(
                          uiLang,
                          `Không tìm thấy nội dung khớp với “${bookSearch.trim()}” trong sách này.`,
                          `No passages matching “${bookSearch.trim()}” in this book.`,
                          `本書中查無符合「${bookSearch.trim()}」的內容。`
                        )}
                      </div>
                    );
                  }
                  const isExcerptBook = activeBook.pages.length < activeBook.totalPages;
                  return matchedPages.map((pg) => {
                    const seqIdx = activeBook.pages.indexOf(pg) + 1;
                    return (
                    <article
                      key={pg.page}
                      data-book-page={pg.page}
                      className={`rounded-xl p-4 sm:p-5 border space-y-2.5 ${
                        bookTheme === "dark"
                          ? "bg-[#261B15] border-[#4F3928] text-[#F5EAD6]"
                          : bookTheme === "white"
                            ? "bg-[#FCFBF8] border-[#E6DAC2] text-[#1E140C]"
                            : "bg-[#FFFDF7] border-[#E3D1AE] text-[#23150B]"
                      }`}
                    >
                      <div
                        className={`flex flex-wrap justify-between items-center gap-2 pb-2 border-b ${
                          bookTheme === "dark" ? "border-[#4F3928]" : "border-[#E6D5B4]"
                        }`}
                      >
                        <strong className={bookTheme === "dark" ? "text-[#F5C663]" : "text-[#8E1B22]"}>
                          {pg.chapter}
                        </strong>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono px-2 py-0.5 rounded border text-xs ${
                              bookTheme === "dark"
                                ? "bg-[#1C1410] border-[#5F432E] text-[#E6D3B3]"
                                : "bg-[#FAF4E8] border-[#D4B47C] text-[#4A250E]"
                            }`}
                          >
                            {isExcerptBook
                              ? `${tx(uiLang, "Đoạn", "Excerpt", "節錄")} ${seqIdx} / ${activeBook.pages.length}${
                                  pg.page !== seqIdx ? ` · ${tx(uiLang, "tr.", "p.", "頁")} ${pg.page}` : ""
                                }`
                              : `${tx(uiLang, "Trang", "Page", "頁")} ${pg.page} / ${activeBook.pages.length}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCiteBookModal({ book: activeBook, page: pg.page })}
                            className={`font-bold hover:underline cursor-pointer text-xs min-h-[44px] sm:min-h-[28px] px-1 ${
                              bookTheme === "dark" ? "text-[#F5C663]" : "text-[#8E1B22]"
                            }`}
                          >
                            {tx(uiLang, "Trích dẫn trang này", "Cite this page", "引用本頁")}
                          </button>
                        </div>
                      </div>
                      <p
                        className={`sutra-serif text-base leading-loose whitespace-pre-line ${
                          bookTheme === "dark" ? "text-[#F5EAD6]" : "text-[#23150B]"
                        }`}
                      >
                        {pg.text}
                      </p>
                    </article>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* TAB 3: ADMIN UPLOAD NEW BOOK */}
      {tab === "addbook" && (
        <form onSubmit={handlePublishBook} className="rounded-xl bg-white border border-[#5F3D23] p-5 space-y-3.5 shadow-xs">
          <div>
            <h2 className="text-base font-extrabold text-[#F2BE5C]">
              Đưa Sách Phật Học Mới Lên Thư Viện Online &amp; Tự Động Lập Chỉ Mục Học Giả
            </h2>
            <p className="text-[#CFB48E]">
              Sau khi lưu, sách lập tức đọc được online, nghe được Sách nói 5 ngôn ngữ và học giả có thể dán đoạn văn để truy xuất chính xác số trang.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="space-y-1"><span className="font-semibold">Tên sách *</span><input required value={abTitle} onChange={(e) => setAbTitle(e.target.value)} className="w-full px-3 py-1.5 rounded border border-[#5F3D23]" /></label>
            <label className="space-y-1"><span className="font-semibold">Tác giả / Dịch giả *</span><input required value={abAuthor} onChange={(e) => setAbAuthor(e.target.value)} className="w-full px-3 py-1.5 rounded border border-[#5F3D23]" /></label>
            <label className="space-y-1"><span className="font-semibold">Nhà xuất bản *</span><input required value={abPub} onChange={(e) => setAbPub(e.target.value)} className="w-full px-3 py-1.5 rounded border border-[#5F3D23]" /></label>
            <label className="space-y-1"><span className="font-semibold">Năm xuất bản *</span><input type="number" required value={abYear} onChange={(e) => setAbYear(Number(e.target.value))} className="w-full px-3 py-1.5 rounded border border-[#5F3D23] font-mono" /></label>
            <label className="space-y-1"><span className="font-semibold">ISBN</span><input value={abIsbn} onChange={(e) => setAbIsbn(e.target.value)} className="w-full px-3 py-1.5 rounded border border-[#5F3D23] font-mono" /></label>
            <label className="space-y-1">
              <span className="font-semibold">Chủ đề</span>
              <select value={abTopic} onChange={(e) => setAbTopic(e.target.value)} className="w-full px-3 py-1.5 rounded border border-[#5F3D23]">
                <option>Đối chiếu Pāli và Hán</option>
                <option>Nghiên cứu Kinh điển</option>
                <option>Thiền học &amp; Thực hành</option>
                <option>Lịch sử Phật giáo</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1"><span className="font-semibold">Tóm tắt nội dung sách</span><input value={abSummary} onChange={(e) => setAbSummary(e.target.value)} className="w-full px-3 py-1.5 rounded border border-[#5F3D23]" /></label>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <label className="sm:col-span-5 space-y-1"><span className="font-semibold">Tên Chương</span><input required value={abChap} onChange={(e) => setAbChap(e.target.value)} className="w-full px-3 py-1.5 rounded border border-[#5F3D23]" /></label>
            <label className="sm:col-span-2 space-y-1"><span className="font-semibold">Trang bắt đầu</span><input type="number" required value={abPage} onChange={(e) => setAbPage(Number(e.target.value))} className="w-full px-3 py-1.5 rounded border border-[#5F3D23] font-mono" /></label>
            <label className="sm:col-span-5 space-y-1">
              <span className="font-semibold flex items-center gap-1"><Upload className="w-3.5 h-3.5 text-[#F2BE5C]" /> Nạp nội dung từ file Word (.docx / .txt)</span>
              <input type="file" accept=".docx,.txt" onChange={handleBookDocx} className="w-full px-2 py-1 rounded border border-[#5F3D23] bg-[#2A170D]" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="font-semibold">Nội dung văn bản sách (mỗi dòng tương ứng 1 trang) *</span>
            <textarea rows={4} required value={abContent} onChange={(e) => setAbContent(e.target.value)} className="w-full p-3 rounded border border-[#5F3D23] sutra-serif" />
          </label>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer">
            Xuất bản Sách lên Thư viện Online &amp; Lập chỉ mục Học giả
          </button>
        </form>
      )}

      {/* Book Citation Modal */}
      {citeBookModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setCiteBookModal(null)}>
          <div className="max-w-xl w-full rounded-xl bg-white border border-[#5F3D23] shadow-2xl overflow-hidden text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 bg-[#8E1B22] text-white font-bold flex justify-between items-center gap-2">
              <span className="truncate">Hồ sơ Thư mục &amp; Trích dẫn: {citeBookModal.book.title}</span>
              <button type="button" onClick={() => setCiteBookModal(null)} className="min-h-[36px] min-w-[36px] cursor-pointer text-base">×</button>
            </div>
            <div className="p-4 space-y-3">
              {(() => {
                const bk = citeBookModal.book;
                const pStr = citeBookModal.page ? `, tr. ${citeBookModal.page}` : "";
                const cleanEdition = bk.edition ? bk.edition.replace(/^\((.*)\)$/, "$1").replace(/\(/g, "[").replace(/\)/g, "]").trim() : "";
                const edPart = cleanEdition ? ` (${cleanEdition})` : "";
                const apa = `${bk.author}. (${bk.year}). ${bk.title}${edPart}. ${bk.place}: ${bk.publisher}${pStr}. ISBN: ${bk.isbn}.`;
                const chi = `${bk.author}. ${bk.title}. ${bk.place}: ${bk.publisher}, ${bk.year}${pStr}.`;
                const bib = `@book{${bk.id.toLowerCase().replace("-", "_")}_${bk.year},\n  title={${bk.title}},\n  author={${bk.author}},\n  publisher={${bk.publisher}},\n  year={${bk.year}},\n  isbn={${bk.isbn}}\n}`;
                return (
                  <>
                    <div className="space-y-1">
                      <div className="font-bold text-[#F2BE5C]">Chuẩn APA (7th):</div>
                      <div className="p-2.5 rounded bg-[#2A170D] font-mono">{apa}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-[#F2BE5C]">Chuẩn Chicago:</div>
                      <div className="p-2.5 rounded bg-[#2A170D] font-mono">{chi}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(apa).catch(() => {});
                          setCiteBookModal(null);
                          showToast("Đã sao chép trích dẫn APA!");
                        }}
                        className="flex-1 py-2 rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
                      >
                        Sao chép APA
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          downloadBib(`${bk.id}.bib`, bib);
                          setCiteBookModal(null);
                        }}
                        className="px-4 py-2 rounded border border-[#5F3D23] bg-[#2A170D] font-mono font-bold cursor-pointer"
                      >
                        Tải .BibTeX
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
      {editBook && (
        <EditModal
          title={`Sửa sách: ${editBook.title}`}
          fields={[
            { key: "title", label: "Tên sách", value: editBook.title },
            { key: "author", label: "Tác giả / Dịch giả", value: editBook.author },
            { key: "publisher", label: "Nhà xuất bản", value: editBook.publisher },
            { key: "year", label: "Năm", value: String(editBook.year) },
            { key: "isbn", label: "ISBN", value: editBook.isbn },
            { key: "topic", label: "Chủ đề", value: editBook.topic },
            { key: "summary", label: "Tóm tắt", value: editBook.summary, rows: 3 },
            { key: "content", label: "Nội dung (mỗi dòng là một trang)", value: editBook.pages.map((pg) => pg.text).join("\n"), rows: 10 },
          ]}
          onSave={(changed) => sendBook("PUT", { id: editBook.id, ...changed })}
          onClose={() => setEditBook(null)}
        />
      )}
    </div>
  );
}
