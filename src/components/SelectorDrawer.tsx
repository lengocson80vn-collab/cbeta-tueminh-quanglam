"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { CATEGORIES_22, CANONS_GROUP_A, DYNASTIES } from "@/lib/constants";
import { stripDiacritics } from "@/lib/indic";
import type { SutraWork } from "@/types/tueminh";

export type SelectorMode = "category" | "canon" | "catalog" | "goto" | "author" | "dynasty";

interface SelectorDrawerProps {
  open: boolean;
  initialMode: SelectorMode;
  sutras: SutraWork[];
  onClose: () => void;
  onSelectSutra: (sutraId: string, paraId?: string) => void;
}

export function SelectorDrawer({
  open,
  initialMode,
  sutras,
  onClose,
  onSelectSutra,
}: SelectorDrawerProps) {
  const [mode, setMode] = useState<SelectorMode>(initialMode);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [selectedCanon, setSelectedCanon] = useState<string | null>(null);
  const [selectedDynasty, setSelectedDynasty] = useState<string | null>(null);
  const [catQuery, setCatQuery] = useState("");
  const [volFrom, setVolFrom] = useState("");
  const [volTo, setVolTo] = useState("");
  const [gotoPaste, setGotoPaste] = useState("CBETA, T08, no. 235, p. 749c20");

  if (!open) return null;

  const modes: { id: SelectorMode; label: string }[] = [
    { id: "category", label: "1. Theo Bộ loại (22)" },
    { id: "canon", label: "2. Theo Tạng / Tập" },
    { id: "catalog", label: "3. Kinh mục & Khoảng số" },
    { id: "goto", label: "4. Goto (3 kiểu · Dán mã)" },
    { id: "author", label: "5. Tác / Dịch giả (A–Z)" },
    { id: "dynasty", label: "6. Triều đại & Niên đại" },
  ];

  const renderSutraRows = (items: SutraWork[]) =>
    items.length ? (
      <div className="space-y-1.5">
        {items.map((s) => (
          <div
            key={s.id}
            className="p-2.5 rounded-lg border border-[#CBAE84] bg-[#EDDDBF] flex justify-between items-center gap-2"
          >
            <div>
              <span className="font-mono font-bold text-[#8E1B22]">{s.id}</span>{" "}
              <strong className="text-[#261913]">{s.titleVn}</strong>{" "}
              <span className="han-text text-[#553C2E]">{s.titleHan}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelectSutra(s.id);
                onClose();
              }}
              className="px-3 py-1 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer shrink-0"
            >
              Mở đọc
            </button>
          </div>
        ))}
      </div>
    ) : (
      <div className="p-4 text-[#553C2E]">Chưa có bộ kinh mẫu trong mục này.</div>
    );

  const handleGotoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const m = gotoPaste.trim().match(/([A-Z]+)\d+(?:n|,\s*no\.\s*)(\d+)/i);
    const sid = m ? m[1].toUpperCase() + String(Number(m[2])).padStart(4, "0") : "T0235";
    onSelectSutra(sid);
    onClose();
  };

  // Author grouping
  const authorMap: Record<string, SutraWork[]> = {};
  sutras.forEach((s) => {
    if (!authorMap[s.translator]) authorMap[s.translator] = [];
    authorMap[s.translator].push(s);
    s.translations.forEach((tr) => {
      if (!authorMap[tr.translator]) authorMap[tr.translator] = [];
      if (!authorMap[tr.translator].includes(s)) authorMap[tr.translator].push(s);
    });
  });

  const filteredCatalog = sutras.filter((s) => {
    const v1 = Number(volFrom || 0);
    const v2 = Number(volTo || 999);
    const q = stripDiacritics(catQuery.trim());
    return (
      s.volNum >= v1 &&
      s.volNum <= v2 &&
      (!q || stripDiacritics(`${s.id} ${s.titleVn} ${s.titleHan}`).includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex">
      <div className="w-full max-w-4xl bg-white h-full shadow-2xl flex flex-col border-r-2 border-[#8E1B22]">
        <div className="px-4 py-3 buddhist-banner-bg text-white flex justify-between items-center border-b-2 border-[#8E1B22]">
          <div>
            <h2 className="text-sm font-bold text-[#FFE7A8]">Ngăn kéo Chọn Kinh — 6 Chế độ Chuẩn CBETA</h2>
            <p className="text-[11px] text-white/85">Tự động đồng bộ ngay khi Kho công bố bản dịch Việt mới</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Đóng
          </button>
        </div>

        <div className="flex-1 flex flex-col sm:flex-row min-h-0">
          <div className="sm:w-56 shrink-0 bg-[#EDDDBF] border-b sm:border-b-0 sm:border-r border-[#CBAE84] p-2 flex sm:flex-col gap-1 overflow-x-auto whitespace-nowrap text-xs">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  setSelectedCat(null);
                  setSelectedCanon(null);
                  setSelectedDynasty(null);
                }}
                className={`text-left px-3 py-2 rounded-lg font-semibold transition cursor-pointer ${
                  mode === m.id ? "bg-[#8E1B22] text-white shadow-sm" : "text-[#261913] hover:bg-[#E5CFA9]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-xs space-y-3 min-w-0">
            {mode === "category" &&
              (!selectedCat ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CATEGORIES_22.map((c) => {
                    const count = sutras.filter((s) => s.categoryId === c.id).length;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCat(c.id)}
                        className="text-left p-2.5 rounded-lg border border-[#CBAE84] bg-[#EDDDBF] hover:border-[#8E1B22] flex justify-between items-center cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold text-[#261913]">{c.name}</div>
                          <div className="han-text text-[#553C2E]">{c.han}</div>
                        </div>
                        <span className="font-semibold text-[#8E1B22]">{count ? `${count} bộ` : "Mở sẵn"}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="pb-2 border-b border-[#CBAE84]">
                    <button type="button" onClick={() => setSelectedCat(null)} className="text-[#8E1B22] font-semibold cursor-pointer">
                      ← Tất cả 22 Bộ loại
                    </button>{" "}
                    / <strong>{CATEGORIES_22.find((c) => c.id === selectedCat)?.name}</strong>
                  </div>
                  {renderSutraRows(sutras.filter((s) => s.categoryId === selectedCat))}
                </div>
              ))}

            {mode === "canon" &&
              (!selectedCanon ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CANONS_GROUP_A.filter((c) => c.enabled).map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => setSelectedCanon(c.code)}
                      className="text-left p-3 rounded-lg border border-[#CBAE84] bg-[#EDDDBF] hover:border-[#8E1B22] cursor-pointer"
                    >
                      <div className="font-mono font-bold text-[#8E1B22]">{c.code} · {c.vols}</div>
                      <div className="font-semibold text-[#261913]">{c.name}</div>
                      <div className="han-text text-[#553C2E]">{c.han}</div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="pb-2 border-b border-[#CBAE84]">
                    <button type="button" onClick={() => setSelectedCanon(null)} className="text-[#8E1B22] font-semibold cursor-pointer">
                      ← Tất cả Tạng mở Nhóm A
                    </button>{" "}
                    / <strong>{selectedCanon}</strong>
                  </div>
                  {renderSutraRows(sutras.filter((s) => s.canon === selectedCanon))}
                </div>
              ))}

            {mode === "catalog" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    value={catQuery}
                    onChange={(e) => setCatQuery(e.target.value)}
                    placeholder="Lọc theo tên kinh hoặc mã CBETA..."
                    className="sm:col-span-6 px-2.5 py-1.5 rounded border border-[#CBAE84]"
                  />
                  <input
                    type="number"
                    value={volFrom}
                    onChange={(e) => setVolFrom(e.target.value)}
                    placeholder="Tập từ"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#CBAE84] font-mono"
                  />
                  <input
                    type="number"
                    value={volTo}
                    onChange={(e) => setVolTo(e.target.value)}
                    placeholder="Đến tập"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#CBAE84] font-mono"
                  />
                </div>
                {renderSutraRows(filteredCatalog)}
              </div>
            )}

            {mode === "goto" && (
              <div className="space-y-3">
                <form onSubmit={handleGotoSubmit} className="p-3.5 rounded-lg border border-[#8E1B22]/40 bg-[#E5CFA9] space-y-2">
                  <div className="font-bold text-[#8E1B22]">Kiểu 1: Dán trực tiếp mã dòng hoặc câu trích dẫn CBETA</div>
                  <div className="flex gap-2">
                    <input
                      value={gotoPaste}
                      onChange={(e) => setGotoPaste(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded bg-white border border-[#CBAE84] font-mono"
                    />
                    <button type="submit" className="px-4 py-1.5 rounded bg-[#8E1B22] text-white font-semibold cursor-pointer">
                      Đi tới
                    </button>
                  </div>
                </form>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSutra("T0235", "p-235-6");
                      onClose();
                    }}
                    className="p-3 text-left rounded-lg bg-[#EDDDBF] border border-[#CBAE84] hover:border-[#8E1B22] cursor-pointer"
                  >
                    <div className="font-mono font-bold text-[#8E1B22]">T08, no. 235, p. 749c20</div>
                    <div className="font-semibold">Kinh Kim Cang · Ưng vô sở trụ nhi sanh kỳ tâm</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSutra("T0001", "p-001-2");
                      onClose();
                    }}
                    className="p-3 text-left rounded-lg bg-[#EDDDBF] border border-[#CBAE84] hover:border-[#8E1B22] cursor-pointer"
                  >
                    <div className="font-mono font-bold text-[#8E1B22]">T01, no. 1, p. 0001b03</div>
                    <div className="font-semibold">Kinh Trường A-hàm Q.1 · Đối chiếu DN 14</div>
                  </button>
                </div>
              </div>
            )}

            {mode === "author" && (
              <div className="space-y-2">
                {Object.entries(authorMap).map(([name, list]) => (
                  <div key={name} className="p-3 rounded-lg bg-[#EDDDBF] border border-[#CBAE84] space-y-1.5">
                    <div className="font-bold text-[#8E1B22]">{name}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {list.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            onSelectSutra(s.id);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded bg-white border border-[#CBAE84] hover:border-[#8E1B22] cursor-pointer"
                        >
                          {s.id} · {s.titleVn}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {mode === "dynasty" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {DYNASTIES.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDynasty(d.id)}
                      className={`p-2.5 text-left rounded-lg border cursor-pointer ${
                        selectedDynasty === d.id
                          ? "bg-[#E5CFA9] border-[#8E1B22] font-bold"
                          : "bg-[#EDDDBF] border-[#CBAE84]"
                      }`}
                    >
                      <strong>{d.name}</strong> ({d.start}–{d.end} CN)
                    </button>
                  ))}
                </div>
                {selectedDynasty && renderSutraRows(sutras.filter((s) => s.dynastyId === selectedDynasty))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex-1" onClick={onClose} />
    </div>
  );
}
