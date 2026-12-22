"use client";

import React from "react";
import { tx, useUiLang } from "@/lib/ui-i18n";

interface TraCuuFormProps {
  q: string;
  q2: string;
  kieu: string;
  n: number;
  qCbeta: string;
  q2Cbeta: string;
}

export function TraCuuFormClient({ q, q2, kieu, n, qCbeta, q2Cbeta }: TraCuuFormProps) {
  const [uiLang] = useUiLang();

  return (
    <form className="p-4 rounded-xl border border-[#5F3D23] bg-[#2A170D] space-y-2">
      <div className="flex flex-wrap gap-2">
        <select
          name="kieu"
          defaultValue={kieu}
          className="px-2 min-h-[44px] rounded border border-[#5F3D23] max-w-full"
        >
          <option value="thuong">{tx(uiLang, "Tìm đúng cụm từ", "Exact phrase", "精確詞組")}</option>
          <option value="va">{tx(uiLang, "VÀ (có đủ các từ, cách nhau dấu cách)", "AND (all terms)", "且（AND，含所有詞）")}</option>
          <option value="hoac">{tx(uiLang, "HOẶC (một trong các từ)", "OR (any term)", "或（OR，任一詞）")}</option>
          <option value="khong">{tx(uiLang, "KHÔNG (ô 1 có, ô 2 không)", "NOT (box 1, excluding box 2)", "非（NOT，排除第 2 欄）")}</option>
          <option value="gan">{tx(uiLang, "Gần nhau (NEAR)", "Proximity (NEAR)", "鄰近（NEAR）")}</option>
          <option value="ten">{tx(uiLang, "Tìm tên kinh", "Search titles", "檢索經名")}</option>
        </select>
        <input
          name="q"
          defaultValue={q}
          maxLength={60}
          required
          placeholder={tx(
            uiLang,
            "Ô 1: 如是我聞, 观世音, Paññā, Śūnyatā...",
            "Term 1: 如是我聞, 观世音, Paññā, Emptiness...",
            "第 1 欄：如是我聞、觀世音、Paññā..."
          )}
          className="flex-1 min-w-44 px-3 min-h-[44px] rounded border border-[#5F3D23] han-text"
        />
        <input
          name="q2"
          defaultValue={q2}
          maxLength={60}
          placeholder={tx(uiLang, "Ô 2: cho KHÔNG và NEAR", "Term 2: for NOT and NEAR", "第 2 欄：供 NOT 與 NEAR 使用")}
          className="flex-1 min-w-44 px-3 min-h-[44px] rounded border border-[#5F3D23] han-text"
        />
        <label className="flex items-center gap-1 min-h-[44px]">
          {tx(uiLang, "cách tối đa", "within", "相距最多")}
          <input
            name="n"
            type="number"
            min={1}
            max={30}
            defaultValue={n}
            className="w-16 px-2 min-h-[44px] rounded border border-[#5F3D23]"
          />
          {tx(uiLang, "chữ", "chars", "字")}
        </label>
        <button className="px-5 min-h-[44px] rounded bg-[#8E1B22] text-white font-bold cursor-pointer">
          {tx(uiLang, "Tìm", "Search", "搜尋")}
        </button>
      </div>
      <p className="text-[#CFB48E]">
        {tx(
          uiLang,
          "Hỗ trợ gõ chữ Hán Phồn thể, Giản thể (tự chuyển Phồn thể), hoặc thuật ngữ tiếng Việt, Pāli, Phạn (IAST / Devanāgarī), tiếng Anh (tự ánh xạ sang chữ Hán để tra toàn tạng CBETA).",
          "Supports Traditional & Simplified Chinese (auto-converted), plus Vietnamese, Pāli, Sanskrit (IAST / Devanāgarī), and English terms mapped automatically to Chinese.",
          "支援繁體中文、簡體中文（自動轉繁體），亦支援越語、巴利、梵文與英語佛學術語自動對應漢文檢索 CBETA。"
        )}
      </p>
      {((q && qCbeta !== q) || (q2 && q2Cbeta !== q2)) && (
        <p className="text-xs text-[#7D181E] font-semibold">
          {tx(uiLang, "Đã chuyển sang chữ Hán để tra CBETA:", "Mapped to Chinese for CBETA search:", "已轉換為漢文檢索 CBETA：")}
          {q && qCbeta !== q && (
            <>
              {" "}{tx(uiLang, "Ô 1", "Box 1", "第 1 欄")} “{q}” → <strong className="han-text text-[#8E1B22]">{qCbeta}</strong>
            </>
          )}
          {q && qCbeta !== q && q2 && q2Cbeta !== q2 ? " ·" : ""}
          {q2 && q2Cbeta !== q2 && (
            <>
              {" "}{tx(uiLang, "Ô 2", "Box 2", "第 2 欄")} “{q2}” → <strong className="han-text text-[#8E1B22]">{q2Cbeta}</strong>
            </>
          )}
        </p>
      )}
    </form>
  );
}

export function TraCuuSummaryClient({
  kieu,
  numFound,
  totalHits,
}: {
  kieu: string;
  numFound: number;
  totalHits?: number;
}) {
  const [uiLang] = useUiLang();
  return (
    <p className="font-bold">
      {kieu === "ten"
        ? tx(uiLang, `${numFound} tên kinh`, `${numFound} matching titles`, `${numFound} 部經名`)
        : tx(uiLang, `${numFound} quyển có kết quả`, `${numFound} fascicles with matches`, `${numFound} 卷符合`)}
      {totalHits
        ? tx(uiLang, ` · ${totalHits} lần xuất hiện`, ` · ${totalHits} occurrences`, ` · 共出現 ${totalHits} 次`)
        : ""}
    </p>
  );
}

export function TraCuuPagerClient({
  trang,
  hasNext,
  prevHref,
  nextHref,
}: {
  trang: number;
  hasNext: boolean;
  prevHref: string;
  nextHref: string;
}) {
  const [uiLang] = useUiLang();
  return (
    <div className="flex gap-3">
      {trang > 1 && (
        <a className="px-3 min-h-[44px] inline-flex items-center rounded border border-[#5F3D23]" href={prevHref}>
          ◂ {tx(uiLang, "Trang trước", "Previous", "上一頁")}
        </a>
      )}
      {hasNext && (
        <a className="px-3 min-h-[44px] inline-flex items-center rounded border border-[#5F3D23]" href={nextHref}>
          {tx(uiLang, "Trang sau", "Next", "下一頁")} ▸
        </a>
      )}
    </div>
  );
}
