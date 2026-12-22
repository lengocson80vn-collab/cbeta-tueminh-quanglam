"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { CATEGORIES_22, CANONS_GROUP_A, CANONS_GROUP_B, DYNASTIES } from "@/lib/constants";
import { stripDiacritics } from "@/lib/indic";
import type { SutraWork } from "@/types/tueminh";
import type { MucKinh } from "@/lib/daitang";

export type SelectorMode = "category" | "canon" | "catalog" | "goto" | "author" | "dynasty";

interface SelectorDrawerProps {
  open: boolean;
  initialMode: SelectorMode;
  sutras: SutraWork[];
  onClose: () => void;
  onSelectSutra: (sutraId: string, paraId?: string) => void;
}

let cachedMuc: MucKinh[] | null = null;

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
  const [gotoError, setGotoError] = useState<string | null>(null);
  const [gotoLoading, setGotoLoading] = useState(false);
  const [muc, setMuc] = useState<MucKinh[]>(cachedMuc || []);
  const [loadingMuc, setLoadingMuc] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!open || cachedMuc) return;
    setLoadingMuc(true);
    fetch("/api/dai-tang?nhomB=1")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.muc)) {
          cachedMuc = d.muc;
          setMuc(d.muc);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingMuc(false));
  }, [open]);

  const sutraMap = useMemo(() => new Map(sutras.map((s) => [s.id, s])), [sutras]);

  const catCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of muc) m.set(item.bo || "", (m.get(item.bo || "") || 0) + 1);
    return m;
  }, [muc]);

  const canonCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of muc) m.set(item.canon, (m.get(item.canon) || 0) + 1);
    return m;
  }, [muc]);

  const authorMap = useMemo(() => {
    const map: Record<string, SutraWork[]> = {};
    sutras.forEach((s) => {
      if (!map[s.translator]) map[s.translator] = [];
      map[s.translator].push(s);
      s.translations.forEach((tr) => {
        if (!map[tr.translator]) map[tr.translator] = [];
        if (!map[tr.translator].includes(s)) map[tr.translator].push(s);
      });
    });
    return map;
  }, [sutras]);

  const filteredCatalog = useMemo(() => {
    const v1 = Number(volFrom || 0);
    const v2 = Number(volTo || 999);
    const q = stripDiacritics(catQuery.trim());
    if (muc.length && !volFrom && !volTo) {
      return muc
        .filter((m) => !q || stripDiacritics(`${m.id} ${m.canon} ${m.vol} ${m.han} ${m.vn} ${m.tacGia}`).includes(q))
        .slice(0, 100);
    }
    return sutras.filter((s) => {
      return (
        s.volNum >= v1 &&
        s.volNum <= v2 &&
        (!q || stripDiacritics(`${s.id} ${s.titleVn} ${s.titleHan}`).includes(q))
      );
    });
  }, [muc, sutras, volFrom, volTo, catQuery]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const modes: { id: SelectorMode; label: string }[] = [
    { id: "category", label: "1. Theo Bộ loại (22)" },
    { id: "canon", label: "2. Theo Tạng / Tập (26)" },
    { id: "catalog", label: "3. Kinh mục & Khoảng số" },
    { id: "goto", label: "4. Goto (Dán mã)" },
    { id: "author", label: "5. Tác / Dịch giả (A–Z)" },
    { id: "dynasty", label: "6. Triều đại & Niên đại" },
  ];

  const renderSutraRows = (items: SutraWork[]) =>
    items.length ? (
      <div className="space-y-1.5">
        {items.map((s) => (
          <div
            key={s.id}
            className="p-2.5 rounded-lg border border-[#5F3D23] bg-[#2A170D] flex justify-between items-center gap-2"
          >
            <div className="min-w-0">
              <span className="font-mono font-bold text-[#F2BE5C]">{s.id}</span>{" "}
              <strong className="text-[#F3E6CC]">{s.titleVn}</strong>{" "}
              <span className="han-text text-[#CFB48E]">{s.titleHan}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelectSutra(s.id);
                onClose();
              }}
              className="px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer shrink-0"
            >
              Mở đọc
            </button>
          </div>
        ))}
      </div>
    ) : (
      <div className="p-4 text-[#CFB48E]">Chưa có bộ kinh mẫu trong mục này.</div>
    );

  const renderMucRows = (items: MucKinh[], fullHref?: string) =>
    items.length ? (
      <div className="space-y-1.5">
        {items.slice(0, 120).map((m) => {
          const inDb = sutraMap.get(m.id);
          return (
            <div
              key={m.id}
              className="p-2.5 rounded-lg border border-[#5F3D23] bg-[#2A170D] flex justify-between items-center gap-2"
            >
              <div className="min-w-0">
                <span className="font-mono font-bold text-[#F2BE5C]">{m.id}</span>{" "}
                <span className="text-[11px] font-mono text-[#CFB48E]">[{m.vol}]</span>{" "}
                {inDb ? (
                  <strong className="text-[#F3E6CC]">{inDb.titleVn} · </strong>
                ) : m.vn ? (
                  <strong className="text-[#F3E6CC]">{m.vn} · </strong>
                ) : null}
                <span className="han-text text-[#F3E6CC]">{m.han}</span>
                {m.tacGia && <span className="text-[#CFB48E]"> · {m.tacGia}</span>}
              </div>
              {inDb ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelectSutra(m.id);
                    onClose();
                  }}
                  className="px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer shrink-0"
                >
                  Đọc đối chiếu
                </button>
              ) : (
                <a
                  href={`/dai-tang/${m.id}?quyen=${m.juans[0] || 1}`}
                  className="px-3 min-h-[44px] sm:min-h-[34px] inline-flex items-center rounded bg-[#4A1A0C] border border-[#E0A94A]/50 hover:bg-[#8E1B22] text-[#FFE7A8] font-semibold shrink-0"
                >
                  Mở kinh Hán
                </a>
              )}
            </div>
          );
        })}
        {items.length > 120 && (
          <a
            href={fullHref || "/dai-tang"}
            className="flex items-center justify-center min-h-[44px] rounded border border-[#E0A94A]/50 bg-[#432817] text-[#FFE7A8] font-bold"
          >
            Xem toàn bộ {items.length.toLocaleString("vi-VN")} bộ tại Kho Đại Tạng →
          </a>
        )}
      </div>
    ) : loadingMuc ? (
      <div className="p-4 text-[#CFB48E]">Đang tải thư mục 4.921 bộ kinh CBETA...</div>
    ) : (
      <div className="p-4 text-[#CFB48E]">Chưa có bộ kinh nào trong mục này.</div>
    );

  const handleGotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = gotoPaste.trim();
    if (!raw) {
      setGotoError("Vui lòng nhập mã kinh hoặc câu trích dẫn CBETA.");
      return;
    }
    setGotoError(null);
    setGotoLoading(true);
    try {
      const res = await fetch(`/api/cbeta-goto?q=${encodeURIComponent(raw)}`);
      const data = await res.json();
      if (!res.ok || data.error || !data.work) {
        setGotoError(data.error || "Mã không hợp lệ. Ví dụ đúng: CBETA, T02, no. 99, p. 66c25 hoặc T08n0235_p0749c20.");
        return;
      }
      const localSutra = sutraMap.get(data.work);
      if (localSutra && data.lb) {
        const matchedPara = localSutra.paragraphs.find((p) => p.anchor === data.lb);
        if (matchedPara) {
          onSelectSutra(data.work, matchedPara.id);
          onClose();
          return;
        }
      }
      window.location.href = data.href || `/dai-tang/${data.work}?quyen=${data.juan || 1}${data.lb ? `#${data.lb}` : ""}`;
    } catch {
      setGotoError("Không thể kiểm tra mã CBETA lúc này. Vui lòng thử lại.");
    } finally {
      setGotoLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex overflow-hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Chọn kinh theo 6 cách chuẩn CBETA"
    >
      <div
        className="w-full max-w-4xl bg-white h-full shadow-2xl flex flex-col border-r-2 border-[#E0A94A] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3.5 sm:px-4 py-3 buddhist-banner-bg text-white flex justify-between items-start sm:items-center gap-3 border-b-2 border-[#E0A94A] shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#FFE7A8] leading-snug">Chọn kinh theo 6 cách chuẩn CBETA (26 Tạng · 4.921 bộ)</h2>
            <p className="text-[11px] text-white/85 mt-0.5">Nhóm A: 22 Tạng (4.806 bộ) · Nhóm B: 4 Tạng (115 bộ)</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 min-h-[44px] min-w-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" /> Đóng
          </button>
        </div>

        <div className="flex-1 overflow-y-auto sm:overflow-hidden sm:flex sm:flex-row min-h-0">
          <div className="sm:w-56 shrink-0 bg-[#2A170D] border-b sm:border-b-0 sm:border-r border-[#5F3D23] p-2 grid grid-cols-2 sm:flex sm:flex-col gap-1.5 text-xs">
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
                className={`text-left px-2.5 py-2 min-h-[44px] rounded-lg font-semibold transition cursor-pointer leading-snug ${
                  mode === m.id ? "bg-[#8E1B22] text-white shadow-sm" : "text-[#F3E6CC] hover:bg-[#432817]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="sm:flex-1 sm:overflow-y-auto p-3.5 sm:p-4 text-xs space-y-3 min-w-0">
            {mode === "category" &&
              (!selectedCat ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CATEGORIES_22.map((c) => {
                    const count = catCounts.get(c.id) || sutras.filter((s) => s.categoryId === c.id).length;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCat(c.id)}
                        className="text-left p-2.5 rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] flex justify-between items-center cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold text-[#F3E6CC]">{c.name}</div>
                          <div className="han-text text-[#CFB48E]">{c.han}</div>
                        </div>
                        <span className="font-semibold text-[#F2BE5C]">{count ? `${count} bộ` : "Mở sẵn"}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="pb-2 border-b border-[#5F3D23] flex justify-between items-center">
                    <div>
                      <button type="button" onClick={() => setSelectedCat(null)} className="text-[#F2BE5C] font-semibold cursor-pointer">
                        ← Tất cả 22 Bộ loại
                      </button>{" "}
                      / <strong>{CATEGORIES_22.find((c) => c.id === selectedCat)?.name}</strong>
                    </div>
                    <a href={`/dai-tang?bo=${selectedCat}`} className="text-[#F2BE5C] font-bold hover:underline">
                      Mở toàn bộ →
                    </a>
                  </div>
                  {muc.length
                    ? renderMucRows(muc.filter((m) => m.bo === selectedCat), `/dai-tang?bo=${selectedCat}`)
                    : renderSutraRows(sutras.filter((s) => s.categoryId === selectedCat))}
                </div>
              ))}

            {mode === "canon" &&
              (!selectedCanon ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CANONS_GROUP_A.filter((c) => c.group === "A").map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => setSelectedCanon(c.code)}
                        className="text-left p-3 rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] cursor-pointer"
                      >
                        <div className="flex justify-between font-mono font-bold text-[#F2BE5C]">
                          <span>{c.code} · {c.vols}</span>
                          <span>{canonCounts.get(c.code) || c.works}</span>
                        </div>
                        <div className="font-semibold text-[#F3E6CC]">{c.name}</div>
                        <div className="han-text text-[#CFB48E]">{c.han}</div>
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wide text-[#F2BE5C]">
                      4 Tạng Nhóm B · Đọc &amp; tra cứu trực tiếp trên trang
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {CANONS_GROUP_B.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => setSelectedCanon(c.code)}
                          className="text-left p-3 rounded-lg border border-[#8E5B2D] bg-[#3A1E10] hover:border-[#F5C663] cursor-pointer"
                        >
                          <div className="flex justify-between font-mono font-bold text-[#F2BE5C]">
                            <span>{c.code} · {c.vols}</span>
                            <span>{canonCounts.get(c.code) || c.works}</span>
                          </div>
                          <div className="font-semibold text-[#F3E6CC]">{c.name}</div>
                          <div className="han-text text-[#CFB48E]">{c.han}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="pb-2 border-b border-[#5F3D23] flex justify-between items-center">
                    <div>
                      <button type="button" onClick={() => setSelectedCanon(null)} className="text-[#F2BE5C] font-semibold cursor-pointer">
                        ← Tất cả 26 Tạng CBETA
                      </button>{" "}
                      / <strong>{selectedCanon}</strong>
                    </div>
                    <a href={`/dai-tang?tang=${selectedCanon}`} className="text-[#F2BE5C] font-bold hover:underline">
                      Mở toàn bộ tạng {selectedCanon} →
                    </a>
                  </div>
                  {muc.length
                    ? renderMucRows(muc.filter((m) => m.canon === selectedCanon), `/dai-tang?tang=${selectedCanon}`)
                    : renderSutraRows(sutras.filter((s) => s.canon === selectedCanon))}
                </div>
              ))}

            {mode === "catalog" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    value={catQuery}
                    onChange={(e) => setCatQuery(e.target.value)}
                    placeholder="Lọc theo tên kinh hoặc mã CBETA (VD: X0001, N0001, ZWa001)..."
                    className="sm:col-span-6 px-2.5 py-1.5 rounded border border-[#5F3D23]"
                  />
                  <input
                    type="number"
                    value={volFrom}
                    onChange={(e) => setVolFrom(e.target.value)}
                    placeholder="Tập từ (kho Việt)"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#5F3D23] font-mono"
                  />
                  <input
                    type="number"
                    value={volTo}
                    onChange={(e) => setVolTo(e.target.value)}
                    placeholder="Đến tập (kho Việt)"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#5F3D23] font-mono"
                  />
                </div>
                {muc.length && !volFrom && !volTo
                  ? renderMucRows(filteredCatalog as MucKinh[], `/dai-tang?q=${encodeURIComponent(catQuery)}`)
                  : renderSutraRows(filteredCatalog as SutraWork[])}
              </div>
            )}

            {mode === "goto" && (
              <div className="space-y-3">
                <form onSubmit={handleGotoSubmit} className="p-3.5 rounded-lg border border-[#E0A94A]/40 bg-[#432817] space-y-2">
                  <div className="font-bold text-[#F2BE5C]">Dán mã trích dẫn, mã dòng hoặc mã kinh CBETA (hỗ trợ cả 26 tạng)</div>
                  <div className="text-[11px] text-[#CFB48E]">
                    Ví dụ: <code>CBETA, T02, no. 99, p. 66c25</code> · <code>T08n0235_p0749c20</code> · <code>T0099 q10</code>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={gotoPaste}
                      onChange={(e) => {
                        setGotoPaste(e.target.value);
                        if (gotoError) setGotoError(null);
                      }}
                      placeholder="CBETA, T02, no. 99, p. 66c25"
                      className="flex-1 min-w-[200px] px-2.5 py-2 rounded bg-white border border-[#5F3D23] font-mono text-[#23150B]"
                    />
                    <button
                      type="submit"
                      disabled={gotoLoading}
                      className="px-4 py-2 rounded bg-[#8E1B22] hover:bg-[#70141A] disabled:opacity-60 text-white font-semibold cursor-pointer"
                    >
                      {gotoLoading ? "Đang tìm..." : "Đi tới"}
                    </button>
                  </div>
                  {gotoError && (
                    <div role="alert" className="p-2.5 rounded-lg bg-[#FDF2F2] border border-[#DC2626] text-[#991B1B] font-semibold">
                      {gotoError}
                    </div>
                  )}
                </form>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSutra("T0235", "p-235-6");
                      onClose();
                    }}
                    className="p-3 text-left rounded-lg bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer"
                  >
                    <div className="font-mono font-bold text-[#F2BE5C]">T08, no. 235, p. 749c20</div>
                    <div className="font-semibold">Kinh Kim Cang · Ưng vô sở trụ nhi sanh kỳ tâm</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSutra("T0001", "p-001-2");
                      onClose();
                    }}
                    className="p-3 text-left rounded-lg bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer"
                  >
                    <div className="font-mono font-bold text-[#F2BE5C]">T01, no. 1, p. 1b12</div>
                    <div className="font-semibold">Kinh Trường A-hàm Q.1 · Đối chiếu DN 14</div>
                  </button>
                </div>
              </div>
            )}

            {mode === "author" && (
              <div className="space-y-2">
                {Object.entries(authorMap).map(([name, list]) => (
                  <div key={name} className="p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1.5">
                    <div className="font-bold text-[#F2BE5C]">{name}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {list.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            onSelectSutra(s.id);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded bg-white border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer"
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
                          ? "bg-[#432817] border-[#E0A94A] font-bold"
                          : "bg-[#2A170D] border-[#5F3D23]"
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
