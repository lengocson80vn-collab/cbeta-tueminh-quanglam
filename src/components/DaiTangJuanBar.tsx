"use client";

import React from "react";
import { tx, useUiLang } from "@/lib/ui-i18n";

interface DaiTangJuanBarProps {
  sutraId: string;
  juans: number[];
  currentJuan: number;
  initialQuery?: string;
}

/** T6: Thanh chọn Quyển và nút Mở trên trang /dai-tang/[id] hỗ trợ đầy đủ 3 ngôn ngữ Việt / English / 繁體中文. */
export function DaiTangJuanBar({ sutraId, juans, currentJuan, initialQuery = "" }: DaiTangJuanBarProps) {
  const [uiLang] = useUiLang();
  const i = juans.indexOf(currentJuan);
  const qSuffix = initialQuery ? `&q=${encodeURIComponent(initialQuery)}` : "";
  const link = (n: number) => `/dai-tang/${sutraId}?quyen=${n}${qSuffix}`;

  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 no-print">
      {i > 0 && (
        <a
          className="px-3 min-h-[44px] sm:min-h-[36px] inline-flex items-center rounded border border-[#5F3D23]"
          href={link(juans[i - 1])}
        >
          {tx(uiLang, "◂ Quyển trước", "◂ Prev Fascicle", "◂ 上一卷")}
        </a>
      )}
      <form action={`/dai-tang/${sutraId}`} className="flex gap-1.5 items-center">
        <select
          name="quyen"
          defaultValue={currentJuan}
          aria-label={tx(uiLang, "Chọn quyển", "Select fascicle", "選擇卷數")}
          className="px-2.5 min-h-[44px] sm:min-h-[36px] rounded border border-[#5F3D23]"
        >
          {juans.map((n) => (
            <option key={n} value={n}>
              {tx(uiLang, `Quyển ${n}`, `Fascicle ${n}`, `第 ${n} 卷`)}
            </option>
          ))}
        </select>
        {initialQuery && <input type="hidden" name="q" value={initialQuery} />}
        <button className="px-3.5 min-h-[44px] sm:min-h-[36px] rounded bg-[#8E1B22] text-white font-bold cursor-pointer">
          {tx(uiLang, "Mở", "Open", "開啟")}
        </button>
      </form>
      {i >= 0 && i < juans.length - 1 && (
        <a
          className="px-3 min-h-[44px] sm:min-h-[36px] inline-flex items-center rounded border border-[#5F3D23]"
          href={link(juans[i + 1])}
        >
          {tx(uiLang, "Quyển sau ▸", "Next Fascicle ▸", "下一卷 ▸")}
        </a>
      )}
    </div>
  );
}
