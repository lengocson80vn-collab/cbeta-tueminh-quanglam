"use client";

import React, { useMemo, useState } from "react";
import { ALL_CANONS, CANONS_GROUP_A, CANONS_GROUP_B, CATEGORIES_22 } from "@/lib/constants";
import { normalizeSearchText } from "@/lib/indic";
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
    const k = normalizeSearchText(q.trim());
    return muc.filter(
      (m) =>
        (canon === "all" || m.canon === canon) &&
        (bo === "all" || m.bo === bo) &&
        (!k || normalizeSearchText(`${m.id} ${m.canon} ${m.vol} ${m.han} ${m.vn} ${m.tacGia}`).includes(k))
    );
  }, [muc, q, canon, bo]);

  const activeGroupA = CANONS_GROUP_A.filter((c) => c.group === "A" && (canonCounts.get(c.code) || 0) > 0);
  const activeGroupB = CANONS_GROUP_B.filter((c) => (canonCounts.get(c.code) || 0) > 0);
  const r2Count = useMemo(() => muc.filter((m) => m.trongKho).length, [muc]);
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
          className={`px-2.5 py-1 rounded border text-xs font-bold cursor-pointer ${
            canon === "all"
              ? "bg-[#8E1B22] border-[#F5C663] text-[#FFE7A8]"
              : "bg-[#2A170D] border-[#5F3D23] text-[#F3E6CC] hover:border-[#E0A94A]"
          }`}
        >
          Tất cả ({muc.length})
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
            className={`px-2.5 py-1 rounded border text-xs font-bold cursor-pointer ${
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
            title={`${c.name} (${c.han}) · Đọc trực tiếp trên trang`}
            className={`px-2.5 py-1 rounded border text-xs font-bold cursor-pointer ${
              canon === c.code
                ? "bg-[#8E1B22] border-[#F5C663] text-[#FFE7A8]"
                : "bg-[#3A1E10] border-[#8E5B2D] text-[#FFE7A8] hover:border-[#F5C663]"
            }`}
          >
            <span className="font-mono">{c.code}</span> ({canonCounts.get(c.code)})
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tên kinh (Hán, Việt), mã số (T0235, X0001, Y0001, LC0001, TX0001, YP0001...) hoặc tác giả..."
          className="flex-1 min-w-60 px-3 py-2 rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
        />
        <select
          value={canon}
          onChange={(e) => {
            setCanon(e.target.value);
            setSo(200);
          }}
          className="px-2 py-2 rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
        >
          <option value="all">Tất cả {ALL_CANONS.length} Tạng ({muc.length})</option>
          <optgroup label="Nhóm A · 22 Tạng mở (CC BY-NC-SA 4.0)">
            {activeGroupA.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} · {c.name} ({canonCounts.get(c.code)})
              </option>
            ))}
          </optgroup>
          {activeGroupB.length > 0 && (
            <optgroup label="Nhóm B · 4 Tạng cận-hiện đại (Mục lục · CBETA Online)">
              {activeGroupB.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name} ({canonCounts.get(c.code)}) ↗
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
          className="px-2 py-2 rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC]"
        >
          <option value="all">Tất cả bộ</option>
          {CATEGORIES_22.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({boCounts.get(c.id) || 0})
            </option>
          ))}
          {(boCounts.get("") || 0) > 0 && <option value="">Chưa xếp bộ ({boCounts.get("")})</option>}
        </select>
      </div>

      <p className="text-[#CFB48E]">
        Đang hiển thị <strong className="text-[#F2BE5C]">{loc.length}</strong> bộ · Nhóm A:{" "}
        <strong className="text-[#F2BE5C]">{muc.length - groupBCount}</strong> bộ (kho R2: {r2Count} bộ, còn lại đọc từ CBETA XML-P5)
        {groupBCount > 0 && (
          <>
            {" "}· Nhóm B: <strong className="text-[#F2BE5C]">{groupBCount}</strong> bộ (mục lục &amp; liên kết đọc trực tiếp trên CBETA Online).
          </>
        )}
      </p>

      {loc.length === 0 ? (
        <div className="p-6 rounded-xl border border-[#5F3D23] bg-white text-center space-y-1.5">
          <p className="font-bold text-[#8E1B22]">
            Không tìm thấy bộ kinh nào khớp với “{q.trim() || "bộ lọc hiện tại"}”.
          </p>
          <p className="text-[#5C4028]">
            Gợi ý: thử nhập tên kinh tiếng Việt (VD: Kinh Kim Cang, A Di Đà, Tâm Kinh, Pháp Hoa), tên dịch giả (Cưu-ma-la-thập, Huyền Trang), chữ Hán hoặc mã kinh (T0235, X0001).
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
              {m.tacGia ? `${m.tacGia} · ` : ""}
              {m.juans.length} quyển
            </span>
          </a>
        ))
      )}

      {loc.length > so && (
        <button
          type="button"
          onClick={() => setSo(so + 500)}
          className="px-4 py-2 rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] cursor-pointer"
        >
          Xem thêm ({loc.length - so} bộ còn lại)
        </button>
      )}
    </div>
  );
}
