"use client";

import React, { useState } from "react";
import { Search, Headphones, BookOpen, PenTool, Share2, ShieldCheck, BookMarked, GraduationCap, Library, ChevronRight } from "lucide-react";
import { CANONS_GROUP_A, CANONS_GROUP_B, CBETA_GROUP_A_WORKS, CBETA_GROUP_B_WORKS, CBETA_TOTAL_CANONS, CBETA_TOTAL_WORKS, I18N } from "@/lib/constants";
import type { LibraryBook, MemberAccount, SutraWork, TueMinhDatabase, UILang } from "@/types/tueminh";
import type { ActiveView } from "./HeaderBanner";
import type { SelectorMode } from "./SelectorDrawer";
import { RecentAndBookmarksWidget } from "./RecentAndBookmarksWidget";

interface HomeViewProps {
  uiLang?: UILang;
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
  otpEnabled?: boolean;
  onOpenDict: (q: string) => void;
}

function countVnParagraphs(s: SutraWork): number {
  const tr = s.translations[0];
  if (!tr) return 0;
  return Object.values(tr.paragraphs || {}).filter((p) => p?.text?.trim()).length;
}

function isFullVnTranslation(s: SutraWork): boolean {
  return countVnParagraphs(s) >= 10;
}

export function HomeView({
  uiLang = "vi",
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
  otpEnabled = false,
  onOpenDict,
}: HomeViewProps) {
  const t = I18N[uiLang] || I18N.vi;
  const [heroQuery, setHeroQuery] = useState("");
  const [dictWord, setDictWord] = useState("");
  const sutras = Object.values(db.sutras);
  const isQuangLam = (b: LibraryBook) => /Quảng Lâm/i.test(b.author);
  const quangLamBooks = db.books.filter(isQuangLam);
  const vnFullCount = sutras.filter(isFullVnTranslation).length;
  const vnExcerptCount = sutras.filter((s) => !isFullVnTranslation(s) && countVnParagraphs(s) > 0).length;

  return (
    <div className="max-w-[1340px] w-full mx-auto px-4 py-5">
      {/* EDITORIAL 2-COLUMN LAYOUT MODELED ON GHPGVN HẢI PHÒNG REFERENCE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT 8 COLUMNS: HERO PORTAL + FEATURED SUTRAS + DIGITAL LIBRARY + GROUP A CANONS */}
        <div className="lg:col-span-8 space-y-6">
          {/* Ceremonial Featured Hero Card */}
          <div className="rounded-xl overflow-hidden border border-[#5F3D23] bg-white shadow-sm">
            <div className="buddhist-banner-bg text-white p-5 sm:p-6 relative overflow-hidden">
              <div className="relative z-10 max-w-2xl space-y-3">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#8E1B22] border border-[#F5C663]/50 text-[#FFE7A8] text-[11px] font-bold uppercase tracking-wider">
                  <span>CBETA 2026.R3 · {CBETA_TOTAL_CANONS} Tạng · {CBETA_TOTAL_WORKS.toLocaleString("vi-VN")} bộ</span>
                </div>
                <div className="space-y-1">
                  <h1 className="text-xl sm:text-2xl font-extrabold sutra-serif text-[#FFE7A8] leading-snug">
                    {t.hero_title}
                  </h1>
                  <p className="text-sm font-semibold text-[#F5C663]">{t.hero_sub}</p>
                </div>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  {t.hero_desc}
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
                      placeholder={t.hero_placeholder}
                      className="w-full px-3.5 min-h-[44px] rounded-lg bg-white !text-[#23150B] placeholder:text-[#785E45] text-sm focus:outline-none focus:ring-2 focus:ring-[#F5C663]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 min-h-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow cursor-pointer shrink-0"
                  >
                    <Search className="w-4 h-4" />
                    <span>{t.hero_search_btn}</span>
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[#FFE7A8]/90">Gợi ý tra nhanh:</span>
                  {["Tứ Thánh đế", "五蘊皆空", "Paññā", "Śūnyatā", "प्रज्ञा", "Emptiness"].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => onRunSearch(chip)}
                      className="px-3 min-h-[36px] rounded-full bg-[#F5C663]/15 hover:bg-[#8E1B22] text-white border border-white/25 transition cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#5F3D23] bg-white text-xs">
              <a href="/dai-tang" className="p-3.5 block hover:bg-[#432817]/40 transition">
                <div className="text-[#CFB48E]">Toàn tạng CBETA ({CBETA_TOTAL_CANONS} Tạng)</div>
                <div className="text-base font-extrabold font-mono text-[#F2BE5C] mt-0.5">
                  {CBETA_TOTAL_WORKS.toLocaleString("vi-VN")} bộ
                </div>
                <div className="text-[11px] text-[#CFB48E] mt-0.5">
                  Nhóm A: 22 ({CBETA_GROUP_A_WORKS.toLocaleString("vi-VN")}) · B: 4 ({CBETA_GROUP_B_WORKS})
                </div>
              </a>
              <div className="p-3.5">
                <div className="text-[#CFB48E]">Kinh đã dịch trọn</div>
                <div className="text-base font-extrabold font-mono text-[#F2BE5C] mt-0.5">
                  {vnFullCount} / {sutras.length} bộ
                </div>
                {vnExcerptCount > 0 && (
                  <div className="text-[11px] text-[#CFB48E] mt-0.5">({vnExcerptCount} bộ trích đoạn)</div>
                )}
              </div>
              <div className="p-3.5">
                <div className="text-[#CFB48E]">Đại Từ Điển (5 ngữ)</div>
                <div className="text-base font-extrabold font-mono text-[#F2BE5C] mt-0.5">
                  {db.dictionary.length} mục từ
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[#CFB48E]">Thư viện Sách Online</div>
                <div className="text-base font-extrabold font-mono text-[#F0A94B] mt-0.5">
                  {db.books.length} đầu sách
                </div>
              </div>
            </div>
          </div>

          {/* LỊCH SỬ VỪA ĐỌC (10 BỘ GẦN NHẤT) & ĐÁNH DẤU / GHI CHÚ CÁ NHÂN */}
          <RecentAndBookmarksWidget />

          {/* SECTION 1: KINH ĐIỂN NỔI BẬT */}
          <section className="space-y-3">
            <div className="section-heading-crimson pb-2 flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                {t.sec_featured}
              </h2>
              {adminArea && (
              <button
                type="button"
                onClick={() => onOpenStudio("T0001", "repo")}
                className="text-xs font-bold text-[#F2BE5C] hover:underline cursor-pointer"
              >
                + Đưa kinh mới lên Kho
              </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {sutras.map((s) => {
                const vnParas = countVnParagraphs(s);
                const fullVn = isFullVnTranslation(s);
                return (
                <article
                  key={s.id}
                  className="rounded-xl bg-white border border-[#5F3D23] hover:border-[#E0A94A] p-4 flex flex-col justify-between gap-3 shadow-xs transition"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold px-2 py-0.5 rounded bg-[#432817] text-[#F2BE5C]">
                        {s.id} · {s.vol}
                      </span>
                      {fullVn ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#8E1B22]/15 text-[#F2BE5C] font-semibold text-[11px]">
                          Đã có Việt dịch
                        </span>
                      ) : vnParas > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#D97706]/15 text-[#F0A94B] font-semibold text-[11px]">
                          Trích {vnParas} đoạn
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#D97706]/15 text-[#F0A94B] font-semibold text-[11px]">
                          Pāli + Hán + Phiên âm
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-sm sm:text-base sutra-serif text-[#F3E6CC] leading-snug">
                      {s.titleVn}
                    </h3>
                    <div className="han-text text-xs text-[#CFB48E]">
                      {s.titleHan} · {s.translator} ({s.dynasty})
                    </div>
                    {s.paliParallel && (
                      <div className="text-[11px] text-[#F2BE5C] font-medium leading-snug break-words">{s.paliParallel}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-[#5F3D23] text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenSutra(s.id)}
                      className="flex-1 min-h-[44px] sm:min-h-[36px] py-1.5 px-2.5 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Mở đọc
                    </button>
                    <button
                      type="button"
                      onClick={() => onListenSutra(s)}
                      className="min-h-[44px] sm:min-h-[36px] py-1.5 px-3 rounded bg-[#D97706] hover:bg-[#B45309] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      title="Nghe Kinh nói 5 ngôn ngữ"
                    >
                      <Headphones className="w-3.5 h-3.5" /> Nghe
                    </button>
                    {adminArea && (
                      <>
                    <button
                      type="button"
                      onClick={() => onOpenStudio(s.id, "direct")}
                      className="min-h-[44px] sm:min-h-[36px] py-1.5 px-2.5 rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] font-medium cursor-pointer"
                    >
                      Dịch
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSocialFor(s.id)}
                      className="min-h-[44px] sm:min-h-[36px] py-1.5 px-2.5 rounded bg-[#8E1B22]/10 text-[#F2BE5C] hover:bg-[#8E1B22] hover:text-white font-semibold transition cursor-pointer"
                      title="Tạo bài đăng MXH 3 ngôn ngữ"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                      </>
                    )}
                  </div>
                </article>
                );
              })}
            </div>
          </section>

          {/* SECTION 3: PHẠM VI TẠNG MỞ NHÓM A */}
          <section className="space-y-3">
            <div className="section-heading-crimson pb-2 flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                Phạm Vi Kho Tạng Mở Nhóm A (22 Tạng · 4.806 bộ · CC BY-NC-SA 4.0)
              </h2>
              <a href="/dai-tang" className="text-xs font-bold text-[#F2BE5C] hover:underline shrink-0">
                Mở toàn bộ →
              </a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs">
              {CANONS_GROUP_A.filter((c) => c.group === "A").map((c) => (
                <a
                  key={c.code}
                  href={`/dai-tang?tang=${c.code}`}
                  className="text-left p-2.5 rounded-lg bg-white border border-[#5F3D23] hover:border-[#E0A94A] hover:bg-[#432817]/50 transition block"
                >
                  <div className="flex justify-between font-mono font-extrabold text-[#F2BE5C]">
                    <span>{c.code}</span>
                    <span className="text-[#CFB48E] font-normal">{c.works}</span>
                  </div>
                  <div className="font-semibold text-[#F3E6CC] mt-0.5 leading-snug break-words">{c.name}</div>
                </a>
              ))}
            </div>

            <div className="pt-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <h3 className="font-extrabold uppercase tracking-wide text-[#F2BE5C]">
                  4 Tạng Nhóm B ({CBETA_GROUP_B_WORKS} bộ · Đọc &amp; tra cứu trực tiếp trên trang)
                </h3>
                <span className="text-[11px] text-[#CFB48E]">Ấn Thuận · Diễn Bồi · Thái Hư · Lữ Trừng (ghi chú bản quyền tác giả)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {CANONS_GROUP_B.map((c) => (
                  <a
                    key={c.code}
                    href={`/dai-tang?tang=${c.code}`}
                    className="text-left p-2.5 rounded-lg bg-white border border-[#8E5B2D] hover:border-[#F5C663] hover:bg-[#432817]/50 transition block"
                  >
                    <div className="flex justify-between font-mono font-extrabold text-[#F2BE5C]">
                      <span>{c.code}</span>
                      <span className="text-[#CFB48E] font-normal">{c.works}</span>
                    </div>
                    <div className="font-semibold text-[#F3E6CC] mt-0.5 leading-snug break-words">{c.name}</div>
                  </a>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 4: LỘ TRÌNH ĐỌC KINH CHO NGƯỜI MỚI & SO SÁNH HÁN – PĀLI – PHẠN */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <a
              href="/lo-trinh#lo-trinh"
              className="p-4 rounded-xl bg-white border border-[#5F3D23] hover:border-[#8E1B22] transition space-y-1.5 block shadow-xs"
            >
              <div className="font-extrabold text-sm text-[#F2BE5C]">
                Lộ trình Đọc kinh cho Người mới ▸
              </div>
              <p className="text-[#F3E6CC] leading-relaxed">
                Gợi ý đọc kinh theo <strong>3 bậc (Nhập môn → Trung cấp → Chuyên sâu)</strong> cho 5 truyền thống: Nguyên thủy, Đại thừa, Thiền, Tịnh Độ, Duy Thức.
              </p>
            </a>
            <a
              href="/lo-trinh#so-sanh"
              className="p-4 rounded-xl bg-white border border-[#5F3D23] hover:border-[#8E1B22] transition space-y-1.5 block shadow-xs"
            >
              <div className="font-extrabold text-sm text-[#F2BE5C]">
                Hỏi nhanh &amp; So sánh Hán – Pāli – Phạn ▸
              </div>
              <p className="text-[#F3E6CC] leading-relaxed">
                Chọn 1 thuật ngữ (<em>Tánh Không, Duyên Khởi, Vô Ngã, Niết-bàn, Bồ-tát...</em>) để xem ngay: Nam truyền hiểu thế nào? Bắc truyền phát triển ra sao?
              </p>
            </a>
          </section>
        </div>

        {/* RIGHT 4 COLUMNS: SIDEBAR WIDGETS WITH ALTERNATING CRIMSON (#8E1B22) & DHARMA GREEN (#8E1B22) HEADERS */}
        <aside className="lg:col-span-4 space-y-5 text-xs">
          {/* QUẢNG LÂM BOOKS: sách Thích Quảng Lâm viết và dịch */}
          <div className="rounded-xl overflow-hidden bg-white border border-[#F5C663]/60 shadow-xs">
            <div className="bg-[#8E1B22] text-[#FFE7A8] px-4 py-2 font-extrabold uppercase tracking-wide text-center">
              Quảng Lâm Books
            </div>
            <div className="divide-y divide-[#5F3D23]">
              {quangLamBooks.map((bk) => (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() => onOpenScholar("library", bk.id)}
                  className="w-full p-3 flex gap-3 text-left hover:bg-[#432817] transition cursor-pointer"
                >
                  <span className="w-12 h-16 rounded bg-[#4A1A0C] border border-[#F5C663]/60 text-[#FFE7A8] flex items-center justify-center font-mono text-[10px] shrink-0">
                    {bk.year}
                  </span>
                  <span className="min-w-0 space-y-1">
                    <span className="block font-bold sutra-serif text-[#F3E6CC] leading-snug">{bk.title}</span>
                    <span className="block text-[#CFB48E]">{bk.author}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="px-3.5 py-2.5 border-t border-[#5F3D23] text-[#CFB48E]">
              Sách viết và dịch của Thích Quảng Lâm đang được cập nhật.
            </p>
          </div>

          {/* WIDGET 1: Member & OTP Status — A3: Ẩn khi OTP đang tắt */}
          {(otpEnabled || user) && (
          <div className="rounded-xl overflow-hidden bg-white border border-[#5F3D23] shadow-xs">
            <div className="bg-[#4A1A0C] text-[#FFE7A8] px-4 py-2 font-extrabold uppercase tracking-wide text-center border-b border-[#D97706]/50">
              Hội Viên Tuệ Minh
            </div>
            <div className="p-4 space-y-2.5">
              {user ? (
                <>
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-[#F2BE5C]">{user.name}</strong>
                    <span className="px-2 py-0.5 rounded-full bg-[#432817] text-[#F2BE5C] font-bold uppercase text-[10px]">
                      {user.role === "admin" ? "Admin / Chủ biên" : "Hội viên"}
                    </span>
                  </div>
                  <div className="text-[#CFB48E]">
                    Email: {user.email}
                    <br />
                    SĐT OTP: <span className="font-mono">{user.phone}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="w-full py-1.5 rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] font-semibold cursor-pointer"
                  >
                    Tài khoản / Đăng xuất
                  </button>
                </>
              ) : (
                <>
                  <p className="text-[#CFB48E]">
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
          )}

          {/* TUỆ MINH ĐẠI TỪ ĐIỂN: tra cứu nhanh */}
          <div className="rounded-xl overflow-hidden bg-white border border-[#5F3D23] shadow-xs">
            <div className="bg-[#8E1B22] text-white px-4 py-2 font-extrabold uppercase tracking-wide text-center">
              Tuệ Minh Đại Từ Điển
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onOpenDict(dictWord.trim());
              }}
              className="p-3.5 space-y-2.5"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={dictWord}
                  onChange={(e) => setDictWord(e.target.value)}
                  placeholder="Nhập thuật ngữ Việt, Hán, Pāli, Phạn..."
                  aria-label="Tra Đại Từ Điển"
                  className="min-w-0 flex-1 px-3 py-2 rounded-lg border border-[#5F3D23] bg-[#2A170D] text-xs focus:outline-none focus:ring-2 focus:ring-[#F5C663]"
                />
                <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer">
                  Tra
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const picked: typeof db.dictionary = [];
                  const seenTopics = new Set<string>();
                  const preferred = ["Tứ Thánh Đế", "Bát-nhã", "Không (Tánh Không)", "Chánh Niệm", "Duyên Khởi", "Niết-bàn"];
                  for (const name of preferred) {
                    const hit = db.dictionary.find((x) => x.hv === name || x.hv.startsWith(name));
                    if (hit && !picked.some((p) => p.id === hit.id)) {
                      picked.push(hit);
                      seenTopics.add(hit.topic);
                    }
                  }
                  for (const d of db.dictionary) {
                    if (picked.length >= 6) break;
                    if (!picked.some((p) => p.id === d.id) && !seenTopics.has(d.topic)) {
                      picked.push(d);
                      seenTopics.add(d.topic);
                    }
                  }
                  for (const d of db.dictionary) {
                    if (picked.length >= 6) break;
                    if (!picked.some((p) => p.id === d.id)) picked.push(d);
                  }
                  return picked.slice(0, 6).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onOpenDict(d.hv)}
                      className="px-2.5 min-h-[36px] rounded-full border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] cursor-pointer"
                    >
                      {d.hv}
                    </button>
                  ));
                })()}
              </div>
            </form>
          </div>

          {/* THƯ VIỆN SÁCH PHẬT HỌC */}
          <div className="rounded-xl overflow-hidden bg-white border border-[#5F3D23] shadow-xs">
            <div className="bg-[#4A1A0C] text-[#FFE7A8] px-4 py-2 font-extrabold uppercase tracking-wide text-center">
              Thư Viện Sách Phật Học
            </div>
            <div className="divide-y divide-[#5F3D23]">
              {db.books.filter((b) => !isQuangLam(b)).slice(0, 6).map((bk) => (
                <div key={bk.id} className="p-3 flex gap-3">
                  <div className="w-12 h-16 rounded bg-[#4A1A0C] border border-[#F5C663]/60 text-[#FFE7A8] p-1 flex flex-col justify-between shrink-0">
                    <span className="font-mono text-[9px] opacity-85">{bk.year}</span>
                    <span className="sutra-serif font-bold text-[10px] leading-tight line-clamp-2">
                      {bk.title.split(" ").slice(0, 2).join(" ")}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-bold sutra-serif text-[#F3E6CC] leading-snug line-clamp-2">{bk.title}</h3>
                    <div className="text-[#CFB48E] truncate">{bk.author}</div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenScholar("library", bk.id)}
                        className="px-2.5 py-1 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer"
                      >
                        Đọc sách
                      </button>
                      <button
                        type="button"
                        onClick={() => onListenBook(bk)}
                        className="px-2.5 py-1 rounded bg-[#D97706] hover:bg-[#B45309] text-white font-semibold cursor-pointer"
                      >
                        🎧 Nghe
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onOpenScholar("library")}
              className="w-full py-2 border-t border-[#5F3D23] font-bold text-[#F2BE5C] hover:underline cursor-pointer"
            >
              Xem toàn bộ kệ sách ▸
            </button>
          </div>

          {/* WIDGET 2: DHARMA GREEN HEADER (like "BÀI VIẾT MỚI NHẤT" in reference) — Quick Access Tools */}
          <div className="rounded-xl overflow-hidden bg-white border border-[#5F3D23] shadow-xs">
            <div className="bg-[#8E1B22] text-white px-4 py-2 font-extrabold uppercase tracking-wide text-center">
              Công Cụ Tra Cứu &amp; Nghiên Cứu
            </div>
            <div className="divide-y divide-[#5F3D23]">
              {[
                { label: "Tuệ Minh Phật Học Đại Từ Điển (5 Ngữ + Đọc Pāli/Phạn)", badge: "5 Ngữ", icon: <BookMarked className="w-4 h-4 text-[#F2BE5C]" />, action: () => onNavigate("dict") },
                { label: "Truy tìm Xuất xứ Đoạn kinh & Xuất Trích dẫn Học giả", badge: "APA/Bib", icon: <GraduationCap className="w-4 h-4 text-[#F2BE5C]" />, action: () => onOpenScholar("finder") },
                { label: "Thư viện Sách Phật học Online & Sách nói", badge: "Audio", icon: <Library className="w-4 h-4 text-[#F0A94B]" />, action: () => onOpenScholar("library") },
                { label: "Ngăn kéo Chọn kinh 6 Chế độ & Goto dán mã dòng", badge: "CBETA", icon: <BookOpen className="w-4 h-4 text-[#F2BE5C]" />, action: () => onOpenSelector("goto") },
                { label: "Kho Dữ liệu Trung tâm & Nạp bản dịch Word (.docx)", badge: "Studio", icon: <PenTool className="w-4 h-4 text-[#F2BE5C]" />, action: () => onOpenStudio("T0001", "docx") },
                { label: "Trang Quản trị Admin & Đăng tự động MXH 3 ngữ", badge: "Admin", icon: <ShieldCheck className="w-4 h-4 text-[#F2BE5C]" />, action: () => onNavigate("admin") },
              ].filter((tool) => adminArea || (tool.badge !== "Studio" && tool.badge !== "Admin")).map((tool) => (
                <button
                  key={tool.label}
                  type="button"
                  onClick={tool.action}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#432817]/60 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {tool.icon}
                    <span className="font-medium text-[#F3E6CC] leading-snug">{tool.label}</span>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#F2BE5C] shrink-0">
                    {tool.badge} <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* WIDGET 3: CRIMSON BURGUNDY HEADER (like "MỌI NGƯỜI QUAN TÂM" in reference) — 3-Language Social Channels */}
          {adminArea && (
          <div className="rounded-xl overflow-hidden bg-white border border-[#5F3D23] shadow-xs">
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
                    className="p-2 rounded-lg bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] text-left cursor-pointer"
                  >
                    <div className="flex justify-between font-bold">
                      <span className="text-[#F3E6CC]">{ch.platform}</span>
                      <span className="text-[#F2BE5C]">{ch.lang}</span>
                    </div>
                    <div className="text-[11px] text-[#CFB48E] truncate">{ch.followers} theo dõi</div>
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
