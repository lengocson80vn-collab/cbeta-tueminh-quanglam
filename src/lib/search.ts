import { hasCjk, normalizeSearchText, simpToTrad } from "@/lib/indic";
import type { TueMinhDatabase } from "@/types/tueminh";

export interface PassageVerificationResult {
  sourceType: "canon" | "book" | "cbeta-online" | "suttacentral";
  sourceBadge?: string;
  score: number;
  title: string;
  subtitle: string;
  location: string;
  author: string;
  publisher: string;
  year: string;
  isbn: string;
  matchedField: string;
  snippet: string;
  sutraId?: string;
  paraId?: string;
  bookId?: string;
  bookPage?: number;
  href?: string;
  isExternal?: boolean;
  cites: {
    cbeta: string;
    apa: string;
    chicago: string;
    bib: string;
  };
}

export function scorePassageMatch(queryRaw: string, targetRaw: string): number {
  const clean = (s: string) =>
    normalizeSearchText(s)
      .replace(/[.,;:!?“”"'()\[\]（）「」『』，。、；：！？—\-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const q = clean(queryRaw);
  const t = clean(targetRaw);
  if (!q || !t) return 0;
  if (t.includes(q)) return 100;

  const qCjk = simpToTrad(queryRaw).replace(/[^\u3400-\u9fff]/g, "");
  if (qCjk.length >= 2) {
    const tCjk = simpToTrad(targetRaw).replace(/[^\u3400-\u9fff]/g, "");
    if (tCjk.includes(qCjk)) return 100;
    if (qCjk.length >= 3) {
      let hit = 0;
      for (let i = 0; i < qCjk.length - 1; i++) {
        if (tCjk.includes(qCjk.slice(i, i + 2))) hit++;
      }
      return Math.round((hit / Math.max(1, qCjk.length - 1)) * 96);
    }
  }

  const qTokens = q.split(" ").filter((w) => w.length >= 2);
  if (!qTokens.length) return 0;
  let matched = 0;
  for (const tok of qTokens) {
    if (t.includes(tok)) matched++;
  }
  return Math.round((matched / qTokens.length) * 95);
}

export function verifyPassageInDb(
  db: TueMinhDatabase,
  query: string,
  scope: "all" | "canon" | "books" = "all"
): PassageVerificationResult[] {
  const q = query.trim();
  if (q.length < 2 || (!hasCjk(q) && q.length < 3)) return [];
  const matches: PassageVerificationResult[] = [];

  if (scope === "all" || scope === "canon") {
    for (const s of Object.values(db.sutras)) {
      const tr = s.translations[0] || null;
      for (const p of s.paragraphs) {
        const vn = tr && tr.paragraphs[p.id] ? tr.paragraphs[p.id].text : "";
        const candidates = [
          { field: "Việt dịch", txt: vn },
          { field: "Hán văn CBETA", txt: p.han },
          { field: "Phiên âm Hán–Việt", txt: p.hv },
          { field: "Pāli / Phạn", txt: `${p.pali || ""} ${p.sanskrit || ""}`.trim() },
          { field: "Tiếng Anh", txt: p.en || "" },
        ];
        let bestScore = 0;
        let bestField = "";
        let bestTxt = "";
        for (const c of candidates) {
          const sc = scorePassageMatch(q, c.txt);
          if (sc > bestScore) {
            bestScore = sc;
            bestField = c.field;
            bestTxt = c.txt;
          }
        }
        if (bestScore >= 38) {
          const pm = p.anchor.match(/^0*(\d+)([a-c])(\d+)$/);
          const pageHuman = pm ? `Trang ${pm[1]}, cột ${pm[2]}, dòng ${pm[3]}` : `Mã dòng ${p.anchor}`;
          matches.push({
            sourceType: "canon",
            score: bestScore,
            title: `${s.id} · ${s.titleVn}`,
            subtitle: `${s.titleHan} · ${s.categoryName}`,
            location: `${s.vol}, số ${s.num} · ${pageHuman} [${p.anchor}]`,
            author: `${s.translator} (${s.dynasty})`,
            publisher: "CBETA 2026.R3 / Trung tâm Biên phiên dịch Phật giáo Tuệ Minh",
            year: `${s.year} CN (Ấn bản số 2026.R3)`,
            isbn: `CBETA-${s.id}-p.${p.anchor}`,
            matchedField: bestField,
            snippet: bestTxt,
            sutraId: s.id,
            paraId: p.id,
            cites: {
              cbeta: `《${s.titleHan}》(${s.titleVn}) Quyển ${s.currentJuan} (CBETA 2026.R3, ${s.vol}, no. ${s.num}, p. ${p.anchor}).`,
              apa: `${s.translator} (Dịch). (${s.year} CN / CBETA 2026.R3). ${s.titleVn} (${s.titleHan}), ${s.vol}, số ${s.num}, tr. ${p.anchor}. Trung tâm Tuệ Minh.`,
              chicago: `${s.translator}, dịch. ${s.titleVn} [${s.titleHan}]. Đại Chính Tân Tu Đại Tạng Kinh, ${s.vol}, số ${s.num}, ${pageHuman}. Phiên bản CBETA 2026.R3.`,
              bib: `@incollection{cbeta_${s.id.toLowerCase()}_${p.anchor},\n  title={${s.titleVn} (${s.titleHan})},\n  author={${s.translator}},\n  booktitle={Đại Chính Tân Tu Đại Tạng Kinh (CBETA 2026.R3)},\n  volume={${s.vol}},\n  number={${s.num}},\n  pages={${p.anchor}},\n  year={${s.year}}\n}`,
            },
          });
        }
      }
    }
  }

  if (scope === "all" || scope === "books") {
    for (const bk of db.books) {
      for (const pg of bk.pages) {
        const sc = scorePassageMatch(q, `${pg.chapter} ${pg.text} ${pg.zh || ""} ${pg.en || ""}`);
        if (sc >= 38) {
          matches.push({
            sourceType: "book",
            score: sc,
            title: bk.title,
            subtitle: `${bk.topic} · ${bk.edition}`,
            location: `${pg.chapter} · Trang ${pg.page} / ${bk.totalPages}`,
            author: bk.author,
            publisher: `${bk.publisher} (${bk.place})`,
            year: String(bk.year),
            isbn: bk.isbn,
            matchedField: "Thư viện Sách Phật học Online",
            snippet: pg.text,
            bookId: bk.id,
            bookPage: pg.page,
            cites: {
              cbeta: `${bk.author}, 《${bk.title}》, ${bk.publisher}, ${bk.year}, tr. ${pg.page} (ISBN ${bk.isbn}).`,
              apa: `${bk.author}. (${bk.year}). ${bk.title} (${bk.edition}). ${bk.place}: ${bk.publisher}, tr. ${pg.page}. ISBN: ${bk.isbn}.`,
              chicago: `${bk.author}. ${bk.title}. ${bk.place}: ${bk.publisher}, ${bk.year}, tr. ${pg.page}.`,
              bib: `@book{${bk.id.toLowerCase().replace("-", "_")}_${bk.year},\n  title={${bk.title}},\n  author={${bk.author}},\n  publisher={${bk.publisher}},\n  address={${bk.place}},\n  year={${bk.year}},\n  pages={${pg.page}},\n  isbn={${bk.isbn}}\n}`,
            },
          });
        }
      }
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}
