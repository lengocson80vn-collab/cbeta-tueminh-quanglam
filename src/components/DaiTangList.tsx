"use client";

import React, { useMemo, useState } from "react";
import { CATEGORIES_22 } from "@/lib/constants";
import { stripDiacritics } from "@/lib/indic";
import type { MucKinh } from "@/lib/daitang";

export function DaiTangList({ muc }: { muc: MucKinh[] }) {
  const [q, setQ] = useState("");
  const [bo, setBo] = useState("all");
  const [so, setSo] = useState(200);

  const loc = useMemo(() => {
    const k = stripDiacritics(q.trim());
    return muc.filter(
      (m) =>
        (bo === "all" || m.bo === bo) &&
        (!k || stripDiacritics(`${m.id} ${m.han} ${m.vn} ${m.tacGia}`).includes(k))
    );
  }, [muc, q, bo]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tên kinh (Hán, Việt), mã số hoặc dịch giả..."
          className="flex-1 min-w-60 px-3 py-2 rounded border border-[#5F3D23]"
        />
        <select value={bo} onChange={(e) => setBo(e.target.value)} className="px-2 py-2 rounded border border-[#5F3D23]">
          <option value="all">Tất cả bộ</option>
          {CATEGORIES_22.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({muc.filter((m) => m.bo === c.id).length})
            </option>
          ))}
          <option value="">Chưa xếp bộ ({muc.filter((m) => !m.bo).length})</option>
        </select>
      </div>
      <p className="text-[#CFB48E]">{loc.length} bộ kinh</p>
      {loc.slice(0, so).map((m) => (
        <a
          key={m.id}
          href={`/dai-tang/${m.id}?quyen=${m.juans[0]}`}
          className="flex flex-wrap items-baseline gap-2 p-3 rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A]"
        >
          <span className="font-mono font-bold text-[#F2BE5C]">{m.id}</span>
          <span className="han-text text-sm">{m.han}</span>
          {m.vn && <strong>{m.vn}</strong>}
          <span className="text-[#CFB48E] ml-auto">
            {m.tacGia} · {m.juans.length} quyển
          </span>
        </a>
      ))}
      {loc.length > so && (
        <button type="button" onClick={() => setSo(so + 500)} className="px-4 py-2 rounded border border-[#5F3D23] cursor-pointer">
          Xem thêm
        </button>
      )}
    </div>
  );
}
