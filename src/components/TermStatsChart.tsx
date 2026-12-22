"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BarChart3, ChevronDown, ChevronUp } from "lucide-react";
import { formatCanonLabel, formatDynastyLabel, formatCreatorLabel } from "@/lib/cbeta-labels";
import { tx, useUiLang } from "@/lib/ui-i18n";

export interface TermStatsFacets {
  canon?: { canon: string; canon_name: string; docs: number; hits: number }[];
  creator?: { creator_id: string; creator_name: string; docs: number; hits: number }[];
  dynasty?: { dynasty: string; docs: number; hits: number }[];
}

interface TermStatsChartProps {
  term: string;
  facets: TermStatsFacets;
  onSelectFilter?: (group: "dynasty" | "canon" | "creator", value: string) => void;
}

type Dimension = "dynasty" | "canon" | "creator";
type Metric = "hits" | "docs";

export function TermStatsChart({ term, facets, onSelectFilter }: TermStatsChartProps) {
  const [uiLang] = useUiLang();
  const [dimension, setDimension] = useState<Dimension>("dynasty");
  const [metric, setMetric] = useState<Metric>("hits");
  // D4: Ở khổ dưới 768px, thu gọn sẵn biểu đồ thống kê để kết quả đầu tiên hiện sớm (trong ~900px)
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : true
  );

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 768) {
      setCollapsed(false);
    }
  }, []);

  const rows = useMemo(() => {
    if (dimension === "dynasty") {
      return (facets.dynasty || []).map((d) => ({
        key: d.dynasty,
        label: formatDynastyLabel(d.dynasty),
        hits: d.hits,
        docs: d.docs,
      }));
    }
    if (dimension === "canon") {
      return (facets.canon || []).map((c) => ({
        key: c.canon,
        label: formatCanonLabel(c.canon, c.canon_name),
        hits: c.hits,
        docs: c.docs,
      }));
    }
    return (facets.creator || []).map((cr) => ({
      key: cr.creator_id,
      label: formatCreatorLabel(cr.creator_name),
      hits: cr.hits,
      docs: cr.docs,
    }));
  }, [facets, dimension]);

  const sorted = useMemo(() => {
    return [...rows]
      .sort((a, b) => (metric === "hits" ? b.hits - a.hits : b.docs - a.docs))
      .slice(0, 12);
  }, [rows, metric]);

  const totalAvailable =
    (facets.dynasty?.length || 0) + (facets.canon?.length || 0) + (facets.creator?.length || 0);
  if (totalAvailable === 0) return null;

  const maxVal = Math.max(1, ...sorted.map((r) => (metric === "hits" ? r.hits : r.docs)));
  const sumVal = Math.max(1, sorted.reduce((acc, r) => acc + (metric === "hits" ? r.hits : r.docs), 0));

  const tabs: { id: Dimension; label: string; count: number }[] = [
    { id: "dynasty", label: tx(uiLang, "Theo Triều đại (朝代)", "By Dynasty", "按朝代"), count: facets.dynasty?.length || 0 },
    { id: "canon", label: tx(uiLang, "Theo Tạng kinh (藏別)", "By Canon", "按藏別"), count: facets.canon?.length || 0 },
    { id: "creator", label: tx(uiLang, "Theo Dịch giả (譯者)", "By Translator", "按作譯者"), count: facets.creator?.length || 0 },
  ];

  return (
    <div className="rounded-xl border border-[#8E5B2D] bg-[#2A170D] p-3.5 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-[#F2BE5C]">
          <BarChart3 className="w-4 h-4" />
          <span>
            {tx(uiLang, "Biểu đồ Thống kê lịch sử tư tưởng (詞彙統計):", "Historical Frequency Chart:", "詞彙歷史分佈統計：")}{" "}
            <strong className="han-text text-[#FFE7A8]">“{term}”</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="px-3 min-h-[44px] sm:min-h-[32px] rounded border border-[#5F3D23] bg-[#1F120A] text-[#CFB48E] hover:text-[#F2BE5C] inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{collapsed ? tx(uiLang, "Mở biểu đồ", "Show chart", "展開圖表") : tx(uiLang, "Thu gọn", "Collapse", "收合")}</span>
          {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!collapsed && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDimension(t.id)}
                  className={`px-3 min-h-[44px] sm:min-h-[32px] rounded-lg font-bold cursor-pointer ${
                    dimension === t.id
                      ? "bg-[#8E1B22] text-white"
                      : "bg-[#1F120A] border border-[#5F3D23] text-[#CFB48E] hover:border-[#8E5B2D]"
                  }`}
                >
                  {t.label} ({t.count})
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-[#5F3D23] bg-[#1F120A] overflow-hidden text-[11px]">
              <button
                type="button"
                onClick={() => setMetric("hits")}
                className={`px-3 min-h-[44px] sm:min-h-[32px] font-semibold cursor-pointer ${
                  metric === "hits" ? "bg-[#432817] text-[#F2BE5C]" : "text-[#CFB48E]"
                }`}
              >
                {tx(uiLang, "Số lần xuất hiện", "Occurrences", "出現次數")}
              </button>
              <button
                type="button"
                onClick={() => setMetric("docs")}
                className={`px-3 min-h-[44px] sm:min-h-[32px] font-semibold cursor-pointer ${
                  metric === "docs" ? "bg-[#432817] text-[#F2BE5C]" : "text-[#CFB48E]"
                }`}
              >
                {tx(uiLang, "Số quyển kinh", "Fascicles", "經典卷數")}
              </button>
            </div>
          </div>

          {sorted.length === 0 ? (
            <p className="text-[#CFB48E] py-2">Không có dữ liệu thống kê cho nhóm này.</p>
          ) : (
            <div className="space-y-2 pt-1">
              {sorted.map((item, idx) => {
                const val = metric === "hits" ? item.hits : item.docs;
                const widthPct = Math.max(4, Math.round((val / maxVal) * 100));
                const sharePct = ((val / sumVal) * 100).toFixed(1);
                const clickable = Boolean(onSelectFilter);
                return (
                  <div
                    key={`${item.key}-${idx}`}
                    onClick={() => onSelectFilter?.(dimension, item.key)}
                    className={`grid grid-cols-12 items-center gap-2 ${
                      clickable ? "cursor-pointer group" : ""
                    }`}
                    title={
                      clickable
                        ? `Bấm để lọc kết quả theo ${item.label} (${item.hits.toLocaleString("vi-VN")} lần / ${item.docs.toLocaleString("vi-VN")} quyển)`
                        : `${item.label}: ${item.hits.toLocaleString("vi-VN")} lần / ${item.docs.toLocaleString("vi-VN")} quyển`
                    }
                  >
                    <div className="col-span-4 sm:col-span-3 truncate font-semibold text-[#F3E6CC] han-text group-hover:text-[#8E1B22]">
                      {item.label}
                    </div>
                    <div className="col-span-5 sm:col-span-6 h-5 rounded bg-[#1F120A] border border-[#5F3D23]/70 overflow-hidden relative">
                      <div
                        className="h-full rounded-r transition-all duration-300"
                        style={{
                          width: `${widthPct}%`,
                          background:
                            idx === 0
                              ? "linear-gradient(90deg, #8E1B22 0%, #D97706 100%)"
                              : "linear-gradient(90deg, #A33138 0%, #E09F3E 100%)",
                        }}
                      />
                    </div>
                    <div className="col-span-3 text-right font-mono text-[11px] text-[#CFB48E] whitespace-nowrap">
                      <strong className="text-[#F2BE5C]">{val.toLocaleString("vi-VN")}</strong>{" "}
                      <span>({sharePct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {onSelectFilter && (
            <p className="text-[11px] text-[#CFB48E]">
              Mẹo: Bấm trực tiếp vào một cột trên biểu đồ để lọc kết quả tìm kiếm theo Triều đại, Tạng hoặc Dịch giả đó.
            </p>
          )}
        </>
      )}
    </div>
  );
}
