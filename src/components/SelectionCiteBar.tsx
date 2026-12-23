"use client";

import React, { useState } from "react";
import { Quote, Star, BookOpen, Check, X, Link2 } from "lucide-react";
import type { CitationStyle } from "@/lib/reader-prefs";
import { tx, useUiLang } from "@/lib/ui-i18n";

interface SelectionCiteBarProps {
  selectedText: string;
  citation: string;
  /** N3: 3 kiểu trích dẫn CBETA, APA, Chicago. Nếu không truyền thì dùng citation đơn lẻ. */
  citationStyles?: Record<CitationStyle, string>;
  /** N3: Đường dẫn tới đúng dòng đang chọn để chép nhanh. */
  lineUrl?: string;
  anchorLabel: string;
  onCopyCitation: (citationText?: string) => void;
  onSaveBookmark: (note: string, citationText?: string) => void;
  onLookupDict: () => void;
  onClose: () => void;
}

export function SelectionCiteBar({
  selectedText,
  citation,
  citationStyles,
  lineUrl,
  anchorLabel,
  onCopyCitation,
  onSaveBookmark,
  onLookupDict,
  onClose,
}: SelectionCiteBarProps) {
  const [uiLang] = useUiLang();
  const [style, setStyle] = useState<CitationStyle>("cbeta");
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [saved, setSaved] = useState(false);

  const activeCitation = citationStyles ? citationStyles[style] : citation;

  const handleCopy = () => {
    onCopyCitation(activeCitation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLineLink = () => {
    if (!lineUrl) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(lineUrl).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveBookmark(noteText.trim(), activeCitation);
    setSaved(true);
    setNoteOpen(false);
    setNoteText("");
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="sticky top-2 z-30 p-3 rounded-xl border-2 border-[#8E1B22] bg-[#FFFDF9] text-[#23150B] shadow-lg space-y-2 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-[11px] font-bold text-[#8E1B22] flex items-center gap-1.5">
              <Quote className="w-3.5 h-3.5 shrink-0" />
              <span>
                {tx(uiLang, "Đoạn đang chọn", "Selected passage", "選取經文")} ({anchorLabel})
              </span>
            </div>
            {citationStyles && (
              <div
                className="inline-flex rounded-lg border border-[#C69B63] bg-[#FAF4E8] overflow-hidden"
                role="radiogroup"
                aria-label={tx(uiLang, "Kiểu trích dẫn", "Citation style", "引用格式")}
              >
                {(
                  [
                    ["cbeta", "CBETA"],
                    ["apa", "APA"],
                    ["chicago", "Chicago"],
                  ] as [CitationStyle, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={style === key}
                    onClick={() => setStyle(key)}
                    className={`px-2.5 min-h-[36px] sm:min-h-[28px] text-[11px] font-bold cursor-pointer transition ${
                      style === key
                        ? "bg-[#8E1B22] text-white"
                        : "text-[#5C4028] hover:bg-[#EADAC0]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p
            data-citation-preview
            className="text-xs text-[#23150B] break-words leading-relaxed han-text bg-[#FAF4E8] border border-[#DFC9A4] rounded-lg px-2.5 py-1.5"
            title={activeCitation}
          >
            {activeCitation}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 min-h-[44px] sm:min-h-[34px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Quote className="w-3.5 h-3.5" />}
            <span>
              {copied
                ? tx(uiLang, "Đã chép trích dẫn!", "Citation copied!", "已複製引用！")
                : tx(uiLang, "Chép kèm trích dẫn", "Copy citation", "複製引用")}
            </span>
          </button>

          {lineUrl && (
            <button
              type="button"
              onClick={handleCopyLineLink}
              className="px-3 min-h-[44px] sm:min-h-[34px] rounded-lg border border-[#C69B63] bg-[#FAF4E8] hover:bg-[#EADAC0] text-[#23150B] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#8E1B22]" /> : <Link2 className="w-3.5 h-3.5 text-[#8E1B22]" />}
              <span>
                {copiedLink
                  ? tx(uiLang, "Đã chép đường dẫn!", "Link copied!", "已複製連結！")
                  : tx(uiLang, "Chép đường dẫn tới dòng", "Copy line link", "複製行連結")}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setNoteOpen((o) => !o)}
            className="px-2.5 min-h-[44px] sm:min-h-[34px] rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Star className="w-3.5 h-3.5" />
            <span>
              {saved
                ? tx(uiLang, "Đã lưu!", "Saved!", "已儲存！")
                : tx(uiLang, "Đánh dấu & Ghi chú", "Bookmark & Note", "書籤與筆記")}
            </span>
          </button>

          {selectedText.length <= 40 && (
            <button
              type="button"
              onClick={onLookupDict}
              className="px-2.5 min-h-[44px] sm:min-h-[34px] rounded-lg border border-[#C69B63] bg-[#FAF4E8] hover:bg-[#EADAC0] text-[#23150B] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#8E1B22]" />
              <span>{tx(uiLang, "Tra từ điển", "Dictionary", "查辭典")}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-lg hover:bg-[#EADAC0] text-[#5C4028] cursor-pointer"
            aria-label={tx(uiLang, "Đóng thanh trích dẫn", "Close citation bar", "關閉引用列")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {noteOpen && (
        <form onSubmit={handleSave} className="pt-2 border-t border-[#D8C3A5] flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder={tx(
              uiLang,
              "Nhập ghi chú học tập của bạn cho đoạn kinh này (không bắt buộc)...",
              "Add a study note for this passage (optional)...",
              "輸入此段經文的學習筆記（選填）..."
            )}
            className="flex-1 px-2.5 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#C69B63] bg-white text-[#23150B] text-xs"
            autoFocus
          />
          <button
            type="submit"
            className="px-3.5 min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer shrink-0"
          >
            {tx(uiLang, "Lưu đánh dấu", "Save bookmark", "儲存書籤")}
          </button>
        </form>
      )}
    </div>
  );
}
