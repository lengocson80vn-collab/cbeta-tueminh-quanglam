"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, Globe, ExternalLink } from "lucide-react";
import { hasCjk, iastToDevanagari, normalizeSearchText, simpToTrad } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import type { MucKinh } from "@/lib/daitang";
import type { DictionaryEntry, SutraParagraph, SutraWork, TueMinhDatabase } from "@/types/tueminh";

interface SearchViewProps {
  db: TueMinhDatabase;
  initialQuery: string;
  onOpenSutra: (sid: string, pid?: string) => void;
}

type LangScope = "all" | "vi" | "zh" | "pali" | "sanskrit" | "en";

interface CbetaKwic {
  lb: string;
  kwic: string;
  href: string;
}

interface CbetaResultItem {
  work: string;
  juan: number;
  title: string;
  byline: string;
  term_hits: number;
  href: string;
  isExternal: boolean;
  kwics: CbetaKwic[];
}

interface CbetaSearchResponse {
  queryUsed?: string;
  num_found?: number;
  total_term_hits?: number;
  results?: CbetaResultItem[];
  error?: string;
}

let cachedCatalogMuc: MucKinh[] | null = null;

function RenderKwic({ s }: { s: string }) {
  return (
    <>
      {s.split(/<mark>|<\/mark>/).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="bg-[#8E1B22] text-[#FFE7A8] px-0.5 rounded">
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

const QUICK_SAMPLES: { label: string; lang: string; q: string }[] = [
  { label: "Tứ Thánh đế", lang: "Việt", q: "Tứ Thánh đế" },
  { label: "五蘊皆空", lang: "Hán Phồn", q: "五蘊皆空" },
  { label: "般若波罗蜜多", lang: "Hán Giản", q: "般若波罗蜜多" },
  { label: "Paññā", lang: "Pāli", q: "Paññā" },
  { label: "Śūnyatā", lang: "Phạn IAST", q: "Śūnyatā" },
  { label: "प्रज्ञा", lang: "Phạn Deva", q: "प्रज्ञा" },
  { label: "Emptiness", lang: "English", q: "Emptiness" },
  { label: "Four Noble Truths", lang: "English", q: "Four Noble Truths" },
];

export function SearchView({ db, initialQuery, onOpenSutra }: SearchViewProps) {
  const [mode, setMode] = useState<"general" | "advanced" | "near">("general");
  const [query, setQuery] = useState(initialQuery || "Tứ Thánh đế");
  const [advRows, setAdvRows] = useState<{ op: string; term: string }[]>([
    { op: "AND", term: "Bồ-tát" },
    { op: "AND", term: "không" },
  ]);
  const [near1, setNear1] = useState("sắc");
  const [near2, setNear2] = useState("không");
  const [nearDist, setNearDist] = useState(15);
  const [langScope, setLangScope] = useState<LangScope>("all");
  const [crossLang, setCrossLang] = useState(true);
  const [resTab, setResTab] = useState<"text" | "cbeta" | "title" | "dict" | "books" | "notes">("text");
  const [catFacet, setCatFacet] = useState<string | null>(null);

  // Danh mục 26 Tạng (4.921 bộ) để tra tên kinh đa ngữ
  const [catalogMuc, setCatalogMuc] = useState<MucKinh[]>(cachedCatalogMuc || []);
  // Kết quả tra cứu trực tiếp toàn tạng CBETA
  const [cbetaData, setCbetaData] = useState<CbetaSearchResponse | null>(null);
  const [cbetaLoading, setCbetaLoading] = useState(false);
  const [cbetaPage, setCbetaPage] = useState(1);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (cachedCatalogMuc) return;
    fetch("/api/dai-tang?nhomB=1")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.muc)) {
          cachedCatalogMuc = d.muc;
          setCatalogMuc(d.muc);
        }
      })
      .catch(() => {});
  }, []);

  const sutras = useMemo(() => Object.values(db.sutras), [db.sutras]);

  const resolved = useMemo(
    () => resolveMultilingualQuery(query, db.dictionary),
    [query, db.dictionary]
  );

  // Chuỗi Hán dùng để truy vấn toàn tạng CBETA theo từng chế độ
  const cbetaRequestParams = useMemo(() => {
    if (mode === "general") {
      const qCjk = crossLang ? resolved.cjkQuery : hasCjk(query) ? simpToTrad(query.trim()) : "";
      if (!qCjk) return null;
      return { kieu: "thuong", q: qCjk, q2: "", n: 10 };
    }
    if (mode === "near") {
      const r1 = resolveMultilingualQuery(near1, db.dictionary);
      const r2 = resolveMultilingualQuery(near2, db.dictionary);
      const q1 = crossLang ? r1.cjkQuery : hasCjk(near1) ? simpToTrad(near1.trim()) : "";
      const q2 = crossLang ? r2.cjkQuery : hasCjk(near2) ? simpToTrad(near2.trim()) : "";
      if (!q1 || !q2) return null;
      return { kieu: "gan", q: q1, q2, n: nearDist };
    }
    // Advanced mode: gom các điều kiện AND/OR/NOT có chữ Hán (hoặc đã ánh xạ)
    const positive: string[] = [];
    const negative: string[] = [];
    let hasOr = false;
    advRows.forEach((row, idx) => {
      const r = resolveMultilingualQuery(row.term, db.dictionary);
      const term = crossLang ? r.cjkQuery : hasCjk(row.term) ? simpToTrad(row.term.trim()) : "";
      if (!term) return;
      if (idx > 0 && (row.op === "NOT" || row.op === "EXCLUDE")) negative.push(term);
      else {
        if (idx > 0 && row.op === "OR") hasOr = true;
        positive.push(term);
      }
    });
    if (!positive.length) return null;
    if (negative.length) return { kieu: "khong", q: positive.join(" "), q2: negative.join(" "), n: 10 };
    return { kieu: hasOr ? "hoac" : "va", q: positive.join(" "), q2: "", n: 10 };
  }, [mode, query, resolved.cjkQuery, crossLang, near1, near2, nearDist, advRows, db.dictionary]);

  // Reset trang CBETA khi truy vấn đổi
  useEffect(() => {
    setCbetaPage(1);
  }, [cbetaRequestParams?.kieu, cbetaRequestParams?.q, cbetaRequestParams?.q2, cbetaRequestParams?.n]);

  // Tự động gọi /api/cbeta-search khi có từ khóa Hán (hoặc từ khóa Việt/Pāli/Phạn/Anh ánh xạ được sang Hán)
  useEffect(() => {
    if (!cbetaRequestParams) {
      setCbetaData(null);
      setCbetaLoading(false);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setCbetaLoading(true);
      const sp = new URLSearchParams({
        kieu: cbetaRequestParams.kieu,
        q: cbetaRequestParams.q,
        q2: cbetaRequestParams.q2,
        n: String(cbetaRequestParams.n),
        rows: "10",
        start: String((cbetaPage - 1) * 10),
      });
      fetch(`/api/cbeta-search?${sp.toString()}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: CbetaSearchResponse) => setCbetaData(d))
        .catch((e) => {
          if (e?.name !== "AbortError") {
            setCbetaData({ error: "Chưa liên lạc được với máy tìm kiếm CBETA." });
          }
        })
        .finally(() => setCbetaLoading(false));
    }, 320);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [cbetaRequestParams, cbetaPage]);

  const results = useMemo(() => {
    const qn = resolved.normalized;
    const generalTerms = crossLang ? resolved.expandedTerms : qn ? [qn] : [];

    const termCandidates = (rawTerm: string) => {
      const r = resolveMultilingualQuery(rawTerm, db.dictionary);
      return crossLang ? r.expandedTerms : r.normalized ? [r.normalized] : [];
    };

    const hitStr = (raw: string) => {
      const h = normalizeSearchText(raw);
      if (!h) return false;
      if (mode === "general") {
        return generalTerms.length > 0 && generalTerms.some((t) => h.includes(t));
      }
      if (mode === "advanced") {
        let ok = true;
        let hasAny = false;
        advRows.forEach((r, i) => {
          const cands = termCandidates(r.term);
          if (!cands.length) return;
          hasAny = true;
          const has = cands.some((t) => h.includes(t));
          ok = i === 0 ? has : r.op === "AND" ? ok && has : r.op === "OR" ? ok || has : ok && !has;
        });
        return hasAny && ok;
      }
      const c1 = termCandidates(near1);
      const c2 = termCandidates(near2);
      if (!c1.length || !c2.length) return false;
      for (const t1 of c1) {
        const idx1 = h.indexOf(t1);
        if (idx1 < 0) continue;
        for (const t2 of c2) {
          const idx2 = h.indexOf(t2);
          if (idx2 >= 0 && Math.abs(idx1 - idx2) <= nearDist + Math.max(t1.length, t2.length)) {
            return true;
          }
        }
      }
      return false;
    };

    const allowField = (code: LangScope) => langScope === "all" || langScope === code;

    const textHits: { sutra: SutraWork; para: SutraParagraph; fields: { l: string; code: LangScope; t: string }[] }[] = [];
    const titleHits: SutraWork[] = [];
    const noteHits: { sutra: SutraWork; para: SutraParagraph; nb: string }[] = [];

    sutras.forEach((s) => {
      if (hitStr(`${s.id} ${s.titleVn} ${s.titleHan} ${s.translator}`)) titleHits.push(s);
      const tr = s.translations[0] || null;
      s.paragraphs.forEach((p) => {
        const vn = tr?.paragraphs[p.id]?.text || "";
        const allFields: { l: string; code: LangScope; t: string }[] = [
          { l: "Tiếng Việt", code: "vi", t: vn },
          { l: "Hán văn", code: "zh", t: p.han },
          { l: "Hán–Việt", code: "vi", t: p.hv },
          { l: "Pāli", code: "pali", t: p.pali || "" },
          { l: "Phạn (Sanskrit)", code: "sanskrit", t: p.sanskrit || "" },
          { l: "English", code: "en", t: p.en || "" },
        ];
        const fields = allFields.filter((f) => f.t && allowField(f.code) && hitStr(f.t));

        if (fields.length) {
          textHits.push({ sutra: s, para: p, fields });
        }
        const nb =
          p.collations.map((c) => c.detail).join(" ") + " " + (tr?.paragraphs[p.id]?.note || "");
        if (nb.trim() && hitStr(nb)) noteHits.push({ sutra: s, para: p, nb });
      });
    });

    const catalogHits = catalogMuc.filter((m) =>
      hitStr(`${m.id} ${m.vol} ${m.han} ${m.vn} ${m.tacGia}`)
    );

    const dictHits: DictionaryEntry[] = db.dictionary.filter((d) => {
      if (langScope === "vi") return hitStr(`${d.hv} ${d.vn}`);
      if (langScope === "zh") return hitStr(`${d.han} ${d.hanSimp || ""}`);
      if (langScope === "pali") return hitStr(d.pali);
      if (langScope === "sanskrit") return hitStr(d.sanskrit);
      if (langScope === "en") return hitStr(d.en);
      return hitStr(`${d.hv} ${d.han} ${d.hanSimp || ""} ${d.pali} ${d.sanskrit} ${d.en} ${d.vn}`);
    });

    const bookHits = db.books.flatMap((b) =>
      b.pages
        .filter((pg) => {
          if (langScope === "zh") return hitStr(pg.zh || "");
          if (langScope === "en") return hitStr(pg.en || "");
          return hitStr(`${pg.chapter} ${pg.text} ${pg.zh || ""} ${pg.en || ""}`);
        })
        .map((pg) => ({ book: b, pg }))
    );

    return { textHits, titleHits, catalogHits, dictHits, noteHits, bookHits };
  }, [resolved, mode, advRows, near1, near2, nearDist, crossLang, langScope, sutras, db.books, db.dictionary, catalogMuc]);

  const catCounts: Record<string, number> = {};
  results.textHits.forEach((h) => {
    catCounts[h.sutra.categoryName] = (catCounts[h.sutra.categoryName] || 0) + 1;
  });

  const visibleTextHits = results.textHits.filter((h) => !catFacet || h.sutra.categoryName === catFacet);

  const hasEquivalents =
    resolved.equivalents.han.length > 0 ||
    resolved.equivalents.pali.length > 0 ||
    resolved.equivalents.sanskrit.length > 0 ||
    resolved.equivalents.en.length > 0 ||
    resolved.equivalents.vi.length > 0;

  return (
    <div className="max-w-[1340px] w-full mx-auto px-4 py-5 space-y-4 text-xs">
      <div className="rounded-xl bg-white border border-[#5F3D23] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap justify-between items-center gap-2 pb-2.5 border-b border-[#5F3D23]">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["general", "Tìm đa ngữ (5 ngôn ngữ)"],
                ["advanced", "Nâng cao (AND / OR / NOT)"],
                ["near", "Tìm gần nhau (NEAR)"],
              ] as [typeof mode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  mode === m ? "bg-[#8E1B22] text-white" : "bg-[#2A170D] border border-[#5F3D23] text-[#F3E6CC]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 font-semibold text-[#F2BE5C] cursor-pointer">
            <input
              type="checkbox"
              checked={crossLang}
              onChange={(e) => setCrossLang(e.target.checked)}
              className="accent-[#8E1B22]"
            />
            <span>Tự mở rộng 5 ngữ (Việt ↔ Hán ↔ Pāli ↔ Phạn ↔ Anh)</span>
          </label>
        </div>

        {/* Bộ lọc ngôn ngữ */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-bold text-[#CFB48E] mr-1">
            <Globe className="w-3.5 h-3.5 text-[#F2BE5C]" /> Ngôn ngữ:
          </span>
          {(
            [
              ["all", "Tất cả 5 ngữ"],
              ["vi", "Tiếng Việt"],
              ["zh", "Tiếng Trung (Phồn/Giản)"],
              ["pali", "Pāli"],
              ["sanskrit", "Phạn (IAST / Deva)"],
              ["en", "English"],
            ] as [LangScope, string][]
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setLangScope(code)}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
                langScope === code
                  ? "bg-[#8E1B22] border-[#F5C663] text-[#FFE7A8]"
                  : "bg-[#2A170D] border-[#5F3D23] text-[#F3E6CC] hover:border-[#E0A94A]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "general" && (
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập Tiếng Việt, Tiếng Trung (Phồn/Giản), Pāli, Phạn (IAST hoặc Devanāgarī) hoặc English..."
              className="flex-1 px-3 py-2 rounded-lg border border-[#5F3D23] text-sm"
            />
            <button
              type="button"
              onClick={() => setCbetaPage(1)}
              className="px-5 py-2 rounded-lg bg-[#8E1B22] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-4 h-4" /> Tìm kiếm
            </button>
          </div>
        )}

        {mode === "advanced" && (
          <div className="space-y-2">
            {advRows.map((row, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                {idx === 0 ? (
                  <span className="w-24 font-bold text-[#CFB48E]">Điều kiện 1</span>
                ) : (
                  <select
                    value={row.op}
                    onChange={(e) =>
                      setAdvRows((rows) => rows.map((r, i) => (i === idx ? { ...r, op: e.target.value } : r)))
                    }
                    className="w-24 px-2 py-1.5 rounded border border-[#5F3D23] font-mono"
                  >
                    {["AND", "OR", "NOT", "EXCLUDE"].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                )}
                <input
                  value={row.term}
                  onChange={(e) =>
                    setAdvRows((rows) => rows.map((r, i) => (i === idx ? { ...r, term: e.target.value } : r)))
                  }
                  placeholder="Việt, Hán (Phồn/Giản), Pāli, Phạn hoặc English..."
                  className="flex-1 px-3 py-1.5 rounded border border-[#5F3D23]"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => setAdvRows((r) => [...r, { op: "EXCLUDE", term: "" }])}
              className="px-3 py-1 rounded border border-[#5F3D23] bg-[#2A170D] font-semibold cursor-pointer"
            >
              + Thêm điều kiện Boolean
            </button>
          </div>
        )}

        {mode === "near" && (
          <div className="flex flex-wrap gap-2 items-center">
            <input
              value={near1}
              onChange={(e) => setNear1(e.target.value)}
              placeholder="Từ 1 (Việt/Hán/Pāli/Phạn/Anh)"
              className="px-3 py-1.5 rounded border border-[#5F3D23]"
            />
            <span className="font-mono font-bold text-[#F2BE5C]">NEAR /</span>
            <input
              type="number"
              value={nearDist}
              onChange={(e) => setNearDist(Number(e.target.value) || 12)}
              className="w-20 px-2 py-1.5 rounded border border-[#5F3D23] font-mono"
            />
            <input
              value={near2}
              onChange={(e) => setNear2(e.target.value)}
              placeholder="Từ 2 (Việt/Hán/Pāli/Phạn/Anh)"
              className="px-3 py-1.5 rounded border border-[#5F3D23]"
            />
          </div>
        )}

        {/* Gợi ý tra cứu 5 ngôn ngữ */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-[#CFB48E] font-semibold">Thử nhanh 5 ngữ:</span>
          {QUICK_SAMPLES.map((s) => (
            <button
              key={s.q}
              type="button"
              onClick={() => {
                setMode("general");
                setQuery(s.q);
              }}
              className="px-2 py-0.5 rounded-full bg-[#2A170D] hover:bg-[#8E1B22] text-[#F3E6CC] border border-[#5F3D23] cursor-pointer"
            >
              <span className="text-[#F2BE5C]">{s.lang}:</span> {s.label}
            </button>
          ))}
        </div>

        {/* Thanh ánh xạ thuật ngữ 5 ngữ */}
        {crossLang && hasEquivalents && mode === "general" && (
          <div className="p-2.5 rounded-lg bg-[#432817] border border-[#E0A94A]/30 text-[#F3E6CC] flex flex-wrap gap-x-4 gap-y-1">
            <span className="font-bold text-[#F2BE5C]">Ánh xạ 5 ngữ:</span>
            {resolved.equivalents.han.length > 0 && (
              <span>
                Hán: <strong className="han-text text-[#FFE7A8]">{resolved.equivalents.han.slice(0, 4).join(" · ")}</strong>
              </span>
            )}
            {resolved.equivalents.pali.length > 0 && (
              <span>
                Pāli: <strong className="text-[#FFE7A8]">{resolved.equivalents.pali.slice(0, 3).join(" · ")}</strong>
              </span>
            )}
            {resolved.equivalents.sanskrit.length > 0 && (
              <span>
                Phạn: <strong className="text-[#FFE7A8]">{resolved.equivalents.sanskrit.slice(0, 3).join(" · ")}</strong>{" "}
                <span className="text-[#CFB48E]">({iastToDevanagari(resolved.equivalents.sanskrit[0])})</span>
              </span>
            )}
            {resolved.equivalents.en.length > 0 && (
              <span>
                Anh: <strong className="text-[#FFE7A8]">{resolved.equivalents.en.slice(0, 3).join(" · ")}</strong>
              </span>
            )}
            {resolved.equivalents.vi.length > 0 && (
              <span>
                Việt: <strong className="text-[#FFE7A8]">{resolved.equivalents.vi.slice(0, 3).join(" · ")}</strong>
              </span>
            )}
          </div>
        )}
      </div>

      <a
        href={`/tra-cuu-cbeta?q=${encodeURIComponent(cbetaRequestParams?.q || query.trim())}`}
        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-[#E0A94A]/40 bg-[#432817] font-bold text-[#F2BE5C] hover:border-[#F5C663]"
      >
        <span>
          Mở trang tra cứu chuyên sâu toàn tạng CBETA
          {cbetaRequestParams?.q ? ` cho “${cbetaRequestParams.q}”` : ""} ▸
        </span>
        <span className="text-[11px] font-normal text-[#CFB48E]">Hỗ trợ Phồn thể, Giản thể, Việt, Pāli, Phạn, Anh</span>
      </a>

      {/* Result Tabs + Facets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <aside className="lg:col-span-3 rounded-xl bg-white border border-[#5F3D23] p-3.5 space-y-2 h-fit">
          <div className="flex justify-between items-center pb-1.5 border-b border-[#5F3D23]">
            <strong className="text-[#F2BE5C] uppercase">Bộ lọc Bộ loại</strong>
            {catFacet && (
              <button type="button" onClick={() => setCatFacet(null)} className="text-[#F2BE5C] font-semibold cursor-pointer">
                Xóa lọc
              </button>
            )}
          </div>
          {Object.entries(catCounts).length > 0 ? (
            Object.entries(catCounts).map(([cat, cnt]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFacet((prev) => (prev === cat ? null : cat))}
                className={`w-full px-2.5 py-1.5 rounded flex justify-between cursor-pointer ${
                  catFacet === cat ? "bg-[#8E1B22] text-white font-bold" : "hover:bg-[#432817]"
                }`}
              >
                <span>{cat}</span>
                <span className="font-mono">{cnt}</span>
              </button>
            ))
          ) : (
            <p className="text-[#CFB48E] text-[11px]">
              Gợi ý: chuyển sang tab <strong>Toàn tạng CBETA</strong> hoặc <strong>Tên kinh · 26 Tạng</strong> để xem kết quả trên toàn bộ 4.921 bộ kinh.
            </p>
          )}
        </aside>

        <div className="lg:col-span-9 space-y-3">
          <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-[#5F3D23]">
            {(
              [
                ["text", `Kinh văn trên trang (${results.textHits.length})`],
                [
                  "cbeta",
                  `Toàn tạng CBETA (${cbetaLoading ? "..." : cbetaData?.num_found ?? 0})`,
                ],
                ["title", `Tên kinh · 26 Tạng (${results.titleHits.length + results.catalogHits.length})`],
                ["dict", `Từ điển 5 ngữ (${results.dictHits.length})`],
                ["books", `Sách (${results.bookHits.length})`],
                ["notes", `Hiệu chú (${results.noteHits.length})`],
              ] as [typeof resTab, string][]
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setResTab(t)}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  resTab === t ? "bg-[#8E1B22] text-white" : "text-[#CFB48E] hover:bg-[#2A170D]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* TAB 1: KINH VĂN TRÊN TRANG */}
          {resTab === "text" &&
            (visibleTextHits.length ? (
              visibleTextHits.map((h, i) => (
                <div key={i} className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-2 shadow-xs">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#F2BE5C]">{h.sutra.id}</span>{" "}
                      <strong className="text-sm sutra-serif">{h.sutra.titleVn}</strong>{" "}
                      <span className="han-text text-[#CFB48E]">{h.sutra.titleHan}</span>{" "}
                      <span className="line-anchor">[{h.para.anchor}]</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSutra(h.sutra.id, h.para.id)}
                      className="px-3 py-1 rounded bg-[#8E1B22] text-white font-semibold cursor-pointer"
                    >
                      Mở đoạn kinh ▸
                    </button>
                  </div>
                  {h.fields.map((f, j) => (
                    <div key={j} className="p-2.5 rounded-lg bg-[#2A170D] border-l-4 border-[#E0A94A]">
                      <strong className="text-[#F2BE5C]">[{f.l}]</strong>{" "}
                      <span className={f.code === "zh" ? "han-text text-sm" : ""}>{f.t}</span>
                    </div>
                  ))}
                </div>
              ))
            ) : (
              <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E] space-y-2">
                <p>Không thấy kết quả trong nhóm kinh đã dịch Việt trên trang.</p>
                {cbetaData && (cbetaData.num_found ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => setResTab("cbeta")}
                    className="px-4 py-2 rounded-lg bg-[#8E1B22] text-white font-bold cursor-pointer"
                  >
                    Xem {cbetaData.num_found?.toLocaleString("vi-VN")} kết quả trên Toàn tạng CBETA ▸
                  </button>
                )}
              </div>
            ))}

          {/* TAB 2: TOÀN TẠNG CBETA (TRỰC TIẾP TỪ CBDATA) */}
          {resTab === "cbeta" && (
            <div className="space-y-3">
              {!cbetaRequestParams ? (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                  Nhập chữ Hán (Phồn thể hoặc Giản thể) hoặc thuật ngữ Phật học bằng Tiếng Việt, Pāli, Phạn, English để tra cứu trực tiếp toàn bộ Đại Tạng CBETA.
                </div>
              ) : cbetaLoading ? (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#F2BE5C] font-semibold">
                  Đang tra cứu toàn tạng CBETA cho “{cbetaRequestParams.q}”...
                </div>
              ) : cbetaData?.error ? (
                <div className="p-4 bg-white rounded-xl border border-[#8E1B22] text-[#F0A94B]">
                  {cbetaData.error}
                </div>
              ) : cbetaData && (cbetaData.results?.length || 0) > 0 ? (
                <>
                  <div className="p-3 rounded-xl bg-[#432817] border border-[#E0A94A]/30 flex flex-wrap justify-between items-center gap-2">
                    <div>
                      Truy vấn CBETA:{" "}
                      <strong className="han-text text-[#FFE7A8]">{cbetaData.queryUsed || cbetaRequestParams.q}</strong>
                      {resolved.mappedFromNonCjk && mode === "general" && (
                        <span className="text-[#CFB48E]"> (tự chuyển từ “{query}”)</span>
                      )}
                    </div>
                    <div className="font-bold text-[#F2BE5C]">
                      {(cbetaData.num_found || 0).toLocaleString("vi-VN")} quyển
                      {cbetaData.total_term_hits ? ` · ${cbetaData.total_term_hits.toLocaleString("vi-VN")} lần xuất hiện` : ""}
                    </div>
                  </div>
                  {cbetaData.results!.map((r, i) => (
                    <div key={`${r.work}-${r.juan}-${i}`} className="p-3.5 rounded-xl bg-white border border-[#5F3D23] space-y-1.5">
                      <div className="flex flex-wrap justify-between items-baseline gap-2">
                        <a
                          href={r.href}
                          target={r.isExternal ? "_blank" : undefined}
                          rel={r.isExternal ? "noopener noreferrer" : undefined}
                          className="font-bold text-sm hover:underline"
                        >
                          <span className="font-mono text-[#F2BE5C]">{r.work}</span>{" "}
                          <span className="han-text text-[#F3E6CC]">{r.title}</span>
                          <span className="text-[#CFB48E] font-normal">
                            {" "}· quyển {r.juan}
                            {r.term_hits ? ` · ${r.term_hits} lần` : ""}
                          </span>
                          {r.isExternal && <ExternalLink className="inline w-3 h-3 ml-1 text-[#F2BE5C]" />}
                        </a>
                        <span className="text-[11px] text-[#CFB48E]">{r.byline}</span>
                      </div>
                      {r.kwics.map((k, j) => (
                        <a
                          key={j}
                          href={k.href}
                          target={r.isExternal ? "_blank" : undefined}
                          rel={r.isExternal ? "noopener noreferrer" : undefined}
                          className="flex gap-3 p-1.5 rounded bg-[#2A170D] hover:bg-[#432817]"
                        >
                          <span className="font-mono text-[#F2BE5C] shrink-0">{k.lb}</span>
                          <span className="han-text text-sm text-[#F3E6CC]">
                            <RenderKwic s={k.kwic} />
                          </span>
                        </a>
                      ))}
                    </div>
                  ))}
                  <div className="flex items-center gap-3">
                    {cbetaPage > 1 && (
                      <button
                        type="button"
                        onClick={() => setCbetaPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] cursor-pointer"
                      >
                        ◂ Trang trước
                      </button>
                    )}
                    <span className="text-[#CFB48E]">Trang {cbetaPage}</span>
                    {(cbetaData.num_found || 0) > cbetaPage * 10 && (
                      <button
                        type="button"
                        onClick={() => setCbetaPage((p) => p + 1)}
                        className="px-3 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] cursor-pointer"
                      >
                        Trang sau ▸
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                  Không tìm thấy kết quả trên toàn tạng CBETA cho “{cbetaRequestParams.q}”.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TÊN KINH (KHO VIỆT + MỤC LỤC 26 TẠNG CBETA) */}
          {resTab === "title" && (
            <div className="space-y-2.5">
              {results.titleHits.map((s) => (
                <div key={`s-${s.id}`} className="p-3.5 rounded-xl bg-white border border-[#5F3D23] flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <span className="font-mono font-bold text-[#F2BE5C]">{s.id}</span>{" "}
                    <strong>{s.titleVn}</strong>{" "}
                    <span className="han-text text-[#CFB48E]">{s.titleHan}</span>
                  </div>
                  <button type="button" onClick={() => onOpenSutra(s.id)} className="px-3 py-1 rounded bg-[#8E1B22] text-white font-semibold cursor-pointer">
                    Mở bản dịch Việt
                  </button>
                </div>
              ))}
              {results.catalogHits.slice(0, 100).map((m) => (
                <a
                  key={`c-${m.id}`}
                  href={`/dai-tang/${m.id}?quyen=${m.juans[0] || 1}`}
                  className="p-3 rounded-xl bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] flex flex-wrap justify-between items-center gap-2"
                >
                  <div>
                    <span className="font-mono font-bold text-[#F2BE5C]">{m.id}</span>{" "}
                    <span className="px-1.5 py-0.5 rounded bg-[#4A1A0C] text-[#FFE7A8] font-mono text-[10px]">{m.vol}</span>{" "}
                    {m.chiMucLuc && (
                      <span className="px-1.5 py-0.5 rounded bg-[#5F3D23] text-[#FFE7A8] text-[10px] font-bold">
                        CBETA Online ↗
                      </span>
                    )}{" "}
                    <span className="han-text text-sm">{m.han}</span>{" "}
                    {m.vn && <strong>{m.vn}</strong>}
                  </div>
                  <span className="text-[#CFB48E]">
                    {m.tacGia ? `${m.tacGia} · ` : ""}{m.juans.length} quyển
                  </span>
                </a>
              ))}
              {!results.titleHits.length && !results.catalogHits.length && (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                  Không tìm thấy tên kinh phù hợp trong 26 Tạng.
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TỪ ĐIỂN 5 NGỮ */}
          {resTab === "dict" &&
            (results.dictHits.length ? (
              results.dictHits.map((d) => (
                <div key={d.id} className="p-4 rounded-xl bg-white border border-[#5F3D23] space-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <strong className="text-sm text-[#F2BE5C]">{d.hv}</strong>
                    <span className="han-text text-sm font-bold">{d.han}</span>
                    {d.pali && <span className="px-2 py-0.5 rounded bg-[#2A170D] text-[#FFE7A8]">Pāli: {d.pali}</span>}
                    {d.sanskrit && (
                      <span className="px-2 py-0.5 rounded bg-[#2A170D] text-[#FFE7A8]">
                        Phạn: {d.sanskrit} ({iastToDevanagari(d.sanskrit)})
                      </span>
                    )}
                    {d.en && <span className="px-2 py-0.5 rounded bg-[#432817] text-[#F3E6CC]">EN: {d.en}</span>}
                  </div>
                  <p className="leading-relaxed text-[#F3E6CC]">{d.vn}</p>
                  {d.refs?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {d.refs.map((ref, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onOpenSutra(ref.sutraId, ref.paraId)}
                          className="px-2 py-0.5 rounded bg-[#8E1B22] text-white text-[11px] cursor-pointer"
                        >
                          {ref.label} ▸
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                Chưa có mục từ khớp trong Đại Từ Điển 5 ngữ.
              </div>
            ))}

          {/* TAB 5: SÁCH */}
          {resTab === "books" &&
            (results.bookHits.length ? (
              results.bookHits.map((x, i) => (
                <div key={i} className="p-3.5 rounded-xl bg-white border border-[#5F3D23] space-y-1">
                  <strong className="text-[#F2BE5C]">{x.book.title}</strong> · trang {x.pg.page} · {x.book.author}
                  <div className="leading-relaxed">{x.pg.text}</div>
                  {x.pg.zh && <div className="han-text text-[#CFB48E]">{x.pg.zh}</div>}
                  {x.pg.en && <div className="italic text-[#CFB48E]">{x.pg.en}</div>}
                </div>
              ))
            ) : (
              <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                Không tìm thấy kết quả trong Thư viện Sách.
              </div>
            ))}

          {/* TAB 6: HIỆU CHÚ */}
          {resTab === "notes" &&
            (results.noteHits.length ? (
              results.noteHits.map((n, i) => (
                <div key={i} className="p-3.5 rounded-xl bg-white border border-[#5F3D23]">
                  <strong className="text-[#F2BE5C]">{n.sutra.id} [{n.para.anchor}]</strong>: {n.nb}
                </div>
              ))
            ) : (
              <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                Không tìm thấy kết quả trong Hiệu chú &amp; Khảo dị.
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
