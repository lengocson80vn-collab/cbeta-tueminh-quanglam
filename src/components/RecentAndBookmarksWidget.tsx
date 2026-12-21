"use client";

import React, { useEffect, useState } from "react";
import { Clock, Star, Trash2, BookOpen, Copy, Check } from "lucide-react";
import {
  clearRecentReads,
  deleteBookmark,
  loadBookmarks,
  loadRecentReads,
  type BookmarkItem,
  type RecentReadItem,
} from "@/lib/reader-prefs";

export function RecentAndBookmarksWidget() {
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<"recent" | "bookmarks">("recent");
  const [recent, setRecent] = useState<RecentReadItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setRecent(loadRecentReads());
    setBookmarks(loadBookmarks());
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const hasAny = recent.length > 0 || bookmarks.length > 0;

  return (
    <section className="rounded-xl overflow-hidden bg-white border border-[#5F3D23] shadow-xs">
      <div className="bg-[#4A1A0C] text-[#FFE7A8] px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="font-extrabold uppercase tracking-wide text-xs sm:text-sm flex items-center gap-1.5">
          {tab === "recent" ? <Clock className="w-4 h-4" /> : <Star className="w-4 h-4" />}
          <span>Vừa Đọc Gần Đây &amp; Đánh Dấu Cá Nhân (最近操作)</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setTab("recent")}
            className={`px-2.5 py-0.5 rounded font-bold cursor-pointer ${
              tab === "recent" ? "bg-[#8E1B22] text-white" : "bg-white/10 text-[#FFE7A8] hover:bg-white/20"
            }`}
          >
            Vừa đọc ({recent.length}/10)
          </button>
          <button
            type="button"
            onClick={() => setTab("bookmarks")}
            className={`px-2.5 py-0.5 rounded font-bold cursor-pointer ${
              tab === "bookmarks" ? "bg-[#8E1B22] text-white" : "bg-white/10 text-[#FFE7A8] hover:bg-white/20"
            }`}
          >
            Đánh dấu ⭐ ({bookmarks.length})
          </button>
        </div>
      </div>

      <div className="p-3.5 text-xs">
        {!hasAny ? (
          <p className="text-[#CFB48E] leading-relaxed">
            Hệ thống tự động lưu <strong>10 bộ kinh bạn vừa đọc gần nhất</strong> (nhớ đúng số quyển đang đọc dở) và mọi đoạn kinh bạn bấm <strong>⭐ Đánh dấu &amp; Ghi chú</strong> ngay trên trình duyệt — không cần đăng nhập.
          </p>
        ) : tab === "recent" ? (
          recent.length === 0 ? (
            <p className="text-[#CFB48E]">Chưa có lịch sử đọc kinh nào. Mở một bộ kinh Đại Tạng hoặc Pāli để tự động lưu tại đây.</p>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recent.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] hover:border-[#8E1B22] transition flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded bg-[#432817] text-[#F2BE5C]">
                          {item.kind === "cbeta" ? `${item.id}${item.juan ? ` · Q.${item.juan}` : ""}` : item.id.toUpperCase()}
                        </span>
                        <span className="text-[10px] text-[#CFB48E]">
                          {item.kind === "cbeta" ? "Hán tạng" : "Pāli – Anh"}
                        </span>
                      </div>
                      <div className="font-bold text-[#F3E6CC] truncate">{item.title}</div>
                      {item.subtitle && (
                        <div className="text-[11px] text-[#CFB48E] han-text truncate">{item.subtitle}</div>
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-[#F2BE5C] shrink-0 inline-flex items-center gap-0.5 pt-1">
                      <BookOpen className="w-3.5 h-3.5" /> Đọc tiếp
                    </span>
                  </a>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    clearRecentReads();
                    setRecent([]);
                  }}
                  className="text-[11px] text-[#CFB48E] hover:text-[#8E1B22] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Xóa lịch sử vừa đọc
                </button>
              </div>
            </div>
          )
        ) : bookmarks.length === 0 ? (
          <p className="text-[#CFB48E]">
            Chưa có đoạn kinh nào được đánh dấu. Khi đọc kinh, bôi đen đoạn tâm đắc hoặc bấm <strong>⭐</strong> để lưu kèm ghi chú học tập.
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {bookmarks.slice(0, 12).map((b) => (
              <div key={b.id} className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <a href={b.href} className="font-bold text-[#F2BE5C] hover:underline truncate">
                    {b.sutraTitle} {b.juan ? `· Q.${b.juan}` : ""} ({b.anchor}) ▸
                  </a>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof navigator !== "undefined" && navigator.clipboard) {
                          navigator.clipboard.writeText(b.citation).catch(() => {});
                          setCopiedId(b.id);
                          setTimeout(() => setCopiedId(null), 1600);
                        }
                      }}
                      className="p-1 rounded hover:bg-[#432817] text-[#CFB48E] cursor-pointer"
                      title="Chép kèm trích dẫn"
                    >
                      {copiedId === b.id ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookmarks(deleteBookmark(b.id))}
                      className="p-1 rounded hover:bg-[#432817] text-red-700 cursor-pointer"
                      title="Xóa đánh dấu"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="han-text text-[#F3E6CC] line-clamp-2 border-l-2 border-[#8E1B22] pl-2">{b.quote}</p>
                {b.note && (
                  <p className="text-[11px] text-[#CFB48E]">
                    <strong>Ghi chú:</strong> {b.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
