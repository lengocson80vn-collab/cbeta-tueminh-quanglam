"use client";

import React, { useMemo, useState } from "react";
import { ListTree, ChevronDown, ChevronRight, Search, Loader2, X } from "lucide-react";
import type { CbetaTocNode } from "@/app/api/cbeta-toc/route";
import { tradToSimp } from "@/lib/indic";
import { tx, useUiLang } from "@/lib/ui-i18n";
import type { HanScript } from "@/lib/reader-prefs";

interface CbetaTocSidebarProps {
  workId: string;
  currentJuan: number;
  toc: CbetaTocNode[];
  loading: boolean;
  hanScript: HanScript;
  onClose?: () => void;
}

function filterTree(nodes: CbetaTocNode[], query: string): CbetaTocNode[] {
  if (!query) return nodes;
  const q = query.toLowerCase();
  const out: CbetaTocNode[] = [];
  for (const node of nodes) {
    const matchedChildren = node.children ? filterTree(node.children, query) : [];
    const titleMatch =
      node.title.toLowerCase().includes(q) ||
      tradToSimp(node.title).toLowerCase().includes(q) ||
      `quyển ${node.juan}`.includes(q) ||
      String(node.juan) === q;
    if (titleMatch || matchedChildren.length > 0) {
      out.push({
        ...node,
        ...(matchedChildren.length > 0 ? { children: matchedChildren } : {}),
      });
    }
  }
  return out;
}

function TocNodeRow({
  node,
  workId,
  currentJuan,
  depth,
  hanScript,
  forceExpand,
}: {
  node: CbetaTocNode;
  workId: string;
  currentJuan: number;
  depth: number;
  hanScript: HanScript;
  forceExpand: boolean;
}) {
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const containsCurrent = useMemo(() => {
    const check = (n: CbetaTocNode): boolean =>
      n.juan === currentJuan || Boolean(n.children?.some(check));
    return check(node);
  }, [node, currentJuan]);

  const [expanded, setExpanded] = useState(depth === 0 || containsCurrent);
  const isOpen = forceExpand || expanded;
  const isCurrent = node.juan === currentJuan;
  const label = hanScript === "simp" ? tradToSimp(node.title) : node.title;
  const href = `/dai-tang/${workId}?quyen=${node.juan}${node.lb ? `#${node.lb}` : ""}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (node.juan === currentJuan && node.lb && typeof document !== "undefined") {
      const target = document.getElementById(node.lb);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        window.history.replaceState(null, "", `#${node.lb}`);
      }
    }
  };

  return (
    <li>
      <div
        className={`flex items-start gap-1 rounded-lg px-1.5 py-1 transition ${
          isCurrent
            ? "bg-[#432817] text-[#F2BE5C] font-bold"
            : "hover:bg-[#432817]/60 text-[#F3E6CC]"
        }`}
        style={{ paddingLeft: `${depth * 12 + 6}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((o) => !o)}
            className="mt-0.5 p-0.5 rounded hover:bg-[#8E1B22]/20 shrink-0 cursor-pointer"
            aria-label={isOpen ? "Thu gọn" : "Mở rộng"}
          >
            {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          </button>
        ) : (
          <span className="w-4 shrink-0" />
        )}
        <a
          href={href}
          onClick={handleClick}
          className="flex-1 min-w-0 leading-snug hover:underline flex items-baseline justify-between gap-1.5"
        >
          <span className="han-text truncate" title={label}>
            {label}
          </span>
          <span className="font-mono text-[10px] text-[#CFB48E] shrink-0">Q.{node.juan}</span>
        </a>
      </div>
      {hasChildren && isOpen && (
        <ul className="space-y-0.5 mt-0.5">
          {node.children!.map((child, idx) => (
            <TocNodeRow
              key={`${child.juan}-${child.lb}-${idx}`}
              node={child}
              workId={workId}
              currentJuan={currentJuan}
              depth={depth + 1}
              hanScript={hanScript}
              forceExpand={forceExpand}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function CbetaTocSidebar({
  workId,
  currentJuan,
  toc,
  loading,
  hanScript,
  onClose,
}: CbetaTocSidebarProps) {
  const [uiLang] = useUiLang();
  const [filter, setFilter] = useState("");
  const filtered = useMemo(() => filterTree(toc, filter.trim()), [toc, filter]);

  return (
    <aside className="rounded-xl border border-[#8E5B2D] bg-[#2A170D] p-3 space-y-2.5 text-xs lg:sticky lg:top-4 max-h-[82vh] flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#5F3D23]">
        <div className="font-bold text-[#F2BE5C] flex items-center gap-1.5">
          <ListTree className="w-4 h-4" />
          <span>{tx(uiLang, "Mục lục Phẩm / Chương (目次)", "Table of Contents (目次)", "目次（品 / 章）")}</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#432817] text-[#CFB48E] cursor-pointer"
            title={tx(uiLang, "Ẩn mục lục", "Hide contents", "隱藏目次")}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {toc.length > 6 && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#CFB48E] absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={tx(uiLang, "Lọc phẩm / chương (VD: 方便, 普門)...", "Filter chapters (e.g. 方便, 普門)...", "篩選品目（如：方便、普門）...")}
            className="w-full pl-7 pr-2 py-1.5 rounded-lg border border-[#5F3D23] bg-[#1F120A] text-xs han-text"
          />
        </div>
      )}

      <div className="overflow-y-auto flex-1 pr-1">
        {loading ? (
          <div className="py-6 text-center text-[#CFB48E] flex flex-col items-center gap-1.5">
            <Loader2 className="w-4 h-4 animate-spin text-[#8E1B22]" />
            <span>{tx(uiLang, "Đang tải mục lục CBETA...", "Loading CBETA contents...", "正在載入 CBETA 目次...")}</span>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-[#CFB48E] py-2">
            {toc.length === 0
              ? tx(
                  uiLang,
                  "Bộ kinh này không có mục lục phân phẩm riêng (dùng thanh chọn Quyển ở trên).",
                  "This work has no separate chapter tree (use the fascicle selector above).",
                  "本典無獨立分品目次（請使用上方卷次選單）。"
                )
              : tx(uiLang, "Không tìm thấy phẩm/chương khớp từ lọc.", "No matching chapters found.", "找不到符合篩選的品目。")}
          </p>
        ) : (
          <ul className="space-y-0.5">
            {filtered.map((node, idx) => (
              <TocNodeRow
                key={`${node.juan}-${node.lb}-${idx}`}
                node={node}
                workId={workId}
                currentJuan={currentJuan}
                depth={0}
                hanScript={hanScript}
                forceExpand={Boolean(filter.trim())}
              />
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
