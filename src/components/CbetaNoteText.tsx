"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { resolveCbetaWitness, type WitnessInfo } from "@/lib/cbeta-witnesses";
import { tx, useUiLang } from "@/lib/ui-i18n";

interface CbetaNoteTextProps {
  /** Chuỗi nguyên văn hiệu chú CBETA (có thể chứa <mark>...</mark>, 【大】【宋】..., 〔－〕 và dấu câu). */
  text: string;
  /** S6: Các từ khóa cần tô sáng dự phòng khi nguồn dữ liệu không trả về thẻ <mark> (VD: Tìm gần nhau). */
  highlightTerms?: string[];
  className?: string;
  dark?: boolean;
}

type Token =
  | { kind: "text"; value: string }
  | { kind: "mark"; value: string }
  | { kind: "witness"; code: string };

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tokenizeNoteText(raw: string, highlightTerms?: string[]): Token[] {
  // Chỉ giữ lại thẻ <mark> / <em>, gỡ các thẻ HTML khác nhưng tuyệt đối không đụng 【...】 hay 〔...〕
  const safe = String(raw || "").replace(/<(?!\/?(?:mark|em)\b)[^>]+>/gi, "");
  const tokens: Token[] = [];
  const parts = safe.split(/(<(?:mark|em)>[\s\S]*?<\/(?:mark|em)>)/gi);
  let hasServerMark = false;

  for (const part of parts) {
    if (!part) continue;
    const markMatch = part.match(/^<(?:mark|em)>([\s\S]*?)<\/(?:mark|em)>$/i);
    if (markMatch) {
      hasServerMark = true;
      // Nếu trong <mark> cũng có kí hiệu 【...】 thì vẫn tách riêng để bấm được
      const inner = markMatch[1];
      const subParts = inner.split(/(【[^】]+】)/g);
      for (const sp of subParts) {
        if (!sp) continue;
        const wm = sp.match(/^【([^】]+)】$/);
        if (wm) tokens.push({ kind: "witness", code: wm[1] });
        else tokens.push({ kind: "mark", value: sp });
      }
      continue;
    }

    const subParts = part.split(/(【[^】]+】)/g);
    for (const sp of subParts) {
      if (!sp) continue;
      const wm = sp.match(/^【([^】]+)】$/);
      if (wm) tokens.push({ kind: "witness", code: wm[1] });
      else tokens.push({ kind: "text", value: sp });
    }
  }

  // S6: Nếu kết quả hiệu chú chưa có <mark> từ máy chủ (như truy vấn NEAR), tự tô sáng các từ khóa tìm kiếm
  if (!hasServerMark && highlightTerms && highlightTerms.length > 0) {
    const cleanTerms = Array.from(
      new Set(highlightTerms.map((t) => t.trim()).filter((t) => t.length > 0))
    ).sort((a, b) => b.length - a.length);
    if (cleanTerms.length > 0) {
      const re = new RegExp(`(${cleanTerms.map(escapeRegExp).join("|")})`, "g");
      const out: Token[] = [];
      for (const tok of tokens) {
        if (tok.kind !== "text") {
          out.push(tok);
          continue;
        }
        const segs = tok.value.split(re);
        for (const seg of segs) {
          if (!seg) continue;
          if (cleanTerms.includes(seg)) out.push({ kind: "mark", value: seg });
          else out.push({ kind: "text", value: seg });
        }
      }
      return out;
    }
  }

  return tokens;
}

/**
 * Hiển thị nguyên văn hiệu chú CBETA (giữ đủ 【大】【宋】【元】【明】【宮】, 〔－〕 và dấu câu).
 * Bấm vào kí hiệu 【...】 sẽ hiện tên bản in tương ứng bằng tiếng Việt / Hán / Anh.
 */
export function CbetaNoteText({ text, highlightTerms, className = "", dark = false }: CbetaNoteTextProps) {
  const [uiLang] = useUiLang();
  const [activeWitness, setActiveWitness] = useState<{ code: string; info: WitnessInfo | null } | null>(null);
  const boxRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!activeWitness) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveWitness(null);
    };
    const onOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setActiveWitness(null);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onOutside);
    };
  }, [activeWitness]);

  const tokens = tokenizeNoteText(text, highlightTerms);

  return (
    <span ref={boxRef} className={`relative inline ${className}`}>
      {tokens.map((tok, idx) => {
        if (tok.kind === "mark") {
          return (
            <mark key={idx} className="bg-[#8E1B22] text-[#FFE7A8] px-0.5 rounded">
              {tok.value}
            </mark>
          );
        }
        if (tok.kind === "witness") {
          const info = resolveCbetaWitness(tok.code);
          const isOpen = activeWitness?.code === tok.code;
          const titleText = info
            ? `${info.vi} (${info.zh})`
            : tx(uiLang, `Kí hiệu bản in 【${tok.code}】`, `Edition witness 【${tok.code}】`, `版本簡稱【${tok.code}】`);
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setActiveWitness((cur) => (cur?.code === tok.code ? null : { code: tok.code, info }));
              }}
              title={titleText}
              aria-label={titleText}
              aria-expanded={isOpen}
              className={`inline font-semibold rounded px-0.5 mx-0.5 transition cursor-pointer underline decoration-dotted underline-offset-2 ${
                isOpen
                  ? "bg-[#8E1B22] text-[#FFE7A8]"
                  : dark
                    ? "text-[#F5C663] hover:bg-[#F5C663]/20"
                    : "text-[#8E1B22] hover:bg-[#8E1B22]/15"
              }`}
            >
              【{tok.code}】
            </button>
          );
        }
        return <React.Fragment key={idx}>{tok.value}</React.Fragment>;
      })}

      {activeWitness && (
        <span
          role="dialog"
          aria-label={tx(uiLang, "Tên bản in", "Edition details", "版本說明")}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className={`mt-1.5 flex items-start justify-between gap-2 p-2.5 rounded-lg border-2 text-xs shadow-md not-italic ${
            dark
              ? "border-[#E0A94A] bg-[#241D17] text-[#EAE0D0]"
              : "border-[#8E1B22] bg-[#FFFDF9] text-[#23150B]"
          }`}
        >
          <span className="space-y-0.5">
            <span className={`block font-bold ${dark ? "text-[#F5C663]" : "text-[#8E1B22]"}`}>
              【{activeWitness.code}】{" "}
              {activeWitness.info
                ? uiLang === "en"
                  ? activeWitness.info.en
                  : uiLang === "zh"
                    ? activeWitness.info.zh
                    : activeWitness.info.vi
                : tx(
                    uiLang,
                    "Kí hiệu bản in trong CBETA (giữ nguyên kí hiệu gốc)",
                    "CBETA edition witness (original siglum)",
                    "CBETA 校勘版本簡稱"
                  )}
            </span>
            {activeWitness.info && (
              <span className={`block text-[11px] ${dark ? "text-[#CBB79B]" : "text-[#5C4028]"}`}>
                <span className="han-text font-semibold">{activeWitness.info.zh}</span>
                {activeWitness.info.detailVi && uiLang === "vi" ? ` · ${activeWitness.info.detailVi}` : ""}
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setActiveWitness(null);
            }}
            aria-label={tx(uiLang, "Đóng giải thích kí hiệu", "Close witness info", "關閉版本說明")}
            className={`p-1 rounded shrink-0 cursor-pointer ${
              dark ? "hover:bg-[#3F3126] text-[#CBB79B]" : "hover:bg-[#EADAC0] text-[#5C4028]"
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </span>
      )}
    </span>
  );
}
