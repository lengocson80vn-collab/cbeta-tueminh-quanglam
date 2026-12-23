"use client";

import React from "react";
import { Minus, Plus, Eye, EyeOff, Sun, Moon, FileText, AlignJustify, Languages, MessageSquareText } from "lucide-react";
import type { ReaderLineHeight, ReaderPrefs, ReaderTheme } from "@/lib/reader-prefs";
import { tx, useUiLang } from "@/lib/ui-i18n";

interface ReaderToolbarProps {
  prefs: ReaderPrefs;
  onChange: (next: ReaderPrefs) => void;
  showHanScriptToggle?: boolean;
  showFootnotesToggle?: boolean;
  notesCount?: number;
  lineNumberLabel?: string;
}

export function ReaderToolbar({
  prefs,
  onChange,
  showHanScriptToggle = false,
  showFootnotesToggle = false,
  notesCount,
  lineNumberLabel,
}: ReaderToolbarProps) {
  const [uiLang] = useUiLang();
  const update = (patch: Partial<ReaderPrefs>) => onChange({ ...prefs, ...patch });

  const lineHeightOptions: { value: ReaderLineHeight; label: string }[] = [
    { value: "compact", label: tx(uiLang, "Gọn", "Compact", "緊密") },
    { value: "normal", label: tx(uiLang, "Vừa", "Normal", "適中") },
    { value: "relaxed", label: tx(uiLang, "Thoáng", "Relaxed", "寬鬆") },
  ];

  const themeOptions: { value: ReaderTheme; label: string; swatch: string; icon: React.ReactNode }[] = [
    {
      value: "cream",
      label: tx(uiLang, "Giấy Kem", "Cream", "米色紙"),
      swatch: "bg-[#FAF3E3] border-[#C69B63] text-[#23150B]",
      icon: <FileText className="w-3 h-3" />,
    },
    {
      value: "white",
      label: tx(uiLang, "Trắng Tinh", "White", "純白"),
      swatch: "bg-white border-zinc-400 text-zinc-900",
      icon: <Sun className="w-3 h-3" />,
    },
    {
      value: "dark",
      label: tx(uiLang, "Ban Đêm", "Dark", "夜間"),
      swatch: "bg-[#181411] border-[#8E5B2D] text-[#F5C663]",
      icon: <Moon className="w-3 h-3" />,
    },
  ];

  const resolvedLineLabel = lineNumberLabel
    ? tx(uiLang, lineNumberLabel, "Line numbers", "行號")
    : tx(uiLang, "Mã dòng", "Line numbers", "行號");

  return (
    <div className="px-3 py-2 rounded-xl border border-[#5F3D23] bg-[#2A170D] flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
      <span className="font-bold text-[#F2BE5C] uppercase tracking-wide text-[11px]">
        {tx(uiLang, "Tùy biến đọc (閱讀設定):", "Reading settings:", "閱讀設定：")}
      </span>

      {/* Cỡ chữ A- / A+ */}
      <div className="inline-flex items-center rounded-lg border border-[#5F3D23] bg-[#1F120A] overflow-hidden">
        <button
          type="button"
          onClick={() => update({ fontSize: Math.max(16, prefs.fontSize - 2) })}
          disabled={prefs.fontSize <= 16}
          className="px-3 min-h-[44px] min-w-[44px] hover:bg-[#432817] disabled:opacity-40 font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer"
          title={tx(uiLang, "Giảm cỡ chữ", "Decrease font size", "縮小字體")}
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
          title={tx(uiLang, "Tăng cỡ chữ", "Increase font size", "放大字體")}
        >
          A+ <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Giãn dòng */}
      <div className="inline-flex items-center gap-1">
        <AlignJustify className="w-3.5 h-3.5 text-[#CFB48E]" />
        <div className="inline-flex rounded-lg border border-[#5F3D23] bg-[#1F120A] overflow-hidden">
          {lineHeightOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update({ lineHeight: opt.value })}
              className={`px-3 min-h-[44px] font-semibold cursor-pointer ${
                prefs.lineHeight === opt.value
                  ? "bg-[#8E1B22] text-white"
                  : "hover:bg-[#432817] text-[#CFB48E]"
              }`}
              title={opt.label}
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
        title={tx(uiLang, "Ẩn hoặc hiện mã dòng kinh", "Toggle line numbers", "顯示或隱藏行號")}
      >
        {prefs.showLineNumbers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        <span>{resolvedLineLabel}</span>
      </button>

      {/* N2: Bật/tắt Hiệu chú CBETA và nhớ lựa chọn */}
      {showFootnotesToggle && (
        <button
          type="button"
          onClick={() => update({ showFootnotes: !prefs.showFootnotes })}
          aria-pressed={prefs.showFootnotes}
          className={`px-3 min-h-[44px] rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
            prefs.showFootnotes
              ? "bg-[#8E1B22] border-[#8E1B22] text-white"
              : "bg-[#1F120A] border-[#5F3D23] text-[#CFB48E]"
          }`}
          title={tx(uiLang, "Bật hoặc tắt số hiệu chú CBETA cạnh chữ", "Toggle CBETA critical footnotes", "顯示或隱藏 CBETA 校註")}
        >
          <MessageSquareText className="w-3.5 h-3.5" />
          <span>
            {tx(uiLang, "Hiệu chú", "Footnotes", "校註")}
            {typeof notesCount === "number" && notesCount > 0 ? ` (${notesCount})` : ""}
          </span>
        </button>
      )}

      {/* 3 Chế độ màu nền */}
      <div className="inline-flex flex-wrap items-center gap-1">
        {themeOptions.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => update({ theme: t.value })}
            className={`px-3 min-h-[44px] rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer transition ${
              prefs.theme === t.value
                ? "ring-2 ring-[#8E1B22] font-bold " + t.swatch
                : "opacity-85 hover:opacity-100 " + t.swatch
            }`}
            title={t.label}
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
          title={tx(uiLang, "Chuyển đổi hiển thị chữ Hán Phồn thể ↔ Giản thể", "Toggle Traditional / Simplified Chinese", "切換繁體／簡體中文")}
        >
          <Languages className="w-3.5 h-3.5" />
          <span>
            {prefs.hanScript === "trad"
              ? tx(uiLang, "Phồn thể (繁)", "Traditional (繁)", "繁體")
              : tx(uiLang, "Giản thể (简)", "Simplified (简)", "簡體")}
          </span>
        </button>
      )}
    </div>
  );
}
