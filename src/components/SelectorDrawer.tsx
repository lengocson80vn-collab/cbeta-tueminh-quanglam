"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { CATEGORIES_22, CANONS_GROUP_A, CANONS_GROUP_B, ALL_CANONS } from "@/lib/constants";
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

interface DynastyDef {
  id: string;
  name: string;
  period: string;
  tokens: string[];
}

const CBETA_DYNASTIES: DynastyDef[] = [
  { id: "donghan", name: "Đông Hán (Hậu Hán)", period: "25–220 CN", tokens: ["後漢", "東漢"] },
  { id: "tamquoc", name: "Tam Quốc (Ngụy · Ngô)", period: "220–280 CN", tokens: ["曹魏", "吳", "魏"] },
  { id: "taytan", name: "Tây Tấn", period: "265–316 CN", tokens: ["西晉"] },
  { id: "dongtan", name: "Đông Tấn", period: "317–420 CN", tokens: ["東晉"] },
  { id: "hautan", name: "Hậu Tần (Diêu Tần)", period: "384–417 CN", tokens: ["姚秦", "後秦", "秦"] },
  { id: "bacluong", name: "Bắc Lương", period: "397–439 CN", tokens: ["北涼"] },
  { id: "luutong", name: "Lưu Tống", period: "420–479 CN", tokens: ["劉宋", "宋"] },
  { id: "luong", name: "Nhà Lương", period: "502–557 CN", tokens: ["梁"] },
  { id: "tran", name: "Nhà Trần", period: "557–589 CN", tokens: ["陳"] },
  { id: "bacnguy", name: "Bắc Ngụy (Nguyên Ngụy)", period: "386–534 CN", tokens: ["元魏", "後魏", "北魏", "東魏", "西魏", "北齊", "北周"] },
  { id: "tuy", name: "Nhà Tùy", period: "581–618 CN", tokens: ["隋"] },
  { id: "duong", name: "Nhà Đường", period: "618–907 CN", tokens: ["唐", "後唐"] },
  { id: "tong", name: "Nhà Tống", period: "960–1279 CN", tokens: ["宋", "南宋", "北宋"] },
  { id: "nguyen", name: "Nhà Nguyên", period: "1271–1368 CN", tokens: ["元"] },
  { id: "minh", name: "Nhà Minh", period: "1368–1644 CN", tokens: ["明"] },
  { id: "thanh", name: "Nhà Thanh", period: "1644–1912 CN", tokens: ["清"] },
  { id: "danquoc", name: "Dân Quốc · Cận hiện đại", period: "1912–nay", tokens: ["民國"] },
  { id: "nhatban", name: "Nhật Bản", period: "Phật giáo Nhật", tokens: ["日本"] },
  { id: "trieutien", name: "Tân La · Cao Ly", period: "Phật giáo Triều Tiên", tokens: ["新羅", "高麗"] },
  { id: "thatdich", name: "Thất dịch (Khuyết danh)", period: "Không rõ dịch giả", tokens: ["失譯"] },
];

const DYNASTY_PREFIX_SET = new Set(CBETA_DYNASTIES.flatMap((d) => d.tokens));

function normalizeAuthorName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (/^(Thầy\s+)?Thích Quảng Lâm$/i.test(cleaned)) return "Thích Quảng Lâm";
  return cleaned;
}

function extractMucDynastyToken(tacGia: string): string {
  const first = (tacGia || "").trim().split(/[\s\u3000]+/)[0] || "";
  return first;
}

function extractMucAuthors(tacGia: string): string[] {
  const raw = (tacGia || "").trim();
  if (!raw) return [];
  const parts = raw.split(/\u3000+/).map((p) => p.trim()).filter(Boolean);
  const out: string[] = [];
  for (const part of parts) {
    const tokens = part.split(/\s+/).filter(Boolean);
    let body = part;
    if (tokens.length >= 2 && DYNASTY_PREFIX_SET.has(tokens[0])) {
      body = tokens.slice(1).join(" ");
    } else if (tokens.length === 1 && DYNASTY_PREFIX_SET.has(tokens[0])) {
      continue;
    }
    const stripped = body
      .replace(/(等)?(正譯漢|譯英|譯漢|重譯|奉詔譯|三藏譯|譯|撰|述|著|編修|編註|編|纂集|纂|集|輯|疏|注|註|釋|鈔|抄|造|說|錄|整理|校訂|校|點校|科判|評唱|頌古|箋|解)$/, "")
      .trim();
    if (stripped && stripped.length >= 2 && stripped !== "失譯") {
      out.push(stripped);
    }
  }
  return out;
}

function parseVolNumber(vol: string): number {
  const m = (vol || "").match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

function matchDynasty(m: MucKinh, dyn: DynastyDef): boolean {
  const first = extractMucDynastyToken(m.tacGia);
  if (!first) return false;
  // Phân biệt Lưu Tống (劉宋) và Nhà Tống (宋)
  if (dyn.id === "luutong") return first === "劉宋";
  if (dyn.id === "tong") return first === "宋" || first === "南宋" || first === "北宋";
  return dyn.tokens.includes(first);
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
  const [selectedAuthor, setSelectedAuthor] = useState<string | null>(null);
  const [authorQuery, setAuthorQuery] = useState("");
  const [authorLimit, setAuthorLimit] = useState(60);
  const [catQuery, setCatQuery] = useState("");
  const [volFrom, setVolFrom] = useState("");
  const [volTo, setVolTo] = useState("");
  const [rowLimit, setRowLimit] = useState(120);
  const [gotoPaste, setGotoPaste] = useState("CBETA, T08, no. 235, p. 749c20");
  const [gotoCanon, setGotoCanon] = useState("T");
  const [gotoNo, setGotoNo] = useState("235");
  const [gotoJuan, setGotoJuan] = useState("1");
  const [gotoError, setGotoError] = useState<string | null>(null);
  const [gotoLoading, setGotoLoading] = useState(false);
  const [muc, setMuc] = useState<MucKinh[]>(cachedMuc || []);
  const [loadingMuc, setLoadingMuc] = useState(!cachedMuc);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!open || cachedMuc) {
      if (cachedMuc) setLoadingMuc(false);
      return;
    }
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

  // Tổng hợp tác giả & dịch giả từ cả kinh đối chiếu Việt lẫn mục lục 4.921 bộ CBETA (B5)
  const authorIndex = useMemo(() => {
    const map = new Map<string, { sutras: SutraWork[]; works: MucKinh[] }>();
    const addSutra = (rawName: string, s: SutraWork) => {
      const name = normalizeAuthorName(rawName);
      if (!name) return;
      const entry = map.get(name) || { sutras: [], works: [] };
      if (!entry.sutras.some((x) => x.id === s.id)) entry.sutras.push(s);
      map.set(name, entry);
    };
    for (const s of sutras) {
      addSutra(s.translator, s);
      for (const tr of s.translations) addSutra(tr.translator, s);
    }
    for (const m of muc) {
      const names = extractMucAuthors(m.tacGia);
      for (const name of names) {
        const norm = normalizeAuthorName(name);
        const entry = map.get(norm) || { sutras: [], works: [] };
        entry.works.push(m);
        map.set(norm, entry);
      }
    }
    return [...map.entries()]
      .map(([name, val]) => ({
        name,
        sutras: val.sutras,
        works: val.works,
        total: val.works.length + val.sutras.filter((s) => !val.works.some((w) => w.id === s.id)).length,
      }))
      .sort((a, b) => {
        if (b.sutras.length !== a.sutras.length) return b.sutras.length - a.sutras.length;
        if (b.total !== a.total) return b.total - a.total;
        return a.name.localeCompare(b.name, "vi");
      });
  }, [sutras, muc]);

  const filteredAuthors = useMemo(() => {
    const q = stripDiacritics(authorQuery.trim());
    if (!q) return authorIndex;
    return authorIndex.filter((a) => stripDiacritics(a.name).includes(q));
  }, [authorIndex, authorQuery]);

  // Lọc kinh mục và khoảng tập trên toàn bộ 4.921 bộ (B5)
  const filteredCatalog = useMemo(() => {
    const hasFrom = volFrom.trim() !== "";
    const hasTo = volTo.trim() !== "";
    const v1 = hasFrom ? Number(volFrom) : 0;
    const v2 = hasTo ? Number(volTo) : 999999;
    const q = stripDiacritics(catQuery.trim());
    return muc.filter((m) => {
      if (hasFrom || hasTo) {
        const vn = parseVolNumber(m.vol);
        if (vn < v1 || vn > v2) return false;
      }
      if (!q) return true;
      return stripDiacritics(`${m.id} ${m.canon} ${m.vol} ${m.han} ${m.vn} ${m.tacGia}`).includes(q);
    });
  }, [muc, volFrom, volTo, catQuery]);

  const dynastyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of CBETA_DYNASTIES) {
      counts.set(d.id, muc.filter((m) => matchDynasty(m, d)).length);
    }
    return counts;
  }, [muc]);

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
    { id: "goto", label: "4. Goto (3 kiểu)" },
    { id: "author", label: "5. Tác / Dịch giả" },
    { id: "dynasty", label: "6. Triều đại & Niên đại" },
  ];

  const renderMucRows = (items: MucKinh[], fullHref?: string) =>
    loadingMuc && !muc.length ? (
      <div className="p-4 text-[#CFB48E]">Đang tải thư mục 4.921 bộ kinh CBETA...</div>
    ) : items.length ? (
      <div className="space-y-1.5">
        <div className="text-[11px] text-[#CFB48E] font-semibold">
          Hiển thị {Math.min(rowLimit, items.length).toLocaleString("vi-VN")} / {items.length.toLocaleString("vi-VN")} bộ kinh
        </div>
        {items.slice(0, rowLimit).map((m) => {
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
        {items.length > rowLimit && (
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setRowLimit((n) => n + 120)}
              className="flex-1 min-h-[44px] px-4 rounded-lg border border-[#E0A94A]/50 bg-[#432817] text-[#FFE7A8] font-bold cursor-pointer"
            >
              Xem thêm ({Math.min(120, items.length - rowLimit)} bộ nữa)
            </button>
            <a
              href={fullHref || "/dai-tang"}
              className="flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#5F3D23] bg-[#2A170D] text-[#F2BE5C] font-bold"
            >
              Mở tại Kho Đại Tạng →
            </a>
          </div>
        )}
      </div>
    ) : (
      <div className="p-4 text-[#CFB48E]">Không tìm thấy bộ kinh nào phù hợp trong mục này.</div>
    );

  const runGotoQuery = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setGotoError("Vui lòng nhập mã kinh hoặc câu trích dẫn CBETA.");
      return;
    }
    setGotoError(null);
    setGotoLoading(true);
    try {
      const res = await fetch(`/api/cbeta-goto?q=${encodeURIComponent(trimmed)}`);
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

  const handleGotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGotoQuery(gotoPaste);
  };

  const handleGotoFieldsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = gotoNo.trim().replace(/^0+/, "");
    if (!num || !/^\d+[A-Za-z]?$/.test(num)) {
      setGotoError("Số kinh không hợp lệ. Hãy nhập số kinh như 235, 99, 251.");
      return;
    }
    const juanNum = Number(gotoJuan) || 1;
    const padded = /^\d+$/.test(num) && num.length < 4 ? num.padStart(4, "0") : num;
    await runGotoQuery(`${gotoCanon}${padded} q${juanNum}`);
  };

  const activeDynastyObj = CBETA_DYNASTIES.find((d) => d.id === selectedDynasty) || null;
  const activeAuthorObj = authorIndex.find((a) => a.name === selectedAuthor) || null;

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
                  setSelectedAuthor(null);
                  setRowLimit(120);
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
                    const count = catCounts.get(c.id) || 0;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedCat(c.id);
                          setRowLimit(120);
                        }}
                        className="text-left p-2.5 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] flex justify-between items-center gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#F3E6CC]">{c.name}</div>
                          <div className="han-text text-[#CFB48E]">{c.han}</div>
                        </div>
                        <span className="font-semibold text-[#F2BE5C] shrink-0">
                          {loadingMuc && !muc.length ? "Đang tải..." : `${count.toLocaleString("vi-VN")} bộ`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="pb-2 border-b border-[#5F3D23] flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <button type="button" onClick={() => setSelectedCat(null)} className="text-[#F2BE5C] font-semibold cursor-pointer min-h-[44px] sm:min-h-0">
                        ← Tất cả 22 Bộ loại
                      </button>{" "}
                      / <strong>{CATEGORIES_22.find((c) => c.id === selectedCat)?.name}</strong>
                    </div>
                    <a href={`/dai-tang?bo=${selectedCat}`} className="text-[#F2BE5C] font-bold hover:underline">
                      Mở toàn bộ →
                    </a>
                  </div>
                  {renderMucRows(muc.filter((m) => m.bo === selectedCat), `/dai-tang?bo=${selectedCat}`)}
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
                        onClick={() => {
                          setSelectedCanon(c.code);
                          setRowLimit(120);
                        }}
                        className="text-left p-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] cursor-pointer"
                      >
                        <div className="flex justify-between font-mono font-bold text-[#F2BE5C]">
                          <span>{c.code} · {c.vols}</span>
                          <span>{loadingMuc && !muc.length ? "Đang tải..." : `${(canonCounts.get(c.code) || c.count).toLocaleString("vi-VN")} bộ`}</span>
                        </div>
                        <div className="font-semibold text-[#F3E6CC]">{c.name}</div>
                        <div className="han-text text-[#CFB48E]">{c.han}</div>
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wide text-[#F2BE5C]">
                      4 Tạng Nhóm B (115 bộ)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {CANONS_GROUP_B.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setSelectedCanon(c.code);
                            setRowLimit(120);
                          }}
                          className="text-left p-3 min-h-[44px] rounded-lg border border-[#8E5B2D] bg-[#3A1E10] hover:border-[#F5C663] cursor-pointer"
                        >
                          <div className="flex justify-between font-mono font-bold text-[#F2BE5C]">
                            <span>{c.code} · {c.vols}</span>
                            <span>{loadingMuc && !muc.length ? "Đang tải..." : `${(canonCounts.get(c.code) || c.count).toLocaleString("vi-VN")} bộ`}</span>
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
                  <div className="pb-2 border-b border-[#5F3D23] flex flex-wrap justify-between items-center gap-2">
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
                  {renderMucRows(muc.filter((m) => m.canon === selectedCanon), `/dai-tang?tang=${selectedCanon}`)}
                </div>
              ))}

            {mode === "catalog" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <label className="sm:col-span-6 space-y-1">
                    <span className="block text-[11px] font-semibold text-[#CFB48E]">Tên kinh, mã CBETA hoặc dịch giả</span>
                    <input
                      value={catQuery}
                      onChange={(e) => {
                        setCatQuery(e.target.value);
                        setRowLimit(120);
                      }}
                      placeholder="VD: T0235, Kim Cang, 般若, 安世高..."
                      className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23]"
                    />
                  </label>
                  <label className="sm:col-span-3 space-y-1">
                    <span className="block text-[11px] font-semibold text-[#CFB48E]">Từ tập số</span>
                    <input
                      type="number"
                      min={1}
                      value={volFrom}
                      onChange={(e) => {
                        setVolFrom(e.target.value);
                        setRowLimit(120);
                      }}
                      placeholder="VD: 1"
                      className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23] font-mono"
                    />
                  </label>
                  <label className="sm:col-span-3 space-y-1">
                    <span className="block text-[11px] font-semibold text-[#CFB48E]">Đến tập số</span>
                    <input
                      type="number"
                      min={1}
                      value={volTo}
                      onChange={(e) => {
                        setVolTo(e.target.value);
                        setRowLimit(120);
                      }}
                      placeholder="VD: 85"
                      className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23] font-mono"
                    />
                  </label>
                </div>
                {renderMucRows(filteredCatalog, `/dai-tang?q=${encodeURIComponent(catQuery)}`)}
              </div>
            )}

            {mode === "goto" && (
              <div className="space-y-3">
                {gotoError && (
                  <div role="alert" className="p-2.5 rounded-lg bg-[#FDF2F2] border border-[#DC2626] text-[#991B1B] font-semibold">
                    {gotoError}
                  </div>
                )}

                {/* Kiểu 1: Dán mã trích dẫn */}
                <form onSubmit={handleGotoSubmit} className="p-3.5 rounded-lg border border-[#E0A94A]/40 bg-[#432817] space-y-2">
                  <div className="font-bold text-[#F2BE5C]">Kiểu 1: Dán mã trích dẫn hoặc mã dòng CBETA</div>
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
                      className="flex-1 min-w-[200px] px-2.5 min-h-[44px] rounded-lg bg-white border border-[#5F3D23] font-mono text-[#23150B]"
                    />
                    <button
                      type="submit"
                      disabled={gotoLoading}
                      className="px-4 min-h-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] disabled:opacity-60 text-white font-semibold cursor-pointer"
                    >
                      {gotoLoading ? "Đang tìm..." : "Đi tới"}
                    </button>
                  </div>
                </form>

                {/* Kiểu 2: Chọn Tạng + Số kinh + Quyển */}
                <form onSubmit={handleGotoFieldsSubmit} className="p-3.5 rounded-lg border border-[#5F3D23] bg-[#2A170D] space-y-2">
                  <div className="font-bold text-[#F2BE5C]">Kiểu 2: Chọn Tạng, Số kinh và Quyển</div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                    <label className="sm:col-span-5 space-y-1">
                      <span className="block text-[11px] text-[#CFB48E]">Tạng</span>
                      <select
                        value={gotoCanon}
                        onChange={(e) => setGotoCanon(e.target.value)}
                        className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23] bg-white text-[#23150B]"
                      >
                        {ALL_CANONS.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} · {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="sm:col-span-3 space-y-1">
                      <span className="block text-[11px] text-[#CFB48E]">Số kinh</span>
                      <input
                        value={gotoNo}
                        onChange={(e) => {
                          setGotoNo(e.target.value);
                          if (gotoError) setGotoError(null);
                        }}
                        placeholder="235"
                        className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23] bg-white text-[#23150B] font-mono"
                      />
                    </label>
                    <label className="sm:col-span-2 space-y-1">
                      <span className="block text-[11px] text-[#CFB48E]">Quyển</span>
                      <input
                        type="number"
                        min={1}
                        value={gotoJuan}
                        onChange={(e) => setGotoJuan(e.target.value)}
                        placeholder="1"
                        className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23] bg-white text-[#23150B] font-mono"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={gotoLoading}
                      className="sm:col-span-2 px-3 min-h-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer"
                    >
                      Mở kinh
                    </button>
                  </div>
                </form>

                {/* Kiểu 3: Chọn nhanh kinh tiêu biểu */}
                <div className="space-y-2">
                  <div className="font-bold text-[#F2BE5C]">Kiểu 3: Mở nhanh đoạn kinh tiêu biểu</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSutra("T0235", "p-235-6");
                        onClose();
                      }}
                      className="p-3 min-h-[44px] text-left rounded-lg bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer"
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
                      className="p-3 min-h-[44px] text-left rounded-lg bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer"
                    >
                      <div className="font-mono font-bold text-[#F2BE5C]">T01, no. 1, p. 1b12</div>
                      <div className="font-semibold">Kinh Trường A-hàm Q.1 · Đối chiếu DN 14</div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {mode === "author" && (
              <div className="space-y-3">
                {!activeAuthorObj ? (
                  <>
                    <div className="flex flex-wrap gap-2 items-center">
                      <input
                        value={authorQuery}
                        onChange={(e) => {
                          setAuthorQuery(e.target.value);
                          setAuthorLimit(60);
                        }}
                        placeholder="Tìm tác giả / dịch giả (VD: Thích Quảng Lâm, 鳩摩羅什, 玄奘, 安世高)..."
                        className="flex-1 min-w-[200px] px-3 min-h-[44px] rounded-lg border border-[#5F3D23]"
                      />
                      <span className="text-[11px] font-semibold text-[#CFB48E]">
                        {loadingMuc && !muc.length
                          ? "Đang tải..."
                          : `${filteredAuthors.length.toLocaleString("vi-VN")} tác giả / dịch giả`}
                      </span>
                    </div>
                    {loadingMuc && !muc.length ? (
                      <div className="p-4 text-[#CFB48E]">Đang tải danh sách tác giả và dịch giả từ 4.921 bộ kinh...</div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {filteredAuthors.slice(0, authorLimit).map((a) => (
                            <button
                              key={a.name}
                              type="button"
                              onClick={() => {
                                setSelectedAuthor(a.name);
                                setRowLimit(120);
                              }}
                              className="p-2.5 min-h-[44px] text-left rounded-lg bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] flex justify-between items-center gap-2 cursor-pointer"
                            >
                              <span className="font-bold text-[#F3E6CC] han-text">{a.name}</span>
                              <span className="font-semibold text-[#F2BE5C] shrink-0">
                                {a.total.toLocaleString("vi-VN")} bộ
                              </span>
                            </button>
                          ))}
                        </div>
                        {filteredAuthors.length > authorLimit && (
                          <button
                            type="button"
                            onClick={() => setAuthorLimit((n) => n + 60)}
                            className="w-full min-h-[44px] rounded-lg border border-[#E0A94A]/50 bg-[#432817] text-[#FFE7A8] font-bold cursor-pointer"
                          >
                            Xem thêm tác giả / dịch giả ({filteredAuthors.length - authorLimit} vị còn lại)
                          </button>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="pb-2 border-b border-[#5F3D23] flex flex-wrap justify-between items-center gap-2">
                      <div>
                        <button type="button" onClick={() => setSelectedAuthor(null)} className="text-[#F2BE5C] font-semibold cursor-pointer">
                          ← Tất cả Tác / Dịch giả
                        </button>{" "}
                        / <strong className="han-text">{activeAuthorObj.name}</strong>
                      </div>
                      <span className="text-[11px] text-[#CFB48E]">{activeAuthorObj.total} bộ</span>
                    </div>
                    {activeAuthorObj.sutras.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#F2BE5C]">Kinh đối chiếu trên trang</div>
                        {activeAuthorObj.sutras.map((s) => (
                          <div key={s.id} className="p-2.5 rounded-lg border border-[#5F3D23] bg-[#2A170D] flex justify-between items-center gap-2">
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
                              className="px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#8E1B22] text-white font-semibold cursor-pointer shrink-0"
                            >
                              Mở đọc
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {activeAuthorObj.works.length > 0 &&
                      renderMucRows(
                        activeAuthorObj.works.filter((w) => !activeAuthorObj.sutras.some((s) => s.id === w.id)),
                        `/dai-tang?q=${encodeURIComponent(activeAuthorObj.name)}`
                      )}
                  </div>
                )}
              </div>
            )}

            {mode === "dynasty" && (
              <div className="space-y-3">
                {!activeDynastyObj ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CBETA_DYNASTIES.map((d) => {
                      const cnt = dynastyCounts.get(d.id) || 0;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setSelectedDynasty(d.id);
                            setRowLimit(120);
                          }}
                          className="p-2.5 min-h-[44px] text-left rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] flex justify-between items-center gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#F3E6CC]">{d.name}</div>
                            <div className="text-[11px] text-[#CFB48E]">{d.period}</div>
                          </div>
                          <span className="font-semibold text-[#F2BE5C] shrink-0">
                            {loadingMuc && !muc.length ? "Đang tải..." : `${cnt.toLocaleString("vi-VN")} bộ`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="pb-2 border-b border-[#5F3D23] flex flex-wrap justify-between items-center gap-2">
                      <div>
                        <button type="button" onClick={() => setSelectedDynasty(null)} className="text-[#F2BE5C] font-semibold cursor-pointer">
                          ← Tất cả Triều đại
                        </button>{" "}
                        / <strong>{activeDynastyObj.name}</strong> ({activeDynastyObj.period})
                      </div>
                    </div>
                    {renderMucRows(muc.filter((m) => matchDynasty(m, activeDynastyObj)))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex-1" onClick={onClose} />
    </div>
  );
}
