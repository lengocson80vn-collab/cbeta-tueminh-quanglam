"use client";

import React from "react";
import { ExternalLink, ArrowLeftRight, Loader2 } from "lucide-react";
import type { ParallelItem } from "@/app/api/parallels/route";

interface ParallelsPanelProps {
  loading: boolean;
  parallels: ParallelItem[];
  sourceLabel?: string;
  emptyHint?: string;
}

const TYPE_LABEL: Record<string, { label: string; cls: string }> = {
  full: { label: "Tương đương trọn bài", cls: "bg-[#8E1B22] text-[#FFE7A8]" },
  resembling: { label: "Tương tự / Đồng bản", cls: "bg-[#432817] text-[#F2BE5C]" },
  mention: { label: "Nhắc đến / Trích dẫn", cls: "bg-[#1F120A] text-[#CFB48E] border border-[#5F3D23]" },
  retelling: { label: "Kể lại cùng tích", cls: "bg-[#1F120A] text-[#CFB48E] border border-[#5F3D23]" },
};

export function ParallelsPanel({
  loading,
  parallels,
  sourceLabel,
  emptyHint,
}: ParallelsPanelProps) {
  if (loading) {
    return (
      <div className="py-6 text-center text-[#CFB48E] flex flex-col items-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#8E1B22]" />
        <span>Đang tải danh sách kinh tương đương Bắc ↔ Nam truyền từ SuttaCentral...</span>
      </div>
    );
  }

  if (!parallels.length) {
    return (
      <div className="p-3 rounded-lg bg-[#1F120A] border border-[#5F3D23] text-[#CFB48E] space-y-1.5">
        <div className="font-bold text-[#F2BE5C] flex items-center gap-1.5">
          <ArrowLeftRight className="w-3.5 h-3.5" /> Đối chiếu Bắc truyền ↔ Nam truyền
        </div>
        <p className="leading-relaxed">
          {emptyHint ||
            "Chưa ghi nhận bản kinh tương đương trực tiếp trong cơ sở dữ liệu SuttaCentral cho phần này (thường có đầy đủ cho các bộ A-hàm: Trường, Trung, Tạp, Tăng Nhất A-hàm và 5 bộ Nikāya Pāli)."}
        </p>
      </div>
    );
  }

  const paliList = parallels.filter((p) => p.tradition === "pali");
  const chineseList = parallels.filter((p) => p.tradition === "chinese");
  const otherList = parallels.filter((p) => p.tradition === "other");

  const renderGroup = (title: string, items: ParallelItem[]) => {
    if (!items.length) return null;
    return (
      <div className="space-y-1.5">
        <div className="font-bold text-[#F2BE5C] text-[11px] uppercase tracking-wide">
          {title} ({items.length})
        </div>
        {items.slice(0, 20).map((item, idx) => {
          const badge = TYPE_LABEL[item.type] || TYPE_LABEL.full;
          return (
            <div
              key={`${item.sourceUid}-${item.uid}-${idx}`}
              className="p-2.5 rounded-lg bg-[#1F120A] border border-[#5F3D23] space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono font-bold text-[#F2BE5C]">{item.acronym}</span>
                  {item.altAcronym && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#432817] text-[#CFB48E]">
                      {item.altAcronym}
                    </span>
                  )}
                </div>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>

              {(item.translatedTitle || item.originalTitle) && (
                <div className="text-[#F3E6CC] leading-snug">
                  {item.translatedTitle && <strong>{item.translatedTitle}</strong>}
                  {item.originalTitle && item.originalTitle !== item.translatedTitle && (
                    <span className="text-[#CFB48E] han-text">
                      {item.translatedTitle ? " · " : ""}
                      {item.originalTitle}
                    </span>
                  )}
                </div>
              )}

              {item.volpages && (
                <div className="text-[10px] font-mono text-[#CFB48E] truncate" title={item.volpages}>
                  {item.volpages}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {item.internalHref && (
                  <a
                    href={item.internalHref}
                    className="px-2.5 py-1 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold text-[11px] inline-flex items-center gap-1"
                  >
                    <span>
                      {item.tradition === "pali"
                        ? "Mở đối chiếu Pāli và Anh"
                        : "Mở kinh Hán trên quanglam.net"}
                    </span>
                    <span>▸</span>
                  </a>
                )}
                <a
                  href={item.suttaCentralHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-1 rounded border border-[#5F3D23] hover:bg-[#432817] text-[#CFB48E] text-[11px] inline-flex items-center gap-1"
                >
                  <span>SuttaCentral</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {sourceLabel && (
        <div className="p-2 rounded-lg bg-[#432817] border border-[#8E5B2D] text-[11px] text-[#F3E6CC]">
          Đối chiếu kinh tương đương cho <strong className="text-[#F2BE5C]">{sourceLabel}</strong> (nguồn SuttaCentral Parallels):
        </div>
      )}
      {renderGroup("Nam truyền Pāli (Nikāya)", paliList)}
      {renderGroup("Bắc truyền Hán tạng (A-hàm / Taishō)", chineseList)}
      {renderGroup("Phạn / Tây Tạng / Cổ ngữ khác", otherList)}
    </div>
  );
}
