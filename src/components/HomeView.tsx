"use client";

import React, { useState } from "react";
import { Search, Headphones, BookOpen, PenTool, Share2, ShieldCheck, BookMarked, GraduationCap, Library, ChevronRight } from "lucide-react";
import { CANONS_GROUP_A } from "@/lib/constants";
import type { LibraryBook, MemberAccount, SutraWork, TueMinhDatabase } from "@/types/tueminh";
import type { ActiveView } from "./HeaderBanner";
import type { SelectorMode } from "./SelectorDrawer";

interface HomeViewProps {
  db: TueMinhDatabase;
  user: MemberAccount | null;
  onOpenSutra: (id: string, paraId?: string) => void;
  onOpenStudio: (sutraId: string, tab: "repo" | "direct" | "docx" | "glossary") => void;
  onOpenSocialFor: (sutraId: string) => void;
  onOpenSelector: (mode: SelectorMode) => void;
  onRunSearch: (q: string) => void;
  onNavigate: (v: ActiveView) => void;
  onOpenScholar: (tab: "finder" | "library" | "addbook", bookId?: string) => void;
  onListenBook: (book: LibraryBook) => void;
  onListenSutra: (sutra: SutraWork) => void;
  onOpenAuth: () => void;
  adminArea?: boolean;
}

export function HomeView({
  db,
  user,
  onOpenSutra,
  onOpenStudio,
  onOpenSocialFor,
  onOpenSelector,
  onRunSearch,
  onNavigate,
  onOpenScholar,
  onListenBook,
  onListenSutra,
  onOpenAuth,
  adminArea = false,
}: HomeViewProps) {
  const [heroQuery, setHeroQuery] = useState("");
  const sutras = Object.values(db.sutras);
  const vnTranslated = sutras.filter((s) => s.translations.length > 0).length;

  return (
    <div className="max-w-[1340px] w-full mx-auto px-4 py-5">
      {/* EDITORIAL 2-COLUMN LAYOUT MODELED ON GHPGVN HẢI PHÒNG REFERENCE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT 8 COLUMNS: HERO PORTAL + FEATURED SUTRAS + DIGITAL LIBRARY + GROUP A CANONS */}
        <div className="lg:col-span-8 space-y-6">
          {/* Ceremonial Featured Hero Card */}
          <div className="rounded-xl overflow-hidden border border-[#CBAE84] bg-white shadow-sm">
            <div className="buddhist-banner-bg text-white p-5 sm:p-6 relative overflow-hidden">
              <div className="relative z-10 max-w-2xl space-y-3">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#8E1B22] border border-[#F5C663]/50 text-[#FFE7A8] text-[11px] font-bold uppercase tracking-wider">
                  <span>CBETA 2026.R3 · Nhóm A (CC BY-NC-SA 4.0)</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold sutra-serif text-[#FFE7A8] leading-snug">
                  Đại Tạng Kinh Điện Tử Việt Nam — Tra Cứu Pāli · Phạn · Hán · Việt &amp; Sách Nói 5 Ngôn Ngữ
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  Nền tảng nghiên cứu Phật học phi lợi nhuận do Trung tâm Biên phiên dịch Phật giáo Tuệ Minh xây dựng: giữ trọn sức mạnh học thuật CBETA, bổ sung Từ điển 5 ngữ, Công cụ Truy xuất Trích dẫn Học giả và Thư viện Sách Phật học Online.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onRunSearch(heroQuery.trim() || "Tứ Thánh đế");
                  }}
                  className="flex flex-col sm:flex-row gap-2 pt-1"
                >
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder="Nhập tiếng Việt, Hán văn, Pāli, Phạn hoặc mã dòng (VD: Tứ Thánh đế, 般若, 0749c20)..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white text-[#261913] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#F5C663]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow cursor-pointer shrink-0"
                  >
                    <Search className="w-4 h-4" />
                    <span>Tìm toàn tạng</span>
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-[#FFE7A8]/90">Gợi ý tra nhanh:</span>
                  {["Tứ Thánh đế", "ưng vô sở trụ", "五蘊皆空", "Paññā"].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => onRunSearch(chip)}
                      className="px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-[#8E1B22] text-white border border-white/25 transition cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#CBAE84] bg-white text-xs">
              <div className="p-3.5">
                <div className="text-[#553C2E]">Nền CBETA Nhóm A</div>
                <div className="text-base font-extrabold font-mono text-[#8E1B22] mt-0.5">4.758 bộ</div>
              </div>
              <div className="p-3.5">
                <div className="text-[#553C2E]">Kinh trong Kho Việt</div>
                <div className="text-base font-extrabold font-mono text-[#8E1B22] mt-0.5">
                  {vnTranslated} / {sutras.length} bộ
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[#553C2E]">Đại Từ Điển (5 ngữ)</div>
                <div className="text-base font-extrabold font-mono text-[#8E1B22] mt-0.5">
                  {db.dictionary.length} mục từ
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[#553C2E]">Thư viện Sách Online</div>
                <div className="text-base font-extrabold font-mono text-[#D97706] mt-0.5">
                  {db.books.length} đầu sách
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 1: KINH ĐIỂN NỔI BẬT (Green Underline Header matching Reference) */}
          <section className="space-y-3">
            <div className="section-heading-crimson pb-2 flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                Kinh Điển Nổi Bật — Đối Chiếu Pāli · Hán · Việt
              </h2>
              {adminArea && (
              <button
                type="button"
                onClick={() => onOpenStudio("T0001", "repo")}
                className="text-xs font-bold text-[#8E1B22] hover:underline cursor-pointer"
              >
                + Đưa kinh mới lên Kho
              </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {sutras.map((s) => (
                <article
                  key={s.id}
                  className="rounded-xl bg-white border border-[#CBAE84] hover:border-[#8E1B22] p-4 flex flex-col justify-between gap-3 shadow-xs transition"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold px-2 py-0.5 rounded bg-[#E5CFA9] text-[#8E1B22]">
                        {s.id} · {s.vol}
                      </span>
                      {s.translations.length > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#8E1B22]/15 text-[#8E1B22] font-semibold text-[11px]">
                          Đã có Việt dịch
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#D97706]/15 text-[#B45309] font-semibold text-[11px]">
                          Pāli + Hán + Phiên âm
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-sm sm:text-base sutra-serif text-[#261913] leading-snug">
                      {s.titleVn}
                    </h3>
                    <div className="han-text text-xs text-[#553C2E]">
                      {s.titleHan} · {s.translator} ({s.dynasty})
                    </div>
                    {s.paliParallel && (
                      <div className="text-[11px] text-[#8E1B22] font-medium truncate">{s.paliParallel}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-[#CBAE84] text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenSutra(s.id)}
                      className="flex-1 py-1.5 px-2.5 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Mở đọc
                    </button>
                    <button
                      type="button"
                      onClick={() => onListenSutra(s)}
                      className="py-1.5 px-2.5 rounded bg-[#D97706] hover:bg-[#B45309] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      title="Nghe Kinh nói 5 ngôn ngữ"
                    >
                      <Headphones className="w-3.5 h-3.5" /> Nghe
                    </button>
                    {adminArea && (
                      <>
                    <button
                      type="button"
                      onClick={() => onOpenStudio(s.id, "direct")}
                      className="py-1.5 px-2.5 rounded border border-[#CBAE84] bg-[#EDDDBF] hover:border-[#8E1B22] font-medium cursor-pointer"
                    >
                      Dịch
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSocialFor(s.id)}
                      className="py-1.5 px-2 rounded bg-[#8E1B22]/10 text-[#8E1B22] hover:bg-[#8E1B22] hover:text-white font-semibold transition cursor-pointer"
                      title="Tạo bài đăng MXH 3 ngôn ngữ"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* SECTION 2: THƯ VIỆN SÁCH PHẬT HỌC & SÁCH NÓI 5 NGỮ */}
          <section className="space-y-3">
            <div className="section-heading-crimson pb-2 flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                Thư Viện Sách Phật Học Online &amp; Sách Nói (Việt · Trung · Anh · Pāli · Phạn)
              </h2>
              <button
                type="button"
                onClick={() => onOpenScholar("library")}
                className="text-xs font-bold text-[#8E1B22] hover:underline cursor-pointer"
              >
                Xem toàn bộ kệ sách ▸
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {db.books.slice(0, 3).map((bk) => (
                <div
                  key={bk.id}
                  className="rounded-xl bg-white border border-[#CBAE84] hover:border-[#8E1B22] p-3.5 flex flex-col justify-between gap-2.5 shadow-xs text-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start gap-2.5">
                      <div className="w-11 h-14 rounded bg-[#4A1A0C] border border-[#F5C663]/60 text-[#FFE7A8] p-1 flex flex-col justify-between shrink-0">
                        <span className="font-mono text-[9px] opacity-85">{bk.year}</span>
                        <span className="sutra-serif font-bold text-[10px] leading-tight line-clamp-2">
                          {bk.title.split(" ").slice(0, 2).join(" ")}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-[#8E1B22] uppercase">{bk.topic}</span>
                        <h3 className="font-bold sutra-serif text-[#261913] leading-snug line-clamp-2">{bk.title}</h3>
                        <div className="text-[#553C2E] truncate">{bk.author}</div>
                      </div>
                    </div>
                    <p className="text-[#553C2E] line-clamp-2">{bk.summary}</p>
                  </div>
                  <div className="flex gap-1.5 pt-2 border-t border-[#CBAE84]">
                    <button
                      type="button"
                      onClick={() => onOpenScholar("library", bk.id)}
                      className="flex-1 py-1.5 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer"
                    >
                      Đọc sách
                    </button>
                    <button
                      type="button"
                      onClick={() => onListenBook(bk)}
                      className="px-2.5 py-1.5 rounded bg-[#D97706] hover:bg-[#B45309] text-white font-semibold cursor-pointer"
                    >
                      🎧 Nghe
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 3: PHẠM VI TẠNG MỞ NHÓM A */}
          <section className="space-y-3">
            <div className="section-heading-crimson pb-2">
              <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                Phạm Vi Kho Tạng Mở Nhóm A (CC BY-NC-SA 4.0 · Gồm Bộ N Nam Truyền Pāli)
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-xs">
              {CANONS_GROUP_A.filter((c) => c.enabled).map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => onOpenSelector("canon")}
                  className="text-left p-2.5 rounded-lg bg-white border border-[#CBAE84] hover:border-[#8E1B22] hover:bg-[#E5CFA9]/50 transition cursor-pointer"
                >
                  <div className="flex justify-between font-mono font-extrabold text-[#8E1B22]">
                    <span>{c.code}</span>
                    <span className="text-[#553C2E] font-normal">{c.works}</span>
                  </div>
                  <div className="truncate font-semibold text-[#261913] mt-0.5">{c.name}</div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT 4 COLUMNS: SIDEBAR WIDGETS WITH ALTERNATING CRIMSON (#8E1B22) & DHARMA GREEN (#8E1B22) HEADERS */}
        <aside className="lg:col-span-4 space-y-5 text-xs">
          {/* WIDGET 1: CRIMSON BURGUNDY HEADER (like "BLOG CHÙA" in reference) — Member & OTP Status */}
          <div className="rounded-xl overflow-hidden bg-white border border-[#CBAE84] shadow-xs">
            <div className="bg-[#4A1A0C] text-[#FFE7A8] px-4 py-2 font-extrabold uppercase tracking-wide text-center border-b border-[#D97706]/50">
              Hội Viên Tuệ Minh
            </div>
            <div className="p-4 space-y-2.5">
              {user ? (
                <>
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-[#8E1B22]">{user.name}</strong>
                    <span className="px-2 py-0.5 rounded-full bg-[#E5CFA9] text-[#8E1B22] font-bold uppercase text-[10px]">
                      {user.role === "admin" ? "Admin / Chủ biên" : "Hội viên"}
                    </span>
                  </div>
                  <div className="text-[#553C2E]">
                    Email: {user.email}
                    <br />
                    SĐT OTP: <span className="font-mono">{user.phone}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="w-full py-1.5 rounded-lg border border-[#CBAE84] bg-[#EDDDBF] hover:border-[#8E1B22] font-semibold cursor-pointer"
                  >
                    Đổi tài khoản / Kiểm tra quy trình OTP
                  </button>
                </>
              ) : (
                <>
                  <p className="text-[#553C2E]">
                    Đăng nhập Hội viên bằng <strong>Email → mã OTP 6 số về Số điện thoại</strong> để lưu dấu trang kinh và tải bản dịch.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="w-full py-2 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
                  >
                    Đăng nhập Email + OTP ngay
                  </button>
                </>
              )}
            </div>
          </div>

          {/* WIDGET 2: DHARMA GREEN HEADER (like "BÀI VIẾT MỚI NHẤT" in reference) — Quick Access Tools */}
          <div className="rounded-xl overflow-hidden bg-white border border-[#CBAE84] shadow-xs">
            <div className="bg-[#8E1B22] text-white px-4 py-2 font-extrabold uppercase tracking-wide text-center">
              Công Cụ Tra Cứu &amp; Nghiên Cứu
            </div>
            <div className="divide-y divide-[#CBAE84]">
              {[
                { label: "Tuệ Minh Phật Học Đại Từ Điển (5 Ngữ + Đọc Pāli/Phạn)", badge: "5 Ngữ", icon: <BookMarked className="w-4 h-4 text-[#8E1B22]" />, action: () => onNavigate("dict") },
                { label: "Truy tìm Xuất xứ Đoạn kinh & Xuất Trích dẫn Học giả", badge: "APA/Bib", icon: <GraduationCap className="w-4 h-4 text-[#8E1B22]" />, action: () => onOpenScholar("finder") },
                { label: "Thư viện Sách Phật học Online & Sách nói", badge: "Audio", icon: <Library className="w-4 h-4 text-[#D97706]" />, action: () => onOpenScholar("library") },
                { label: "Ngăn kéo Chọn kinh 6 Chế độ & Goto dán mã dòng", badge: "CBETA", icon: <BookOpen className="w-4 h-4 text-[#8E1B22]" />, action: () => onOpenSelector("goto") },
                { label: "Kho Dữ liệu Trung tâm & Nạp bản dịch Word (.docx)", badge: "Studio", icon: <PenTool className="w-4 h-4 text-[#8E1B22]" />, action: () => onOpenStudio("T0001", "docx") },
                { label: "Trang Quản trị Admin & Đăng tự động MXH 3 ngữ", badge: "Admin", icon: <ShieldCheck className="w-4 h-4 text-[#8E1B22]" />, action: () => onNavigate("admin") },
              ].filter((tool) => adminArea || (tool.badge !== "Studio" && tool.badge !== "Admin")).map((tool) => (
                <button
                  key={tool.label}
                  type="button"
                  onClick={tool.action}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#E5CFA9]/60 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {tool.icon}
                    <span className="font-medium text-[#261913] leading-snug">{tool.label}</span>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#8E1B22] shrink-0">
                    {tool.badge} <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* WIDGET 3: CRIMSON BURGUNDY HEADER (like "MỌI NGƯỜI QUAN TÂM" in reference) — 3-Language Social Channels */}
          {adminArea && (
          <div className="rounded-xl overflow-hidden bg-white border border-[#CBAE84] shadow-xs">
            <div className="bg-[#9A4A0B] text-[#FFE7A8] px-4 py-2 font-extrabold uppercase tracking-wide text-center">
              Nền Tảng Truyền Thông 3 Ngôn Ngữ
            </div>
            <div className="p-3.5 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                {db.socialChannels.slice(0, 6).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onNavigate("admin")}
                    className="p-2 rounded-lg bg-[#EDDDBF] border border-[#CBAE84] hover:border-[#8E1B22] text-left cursor-pointer"
                  >
                    <div className="flex justify-between font-bold">
                      <span className="text-[#261913]">{ch.platform}</span>
                      <span className="text-[#8E1B22]">{ch.lang}</span>
                    </div>
                    <div className="text-[11px] text-[#553C2E] truncate">{ch.followers} theo dõi</div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate("admin")}
                className="w-full py-2 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
              >
                Mở Trạm Đăng Bài Tự Động FB · TikTok · YouTube
              </button>
            </div>
          </div>
          )}
        </aside>
      </div>
    </div>
  );
}
