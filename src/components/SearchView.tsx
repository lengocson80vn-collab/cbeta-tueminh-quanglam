"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SEARCH_EXPANSIONS } from "@/lib/constants";
import { stripDiacritics } from "@/lib/indic";
import type { SutraParagraph, SutraWork, TueMinhDatabase } from "@/types/tueminh";

interface SearchViewProps {
  db: TueMinhDatabase;
  initialQuery: string;
  onOpenSutra: (sid: string, pid?: string) => void;
}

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
  const [hv2han, setHv2han] = useState(true);
  const [resTab, setResTab] = useState<"text" | "title" | "notes" | "books" | "similar" | "ai">("text");
  const [catFacet, setCatFacet] = useState<string | null>(null);

  const sutras = Object.values(db.sutras);

  const results = useMemo(() => {
    const qRaw = query.trim();
    const qn = stripDiacritics(qRaw);
    const exp = SEARCH_EXPANSIONS.find((e) => e.keys.some((k) => stripDiacritics(k) === qn || k === qRaw));
    const extra = exp && hv2han ? [exp.han] : [];

    const hitStr = (raw: string) => {
      const h = stripDiacritics(raw);
      if (mode === "general") {
        return Boolean(qn) && (h.includes(qn) || extra.some((t) => h.includes(stripDiacritics(t))));
      }
      if (mode === "advanced") {
        let ok = true;
        advRows.forEach((r, i) => {
          const t = stripDiacritics(r.term);
          if (!t) return;
          const has = h.includes(t);
          ok = i === 0 ? has : r.op === "AND" ? ok && has : r.op === "OR" ? ok || has : ok && !has;
        });
        return ok;
      }
      const t1 = stripDiacritics(near1);
      const t2 = stripDiacritics(near2);
      return Boolean(t1 && t2) && h.includes(t1) && h.includes(t2) && Math.abs(h.indexOf(t1) - h.indexOf(t2)) <= nearDist + t1.length;
    };

    const textHits: { sutra: SutraWork; para: SutraParagraph; fields: { l: string; t: string }[] }[] = [];
    const titleHits: SutraWork[] = [];
    const noteHits: { sutra: SutraWork; para: SutraParagraph; nb: string }[] = [];
    const similarHits: { sutra: SutraWork; para: SutraParagraph }[] = [];

    sutras.forEach((s) => {
      if (hitStr(`${s.id} ${s.titleVn} ${s.titleHan}`)) titleHits.push(s);
      const tr = s.translations[0] || null;
      s.paragraphs.forEach((p) => {
        const vn = tr?.paragraphs[p.id]?.text || "";
        const fields = [
          { l: "Việt", t: vn },
          { l: "Hán", t: p.han },
          { l: "Hán–Việt", t: p.hv },
          { l: "Pāli", t: p.pali || "" },
          { l: "Phạn", t: p.sanskrit || "" },
          { l: "English", t: p.en || "" },
        ].filter((f) => f.t && hitStr(f.t));

        if (fields.length) {
          textHits.push({ sutra: s, para: p, fields });
          if (p.han.includes("如是我聞") || p.han.includes("般若")) similarHits.push({ sutra: s, para: p });
        }
        const nb =
          p.collations.map((c) => c.detail).join(" ") + " " + (tr?.paragraphs[p.id]?.note || "");
        if (nb.trim() && hitStr(nb)) noteHits.push({ sutra: s, para: p, nb });
      });
    });

    const bookHits = db.books.flatMap((b) =>
      b.pages
        .filter((pg) => hitStr(`${pg.chapter} ${pg.text} ${pg.zh || ""} ${pg.en || ""}`))
        .map((pg) => ({ book: b, pg }))
    );

    return { exp, textHits, titleHits, noteHits, similarHits, bookHits };
  }, [query, mode, advRows, near1, near2, nearDist, hv2han, sutras, db.books]);

  const catCounts: Record<string, number> = {};
  results.textHits.forEach((h) => {
    catCounts[h.sutra.categoryName] = (catCounts[h.sutra.categoryName] || 0) + 1;
  });

  const visibleTextHits = results.textHits.filter((h) => !catFacet || h.sutra.categoryName === catFacet);

  return (
    <div className="max-w-[1340px] w-full mx-auto px-4 py-5 space-y-4 text-xs">
      <div className="rounded-xl bg-white border border-[#5F3D23] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap justify-between items-center gap-2 pb-2.5 border-b border-[#5F3D23]">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["general", "Tìm thường (Đa ngữ)"],
                ["advanced", "Nâng cao (AND / OR / NOT / EXCLUDE)"],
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
            <input type="checkbox" checked={hv2han} onChange={(e) => setHv2han(e.target.checked)} className="accent-[#8E1B22]" />
            <span>Tự ánh xạ Hán–Việt → Hán tự</span>
          </label>
        </div>

        {mode === "general" && (
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập từ khóa Tiếng Việt, Hán văn, Pāli hoặc Phạn..."
              className="flex-1 px-3 py-2 rounded-lg border border-[#5F3D23] text-sm"
            />
            <button
              type="button"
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
            <input value={near1} onChange={(e) => setNear1(e.target.value)} className="px-3 py-1.5 rounded border border-[#5F3D23]" />
            <span className="font-mono font-bold text-[#F2BE5C]">NEAR /</span>
            <input
              type="number"
              value={nearDist}
              onChange={(e) => setNearDist(Number(e.target.value) || 12)}
              className="w-20 px-2 py-1.5 rounded border border-[#5F3D23] font-mono"
            />
            <input value={near2} onChange={(e) => setNear2(e.target.value)} className="px-3 py-1.5 rounded border border-[#5F3D23]" />
          </div>
        )}

        {results.exp && (
          <div className="p-2.5 rounded-lg bg-[#432817] border border-[#E0A94A]/30 text-[#F3E6CC]">
            Ánh xạ Hán–Việt → Hán: <strong className="text-[#F2BE5C] han-text">{results.exp.han}</strong> · Dị thể:{" "}
            <span className="han-text">{results.exp.variants.join(", ")}</span> · Gần nghĩa:{" "}
            <span>{results.exp.synonyms.join(", ")}</span>
          </div>
        )}
      </div>

      <a href={`/tra-cuu-cbeta?q=${encodeURIComponent(query.trim())}`} className="block p-3 rounded-xl border border-[#E0A94A]/40 bg-[#432817] font-bold text-[#F2BE5C]">
        Tìm chữ Hán trên toàn bộ CBETA ▸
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
          {Object.entries(catCounts).map(([cat, cnt]) => (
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
          ))}
        </aside>

        <div className="lg:col-span-9 space-y-3">
          <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-[#5F3D23]">
            {(
              [
                ["text", `Kinh văn (${results.textHits.length})`],
                ["title", `Tên kinh (${results.titleHits.length})`],
                ["notes", `Hiệu chú (${results.noteHits.length})`],
                ["books", `Sách (${results.bookHits.length})`],
                ["similar", `Câu tương đồng (${results.similarHits.length})`],
                ["ai", "Tổng hợp AI"],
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

          {resTab === "text" &&
            (visibleTextHits.length ? (
              visibleTextHits.map((h, i) => (
                <div key={i} className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-2 shadow-xs">
                  <div className="flex justify-between items-center gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#F2BE5C]">{h.sutra.id}</span>{" "}
                      <strong className="text-sm sutra-serif">{h.sutra.titleVn}</strong>{" "}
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
                      <strong className="text-[#F2BE5C]">[{f.l}]</strong> {f.t}
                    </div>
                  ))}
                </div>
              ))
            ) : (
              <div className="p-8 text-center bg-white rounded-xl border border-[#5F3D23] text-[#CFB48E]">
                Không tìm thấy kết quả. Thầy thử tìm “Tứ Thánh đế”, “ưng vô sở trụ”, hoặc “Paññā”.
              </div>
            ))}

          {resTab === "books" &&
            results.bookHits.map((x, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-white border border-[#5F3D23] space-y-1">
                <strong className="text-[#F2BE5C]">{x.book.title}</strong> · trang {x.pg.page} · {x.book.author}
                <div className="leading-relaxed">{x.pg.text}</div>
              </div>
            ))}

          {resTab === "title" &&
            results.titleHits.map((s) => (
              <div key={s.id} className="p-3.5 rounded-xl bg-white border border-[#5F3D23] flex justify-between items-center">
                <div>
                  <span className="font-mono font-bold text-[#F2BE5C]">{s.id}</span> <strong>{s.titleVn}</strong>{" "}
                  <span className="han-text text-[#CFB48E]">{s.titleHan}</span>
                </div>
                <button type="button" onClick={() => onOpenSutra(s.id)} className="px-3 py-1 rounded bg-[#8E1B22] text-white font-semibold cursor-pointer">
                  Mở kinh
                </button>
              </div>
            ))}

          {resTab === "notes" &&
            results.noteHits.map((n, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-white border border-[#5F3D23]">
                <strong className="text-[#F2BE5C]">{n.sutra.id} [{n.para.anchor}]</strong>: {n.nb}
              </div>
            ))}

          {resTab === "similar" &&
            results.similarHits.map((x, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-white border border-[#5F3D23]">
                <strong className="text-[#F2BE5C]">{x.sutra.id} [{x.para.anchor}]</strong>:{" "}
                <span className="han-text">{x.para.han}</span>
              </div>
            ))}

          {resTab === "ai" && (
            <div className="p-5 rounded-xl bg-[#432817] border border-[#E0A94A]/30 space-y-2">
              <div className="font-bold text-sm text-[#F2BE5C]">Tổng hợp AI Đa Ngữ cho “{query}”</div>
              <p className="leading-relaxed">
                Tìm thấy <strong>{results.textHits.length}</strong> kinh văn liên quan trong kho Pāli – Hán – Việt.
                Hệ thống sẵn sàng kết nối Elasticsearch &amp; RAG khi nạp toàn bộ 4.758 bộ kinh CBETA Nhóm A.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
