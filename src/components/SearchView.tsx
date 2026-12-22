"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, Globe, ExternalLink, SlidersHorizontal, Download, Filter, X } from "lucide-react";
import { ALL_CANONS } from "@/lib/constants";
import { formatCategoryLabel, formatCreatorLabel, formatDynastyLabel } from "@/lib/cbeta-labels";
import { devanagariToIast, hasCjk, iastToDevanagari, normalizeSearchText, simpToTrad } from "@/lib/indic";
import { resolveMultilingualQuery } from "@/lib/multilingual-search";
import type { MucKinh } from "@/lib/daitang";
import type { DictionaryEntry, SutraParagraph, SutraWork, TueMinhDatabase } from "@/types/tueminh";
import { TermStatsChart } from "./TermStatsChart";

interface SearchViewProps {
  db: TueMinhDatabase;
  initialQuery: string;
  onOpenSutra: (sid: string, pid?: string) => void;
}

type LangScope = "all" | "vi" | "zh" | "pali" | "sanskrit" | "en";
type ResTab = "text" | "cbeta" | "suttacentral" | "cbetaNotes" | "similar" | "title" | "dict" | "books" | "notes";
type CbetaOrder = "" | "term_hits" | "work" | "canon_order" | "time_from" | "time_to";

interface SuttaCentralResponse {
  queryUsed?: string;
  lang?: string;
  total?: number;
  dictionary?: { word: string; grammar: string; definition: string; href: string }[];
  results?: {
    acronym: string;
    uid: string;
    title: string;
    author: string;
    lang: string;
    fullLang: string;
    isRoot: boolean;
    isInternal?: boolean;
    href: string;
    snippets: string[];
  }[];
  error?: string;
}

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
  category: string;
  dynasty: string;
  timeFrom: number | null;
  timeTo: number | null;
  term_hits: number;
  href: string;
  isExternal: boolean;
  notePlace?: string;
  lb?: string;
  content?: string;
  score?: number | null;
  highlight?: string;
  kwics: CbetaKwic[];
}

interface CbetaFacets {
  canon: { canon: string; canon_name: string; docs: number; hits: number }[];
  category: { category_id: number; category_name: string; docs: number; hits: number }[];
  work: { work: string; title: string; docs: number; hits: number }[];
  creator: { creator_id: string; creator_name: string; docs: number; hits: number }[];
  dynasty: { dynasty: string; docs: number; hits: number }[];
}

interface CbetaSearchResponse {
  queryUsed?: string;
  num_found?: number;
  total_term_hits?: number;
  results?: CbetaResultItem[];
  facets?: CbetaFacets;
  variants?: { q: string; hits: number }[];
  synonyms?: string[];
  hint?: string;
  error?: string;
}

interface AppliedFacets {
  canon: string[];
  category: string[];
  work: string[];
  creator: string[];
  dynasty: string[];
}

const EMPTY_FACETS: AppliedFacets = { canon: [], category: [], work: [], creator: [], dynasty: [] };

let cachedCatalogMuc: MucKinh[] | null = null;

function RenderMarked({ s }: { s: string }) {
  const clean = String(s || "").replace(/<(?!\/?(?:mark|em)\b)[^>]+>/gi, "");
  return (
    <>
      {clean.split(/<(?:mark|em)>|<\/(?:mark|em)>/i).map((part, i) =>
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

function csvEscape(v: string | number | null | undefined): string {
  const s = String(v ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

function downloadCsv(filename: string, rows: string[][]) {
  const bom = "\uFEFF";
  const csv = bom + rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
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
  const [resTab, setResTab] = useState<ResTab>("cbeta");
  const [catFacet, setCatFacet] = useState<string | null>(null);

  // Cài đặt tìm kiếm CBETA (搜尋設定)
  const [showSettings, setShowSettings] = useState(false);
  const [around, setAround] = useState(30);
  const [showVariants, setShowVariants] = useState(true);
  const [showSynonyms, setShowSynonyms] = useState(true);

  // Phạm vi & Sắp xếp CBETA
  const [scopeCanon, setScopeCanon] = useState("");
  const [scopeWorksInput, setScopeWorksInput] = useState("");
  const [cbetaOrder, setCbetaOrder] = useState<CbetaOrder>("");

  // Facet CBETA (nháp vs đã áp dụng, giống CBETA Online)
  const [appliedFacets, setAppliedFacets] = useState<AppliedFacets>(EMPTY_FACETS);
  const [draftFacets, setDraftFacets] = useState<AppliedFacets>(EMPTY_FACETS);
  const [openFacetGroup, setOpenFacetGroup] = useState<Record<string, boolean>>({
    canon: true,
    category: true,
    work: true,
    creator: false,
    dynasty: false,
  });

  // Danh mục 26 Tạng (4.921 bộ)
  const [catalogMuc, setCatalogMuc] = useState<MucKinh[]>(cachedCatalogMuc || []);

  // Dữ liệu CBETA: Toàn văn, Hiệu chú, Câu tương đồng
  const [cbetaData, setCbetaData] = useState<CbetaSearchResponse | null>(null);
  const [cbetaLoading, setCbetaLoading] = useState(false);
  const [cbetaPage, setCbetaPage] = useState(1);

  const [cbetaNotesData, setCbetaNotesData] = useState<CbetaSearchResponse | null>(null);
  const [cbetaNotesLoading, setCbetaNotesLoading] = useState(false);
  const [cbetaNotesPage, setCbetaNotesPage] = useState(1);

  const [similarData, setSimilarData] = useState<CbetaSearchResponse | null>(null);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [similarPage, setSimilarPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [searchTick, setSearchTick] = useState(0);

  useEffect(() => {
    if (!showSettings && !mobileFilterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowSettings(false);
        setMobileFilterOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showSettings, mobileFilterOpen]);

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

  // Dữ liệu Kinh Pāli & Nikāya (SuttaCentral) chạy song song với CBETA
  const [scLang, setScLang] = useState<"en" | "pli" | "vi">("en");
  const [scData, setScData] = useState<SuttaCentralResponse | null>(null);
  const [scLoading, setScLoading] = useState(false);
  const [scPage, setScPage] = useState(1);

  const scQuery = useMemo(() => {
    const raw = query.trim();
    if (!raw) return "";
    // Nếu gõ tiếng Anh / Pāli / Phạn / tiếng Việt (có dấu hoặc không dấu)
    if (!hasCjk(raw)) {
      if (scLang === "pli") {
        if (resolved.equivalents.pali.length > 0 && crossLang) return resolved.equivalents.pali[0];
        return devanagariToIast(raw);
      }
      if (scLang === "en") {
        if (crossLang && (resolved.equivalents.en.length > 0 || resolved.equivalents.pali.length > 0)) {
          const exactEn = resolved.equivalents.en.find((e) => e.toLowerCase() === raw.toLowerCase());
          if (exactEn) return exactEn;
          return resolved.equivalents.en[0] || resolved.equivalents.pali[0] || raw;
        }
        return devanagariToIast(raw);
      }
      if (scLang === "vi" && crossLang && resolved.equivalents.vi.length > 0) {
        return resolved.equivalents.vi[0];
      }
      return raw;
    }
    // Nếu gõ chữ Hán -> ánh xạ sang Pāli hoặc English tương ứng để tra song song SuttaCentral
    if (!crossLang) return "";
    if (scLang === "pli") return resolved.equivalents.pali[0] || resolved.equivalents.sanskrit[0] || "";
    if (scLang === "vi") return resolved.equivalents.vi[0] || "";
    return resolved.equivalents.en[0] || resolved.equivalents.pali[0] || "";
  }, [query, scLang, resolved.equivalents, crossLang]);

  useEffect(() => {
    setScPage(1);
  }, [scQuery, scLang]);

  useEffect(() => {
    if (!scQuery) {
      setScData(null);
      setScLoading(false);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setScLoading(true);
      const sp = new URLSearchParams({
        q: scQuery,
        lang: scLang,
        limit: "10",
        offset: String((scPage - 1) * 10),
      });
      fetch(`/api/suttacentral-search?${sp.toString()}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: SuttaCentralResponse) => setScData(d))
        .catch((e) => {
          if (e?.name !== "AbortError") {
            setScData({ error: "Chưa liên lạc được với SuttaCentral." });
          }
        })
        .finally(() => setScLoading(false));
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [scQuery, scLang, scPage]);

  // Chuỗi Hán dùng để truy vấn CBETA theo từng chế độ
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

  // Hợp nhất phạm vi thanh trên + Facet đã áp dụng
  const effectiveCanon = useMemo(() => {
    const set = new Set<string>(appliedFacets.canon);
    if (scopeCanon) set.add(scopeCanon);
    return Array.from(set).join(",");
  }, [appliedFacets.canon, scopeCanon]);

  const effectiveWorks = useMemo(() => {
    const set = new Set<string>(appliedFacets.work);
    scopeWorksInput
      .split(/[\s,;]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .forEach((w) => set.add(w));
    return Array.from(set).join(",");
  }, [appliedFacets.work, scopeWorksInput]);

  const effectiveCategory = appliedFacets.category.join(",");
  const effectiveCreator = appliedFacets.creator.join(",");
  const effectiveDynasty = appliedFacets.dynasty.join(",");

  const activeFilterCount =
    appliedFacets.canon.length +
    appliedFacets.category.length +
    appliedFacets.work.length +
    appliedFacets.creator.length +
    appliedFacets.dynasty.length +
    (scopeCanon ? 1 : 0) +
    (scopeWorksInput.trim() ? 1 : 0);

  const hasDraftChanges = JSON.stringify(draftFacets) !== JSON.stringify(appliedFacets);

  const toggleDraftFacet = (group: keyof AppliedFacets, value: string) => {
    setDraftFacets((prev) => {
      const list = prev[group];
      const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
      return { ...prev, [group]: next };
    });
  };

  const applyFacetFilters = () => {
    setAppliedFacets(draftFacets);
    setCbetaPage(1);
    setCbetaNotesPage(1);
  };

  const clearAllCbetaFilters = () => {
    setScopeCanon("");
    setScopeWorksInput("");
    setAppliedFacets(EMPTY_FACETS);
    setDraftFacets(EMPTY_FACETS);
    setCbetaPage(1);
    setCbetaNotesPage(1);
  };

  // Reset trang & tab phụ khi từ khóa chính thay đổi (B15)
  useEffect(() => {
    setCbetaPage(1);
    setCbetaNotesPage(1);
    setSimilarPage(1);
    setCbetaNotesData(null);
    setSimilarData(null);
  }, [cbetaRequestParams?.kieu, cbetaRequestParams?.q, cbetaRequestParams?.q2, cbetaRequestParams?.n]);

  // 1. Gọi CBETA Toàn văn + Facet + Dị thể tự + Từ đồng nghĩa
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
        tab: "all",
        kieu: cbetaRequestParams.kieu,
        q: cbetaRequestParams.q,
        q2: cbetaRequestParams.q2,
        n: String(cbetaRequestParams.n),
        rows: "10",
        start: String((cbetaPage - 1) * 10),
        around: String(around),
        withMeta: cbetaPage === 1 ? "1" : "0",
      });
      if (cbetaOrder) sp.set("order", cbetaOrder);
      if (effectiveCanon) sp.set("canon", effectiveCanon);
      if (effectiveCategory) sp.set("category", effectiveCategory);
      if (effectiveCreator) sp.set("creator", effectiveCreator);
      if (effectiveDynasty) sp.set("dynasty", effectiveDynasty);
      if (effectiveWorks) sp.set("works", effectiveWorks);

      fetch(`/api/cbeta-search?${sp.toString()}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: CbetaSearchResponse) => {
          setCbetaData((prev) => ({
            ...d,
            facets: cbetaPage === 1 ? d.facets : d.facets || prev?.facets,
            variants: cbetaPage === 1 ? (d.variants || []) : (d.variants ?? prev?.variants),
            synonyms: cbetaPage === 1 ? (d.synonyms || []) : (d.synonyms ?? prev?.synonyms),
          }));
        })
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
  }, [
    cbetaRequestParams,
    cbetaPage,
    around,
    cbetaOrder,
    effectiveCanon,
    effectiveCategory,
    effectiveCreator,
    effectiveDynasty,
    effectiveWorks,
    searchTick,
  ]);

  // 2. Gọi CBETA Hiệu chú & Giáp chú (khi mở tab cbetaNotes)
  useEffect(() => {
    if (resTab !== "cbetaNotes" || !cbetaRequestParams) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setCbetaNotesLoading(true);
      const sp = new URLSearchParams({
        tab: "notes",
        kieu: cbetaRequestParams.kieu,
        q: cbetaRequestParams.q,
        q2: cbetaRequestParams.q2,
        n: String(cbetaRequestParams.n),
        rows: "15",
        start: String((cbetaNotesPage - 1) * 15),
      });
      if (effectiveCanon) sp.set("canon", effectiveCanon);
      if (effectiveCategory) sp.set("category", effectiveCategory);
      if (effectiveCreator) sp.set("creator", effectiveCreator);
      if (effectiveDynasty) sp.set("dynasty", effectiveDynasty);
      if (effectiveWorks) sp.set("works", effectiveWorks);

      fetch(`/api/cbeta-search?${sp.toString()}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: CbetaSearchResponse) => setCbetaNotesData(d))
        .catch((e) => {
          if (e?.name !== "AbortError") {
            setCbetaNotesData({ error: "Chưa tải được Hiệu chú & Giáp chú từ CBETA." });
          }
        })
        .finally(() => setCbetaNotesLoading(false));
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [
    resTab,
    cbetaRequestParams,
    cbetaNotesPage,
    effectiveCanon,
    effectiveCategory,
    effectiveCreator,
    effectiveDynasty,
    effectiveWorks,
  ]);

  // 3. Gọi CBETA Câu tương đồng (khi mở tab similar)
  useEffect(() => {
    if (resTab !== "similar" || !cbetaRequestParams) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setSimilarLoading(true);
      const sp = new URLSearchParams({
        tab: "similar",
        q: cbetaRequestParams.q,
        rows: "20",
      });
      if (effectiveCanon) sp.set("canon", effectiveCanon);
      if (effectiveCategory) sp.set("category", effectiveCategory);
      if (effectiveCreator) sp.set("creator", effectiveCreator);
      if (effectiveDynasty) sp.set("dynasty", effectiveDynasty);
      if (effectiveWorks) sp.set("works", effectiveWorks);

      fetch(`/api/cbeta-search?${sp.toString()}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: CbetaSearchResponse) => setSimilarData(d))
        .catch((e) => {
          if (e?.name !== "AbortError") {
            setSimilarData({ error: "Chưa tải được Câu tương đồng từ CBETA." });
          }
        })
        .finally(() => setSimilarLoading(false));
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [
    resTab,
    cbetaRequestParams,
    effectiveCanon,
    effectiveCategory,
    effectiveCreator,
    effectiveDynasty,
    effectiveWorks,
  ]);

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
      if (scopeCanon && s.canon !== scopeCanon) return;
      if (hitStr(`${s.id} ${s.titleVn} ${s.titleHan} ${s.translator}`)) titleHits.push(s);
      const tr = s.translations[0] || null;
      s.paragraphs.forEach((p) => {
        const vn = tr?.paragraphs[p.id]?.text || "";
        const allFields: { l: string; code: LangScope; t: string }[] = [
          { l: "Tiếng Việt", code: "vi", t: vn },
          { l: "Hán văn", code: "zh", t: p.han },
          { l: "Hán Việt", code: "vi", t: p.hv },
          { l: "Pāli", code: "pali", t: p.pali || "" },
          { l: "Phạn (Sanskrit)", code: "sanskrit", t: p.sanskrit || "" },
          { l: "English", code: "en", t: p.en || "" },
        ];
        const fields = allFields.filter((f) => f.t && allowField(f.code) && hitStr(f.t));
        if (fields.length) textHits.push({ sutra: s, para: p, fields });

        const nb =
          p.collations.map((c) => c.detail).join(" ") + " " + (tr?.paragraphs[p.id]?.note || "");
        if (nb.trim() && hitStr(nb)) noteHits.push({ sutra: s, para: p, nb });
      });
    });

    const catalogHits = catalogMuc.filter(
      (m) => (!scopeCanon || m.canon === scopeCanon) && hitStr(`${m.id} ${m.vol} ${m.han} ${m.vn} ${m.tacGia}`)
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
  }, [resolved, mode, advRows, near1, near2, nearDist, crossLang, langScope, scopeCanon, sutras, db.books, db.dictionary, catalogMuc]);

  const catCounts: Record<string, number> = {};
  results.textHits.forEach((h) => {
    catCounts[h.sutra.categoryName] = (catCounts[h.sutra.categoryName] || 0) + 1;
  });

  const visibleTextHits = results.textHits.filter((h) => !catFacet || h.sutra.categoryName === catFacet);

  const exportCbetaCsv = () => {
    const items = cbetaData?.results || [];
    if (!items.length) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://quanglam.net";
    const rows: string[][] = [
      ["Mã kinh", "Tên kinh", "Quyển", "Bộ loại", "Tác giả / Dịch giả", "Triều đại", "Mã dòng", "Ngữ cảnh (KWIC)", "Đường dẫn"],
    ];
    for (const r of items) {
      if (r.kwics.length) {
        for (const k of r.kwics) {
          const fullUrl = k.href.startsWith("http") ? k.href : `${origin}${k.href}`;
          rows.push([r.work, r.title, String(r.juan), r.category, r.byline, r.dynasty, k.lb, k.kwic.replace(/<\/?mark>/g, ""), fullUrl]);
        }
      } else {
        const fullUrl = r.href.startsWith("http") ? r.href : `${origin}${r.href}`;
        rows.push([r.work, r.title, String(r.juan), r.category, r.byline, r.dynasty, "", "", fullUrl]);
      }
    }
    downloadCsv(`cbeta-tra-cuu-${cbetaRequestParams?.q || "ket-qua"}.csv`, rows);
  };

  const hasEquivalents =
    resolved.equivalents.han.length > 0 ||
    resolved.equivalents.pali.length > 0 ||
    resolved.equivalents.sanskrit.length > 0 ||
    resolved.equivalents.en.length > 0 ||
    resolved.equivalents.vi.length > 0;

  const isCbetaTab = resTab === "cbeta" || resTab === "cbetaNotes" || resTab === "similar";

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

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 font-semibold text-[#F2BE5C] cursor-pointer">
              <input
                type="checkbox"
                checked={crossLang}
                onChange={(e) => setCrossLang(e.target.checked)}
                className="accent-[#8E1B22]"
              />
              <span>Mở rộng 5 ngữ</span>
            </label>
            <button
              type="button"
              onClick={() => setShowSettings((s) => !s)}
              className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${
                showSettings ? "bg-[#8E1B22] border-[#F5C663] text-white" : "bg-[#2A170D] border-[#5F3D23] text-[#F2BE5C]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Cài đặt tìm kiếm
            </button>
          </div>
        </div>

        {/* Cài đặt tìm kiếm chuẩn CBETA (搜尋設定) */}
        {showSettings && (
          <div className="p-3 rounded-lg bg-[#2A170D] border border-[#8E5B2D] flex flex-wrap items-center gap-4 text-[#F3E6CC]">
            <label className="flex items-center gap-2">
              <span className="font-bold text-[#F2BE5C]">Ngữ cảnh KWIC:</span>
              <input
                type="range"
                min={10}
                max={100}
                step={10}
                value={around}
                onChange={(e) => setAround(Number(e.target.value))}
                className="accent-[#8E1B22]"
              />
              <span className="font-mono text-[#FFE7A8] w-14">{around} chữ</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showVariants} onChange={(e) => setShowVariants(e.target.checked)} className="accent-[#8E1B22]" />
              <span>Gợi ý Dị thể tự (異體字)</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showSynonyms} onChange={(e) => setShowSynonyms(e.target.checked)} className="accent-[#8E1B22]" />
              <span>Gợi ý Từ đồng nghĩa CBETA (近義詞)</span>
            </label>
          </div>
        )}

        {/* Bộ lọc ngôn ngữ + Phạm vi nhanh */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-bold text-[#CFB48E] mr-1">
              <Globe className="w-3.5 h-3.5 text-[#F2BE5C]" /> Ngôn ngữ:
            </span>
            {(
              [
                ["all", "Tất cả 5 ngữ"],
                ["vi", "Việt"],
                ["zh", "Trung (Phồn/Giản)"],
                ["pali", "Pāli"],
                ["sanskrit", "Phạn (IAST/Deva)"],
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

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-bold text-[#CFB48E]">
              <Filter className="w-3.5 h-3.5 text-[#F2BE5C]" /> Phạm vi:
            </span>
            <select
              value={scopeCanon}
              onChange={(e) => {
                setScopeCanon(e.target.value);
                setCbetaPage(1);
                setCbetaNotesPage(1);
              }}
              className="px-2 py-1 rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC] text-[11px]"
            >
              <option value="">Toàn bộ 26 Tạng CBETA</option>
              {ALL_CANONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
            <input
              value={scopeWorksInput}
              onChange={(e) => {
                setScopeWorksInput(e.target.value);
                setCbetaPage(1);
              }}
              placeholder="Mã kinh (VD: T0251)"
              className="w-full sm:w-44 px-2.5 min-h-[40px] sm:min-h-0 py-1 rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC] text-[11px] font-mono"
            />
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllCbetaFilters}
                className="px-2 py-1 rounded bg-[#4A1C1C] text-[#FFE7A8] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" /> Xóa phạm vi ({activeFilterCount})
              </button>
            )}
          </div>
        </div>

        {mode === "general" && (
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập từ khóa Việt, Hán, Pāli, Phạn, Anh..."
              className="flex-1 min-w-0 px-3 min-h-[44px] rounded-lg border border-[#5F3D23] text-sm"
            />
            <button
              type="button"
              onClick={() => setCbetaPage(1)}
              className="px-4 sm:px-5 min-h-[44px] rounded-lg bg-[#8E1B22] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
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
                {advRows.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setAdvRows((rows) => rows.filter((_, i) => i !== idx))}
                    className="px-2 py-1 rounded border border-[#5F3D23] text-[#CFB48E] hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAdvRows((r) => [...r, { op: "EXCLUDE", term: "" }])}
                className="px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] font-semibold cursor-pointer"
              >
                + Thêm điều kiện
              </button>
              <button
                type="button"
                onClick={() => {
                  setCbetaPage(1);
                  setSearchTick((t) => t + 1);
                }}
                className="px-5 min-h-[44px] rounded-lg bg-[#8E1B22] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-4 h-4" /> Tìm kiếm
              </button>
            </div>
          </div>
        )}

        {mode === "near" && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2 items-center">
              <input
                value={near1}
                onChange={(e) => setNear1(e.target.value)}
                placeholder="Từ 1 (Việt/Hán/Pāli/Phạn/Anh)"
                className="flex-1 min-w-[140px] px-3 min-h-[44px] rounded-lg border border-[#5F3D23]"
              />
              <span className="font-mono font-bold text-[#F2BE5C]">NEAR /</span>
              <input
                type="number"
                min={1}
                max={30}
                value={nearDist}
                onChange={(e) => setNearDist(Number(e.target.value) || 12)}
                className="w-20 px-2 min-h-[44px] rounded-lg border border-[#5F3D23] font-mono"
              />
              <input
                value={near2}
                onChange={(e) => setNear2(e.target.value)}
                placeholder="Từ 2 (Việt/Hán/Pāli/Phạn/Anh)"
                className="flex-1 min-w-[140px] px-3 min-h-[44px] rounded-lg border border-[#5F3D23]"
              />
              <button
                type="button"
                onClick={() => {
                  setCbetaPage(1);
                  setSearchTick((t) => t + 1);
                }}
                className="px-5 min-h-[44px] rounded-lg bg-[#8E1B22] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" /> Tìm kiếm
              </button>
            </div>
            {(near1.trim() || near2.trim()) && (() => {
              const r1 = resolveMultilingualQuery(near1, db.dictionary);
              const r2 = resolveMultilingualQuery(near2, db.dictionary);
              const c1 = crossLang ? r1.cjkQuery : hasCjk(near1) ? simpToTrad(near1.trim()) : "";
              const c2 = crossLang ? r2.cjkQuery : hasCjk(near2) ? simpToTrad(near2.trim()) : "";
              return (
                <div className="p-2 rounded-lg bg-[#FFF8EB] border border-[#DFC9A4] text-[#4A250E] flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  <span className="font-bold text-[#8E1B22]">Chữ Hán tra CBETA:</span>
                  <span>
                    Ô 1 “{near1.trim() || "…"}” →{" "}
                    {c1 ? <strong className="han-text text-[#8E1B22]">{c1}</strong> : <em className="text-[#8A6D53]">chưa có ánh xạ Hán</em>}
                  </span>
                  <span>·</span>
                  <span>
                    Ô 2 “{near2.trim() || "…"}” →{" "}
                    {c2 ? <strong className="han-text text-[#8E1B22]">{c2}</strong> : <em className="text-[#8A6D53]">chưa có ánh xạ Hán</em>}
                  </span>
                </div>
              );
            })()}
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

        {/* Thanh ánh xạ 5 ngữ */}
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

        {/* Banner Gợi ý Dị thể tự (異體字) & Từ đồng nghĩa CBETA (近義詞) */}
        {((showVariants && (cbetaData?.variants?.length || 0) > 0) ||
          (showSynonyms && (cbetaData?.synonyms?.length || 0) > 0)) && (
          <div className="p-2.5 rounded-lg bg-[#2A170D] border border-[#8E5B2D] space-y-1.5">
            {showVariants && (cbetaData?.variants?.length || 0) > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-[#F2BE5C]">Dị thể tự CBETA (異體字):</span>
                {cbetaData!.variants!.map((v) => (
                  <button
                    key={v.q}
                    type="button"
                    onClick={() => {
                      setMode("general");
                      setQuery(v.q);
                      setResTab("cbeta");
                    }}
                    className="px-2 py-0.5 rounded bg-[#432817] hover:bg-[#8E1B22] border border-[#8E5B2D] text-[#FFE7A8] han-text cursor-pointer"
                  >
                    {v.q} <span className="font-mono text-[10px] text-[#CFB48E]">({v.hits})</span>
                  </button>
                ))}
              </div>
            )}
            {showSynonyms && (cbetaData?.synonyms?.length || 0) > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-[#F2BE5C]">Từ đồng nghĩa CBETA (近義詞):</span>
                {cbetaData!.synonyms!.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setMode("general");
                      setQuery(s);
                      setResTab("cbeta");
                    }}
                    className="px-2 py-0.5 rounded bg-[#1F120A] hover:bg-[#8E1B22] border border-[#5F3D23] text-[#F3E6CC] han-text cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Result Tabs + Facets Sidebar (D4: Kết quả lên trước trên điện thoại, Bộ lọc nằm trong nút Lọc dạng ngăn kéo) */}
      <div className="lg:hidden flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-[#8E1B22] text-white font-bold text-xs cursor-pointer shadow-xs"
        >
          <Filter className="w-4 h-4" />
          <span>Lọc &amp; Thống kê{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
        </button>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllCbetaFilters}
            className="px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-white text-[#8E1B22] font-bold text-xs cursor-pointer"
          >
            Xóa lọc
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <aside
          className={`${
            mobileFilterOpen
              ? "fixed inset-0 z-50 bg-black/55 flex lg:static lg:bg-transparent lg:block"
              : "hidden lg:block"
          } lg:col-span-3`}
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="w-full max-w-sm lg:max-w-none h-full lg:h-fit overflow-y-auto lg:overflow-visible rounded-none lg:rounded-xl bg-white border-r lg:border border-[#5F3D23] p-4 lg:p-3.5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lg:hidden flex items-center justify-between pb-2 border-b border-[#5F3D23]">
              <strong className="text-sm text-[#8E1B22]">Bộ lọc &amp; Thống kê</strong>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="px-3 min-h-[44px] min-w-[44px] rounded-lg bg-[#8E1B22] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-4 h-4" /> Đóng
              </button>
            </div>
          {isCbetaTab && cbetaData?.facets ? (
            <>
              <div className="flex justify-between items-center pb-1.5 border-b border-[#5F3D23]">
                <strong className="text-[#F2BE5C] uppercase">Thống kê CBETA</strong>
                {activeFilterCount > 0 && (
                  <button type="button" onClick={clearAllCbetaFilters} className="text-[#F0A94B] font-semibold cursor-pointer min-h-[36px]">
                    Xóa lọc
                  </button>
                )}
              </div>

              {(
                [
                  {
                    key: "canon" as const,
                    label: "Tạng kinh (刊本)",
                    items: cbetaData.facets.canon.map((x) => ({
                      val: x.canon,
                      name: `${x.canon} · ${x.canon_name}`,
                      hits: x.hits,
                    })),
                  },
                  {
                    key: "category" as const,
                    label: "Bộ loại (部類)",
                    items: cbetaData.facets.category.map((x) => ({
                      val: x.category_name,
                      name: formatCategoryLabel(x.category_name),
                      hits: x.hits,
                    })),
                  },
                  {
                    key: "work" as const,
                    label: "Bộ kinh (經典)",
                    items: cbetaData.facets.work.map((x) => ({
                      val: x.work,
                      name: `${x.work} ${x.title}`,
                      hits: x.hits,
                    })),
                  },
                  {
                    key: "creator" as const,
                    label: "Tác giả / Dịch giả (作譯者)",
                    items: cbetaData.facets.creator.map((x) => ({
                      val: x.creator_id,
                      name: formatCreatorLabel(x.creator_name),
                      hits: x.hits,
                    })),
                  },
                  {
                    key: "dynasty" as const,
                    label: "Triều đại (年代)",
                    items: cbetaData.facets.dynasty.map((x) => ({
                      val: x.dynasty,
                      name: formatDynastyLabel(x.dynasty),
                      hits: x.hits,
                    })),
                  },
                ]
              ).map((group) => (
                <div key={group.key} className="border-b border-[#5F3D23]/60 pb-2 last:border-b-0">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenFacetGroup((prev) => ({ ...prev, [group.key]: !prev[group.key] }))
                    }
                    className="w-full flex justify-between items-center font-bold text-[#F2BE5C] min-h-[40px] py-1 cursor-pointer"
                  >
                    <span>
                      {group.label}
                      {draftFacets[group.key].length > 0 && (
                        <span className="ml-1 px-1.5 py-0.2 rounded-full bg-[#8E1B22] text-white text-[10px]">
                          {draftFacets[group.key].length}
                        </span>
                      )}
                    </span>
                    <span>{openFacetGroup[group.key] ? "▾" : "▸"}</span>
                  </button>
                  {openFacetGroup[group.key] && (
                    <div className="space-y-1 lg:max-h-44 lg:overflow-y-auto pr-1 mt-1">
                      {group.items.map((item) => {
                        const checked = draftFacets[group.key].includes(item.val);
                        return (
                          <label
                            key={item.val}
                            className="flex items-center justify-between gap-1.5 px-1.5 py-1 rounded hover:bg-[#432817] cursor-pointer"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleDraftFacet(group.key, item.val)}
                                className="accent-[#8E1B22] shrink-0"
                              />
                              <span className="truncate han-text">{item.name}</span>
                            </span>
                            <span className="font-mono text-[10px] text-[#CFB48E] shrink-0">
                              {item.hits.toLocaleString("vi-VN")}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              {hasDraftChanges && (
                <div className="sticky bottom-0 pt-2 bg-white flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      applyFacetFilters();
                      setMobileFilterOpen(false);
                    }}
                    className="flex-1 min-h-[44px] py-1.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
                  >
                    Áp dụng lọc
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftFacets(appliedFacets)}
                    className="px-3 min-h-[44px] py-1.5 rounded-lg border border-[#5F3D23] text-[#CFB48E] cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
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
                    onClick={() => {
                      setCatFacet((prev) => (prev === cat ? null : cat));
                      setMobileFilterOpen(false);
                    }}
                    className={`w-full px-2.5 min-h-[44px] sm:min-h-[34px] rounded flex justify-between items-center cursor-pointer ${
                      catFacet === cat ? "bg-[#8E1B22] text-white font-bold" : "hover:bg-[#432817]"
                    }`}
                  >
                    <span>{cat}</span>
                    <span className="font-mono">{cnt}</span>
                  </button>
                ))
              ) : (
                <p className="text-[#CFB48E] text-[11px]">
                  Chuyển sang tab <strong>Toàn tạng CBETA</strong> để lọc thống kê theo 26 Tạng, 23 Bộ loại, Tác giả và Triều đại.
                </p>
              )}
            </>
          )}
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-3 min-w-0">
          <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-[#5F3D23]">
            {(
              [
                ["cbeta", `Toàn tạng CBETA (${cbetaLoading ? "..." : (cbetaData?.num_found ?? 0).toLocaleString("vi-VN")})`],
                ["suttacentral", `Kinh Pāli · Nikāya (${scLoading ? "..." : (scData?.total ?? 0).toLocaleString("vi-VN")})`],
                ["text", `Kho Việt (${results.textHits.length})`],
                ["cbetaNotes", `Hiệu chú CBETA (${cbetaNotesLoading ? "..." : cbetaNotesData?.num_found ?? "▸"})`],
                ["similar", `Câu tương đồng (${similarLoading ? "..." : similarData?.num_found ?? "▸"})`],
                ["title", `Tên kinh · 26 Tạng (${results.titleHits.length + results.catalogHits.length})`],
                ["dict", `Từ điển 5 ngữ (${results.dictHits.length})`],
                ["books", `Sách (${results.bookHits.length})`],
                ["notes", `Hiệu chú Việt (${results.noteHits.length})`],
              ] as [ResTab, string][]
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setResTab(t)}
                className={`px-3 min-h-[44px] sm:min-h-[36px] rounded-lg font-bold cursor-pointer ${
                  resTab === t ? "bg-[#8E1B22] text-white" : "text-[#CFB48E] hover:bg-[#2A170D]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* TAB: KINH PĀLI · NIKĀYA (SUTTACENTRAL) */}
          {resTab === "suttacentral" && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#432817] border border-[#E0A94A]/30 flex flex-wrap justify-between items-center gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-[#F2BE5C]">Nguồn SuttaCentral:</span>
                  {(
                    [
                      ["en", "English (Nikāya)"],
                      ["pli", "Pāli gốc (Root)"],
                      ["vi", "Tiếng Việt (Minh Châu)"],
                    ] as ["en" | "pli" | "vi", string][]
                  ).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setScLang(code)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
                        scLang === code
                          ? "bg-[#8E1B22] border-[#F5C663] text-[#FFE7A8]"
                          : "bg-[#2A170D] border-[#5F3D23] text-[#F3E6CC]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {scData && (scData.total || 0) > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#F2BE5C]">
                      {(scData.total || 0).toLocaleString("vi-VN")} kết quả cho “{scData.queryUsed || scQuery}”
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const rows: string[][] = [
                          ["Mã kinh", "Tên kinh", "Dịch giả / Nguồn", "Ngôn ngữ", "Trích đoạn", "Đường dẫn"],
                          ...(scData.results || []).map((r) => [
                            r.acronym,
                            r.title,
                            r.author || (r.isRoot ? "Pāli Root" : ""),
                            r.fullLang,
                            r.snippets.join(" | ").replace(/<\/?mark>/g, ""),
                            r.href,
                          ]),
                        ];
                        downloadCsv(`suttacentral-${scQuery || "ket-qua"}.csv`, rows);
                      }}
                      className="px-2.5 py-1 rounded bg-[#2A170D] hover:bg-[#8E1B22] border border-[#8E5B2D] text-[#FFE7A8] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Xuất CSV
                    </button>
                  </div>
                )}
              </div>

              {!scQuery ? (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                  Nhập từ khóa Tiếng Anh, Pāli, Phạn (IAST/Devanāgarī) hoặc thuật ngữ Hán/Việt để tra cứu song song kinh tạng Nikāya trên SuttaCentral.
                </div>
              ) : scLoading ? (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#F2BE5C] font-semibold">
                  Đang tra cứu kinh Pāli / Nikāya trên SuttaCentral cho “{scQuery}”...
                </div>
              ) : scData?.error ? (
                <div className="p-4 bg-white rounded-xl border border-[#8E1B22] text-[#F0A94B]">{scData.error}</div>
              ) : (
                <>
                  {/* Mục từ điển Pāli NCPED nếu có */}
                  {(scData?.dictionary?.length || 0) > 0 && (
                    <div className="p-3.5 rounded-xl bg-[#2A170D] border border-[#8E5B2D] space-y-2">
                      <div className="font-bold text-[#F2BE5C]">Từ điển Pāli (NCPED · SuttaCentral):</div>
                      {scData!.dictionary!.map((d, i) => (
                        <div key={i} className="text-[#F3E6CC]">
                          <a href={d.href} target="_blank" rel="noopener noreferrer" className="font-bold text-[#FFE7A8] hover:underline">
                            {d.word}
                          </a>{" "}
                          {d.grammar && <span className="italic text-[#CFB48E]">({d.grammar})</span>}: {d.definition}
                        </div>
                      ))}
                    </div>
                  )}

                  {(scData?.results?.length || 0) > 0 ? (
                    <>
                      {scData!.results!.map((r, i) => (
                        <div key={`${r.uid}-${i}`} className="p-3.5 rounded-xl bg-white border border-[#5F3D23] space-y-1.5">
                          <div className="flex flex-wrap justify-between items-baseline gap-2">
                            <a
                              href={r.href}
                              target={r.isInternal ? undefined : "_blank"}
                              rel={r.isInternal ? undefined : "noopener noreferrer"}
                              className="font-bold text-sm hover:underline"
                            >
                              <span className="font-mono text-[#F2BE5C]">{r.acronym || r.uid}</span>{" "}
                              <span className="text-[#F3E6CC]">{r.title}</span>
                              {r.isInternal ? (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-[#432817] text-[#FFE7A8] text-[10px] font-semibold">
                                  Đọc song ngữ tại đây ▸
                                </span>
                              ) : (
                                <ExternalLink className="inline w-3 h-3 ml-1 text-[#F2BE5C]" />
                              )}
                            </a>
                            <span className="text-[11px] text-[#CFB48E]">
                              {r.author || (r.isRoot ? "Pāli Root (Mahāsaṅgīti)" : "")} · {r.fullLang}
                            </span>
                          </div>
                          {r.snippets.map((sn, j) => (
                            <p key={j} className="p-2 rounded bg-[#2A170D] text-[#F3E6CC] leading-relaxed">
                              <RenderMarked s={sn} />
                            </p>
                          ))}
                        </div>
                      ))}
                      <div className="flex items-center gap-3">
                        {scPage > 1 && (
                          <button
                            type="button"
                            onClick={() => setScPage((p) => Math.max(1, p - 1))}
                            className="px-3 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] cursor-pointer"
                          >
                            ◂ Trang trước
                          </button>
                        )}
                        <span className="text-[#CFB48E]">Trang {scPage}</span>
                        {(scData?.total || 0) > scPage * 10 && (
                          <button
                            type="button"
                            onClick={() => setScPage((p) => p + 1)}
                            className="px-3 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] cursor-pointer"
                          >
                            Trang sau ▸
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                      Không tìm thấy kinh phù hợp trên SuttaCentral ({scLang.toUpperCase()}) cho “{scQuery}”. Thử chuyển sang <strong>English (Nikāya)</strong> hoặc <strong>Pāli gốc</strong> ở thanh trên.
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB: TOÀN TẠNG CBETA */}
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
                      Truy vấn:{" "}
                      <strong className="han-text text-[#FFE7A8]">{cbetaData.queryUsed || cbetaRequestParams.q}</strong>
                      {resolved.mappedFromNonCjk && mode === "general" && (
                        <span className="text-[#CFB48E]"> (từ “{query}”)</span>
                      )}
                      {" · "}
                      <strong className="text-[#F2BE5C]">
                        {(cbetaData.num_found || 0).toLocaleString("vi-VN")} quyển
                      </strong>
                      {cbetaData.total_term_hits ? ` · ${cbetaData.total_term_hits.toLocaleString("vi-VN")} lần xuất hiện` : ""}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={cbetaOrder}
                        onChange={(e) => {
                          setCbetaOrder(e.target.value as CbetaOrder);
                          setCbetaPage(1);
                        }}
                        className="px-2 py-1 rounded border border-[#5F3D23] bg-[#1F120A] text-[#F3E6CC] text-[11px]"
                      >
                        <option value="">Sắp xếp: Mặc định CBETA</option>
                        <option value="term_hits">Số lần xuất hiện (nhiều → ít)</option>
                        <option value="work">Theo Mã kinh (A → Z)</option>
                        <option value="canon_order">Theo Thứ tự Tạng</option>
                        <option value="time_from">Niên đại bắt đầu (sớm → muộn)</option>
                        <option value="time_to">Niên đại kết thúc (sớm → muộn)</option>
                      </select>
                      <button
                        type="button"
                        onClick={exportCbetaCsv}
                        className="px-2.5 py-1 rounded bg-[#2A170D] hover:bg-[#8E1B22] border border-[#8E5B2D] text-[#FFE7A8] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Xuất CSV
                      </button>
                    </div>
                  </div>
                  {cbetaData.facets && (
                    <TermStatsChart
                      term={cbetaData.queryUsed || cbetaRequestParams.q}
                      facets={cbetaData.facets}
                      onSelectFilter={(group, value) => {
                        const next = { ...EMPTY_FACETS, [group]: [value] };
                        setDraftFacets(next);
                        setAppliedFacets(next);
                        setCbetaPage(1);
                      }}
                    />
                  )}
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
                        <span className="text-[11px] text-[#CFB48E]">
                          {r.category ? `${r.category} · ` : ""}
                          {r.byline}
                          {r.timeFrom ? ` (${r.timeFrom}${r.timeTo && r.timeTo !== r.timeFrom ? `–${r.timeTo}` : ""} CN)` : ""}
                        </span>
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
                            <RenderMarked s={k.kwic} />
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

          {/* TAB: HIỆU CHÚ & GIÁP CHÚ CBETA (校注與夾注) */}
          {resTab === "cbetaNotes" && (
            <div className="space-y-3">
              {!cbetaRequestParams ? (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                  Nhập từ khóa để tìm trong phần Hiệu chú và Giáp chú của toàn tạng CBETA.
                </div>
              ) : cbetaNotesLoading ? (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#F2BE5C] font-semibold">
                  Đang tìm trong Hiệu chú &amp; Giáp chú CBETA...
                </div>
              ) : cbetaNotesData?.error ? (
                <div className="p-4 bg-white rounded-xl border border-[#8E1B22] text-[#F0A94B]">{cbetaNotesData.error}</div>
              ) : cbetaNotesData?.results?.length ? (
                <>
                  <div className="p-2.5 rounded-xl bg-[#432817] border border-[#E0A94A]/30 text-[#F2BE5C] font-bold">
                    Tìm thấy {(cbetaNotesData.num_found || 0).toLocaleString("vi-VN")} mục hiệu chú / giáp chú CBETA
                  </div>
                  {cbetaNotesData.results.map((r, i) => (
                    <a
                      key={`${r.work}-${r.lb}-${i}`}
                      href={r.href}
                      target={r.isExternal ? "_blank" : undefined}
                      rel={r.isExternal ? "noopener noreferrer" : undefined}
                      className="block p-3.5 rounded-xl bg-white border border-[#5F3D23] hover:border-[#E0A94A] space-y-1"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#F2BE5C]">{r.work}</span>
                        <span className="han-text font-bold">{r.title}</span>
                        <span className="text-[#CFB48E]">quyển {r.juan} · dòng {r.lb}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#4A1A0C] text-[#FFE7A8] text-[10px] font-bold">
                          {r.notePlace === "inline" ? "Giáp chú" : "Cước chú"}
                        </span>
                      </div>
                      <p className="han-text text-sm text-[#F3E6CC] leading-relaxed">{r.content}</p>
                    </a>
                  ))}
                  <div className="flex items-center gap-3">
                    {cbetaNotesPage > 1 && (
                      <button
                        type="button"
                        onClick={() => setCbetaNotesPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] cursor-pointer"
                      >
                        ◂ Trang trước
                      </button>
                    )}
                    <span className="text-[#CFB48E]">Trang {cbetaNotesPage}</span>
                    {(cbetaNotesData.num_found || 0) > cbetaNotesPage * 15 && (
                      <button
                        type="button"
                        onClick={() => setCbetaNotesPage((p) => p + 1)}
                        className="px-3 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] cursor-pointer"
                      >
                        Trang sau ▸
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                  Không thấy hiệu chú phù hợp trên CBETA.
                </div>
              )}
            </div>
          )}

          {/* TAB: CÂU TƯƠNG ĐỒNG CBETA (相似句) */}
          {resTab === "similar" && (
            <div className="space-y-3">
              {similarLoading ? (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#F2BE5C] font-semibold">
                  Đang tìm các đoạn kinh tương đồng trên toàn tạng CBETA...
                </div>
              ) : similarData?.hint ? (
                <div className="p-5 rounded-xl bg-white border border-[#5F3D23] space-y-2 text-[#CFB48E]">
                  <p>{similarData.hint}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("general");
                      setQuery("觀自在菩薩行深般若波羅蜜多時");
                    }}
                    className="px-3 py-1.5 rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
                  >
                    Thử ngay: 觀自在菩薩行深般若波羅蜜多時
                  </button>
                </div>
              ) : similarData?.error ? (
                <div className="p-4 bg-white rounded-xl border border-[#8E1B22] text-[#F0A94B]">{similarData.error}</div>
              ) : similarData?.results?.length ? (() => {
                const pageSize = 15;
                const totalItems = similarData.results.length;
                const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
                const safePage = Math.min(similarPage, totalPages);
                const pageItems = similarData.results.slice((safePage - 1) * pageSize, safePage * pageSize);
                return (
                <>
                  <div className="p-2.5 rounded-xl bg-[#432817] border border-[#E0A94A]/30 text-[#F2BE5C] font-bold flex flex-wrap justify-between items-center gap-2">
                    <span>
                      Tìm thấy {(similarData.num_found || totalItems).toLocaleString("vi-VN")} đoạn tương đồng trên toàn tạng CBETA
                    </span>
                    <span className="text-[11px] font-normal text-[#F3E6CC]">
                      Trang {safePage} / {totalPages}
                    </span>
                  </div>
                  {pageItems.map((r, i) => (
                    <a
                      key={`${r.work}-${r.lb}-${safePage}-${i}`}
                      href={r.href}
                      target={r.isExternal ? "_blank" : undefined}
                      rel={r.isExternal ? "noopener noreferrer" : undefined}
                      className="block p-3.5 rounded-xl bg-white border border-[#5F3D23] hover:border-[#E0A94A] space-y-1.5"
                    >
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <div>
                          <span className="font-mono font-bold text-[#F2BE5C]">{r.work}</span>{" "}
                          <span className="han-text font-bold">{r.title}</span>{" "}
                          <span className="text-[#CFB48E]">quyển {r.juan} · dòng {r.lb}</span>
                        </div>
                        {r.score !== null && r.score !== undefined && (
                          <span className="px-2 py-0.5 rounded-full bg-[#8E1B22] text-[#FFE7A8] font-mono font-bold text-[11px]">
                            Điểm khớp: {r.score}
                          </span>
                        )}
                      </div>
                      <p className="han-text text-sm text-[#F3E6CC] leading-relaxed">
                        <RenderMarked s={r.highlight || r.content || ""} />
                      </p>
                    </a>
                  ))}
                  {totalPages > 1 && (
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setSimilarPage((p) => Math.max(1, p - 1))}
                        className="px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] disabled:opacity-45 cursor-pointer"
                      >
                        ◂ Trang trước
                      </button>
                      <span className="text-[#CFB48E]">
                        Trang {safePage} / {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setSimilarPage((p) => Math.min(totalPages, p + 1))}
                        className="px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] disabled:opacity-45 cursor-pointer"
                      >
                        Trang sau ▸
                      </button>
                    </div>
                  )}
                </>
                );
              })() : (
                <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                  Nhập đoạn chữ Hán dài hơn 8 ký tự để tìm các câu tương đồng trên toàn tạng CBETA.
                </div>
              )}
            </div>
          )}

          {/* TAB: KINH VĂN KHO VIỆT */}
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

          {/* TAB: TÊN KINH · 26 TẠNG */}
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

          {/* TAB: TỪ ĐIỂN 5 NGỮ */}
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

          {/* TAB: SÁCH */}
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

          {/* TAB: HIỆU CHÚ KHO VIỆT */}
          {resTab === "notes" &&
            (results.noteHits.length ? (
              results.noteHits.map((n, i) => (
                <div key={i} className="p-3.5 rounded-xl bg-white border border-[#5F3D23]">
                  <strong className="text-[#F2BE5C]">{n.sutra.id} [{n.para.anchor}]</strong>: {n.nb}
                </div>
              ))
            ) : (
              <div className="p-6 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                Không thấy hiệu chú trong kho Việt.
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
