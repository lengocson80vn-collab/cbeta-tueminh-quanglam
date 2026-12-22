"use client";

import React, { useState } from "react";
import { Star, Trash2, Copy, Check, Edit3, ExternalLink } from "lucide-react";
import type { BookmarkItem } from "@/lib/reader-prefs";
import { tx, useUiLang } from "@/lib/ui-i18n";

interface BookmarksPanelProps {
  bookmarks: BookmarkItem[];
  currentSutraId?: string;
  onUpdateNote: (id: string, note: string) => void;
  onDelete: (id: string) => void;
}

export function BookmarksPanel({
  bookmarks,
  currentSutraId,
  onUpdateNote,
  onDelete,
}: BookmarksPanelProps) {
  const [uiLang] = useUiLang();
  const [filterCurrent, setFilterCurrent] = useState(Boolean(currentSutraId));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible = filterCurrent && currentSutraId
    ? bookmarks.filter((b) => b.sutraId === currentSutraId)
    : bookmarks;

  const copyItem = (b: BookmarkItem) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(b.citation).catch(() => {});
      setCopiedId(b.id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  return (
    <div className="space-y-3">
      {currentSutraId && (
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setFilterCurrent(true)}
            className={`flex-1 py-1.5 rounded-lg font-semibold cursor-pointer ${
              filterCurrent ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E] border border-[#5F3D23]"
            }`}
          >
            {tx(uiLang, "Trong kinh này", "This sutra", "本經")} ({bookmarks.filter((b) => b.sutraId === currentSutraId).length})
          </button>
          <button
            type="button"
            onClick={() => setFilterCurrent(false)}
            className={`flex-1 py-1.5 rounded-lg font-semibold cursor-pointer ${
              !filterCurrent ? "bg-[#8E1B22] text-white" : "bg-[#1F120A] text-[#CFB48E] border border-[#5F3D23]"
            }`}
          >
            {tx(uiLang, "Tất cả", "All", "全部")} ({bookmarks.length})
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="p-3 rounded-lg bg-[#1F120A] border border-[#5F3D23] text-[#CFB48E] space-y-1">
          <div className="font-bold text-[#F2BE5C] flex items-center gap-1">
            <Star className="w-3.5 h-3.5" /> {tx(uiLang, "Chưa có đánh dấu nào", "No bookmarks yet", "尚無書籤")}
          </div>
          <p className="leading-relaxed">
            {tx(
              uiLang,
              "Bôi đen một đoạn kinh hoặc bấm biểu tượng ⭐ bên cạnh đoạn văn để lưu đánh dấu và ghi chú học tập (lưu ngay trên trình duyệt, không cần đăng nhập).",
              "Highlight a passage or click the ⭐ icon beside a paragraph to save bookmarks and study notes locally in your browser.",
              "選取任一段經文或點擊段落旁的 ⭐ 圖示，即可將書籤與研讀筆記儲存在瀏覽器中（無須登入）。"
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {visible.map((b) => (
            <div key={b.id} className="p-2.5 rounded-lg bg-[#1F120A] border border-[#5F3D23] space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <a
                  href={b.href}
                  className="font-bold text-[#F2BE5C] hover:underline leading-snug inline-flex items-center gap-1"
                >
                  <span>
                    {b.sutraTitle} {b.juan ? `· Q.${b.juan}` : ""} ({b.anchor})
                  </span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyItem(b)}
                    className="p-1 rounded hover:bg-[#432817] text-[#CFB48E] cursor-pointer"
                    title={tx(uiLang, "Chép kèm trích dẫn", "Copy citation", "複製引用")}
                  >
                    {copiedId === b.id ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(b.id);
                      setDraftNote(b.note || "");
                    }}
                    className="p-1 rounded hover:bg-[#432817] text-[#CFB48E] cursor-pointer"
                    title={tx(uiLang, "Sửa ghi chú", "Edit note", "編輯筆記")}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(b.id)}
                    className="p-1 rounded hover:bg-[#432817] text-red-700 cursor-pointer"
                    title={tx(uiLang, "Xóa đánh dấu", "Delete bookmark", "刪除書籤")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="han-text text-[#F3E6CC] leading-relaxed line-clamp-3 border-l-2 border-[#8E1B22] pl-2">
                {b.quote}
              </p>

              {editingId === b.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateNote(b.id, draftNote.trim());
                    setEditingId(null);
                  }}
                  className="flex gap-1.5 pt-1"
                >
                  <input
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder={tx(uiLang, "Nhập ghi chú học tập...", "Enter study note...", "輸入研讀筆記...")}
                    className="flex-1 px-2 py-1 rounded border border-[#5F3D23] bg-white text-xs"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
                  >
                    {tx(uiLang, "Lưu", "Save", "儲存")}
                  </button>
                </form>
              ) : (
                b.note && (
                  <div className="p-2 rounded bg-[#432817] text-[#F3E6CC] text-[11px] leading-relaxed">
                    <strong>{tx(uiLang, "Ghi chú:", "Note:", "筆記：")}</strong> {b.note}
                  </div>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
