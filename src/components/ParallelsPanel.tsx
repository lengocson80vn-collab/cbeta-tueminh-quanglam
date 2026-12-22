"use client";

import React from "react";
import { ExternalLink, ArrowLeftRight, Loader2 } from "lucide-react";
import type { ParallelItem } from "@/app/api/parallels/route";
import { hasCjk } from "@/lib/indic";
import { tx, useUiLang } from "@/lib/ui-i18n";

interface ParallelsPanelProps {
  loading: boolean;
  parallels: ParallelItem[];
  sourceLabel?: string;
  emptyHint?: string;
}

export function ParallelsPanel({
  loading,
  parallels,
  sourceLabel,
  emptyHint,
}: ParallelsPanelProps) {
  const [uiLang] = useUiLang();

  const typeLabel: Record<string, { label: string; cls: string }> = {
    full: { label: tx(uiLang, "Tương đương trọn bài", "Full parallel", "全篇對應"), cls: "bg-[#8E1B22] text-[#FFE7A8]" },
    resembling: { label: tx(uiLang, "Tương tự / Đồng bản", "Resembling parallel", "近似異譯"), cls: "bg-[#432817] text-[#F2BE5C]" },
    mention: { label: tx(uiLang, "Nhắc đến / Trích dẫn", "Mention / Citation", "引用提及"), cls: "bg-[#1F120A] text-[#CFB48E] border border-[#5F3D23]" },
    retelling: { label: tx(uiLang, "Kể lại cùng tích", "Retelling", "同源敘述"), cls: "bg-[#1F120A] text-[#CFB48E] border border-[#5F3D23]" },
  };

  if (loading) {
    return (
      <div className="py-6 text-center text-[#CFB48E] flex flex-col items-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#8E1B22]" />
        <span>
          {tx(
            uiLang,
            "Đang tải danh sách kinh tương đương Bắc và Nam truyền từ SuttaCentral...",
            "Loading Pāli & Chinese parallels from SuttaCentral...",
            "正在從 SuttaCentral 載入南北傳對應經典..."
          )}
        </span>
      </div>
    );
  }

  if (!parallels.length) {
    return (
      <div className="p-3 rounded-lg bg-[#1F120A] border border-[#5F3D23] text-[#CFB48E] space-y-1.5">
        <div className="font-bold text-[#F2BE5C] flex items-center gap-1.5">
          <ArrowLeftRight className="w-3.5 h-3.5" />{" "}
          {tx(uiLang, "Đối chiếu Bắc truyền và Nam truyền", "Northern & Southern Parallels", "南北傳經典對應")}
        </div>
        <p className="leading-relaxed">
          {emptyHint ||
            tx(
              uiLang,
              "Chưa ghi nhận bản kinh tương đương trực tiếp trong cơ sở dữ liệu SuttaCentral cho phần này (thường có đầy đủ cho các bộ A-hàm: Trường, Trung, Tạp, Tăng Nhất A-hàm và 5 bộ Nikāya Pāli).",
              "No direct parallels recorded in SuttaCentral for this section (available mainly for the Āgamas and the 5 Pāli Nikāyas).",
              "SuttaCentral 資料庫尚未收錄此段之直接對應經典（主要收錄四阿含與巴利五部尼柯耶）。"
            )}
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
          const badge = typeLabel[item.type] || typeLabel.full;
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
                    <span className={`text-[#CFB48E] ${hasCjk(item.originalTitle) ? "han-text" : "pali-text"}`}>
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
                    className="px-2.5 min-h-[36px] rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold text-[11px] inline-flex items-center gap-1"
                  >
                    <span>
                      {item.tradition === "pali"
                        ? tx(uiLang, "Mở đối chiếu Pāli và Anh", "Open Pāli & English parallel", "開啟巴英對照")
                        : tx(uiLang, "Mở kinh Hán trên quanglam.net", "Open Chinese sutra", "開啟漢譯經典")}
                    </span>
                    <span>▸</span>
                  </a>
                )}
                <a
                  href={item.suttaCentralHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 min-h-[36px] rounded border border-[#5F3D23] hover:bg-[#432817] text-[#CFB48E] text-[11px] inline-flex items-center gap-1"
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
          {tx(uiLang, "Đối chiếu kinh tương đương cho", "Parallels for", "對應經典列表：")}{" "}
          <strong className="text-[#F2BE5C]">{sourceLabel}</strong> (SuttaCentral Parallels):
        </div>
      )}
      {renderGroup(tx(uiLang, "Nam truyền Pāli (Nikāya)", "Southern Pāli (Nikāya)", "南傳巴利（尼柯耶）"), paliList)}
      {renderGroup(tx(uiLang, "Bắc truyền Hán tạng (A-hàm / Taishō)", "Northern Chinese (Āgama / Taishō)", "北傳漢譯（阿含 / 大正藏）"), chineseList)}
      {renderGroup(tx(uiLang, "Phạn / Tây Tạng / Cổ ngữ khác", "Sanskrit / Tibetan / Other", "梵文 / 藏文 / 其他古語"), otherList)}
    </div>
  );
}
