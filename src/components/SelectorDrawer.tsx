"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { CATEGORIES_22, CANONS_GROUP_A, CANONS_GROUP_B, ALL_CANONS } from "@/lib/constants";
import { formatBylineLabel } from "@/lib/cbeta-labels";
import { stripDiacritics } from "@/lib/indic";
import { tx, useUiLang } from "@/lib/ui-i18n";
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
  isFallback?: boolean;
}

// B5 & C4: Đủ mọi triều đại trong mục lục 4.921 bộ + dòng Chưa rõ, dùng thống nhất định dạng Việt kèm Hán
const CBETA_DYNASTIES: DynastyDef[] = [
  { id: "donghan", name: "Đông Hán, Hậu Hán (東漢, 後漢)", period: "25–220 CN", tokens: ["後漢", "東漢", "漢"] },
  { id: "tamquoc", name: "Tam Quốc, Tào Ngụy, Ngô (曹魏, 吳)", period: "220–280 CN", tokens: ["曹魏", "三國吳", "吳", "魏"] },
  { id: "taytan", name: "Tây Tấn (西晉)", period: "265–316 CN", tokens: ["西晉", "晉"] },
  { id: "dongtan", name: "Đông Tấn (東晉)", period: "317–420 CN", tokens: ["東晉"] },
  { id: "tientan", name: "Tiền Tần, Phù Tần (前秦, 符秦)", period: "351–394 CN", tokens: ["前秦", "符秦", "苻秦"] },
  { id: "hautan", name: "Hậu Tần, Diêu Tần (後秦, 姚秦)", period: "384–417 CN", tokens: ["姚秦", "後秦", "秦"] },
  { id: "taytan_qf", name: "Tây Tần, Khất Phục Tần (西秦, 乞伏秦)", period: "385–431 CN", tokens: ["西秦", "乞伏秦"] },
  { id: "bacluong", name: "Bắc Lương, Tiền Lương (北涼, 前涼)", period: "397–439 CN", tokens: ["北涼", "前涼", "西涼", "後涼"] },
  { id: "luutong", name: "Lưu Tống (劉宋)", period: "420–479 CN", tokens: ["劉宋"] },
  { id: "tieute", name: "Nam Tề, Tiêu Tề (蕭齊, 齊)", period: "479–502 CN", tokens: ["蕭齊", "齊"] },
  { id: "luong", name: "Lương, Tiêu Lương (梁, 蕭梁)", period: "502–557 CN", tokens: ["梁", "蕭梁"] },
  { id: "tran", name: "Nhà Trần (陳)", period: "557–589 CN", tokens: ["陳"] },
  { id: "bacnguy", name: "Nguyên Ngụy, Bắc Ngụy, Hậu Ngụy (元魏, 北魏, 後魏)", period: "386–581 CN", tokens: ["元魏", "後魏", "北魏", "東魏", "西魏", "北齊", "北周"] },
  { id: "tuy", name: "Nhà Tùy (隋)", period: "581–618 CN", tokens: ["隋"] },
  { id: "ho", name: "Hồ, gốc Tây Vực, Cát Tạng (胡)", period: "549–623 CN", tokens: ["胡"] },
  { id: "duong", name: "Nhà Đường (唐)", period: "618–907 CN", tokens: ["唐"] },
  { id: "ngudai", name: "Ngũ Đại (五代, 後唐, 後周, 吳越, 南唐)", period: "907–960 CN", tokens: ["五代", "後梁", "後唐", "後晉", "後周", "吳越", "南唐", "南漢"] },
  { id: "lieu", name: "Nhà Liêu (遼)", period: "916–1125 CN", tokens: ["遼"] },
  { id: "tong", name: "Nhà Tống (宋, 北宋, 南宋)", period: "960–1279 CN", tokens: ["宋", "南宋", "北宋"] },
  { id: "kim_tayha", name: "Nhà Kim, Tây Hạ (金, 西夏)", period: "1038–1234 CN", tokens: ["金", "西夏"] },
  { id: "nguyen", name: "Nhà Nguyên (元)", period: "1271–1368 CN", tokens: ["元"] },
  { id: "minh", name: "Nhà Minh (明)", period: "1368–1644 CN", tokens: ["明"] },
  { id: "thanh", name: "Nhà Thanh (清)", period: "1644–1912 CN", tokens: ["清"] },
  { id: "danquoc", name: "Dân Quốc, Cận hiện đại (民國)", period: "1912–nay", tokens: ["民國", "現代", "當代"] },
  { id: "nhatban", name: "Nhật Bản (日本)", period: "Phật giáo Nhật", tokens: ["日本"] },
  { id: "trieutien", name: "Tân La, Cao Ly, Triều Tiên (新羅, 高麗, 朝鮮)", period: "Phật giáo Triều Tiên", tokens: ["新羅", "高麗", "朝鮮"] },
  { id: "thatdich", name: "Thất dịch, Khuyết dịch (失譯, 闕譯)", period: "Không rõ dịch giả", tokens: ["失譯", "闕譯"] },
  { id: "unknown", name: "Chưa rõ (Khuyết triều đại, Hiện đại, Ấn Độ)", period: "Không ghi triều đại đầu dòng", tokens: [], isFallback: true },
];

const NAMED_DYNASTIES = CBETA_DYNASTIES.filter((d) => !d.isFallback);
const DYNASTY_PREFIX_SET = new Set(NAMED_DYNASTIES.flatMap((d) => d.tokens));

// B5: Gộp cùng một dịch giả / tác giả Việt và Hán về một tên duy nhất
const CANONICAL_AUTHOR_RULES: { canonical: string; aliases: string[] }[] = [
  { canonical: "Cưu-ma-la-thập (鳩摩羅什)", aliases: ["鳩摩羅什", "羅什", "cưu-ma-la-thập", "cưu ma la thập", "cưu-ma-la-thập (kumārajīva)", "kumārajīva", "kumarajiva"] },
  { canonical: "Huyền Trang (玄奘)", aliases: ["玄奘", "三藏法師玄奘", "huyền trang", "huyền trang (xuánzàng)", "xuanzang"] },
  { canonical: "An Thế Cao (安世高)", aliases: ["安世高", "an thế cao"] },
  { canonical: "Phật-đà-da-xá (佛陀耶舍)", aliases: ["佛陀耶舍", "phật-đà-da-xá", "phật đà da xá"] },
  { canonical: "Trúc Phật Niệm (竺佛念)", aliases: ["竺佛念", "trúc phật niệm"] },
  { canonical: "Pháp Hiển (法顯)", aliases: ["法顯", "pháp hiển"] },
  { canonical: "Nghĩa Tịnh (義淨)", aliases: ["義淨", "nghĩa tịnh"] },
  { canonical: "Bất Không (不空)", aliases: ["不空", "bất không"] },
  { canonical: "Chân Đế (真諦)", aliases: ["真諦", "chân đế"] },
  { canonical: "Bồ-đề-lưu-chi (菩提流支)", aliases: ["菩提流支", "bồ-đề-lưu-chi", "bồ đề lưu chi"] },
  { canonical: "Thật-xoa-nan-đà (實叉難陀)", aliases: ["實叉難陀", "thật-xoa-nan-đà", "thật xoa nan đà"] },
  { canonical: "Đàm-vô-sấm (曇無讖)", aliases: ["曇無讖", "đàm-vô-sấm", "đàm vô sấm"] },
  { canonical: "Trúc Pháp Hộ (竺法護)", aliases: ["竺法護", "trúc pháp hộ"] },
  { canonical: "Cầu-na-bạt-đà-la (求那跋陀羅)", aliases: ["求那跋陀羅", "cầu-na-bạt-đà-la", "cầu na bạt đà la"] },
  { canonical: "Chi Khiêm (支謙)", aliases: ["支謙", "chi khiêm"] },
  { canonical: "Chi Lâu-ca-sấm (支婁迦讖)", aliases: ["支婁迦讖", "chi lâu-ca-sấm", "chi lâu ca sấm"] },
  { canonical: "Cát Tạng (吉藏)", aliases: ["吉藏", "cát tạng"] },
  { canonical: "Trí Khải (智顗)", aliases: ["智顗", "trí khải", "trí giả đại sư"] },
  { canonical: "Thích Ấn Thuận (印順)", aliases: ["印順", "印順導師", "thích ấn thuận", "ấn thuận"] },
  { canonical: "Thái Hư (太虛)", aliases: ["太虛", "太虛大師", "thái hư"] },
  { canonical: "Diễn Bồi (演培)", aliases: ["演培", "演培法師", "diễn bồi"] },
  { canonical: "Lữ Trừng (呂澂)", aliases: ["呂澂", "lữ trừng"] },
  { canonical: "Thích Quảng Lâm", aliases: ["thích quảng lâm", "thầy thích quảng lâm"] },
];

const AUTHOR_ALIAS_MAP = new Map<string, string>();
for (const rule of CANONICAL_AUTHOR_RULES) {
  AUTHOR_ALIAS_MAP.set(stripDiacritics(rule.canonical), rule.canonical);
  for (const al of rule.aliases) {
    AUTHOR_ALIAS_MAP.set(al.trim().toLowerCase(), rule.canonical);
    AUTHOR_ALIAS_MAP.set(stripDiacritics(al), rule.canonical);
  }
}

function normalizeAuthorName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  const direct = AUTHOR_ALIAS_MAP.get(cleaned.toLowerCase()) || AUTHOR_ALIAS_MAP.get(stripDiacritics(cleaned));
  if (direct) return direct;
  const noParen = cleaned.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const byNoParen = AUTHOR_ALIAS_MAP.get(noParen.toLowerCase()) || AUTHOR_ALIAS_MAP.get(stripDiacritics(noParen));
  if (byNoParen) return byNoParen;
  return cleaned;
}

function splitSutraTranslators(raw: string): string[] {
  return raw
    .split(/\s*(?:&|và|,|;|\/)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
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
    // B5: Cắt các cụm chức danh / động từ nhiều chữ trước (VD: 主編, 主譯, 奉詔譯, 三藏法師譯) để không bị cắt cụt như 顏娟英主
    const cleanedBody = body
      .replace(/(等)?(主編|主譯|總編|編譯|編修|編註|編集|重編|彙編|纂修|校注|校註|評註|解說|講記|講義|講述|譯述|造論|著述|集解|疏鈔|音義|奉詔譯|正譯漢|譯英|譯漢|重譯|三藏法師譯|三藏譯|整理|校訂|點校|科判|評唱|頌古|纂集|譯|撰|述|著|編|纂|集|輯|疏|注|註|釋|鈔|抄|造|說|錄|校|箋|解)$/, "")
      .replace(/^(三藏法師|三藏|法師|沙門|比丘|優婆塞)/, "")
      .trim();
    const subAuthors = cleanedBody.split(/[共與及、]/).map((s) => s.trim()).filter(Boolean);
    for (const sub of subAuthors) {
      const stripped = sub
        .replace(/(等)?(主編|主譯|編譯|編修|編註|整理|校訂|譯|撰|述|著|編|纂|集|輯|疏|注|註|釋|鈔|抄|造|說|錄|校)$/, "")
        .replace(/^(三藏法師|三藏|法師|沙門|比丘)/, "")
        .trim();
      if (stripped && stripped.length >= 2 && stripped !== "失譯" && stripped !== "闕譯") {
        out.push(stripped);
      }
    }
  }
  return out;
}

function parseVolNumber(vol: string): number {
  const m = (vol || "").match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

function matchNamedDynasty(m: MucKinh, dyn: DynastyDef): boolean {
  const first = extractMucDynastyToken(m.tacGia);
  if (!first) return false;
  if (dyn.id === "luutong") return first === "劉宋";
  if (dyn.id === "tong") return first === "宋" || first === "南宋" || first === "北宋";
  return dyn.tokens.includes(first);
}

function resolveDynastyId(m: MucKinh): string {
  for (const dyn of NAMED_DYNASTIES) {
    if (matchNamedDynasty(m, dyn)) return dyn.id;
  }
  return "unknown";
}

function matchDynasty(m: MucKinh, dyn: DynastyDef): boolean {
  return resolveDynastyId(m) === dyn.id;
}

let cachedMuc: MucKinh[] | null = null;

export function SelectorDrawer({
  open,
  initialMode,
  sutras,
  onClose,
  onSelectSutra,
}: SelectorDrawerProps) {
  const [uiLang] = useUiLang();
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
    const map = new Map<string, { sutras: SutraWork[]; works: MucKinh[]; workIds: Set<string> }>();
    const getEntry = (name: string) => {
      let entry = map.get(name);
      if (!entry) {
        entry = { sutras: [], works: [], workIds: new Set<string>() };
        map.set(name, entry);
      }
      return entry;
    };
    const addSutra = (rawName: string, s: SutraWork) => {
      for (const piece of splitSutraTranslators(rawName)) {
        const name = normalizeAuthorName(piece);
        if (!name) continue;
        const entry = getEntry(name);
        if (!entry.sutras.some((x) => x.id === s.id)) entry.sutras.push(s);
      }
    };
    for (const s of sutras) {
      addSutra(s.translator, s);
      for (const tr of s.translations) addSutra(tr.translator, s);
    }
    for (const m of muc) {
      const names = extractMucAuthors(m.tacGia);
      for (const name of names) {
        const norm = normalizeAuthorName(name);
        if (!norm) continue;
        const entry = getEntry(norm);
        if (!entry.workIds.has(m.id)) {
          entry.workIds.add(m.id);
          entry.works.push(m);
        }
      }
    }
    return [...map.entries()]
      .map(([name, val]) => ({
        name,
        sutras: val.sutras,
        works: val.works,
        total: val.works.length + val.sutras.filter((s) => !val.workIds.has(s.id)).length,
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

  // B5: Mỗi bộ kinh thuộc đúng 1 triều đại (hoặc "Chưa rõ") => tổng bằng đúng muc.length (4.921)
  const dynastyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of CBETA_DYNASTIES) counts.set(d.id, 0);
    for (const m of muc) {
      const id = resolveDynastyId(m);
      counts.set(id, (counts.get(id) || 0) + 1);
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
    { id: "category", label: tx(uiLang, "1. Theo Bộ loại (22)", "1. By Category (22)", "1. 依部類（22 部）") },
    { id: "canon", label: tx(uiLang, "2. Theo Tạng / Tập (26)", "2. By Canon (26)", "2. 依藏別（26 藏）") },
    { id: "catalog", label: tx(uiLang, "3. Kinh mục & Khoảng số", "3. Catalog & Volume Range", "3. 經目與冊數篩選") },
    { id: "goto", label: tx(uiLang, "4. Goto (3 kiểu)", "4. Goto (3 modes)", "4. 快速定位 Goto（3 種）") },
    { id: "author", label: tx(uiLang, "5. Tác / Dịch giả", "5. Authors & Translators", "5. 作譯者") },
    { id: "dynasty", label: tx(uiLang, "6. Triều đại & Niên đại", "6. Dynasties & Eras", "6. 朝代與年代") },
  ];

  const renderMucRows = (items: MucKinh[], fullHref?: string) =>
    loadingMuc && !muc.length ? (
      <div className="p-4 text-[#CFB48E]">
        {tx(uiLang, "Đang tải thư mục 4.921 bộ kinh CBETA...", "Loading 4,921 CBETA works...", "正在載入 4,921 部 CBETA 經典目錄...")}
      </div>
    ) : items.length ? (
      <div className="space-y-1.5">
        <div className="text-[11px] text-[#CFB48E] font-semibold">
          {tx(uiLang, "Hiển thị", "Showing", "顯示")} {Math.min(rowLimit, items.length).toLocaleString("vi-VN")} / {items.length.toLocaleString("vi-VN")} {tx(uiLang, "bộ kinh", "works", "部經典")}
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
                {m.tacGia && <span className="text-[#CFB48E]"> · {formatBylineLabel(m.tacGia)}</span>}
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
                  {tx(uiLang, "Đọc đối chiếu", "Read parallel", "對照閱讀")}
                </button>
              ) : (
                <a
                  href={`/dai-tang/${m.id}?quyen=${m.juans[0] || 1}`}
                  className="px-3 min-h-[44px] sm:min-h-[34px] inline-flex items-center rounded bg-[#4A1A0C] border border-[#E0A94A]/50 hover:bg-[#8E1B22] text-[#FFE7A8] font-semibold shrink-0"
                >
                  {tx(uiLang, "Mở kinh Hán", "Open Chinese", "開啟漢譯")}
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
              {tx(uiLang, `Xem thêm (${Math.min(120, items.length - rowLimit)} bộ nữa)`, `Load ${Math.min(120, items.length - rowLimit)} more`, `載入更多（${Math.min(120, items.length - rowLimit)} 部）`)}
            </button>
            <a
              href={fullHref || "/dai-tang"}
              className="flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#5F3D23] bg-[#2A170D] text-[#F2BE5C] font-bold"
            >
              {tx(uiLang, "Mở tại Kho Đại Tạng →", "Open in Canon Catalog →", "在漢文大藏經開啟 →")}
            </a>
          </div>
        )}
      </div>
    ) : (
      <div className="p-4 text-[#CFB48E]">
        {tx(uiLang, "Không tìm thấy bộ kinh nào phù hợp trong mục này.", "No matching scriptures in this section.", "此分類尚無符合之佛典。")}
      </div>
    );

  const runGotoQuery = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setGotoError(
        tx(uiLang, "Vui lòng nhập mã kinh hoặc câu trích dẫn CBETA.", "Please enter a CBETA work ID or citation.", "請輸入經典編號或 CBETA 引用格式。")
      );
      return;
    }
    setGotoError(null);
    setGotoLoading(true);
    try {
      const res = await fetch(`/api/cbeta-goto?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok || data.error || !data.work) {
        setGotoError(
          data.error ||
            tx(
              uiLang,
              "Mã không hợp lệ. Ví dụ đúng: CBETA, T02, no. 99, p. 66c25 hoặc T08n0235_p0749c20.",
              "Invalid reference. Example: CBETA, T02, no. 99, p. 66c25 or T08n0235_p0749c20.",
              "編號格式無效。範例：CBETA, T02, no. 99, p. 66c25 或 T08n0235_p0749c20。"
            )
        );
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
      setGotoError(
        tx(uiLang, "Không thể kiểm tra mã CBETA lúc này. Vui lòng thử lại.", "Unable to verify CBETA reference right now. Please try again.", "目前無法驗證 CBETA 編號，請稍後再試。")
      );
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
      setGotoError(
        tx(uiLang, "Số kinh không hợp lệ. Hãy nhập số kinh như 235, 99, 251.", "Invalid work number. Enter a number like 235, 99, or 251.", "經號無效。請輸入如 235、99、251 之經號。")
      );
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
      aria-label={tx(uiLang, "Chọn kinh theo 6 cách chuẩn CBETA", "6-Mode CBETA Text Selector", "CBETA 六模式選經")}
    >
      <div
        className="w-full max-w-4xl bg-white h-full shadow-2xl flex flex-col border-r-2 border-[#E0A94A] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3.5 sm:px-4 py-3 buddhist-banner-bg text-white flex justify-between items-start sm:items-center gap-3 border-b-2 border-[#E0A94A] shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#FFE7A8] leading-snug">
              {tx(
                uiLang,
                "Chọn kinh theo 6 cách chuẩn CBETA (26 Tạng · 4.921 bộ)",
                "6-Mode CBETA Text Selector (26 Canons · 4,921 Works)",
                "CBETA 六模式選經（26 藏 · 4,921 部）"
              )}
            </h2>
            <p className="text-[11px] text-white/85 mt-0.5">
              {tx(
                uiLang,
                "Nhóm A: 22 Tạng (4.806 bộ) · Nhóm B: 4 Tạng (115 bộ)",
                "Group A: 22 Canons (4,806 works) · Group B: 4 Canons (115 works)",
                "A 組：22 藏（4,806 部）· B 組：4 藏（115 部）"
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 min-h-[44px] min-w-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" /> {tx(uiLang, "Đóng", "Close", "關閉")}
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
                          <div className="font-semibold text-[#F3E6CC]">{uiLang === "zh" ? c.han : c.name}</div>
                          <div className="han-text text-[#CFB48E]">{uiLang === "zh" ? c.name : c.han}</div>
                        </div>
                        <span className="font-semibold text-[#F2BE5C] shrink-0">
                          {loadingMuc && !muc.length
                            ? tx(uiLang, "Đang tải...", "Loading...", "載入中...")
                            : `${count.toLocaleString("vi-VN")} ${tx(uiLang, "bộ", "works", "部")}`}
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
                        ← {tx(uiLang, "Tất cả 22 Bộ loại", "All 22 Categories", "全部 22 部類")}
                      </button>{" "}
                      / <strong>{CATEGORIES_22.find((c) => c.id === selectedCat)?.name}</strong>
                    </div>
                    <a href={`/dai-tang?bo=${selectedCat}`} className="text-[#F2BE5C] font-bold hover:underline">
                      {tx(uiLang, "Mở toàn bộ →", "Open all →", "檢視全部 →")}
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
                          <span>
                            {loadingMuc && !muc.length
                              ? tx(uiLang, "Đang tải...", "Loading...", "載入中...")
                              : `${(canonCounts.get(c.code) || c.count).toLocaleString("vi-VN")} ${tx(uiLang, "bộ", "works", "部")}`}
                          </span>
                        </div>
                        <div className="font-semibold text-[#F3E6CC]">{uiLang === "zh" ? c.han : c.name}</div>
                        <div className="han-text text-[#CFB48E]">{uiLang === "zh" ? c.name : c.han}</div>
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wide text-[#F2BE5C]">
                      {tx(uiLang, "4 Tạng Nhóm B (115 bộ)", "4 Group B Canons (115 works)", "B 組 4 藏（115 部）")}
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
                            <span>
                              {loadingMuc && !muc.length
                                ? tx(uiLang, "Đang tải...", "Loading...", "載入中...")
                                : `${(canonCounts.get(c.code) || c.count).toLocaleString("vi-VN")} ${tx(uiLang, "bộ", "works", "部")}`}
                            </span>
                          </div>
                          <div className="font-semibold text-[#F3E6CC]">{uiLang === "zh" ? c.han : c.name}</div>
                          <div className="han-text text-[#CFB48E]">{uiLang === "zh" ? c.name : c.han}</div>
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
                        ← {tx(uiLang, "Tất cả 26 Tạng CBETA", "All 26 Canons", "全部 26 藏")}
                      </button>{" "}
                      / <strong>{selectedCanon}</strong>
                    </div>
                    <a href={`/dai-tang?tang=${selectedCanon}`} className="text-[#F2BE5C] font-bold hover:underline">
                      {tx(uiLang, `Mở toàn bộ tạng ${selectedCanon} →`, `Open entire ${selectedCanon} canon →`, `開啟 ${selectedCanon} 藏全部 →`)}
                    </a>
                  </div>
                  {renderMucRows(muc.filter((m) => m.canon === selectedCanon), `/dai-tang?tang=${selectedCanon}`)}
                </div>
              ))}

            {mode === "catalog" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <label className="sm:col-span-6 space-y-1">
                    <span className="block text-[11px] font-semibold text-[#CFB48E]">
                      {tx(uiLang, "Tên kinh, mã CBETA hoặc dịch giả", "Title, CBETA ID, or translator", "經名、CBETA 編號或譯者")}
                    </span>
                    <input
                      value={catQuery}
                      onChange={(e) => {
                        setCatQuery(e.target.value);
                        setRowLimit(120);
                      }}
                      placeholder={tx(uiLang, "VD: T0235, Kim Cang, 般若, 安世高...", "e.g. T0235, Kim Cang, 般若, 安世高...", "例：T0235、金剛經、般若、安世高...")}
                      className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23]"
                    />
                  </label>
                  <label className="sm:col-span-3 space-y-1">
                    <span className="block text-[11px] font-semibold text-[#CFB48E]">{tx(uiLang, "Từ tập số", "From vol.", "起始冊數")}</span>
                    <input
                      type="number"
                      min={1}
                      value={volFrom}
                      onChange={(e) => {
                        setVolFrom(e.target.value);
                        setRowLimit(120);
                      }}
                      placeholder="1"
                      className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23] font-mono"
                    />
                  </label>
                  <label className="sm:col-span-3 space-y-1">
                    <span className="block text-[11px] font-semibold text-[#CFB48E]">{tx(uiLang, "Đến tập số", "To vol.", "結束冊數")}</span>
                    <input
                      type="number"
                      min={1}
                      value={volTo}
                      onChange={(e) => {
                        setVolTo(e.target.value);
                        setRowLimit(120);
                      }}
                      placeholder="85"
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
                  <div className="font-bold text-[#F2BE5C]">
                    {tx(uiLang, "Kiểu 1: Dán mã trích dẫn hoặc mã dòng CBETA", "Mode 1: Paste CBETA citation or line reference", "方式 1：貼上 CBETA 引用或行號")}
                  </div>
                  <div className="text-[11px] text-[#CFB48E]">
                    {tx(uiLang, "Ví dụ:", "Examples:", "範例：")} <code>CBETA, T02, no. 99, p. 66c25</code> · <code>T08n0235_p0749c20</code> · <code>T0099 q10</code>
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
                      {gotoLoading ? tx(uiLang, "Đang tìm...", "Locating...", "定位中...") : tx(uiLang, "Đi tới", "Go", "前往")}
                    </button>
                  </div>
                </form>

                {/* Kiểu 2: Chọn Tạng + Số kinh + Quyển */}
                <form onSubmit={handleGotoFieldsSubmit} className="p-3.5 rounded-lg border border-[#5F3D23] bg-[#2A170D] space-y-2">
                  <div className="font-bold text-[#F2BE5C]">
                    {tx(uiLang, "Kiểu 2: Chọn Tạng, Số kinh và Quyển", "Mode 2: Choose Canon, Work No., and Fascicle", "方式 2：依藏別、經號與卷數定位")}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                    <label className="sm:col-span-5 space-y-1">
                      <span className="block text-[11px] text-[#CFB48E]">{tx(uiLang, "Tạng", "Canon", "藏別")}</span>
                      <select
                        value={gotoCanon}
                        onChange={(e) => setGotoCanon(e.target.value)}
                        className="w-full px-2.5 min-h-[44px] rounded-lg border border-[#5F3D23] bg-white text-[#23150B]"
                      >
                        {ALL_CANONS.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} · {uiLang === "zh" ? c.han : c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="sm:col-span-3 space-y-1">
                      <span className="block text-[11px] text-[#CFB48E]">{tx(uiLang, "Số kinh", "Work No.", "經號")}</span>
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
                      <span className="block text-[11px] text-[#CFB48E]">{tx(uiLang, "Quyển", "Fascicle", "卷數")}</span>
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
                      {tx(uiLang, "Mở kinh", "Open", "開啟")}
                    </button>
                  </div>
                </form>

                {/* Kiểu 3: Chọn nhanh kinh tiêu biểu */}
                <div className="space-y-2">
                  <div className="font-bold text-[#F2BE5C]">
                    {tx(uiLang, "Kiểu 3: Mở nhanh đoạn kinh tiêu biểu", "Mode 3: Quick jump to key passages", "方式 3：快速開啟代表經段")}
                  </div>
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
                        placeholder={tx(
                          uiLang,
                          "Tìm tác giả / dịch giả (VD: Cưu-ma-la-thập, 鳩摩羅什, 玄奘, 安世高)...",
                          "Search author / translator (e.g. Kumārajīva, 鳩摩羅什, 玄奘)...",
                          "搜尋作譯者（例：鳩摩羅什、玄奘、安世高）..."
                        )}
                        className="flex-1 min-w-[200px] px-3 min-h-[44px] rounded-lg border border-[#5F3D23]"
                      />
                      <span className="text-[11px] font-semibold text-[#CFB48E]">
                        {loadingMuc && !muc.length
                          ? tx(uiLang, "Đang tải...", "Loading...", "載入中...")
                          : `${filteredAuthors.length.toLocaleString("vi-VN")} ${tx(uiLang, "tác giả / dịch giả", "authors / translators", "位作譯者")}`}
                      </span>
                    </div>
                    {loadingMuc && !muc.length ? (
                      <div className="p-4 text-[#CFB48E]">
                        {tx(uiLang, "Đang tải danh sách tác giả và dịch giả từ 4.921 bộ kinh...", "Loading authors and translators from 4,921 works...", "正在從 4,921 部經典載入作譯者...")}
                      </div>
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
                                {a.total.toLocaleString("vi-VN")} {tx(uiLang, "bộ", "works", "部")}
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
                            {tx(uiLang, `Xem thêm tác giả / dịch giả (${filteredAuthors.length - authorLimit} vị còn lại)`, `Load more authors (${filteredAuthors.length - authorLimit} remaining)`, `顯示更多作譯者（尚餘 ${filteredAuthors.length - authorLimit} 位）`)}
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
                          ← {tx(uiLang, "Tất cả Tác / Dịch giả", "All Authors / Translators", "全部作譯者")}
                        </button>{" "}
                        / <strong className="han-text">{activeAuthorObj.name}</strong>
                      </div>
                      <span className="text-[11px] text-[#CFB48E]">{activeAuthorObj.total} {tx(uiLang, "bộ", "works", "部")}</span>
                    </div>
                    {activeAuthorObj.sutras.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#F2BE5C]">
                          {tx(uiLang, "Kinh đối chiếu trên trang", "Parallel editions on site", "本站對照經典")}
                        </div>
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
                              {tx(uiLang, "Mở đọc", "Read", "閱讀")}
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
                            {loadingMuc && !muc.length
                              ? tx(uiLang, "Đang tải...", "Loading...", "載入中...")
                              : `${cnt.toLocaleString("vi-VN")} ${tx(uiLang, "bộ", "works", "部")}`}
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
                          ← {tx(uiLang, "Tất cả Triều đại", "All Dynasties", "全部朝代")}
                        </button>{" "}
                        / <strong>{activeDynastyObj.name}</strong> ({activeDynastyObj.period})
                      </div>
                    </div>
                    {renderMucRows(muc.filter((m) => resolveDynastyId(m) === activeDynastyObj.id))}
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
