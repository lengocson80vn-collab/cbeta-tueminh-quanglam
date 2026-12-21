"use client";

import React, { useState } from "react";
import { Quote, Star, BookOpen, Check, X } from "lucide-react";

interface SelectionCiteBarProps {
  selectedText: string;
  citation: string;
  anchorLabel: string;
  onCopyCitation: () => void;
  onSaveBookmark: (note: string) => void;
  onLookupDict: () => void;
  onClose: () => void;
}

export function SelectionCiteBar({
  selectedText,
  citation,
  anchorLabel,
  onCopyCitation,
  onSaveBookmark,
  onLookupDict,
  onClose,
}: SelectionCiteBarProps) {
  const [copied, setCopied] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [saved, setSaved] = useState(false);

  const handleCopy = () => {
    onCopyCitation();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveBookmark(noteText.trim());
    setSaved(true);
    setNoteOpen(false);
    setNoteText("");
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="sticky top-2 z-30 p-3 rounded-xl border-2 border-[#8E1B22] bg-[#FFFDF9] shadow-lg space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold text-[#8E1B22] flex items-center gap-1.5">
            <Quote className="w-3.5 h-3.5 shrink-0" />
            <span>Đoạn đang chọn ({anchorLabel})</span>
          </div>
          <p className="text-xs text-[#23150B] truncate mt-0.5 han-text" title={citation}>
            {citation}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Quote className="w-3.5 h-3.5" />}
            <span>{copied ? "Đã chép trích dẫn!" : "Chép kèm trích dẫn"}</span>
          </button>

          <button
            type="button"
            onClick={() => setNoteOpen((o) => !o)}
            className="px-2.5 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Star className="w-3.5 h-3.5" />
            <span>{saved ? "Đã lưu ⭐" : "Đánh dấu & Ghi chú"}</span>
          </button>

          {selectedText.length <= 40 && (
            <button
              type="button"
              onClick={onLookupDict}
              className="px-2.5 py-1.5 rounded-lg border border-[#C69B63] bg-[#FAF4E8] hover:bg-[#EADAC0] text-[#23150B] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#8E1B22]" />
              <span>Tra từ điển</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#EADAC0] text-[#5C4028] cursor-pointer"
            aria-label="Đóng thanh trích dẫn"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {noteOpen && (
        <form onSubmit={handleSave} className="pt-2 border-t border-[#D8C3A5] flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Nhập ghi chú học tập của bạn cho đoạn kinh này (không bắt buộc)..."
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#C69B63] bg-white text-[#23150B] text-xs"
            autoFocus
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer shrink-0"
          >
            Lưu đánh dấu ⭐
          </button>
        </form>
      )}
    </div>
  );
}
