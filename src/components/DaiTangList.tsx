"use client";

import React, { useMemo, useState } from "react";
import { ALL_CANONS, CANONS_GROUP_A, CANONS_GROUP_B, CATEGORIES_22 } from "@/lib/constants";
import { formatBylineLabel } from "@/lib/cbeta-labels";
import { filterAndRankMuc } from "@/lib/cbeta-vn-names";
import { tx, useUiLang } from "@/lib/ui-i18n";
import type { MucKinh } from "@/lib/daitang";

interface DaiTangListProps {
  muc: MucKinh[];
  initialCanon?: string;
  initialBo?: string;
  initialQuery?: string;
}

export function DaiTangList({
  muc,
  initialCanon = "all",
  initialBo = "all",
  initialQuery = "",
}: DaiTangListProps) {
  const [uiLang] = useUiLang();
  const [q, setQ] = useState(initialQuery);
  const [canon, setCanon] = useState(initialCanon);
  const [bo, setBo] = useState(initialBo);
  const [so, setSo] = useState(200);

  const canonCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of muc) m.set(item.canon, (m.get(item.canon) || 0) + 1);
    return m;
  }, [muc]);

  const boCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of muc) {
      if (canon === "all" || item.canon === canon) {
        m.set(item.bo || "", (m.get(item.bo || "") || 0) + 1);
      }
    }
    return m;
  }, [muc, canon]);

  const loc = useMemo(() => {
    const pre = muc.filter(
      (m) => (canon === "all" || m.canon === canon) && (bo === "all" || m.bo === bo)
    );
    return filterAndRankMuc(pre, q);
  }, [muc, q, canon, bo]);

  const activeGroupA = CANONS_GROUP_A.filter((c) => c.group === "A" && (canonCounts.get(c.code) || 0) > 0);
  const activeGroupB = CANONS_GROUP_B.filter((c) => (canonCounts.get(c.code) || 0) > 0);
  const groupBCount = useMemo(() => muc.filter((m) => CANONS_GROUP_B.some((b) => b.code === m.canon)).length, [muc]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5 pb-1">
        <button
          type="button"
          onClick={() => {
            setCanon("all");
            setSo(200);
          }}
          className={`px-3 min-h-[44px] sm:min-h-[36px] rounded border text-xs font-bold cursor-pointer ${
            canon === "all"
              ? "bg-[#8E1B22] border-[#F5C663] text-[#FFE7A8]"
              : "bg-[#2A170D] border-[#5F3D23] text-[#F3E6CC] hover:border-[#E0A94A]"
          }`}
        >
          {tx(uiLang, "Tất cả", "All", "全部")} ({muc.length})
        </button>
        {activeGroupA.map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => {
              setCanon(c.code);
              setSo(200);
            }}
            title={`${c.name} (${c.han})`}
            className={`px-2.5 min-h-[44px] sm:min-h-[36px] rounded border text-xs font-bold cursor-pointer ${
              canon === c.code
                ? "bg-[#8E1B22] border-[#F5C663] text-[#FFE7A8]"
                : "bg-[#2A170D] border-[#5F3D23] text-[#F3E6CC] hover:border-[#E0A94A]"
            }`}
          >
            <span className="font-mono">{c.code}</span> ({canonCounts.get(c.code)})
          </button>
        ))}
        {activeGroupB.map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => {
              setCanon(c.code);
              setSo(200);
            }}
            title={`${c.name} (${c.han})`}
            className={`px-2.5 min-h-[44px] sm:min-h-[36px] rounded border text-xs font-bold cursor-pointer ${
              canon === c.code
                ? "bg-[#8E1B22] border-[#F5C663] text-[#FFE7A8]"
                : "bg-[#3A1E10] border-[#8E5B2D] text-[#FFE7A8] hover:border-[#F5C663]"
            }`}
          >
            <span className="font-mono">{c.code}</span> ({canonCounts.get(c.code)})
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tx(
            uiLang,
            "Tên kinh, dịch giả, mã (T0235)...",
            "Sutra title, translator, ID (T0235)...",
            "經名、譯者、編號（如 T0235）..."
          )}
          className="flex-1 min-w-0 px-3 min-h-[44px] rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC] text-sm sm:text-xs"
        />
        <select
          value={canon}
          onChange={(e) => {
            setCanon(e.target.value);
            setSo(200);
          }}
          className="w-full sm:w-auto max-w-full px-2.5 min-h-[44px] rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
        >
          <option value="all">
            {tx(uiLang, `Tất cả ${ALL_CANONS.length} Tạng (${muc.length})`, `All ${ALL_CANONS.length} Canons (${muc.length})`, `全部 ${ALL_CANONS.length} 藏（${muc.length}）`)}
          </option>
          <optgroup label={tx(uiLang, "Nhóm A · 22 Tạng mở (CC BY-NC-SA 4.0)", "Group A · 22 Open Canons (CC BY-NC-SA 4.0)", "A 組 · 22 開放藏（CC BY-NC-SA 4.0）")}>
            {activeGroupA.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} · {uiLang === "zh" ? c.han : c.name} ({canonCounts.get(c.code)})
              </option>
            ))}
          </optgroup>
          {activeGroupB.length > 0 && (
            <optgroup label={tx(uiLang, "Nhóm B · 4 Tạng (115 bộ)", "Group B · 4 Canons (115 works)", "B 組 · 4 藏（115 部）")}>
              {activeGroupB.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {uiLang === "zh" ? c.han : c.name} ({canonCounts.get(c.code)})
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <select
          value={bo}
          onChange={(e) => {
            setBo(e.target.value);
            setSo(200);
          }}
          className="w-full sm:w-auto max-w-full px-2.5 min-h-[44px] rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
        >
          <option value="all">{tx(uiLang, "Tất cả bộ", "All categories", "全部部類")}</option>
          {CATEGORIES_22.map((c) => (
            <option key={c.id} value={c.id}>
              {uiLang === "zh" ? c.han : c.name} ({boCounts.get(c.id) || 0})
            </option>
          ))}
          {(boCounts.get("") || 0) > 0 && (
            <option value="">
              {tx(uiLang, "Chưa xếp bộ", "Uncategorized", "未分類")} ({boCounts.get("")})
            </option>
          )}
        </select>
      </div>

      <p className="text-[#CFB48E]">
        {tx(uiLang, "Đang hiển thị", "Showing", "顯示")}{" "}
        <strong className="text-[#F2BE5C]">{loc.length.toLocaleString("vi-VN")}</strong>{" "}
        {tx(uiLang, "bộ · Nhóm A:", "works · Group A:", "部 · A 組：")}{" "}
        <strong className="text-[#F2BE5C]">{(muc.length - groupBCount).toLocaleString("vi-VN")}</strong>{" "}
        {tx(uiLang, "bộ (22 tạng mở)", "works (22 canons)", "部（22 藏）")}
        {groupBCount > 0 && (
          <>
            {" "}· {tx(uiLang, "Nhóm B:", "Group B:", "B 組：")}{" "}
            <strong className="text-[#F2BE5C]">{groupBCount.toLocaleString("vi-VN")}</strong>{" "}
            {tx(uiLang, "bộ (4 tạng cận-hiện đại).", "works (4 modern canons).", "部（4 藏）。")}
          </>
        )}
      </p>

      {loc.length === 0 ? (
        <div className="p-6 rounded-xl border border-[#5F3D23] bg-white text-center space-y-1.5">
          <p className="font-bold text-[#8E1B22]">
            {tx(
              uiLang,
              `Không tìm thấy bộ kinh nào khớp với “${q.trim() || "bộ lọc hiện tại"}”.`,
              `No scriptures matching “${q.trim() || "current filters"}”.`,
              `找不到符合「${q.trim() || "目前篩選"}」的佛典。`
            )}
          </p>
          <p className="text-[#5C4028]">
            {tx(
              uiLang,
              "Gợi ý: thử nhập tên kinh tiếng Việt (VD: Kinh Kim Cang, A Di Đà, Tâm Kinh, Pháp Hoa), tên dịch giả (Cưu-ma-la-thập, Huyền Trang), chữ Hán hoặc mã kinh (T0235, X0001).",
              "Tip: Try a Vietnamese title (Kinh Kim Cang, Tam Kinh), translator name, Chinese characters (金剛經), or work ID (T0235, X0001).",
              "提示：可輸入經名（如金剛經、心經）、譯者（鳩摩羅什、玄奘）或經典編號（T0235、X0001）。"
            )}
          </p>
        </div>
      ) : (
        loc.slice(0, so).map((m) => (
          <a
            key={m.id}
            href={`/dai-tang/${m.id}?quyen=${m.juans[0] || 1}`}
            className="flex flex-wrap items-baseline gap-2 p-3 rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A]"
          >
            <span className="font-mono font-bold text-[#F2BE5C]">{m.id}</span>
            <span className="px-1.5 py-0.5 rounded bg-[#4A1A0C] text-[#FFE7A8] font-mono text-[10px]">{m.vol}</span>
            {m.chiMucLuc && (
              <span className="px-1.5 py-0.5 rounded bg-[#5F3D23] text-[#FFE7A8] text-[10px] font-bold">
                CBETA Online ↗
              </span>
            )}
            <span className="han-text text-sm">{m.han}</span>
            {m.vn && <strong>{m.vn}</strong>}
            <span className="text-[#CFB48E] ml-auto">
              {m.tacGia ? `${formatBylineLabel(m.tacGia)} · ` : ""}
              {m.juans.length} {tx(uiLang, "quyển", "fasc.", "卷")}
            </span>
          </a>
        ))
      )}

      {loc.length > so && (
        <button
          type="button"
          onClick={() => setSo(so + 500)}
          className="px-4 min-h-[44px] rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] cursor-pointer font-bold"
        >
          {tx(uiLang, `Xem thêm (${loc.length - so} bộ còn lại)`, `Load more (${loc.length - so} remaining)`, `顯示更多（尚餘 ${loc.length - so} 部）`)}
        </button>
      )}
    </div>
  );
}
