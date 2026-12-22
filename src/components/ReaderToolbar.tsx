"use client";

import React from "react";
import { Minus, Plus, Eye, EyeOff, Sun, Moon, FileText, AlignJustify, Languages } from "lucide-react";
import type { ReaderLineHeight, ReaderPrefs, ReaderTheme } from "@/lib/reader-prefs";

interface ReaderToolbarProps {
  prefs: ReaderPrefs;
  onChange: (next: ReaderPrefs) => void;
  showHanScriptToggle?: boolean;
  lineNumberLabel?: string;
}

const LINE_HEIGHT_OPTIONS: { value: ReaderLineHeight; label: string }[] = [
  { value: "compact", label: "Gọn" },
  { value: "normal", label: "Vừa" },
  { value: "relaxed", label: "Thoáng" },
];

const THEME_OPTIONS: { value: ReaderTheme; label: string; swatch: string; icon: React.ReactNode }[] = [
  { value: "cream", label: "Giấy Kem", swatch: "bg-[#FAF3E3] border-[#C69B63] text-[#23150B]", icon: <FileText className="w-3 h-3" /> },
  { value: "white", label: "Trắng Tinh", swatch: "bg-white border-zinc-400 text-zinc-900", icon: <Sun className="w-3 h-3" /> },
  { value: "dark", label: "Ban Đêm", swatch: "bg-[#181411] border-[#8E5B2D] text-[#F5C663]", icon: <Moon className="w-3 h-3" /> },
];

export function ReaderToolbar({
  prefs,
  onChange,
  showHanScriptToggle = false,
  lineNumberLabel = "Mã dòng",
}: ReaderToolbarProps) {
  const update = (patch: Partial<ReaderPrefs>) => onChange({ ...prefs, ...patch });

  return (
    <div className="px-3 py-2 rounded-xl border border-[#5F3D23] bg-[#2A170D] flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
      <span className="font-bold text-[#F2BE5C] uppercase tracking-wide text-[11px]">
        Tùy biến đọc (閱讀設定):
      </span>

      {/* Cỡ chữ A- / A+ */}
      <div className="inline-flex items-center rounded-lg border border-[#5F3D23] bg-[#1F120A] overflow-hidden">
        <button
          type="button"
          onClick={() => update({ fontSize: Math.max(16, prefs.fontSize - 2) })}
          disabled={prefs.fontSize <= 16}
          className="px-3 min-h-[44px] min-w-[44px] hover:bg-[#432817] disabled:opacity-40 font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
          title="Giảm cỡ chữ"
        >
          <Minus className="w-3.5 h-3.5" /> A-
        </button>
        <span className="px-2.5 min-h-[44px] inline-flex items-center font-mono text-xs border-x border-[#5F3D23] text-[#CFB48E]">
          {prefs.fontSize}px
        </span>
        <button
          type="button"
          onClick={() => update({ fontSize: Math.min(28, prefs.fontSize + 2) })}
          disabled={prefs.fontSize >= 28}
          className="px-3 min-h-[44px] min-w-[44px] hover:bg-[#432817] disabled:opacity-40 font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
          title="Tăng cỡ chữ"
        >
          A+ <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Giãn dòng */}
      <div className="inline-flex items-center gap-1">
        <AlignJustify className="w-3.5 h-3.5 text-[#CFB48E]" />
        <div className="inline-flex rounded-lg border border-[#5F3D23] bg-[#1F120A] overflow-hidden">
          {LINE_HEIGHT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update({ lineHeight: opt.value })}
              className={`px-3 min-h-[44px] font-semibold cursor-pointer ${
                prefs.lineHeight === opt.value
                  ? "bg-[#8E1B22] text-white"
                  : "hover:bg-[#432817] text-[#CFB48E]"
              }`}
              title={`Giãn dòng: ${opt.label}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ẩn/Hiện mã dòng */}
      <button
        type="button"
        onClick={() => update({ showLineNumbers: !prefs.showLineNumbers })}
        className={`px-3 min-h-[44px] rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
          prefs.showLineNumbers
            ? "bg-[#432817] border-[#8E5B2D] text-[#F2BE5C]"
            : "bg-[#1F120A] border-[#5F3D23] text-[#CFB48E]"
        }`}
        title="Ẩn hoặc hiện mã dòng kinh"
      >
        {prefs.showLineNumbers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        <span>{lineNumberLabel}</span>
      </button>

      {/* 3 Chế độ màu nền */}
      <div className="inline-flex flex-wrap items-center gap-1">
        {THEME_OPTIONS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => update({ theme: t.value })}
            className={`px-3 min-h-[44px] rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer transition ${
              prefs.theme === t.value
                ? "ring-2 ring-[#8E1B22] font-bold " + t.swatch
                : "opacity-85 hover:opacity-100 " + t.swatch
            }`}
            title={`Chế độ nền: ${t.label}`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Chuyển chữ Hán Phồn thể <-> Giản thể */}
      {showHanScriptToggle && (
        <button
          type="button"
          onClick={() => update({ hanScript: prefs.hanScript === "trad" ? "simp" : "trad" })}
          className={`px-3 min-h-[44px] rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${
            prefs.hanScript === "simp"
              ? "bg-[#8E1B22] border-[#8E1B22] text-white"
              : "bg-[#1F120A] border-[#5F3D23] text-[#F2BE5C] hover:border-[#8E5B2D]"
          }`}
          title="Chuyển đổi hiển thị chữ Hán Phồn thể ↔ Giản thể"
        >
          <Languages className="w-3.5 h-3.5" />
          <span>{prefs.hanScript === "trad" ? "Phồn thể (繁)" : "Giản thể (简)"}</span>
        </button>
      )}
    </div>
  );
}
