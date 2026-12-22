import { hasCjk, normalizeSearchText, simpToTrad } from "@/lib/indic";
import type { TueMinhDatabase } from "@/types/tueminh";

export interface PassageVerificationResult {
  sourceType: "canon" | "book" | "cbeta-online" | "suttacentral";
  sourceBadge?: string;
  score: number;
  /** A14: "term" khi khớp nhờ dịch từ khóa sang chữ Hán / ngữ khác (hiện "Khớp theo thuật ngữ", không hiện %). */
  matchMode?: "exact" | "term";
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
  isPrimarySource?: boolean;
  cites: {
    cbeta: string;
    apa: string;
    chicago: string;
    bib: string;
  };
}

function hasVietnameseMarks(s: string): boolean {
  return /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(s);
}

function cleanKeepDiacritics(s: string): string {
  return String(s || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.,;:!?“”"'‘’()\[\]（）「」『』，。、；：！？—–\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanStripDiacritics(s: string): string {
  return normalizeSearchText(s)
    .replace(/[.,;:!?“”"'‘’()\[\]（）「」『』，。、；：！？—–\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A14: Chấm điểm theo số chữ khớp thực tế.
 * Không bỏ dấu tiếng Việt khi so khớp chuỗi tiếng Việt có dấu (tránh khớp nhầm từ khác dấu).
 */
export function scorePassageMatch(queryRaw: string, targetRaw: string): number {
  const qCjk = simpToTrad(queryRaw).replace(/[^\u3400-\u9fff]/g, "");
  if (qCjk.length >= 2) {
    const tCjk = simpToTrad(targetRaw).replace(/[^\u3400-\u9fff]/g, "");
    if (!tCjk) return 0;
    if (tCjk.includes(qCjk)) return 100;
    // Tính tỷ lệ chữ và bigram khớp thật
    let matchedChars = 0;
    const tPool = new Map<string, number>();
    for (const ch of tCjk) tPool.set(ch, (tPool.get(ch) || 0) + 1);
    for (const ch of qCjk) {
      const rem = tPool.get(ch) || 0;
      if (rem > 0) {
        matchedChars++;
        tPool.set(ch, rem - 1);
      }
    }
    if (qCjk.length >= 4) {
      let bigramHits = 0;
      for (let i = 0; i < qCjk.length - 1; i++) {
        if (tCjk.includes(qCjk.slice(i, i + 2))) bigramHits++;
      }
      const bigramRatio = bigramHits / (qCjk.length - 1);
      const charRatio = matchedChars / qCjk.length;
      return Math.round((bigramRatio * 0.7 + charRatio * 0.3) * 95);
    }
    return Math.round((matchedChars / qCjk.length) * 85);
  }

  const isVi = hasVietnameseMarks(queryRaw);
  const qKeep = cleanKeepDiacritics(queryRaw);
  const tKeep = cleanKeepDiacritics(targetRaw);
  if (!qKeep || !tKeep) return 0;

  // Khớp nguyên cụm có dấu (chính xác nhất)
  if (tKeep.includes(qKeep)) return 100;

  if (isVi) {
    // Với tiếng Việt có dấu: so khớp trọn từ CÓ DẤU, không bỏ dấu
    const qWords = qKeep.split(" ").filter((w) => w.length >= 2);
    if (!qWords.length) return 0;
    const tWordSet = new Set(tKeep.split(" "));
    let matched = 0;
    for (const w of qWords) {
      if (tWordSet.has(w)) matched++;
    }
    return Math.round((matched / qWords.length) * 92);
  }

  // Với Pāli / Phạn / Anh (cho phép đối chiếu không dấu IAST, VD anicca == aniccā)
  const qNo = cleanStripDiacritics(queryRaw);
  const tNo = cleanStripDiacritics(targetRaw);
  if (!qNo || !tNo) return 0;
  if (tNo.includes(qNo)) return 100;

  const qTokens = qNo.split(" ").filter((w) => w.length >= 2);
  if (!qTokens.length) return 0;
  const tWords = tNo.split(" ");
  const tWordSet = new Set(tWords);
  let matched = 0;
  for (const tok of qTokens) {
    if (tWordSet.has(tok) || tWords.some((tw) => tw.startsWith(tok) && tok.length >= 4)) {
      matched++;
    }
  }
  return Math.round((matched / qTokens.length) * 94);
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
          { field: "Việt dịch", txt: vn, primary: true },
          { field: "Hán văn CBETA", txt: p.han, primary: true },
          { field: "Phiên âm Hán Việt", txt: p.hv, primary: true },
          { field: "Pāli / Phạn (đối chiếu tham khảo)", txt: `${p.pali || ""} ${p.sanskrit || ""}`.trim(), primary: false },
          { field: "Tiếng Anh", txt: p.en || "", primary: false },
        ];
        let bestScore = 0;
        let bestField = "";
        let bestTxt = "";
        let bestPrimary = false;
        for (const c of candidates) {
          const sc = scorePassageMatch(q, c.txt);
          if (sc > bestScore) {
            bestScore = sc;
            bestField = c.field;
            bestTxt = c.txt;
            bestPrimary = c.primary;
          }
        }
        if (bestScore >= 45) {
          const pm = p.anchor.match(/^0*(\d+)([a-c])(\d+)$/);
          const pageHuman = pm ? `Trang ${pm[1]}, cột ${pm[2]}, dòng ${pm[3]}` : `Mã dòng ${p.anchor}`;
          const lbCite = p.anchor.replace(/^0+/, "");
          matches.push({
            sourceType: "canon",
            score: bestScore,
            title: `${s.id} · ${s.titleVn}`,
            subtitle: `${s.titleHan} · ${s.categoryName}`,
            location: `${s.vol}, số ${s.num} · ${pageHuman} [${p.anchor}]`,
            author: `${s.translator} (${s.dynasty})`,
            publisher: "CBETA 2026.R3 / Trung tâm Biên phiên dịch Phật giáo Tuệ Minh",
            year: `${s.year} CN (Ấn bản số 2026.R3)`,
            isbn: `CBETA-${s.id}-p.${lbCite}`,
            matchedField: bestField,
            snippet: bestTxt,
            sutraId: s.id,
            paraId: p.id,
            isPrimarySource: bestPrimary,
            cites: {
              cbeta: `《${s.titleHan}》(${s.titleVn}) Quyển ${s.currentJuan} (CBETA 2026.R3, ${s.vol}, no. ${s.num}, p. ${lbCite}).`,
              apa: `${s.translator} (Dịch). (${s.year} CN). ${s.titleVn} (${s.titleHan}), ${s.vol}, số ${s.num}, tr. ${lbCite}. Trung tâm Tuệ Minh.`,
              chicago: `${s.translator}, dịch. ${s.titleVn} [${s.titleHan}]. Đại Chính Tân Tu Đại Tạng Kinh, ${s.vol}, số ${s.num}, ${pageHuman}. Phiên bản CBETA 2026.R3.`,
              bib: `@incollection{cbeta_${s.id.toLowerCase()}_${p.anchor},\n  title={${s.titleVn} (${s.titleHan})},\n  author={${s.translator}},\n  booktitle={Đại Chính Tân Tu Đại Tạng Kinh (CBETA 2026.R3)},\n  volume={${s.vol}},\n  number={${s.num}},\n  pages={${lbCite}},\n  year={${s.year}}\n}`,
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
        if (sc >= 45) {
          matches.push({
            sourceType: "book",
            score: sc,
            title: bk.title,
            subtitle: `${bk.topic} · ${bk.edition}`,
            location: `${pg.chapter} · Trang ${pg.page}`,
            author: bk.author,
            publisher: `${bk.publisher} (${bk.place})`,
            year: String(bk.year),
            isbn: bk.isbn,
            matchedField: "Thư viện Sách Phật học Online",
            snippet: pg.text,
            bookId: bk.id,
            bookPage: pg.page,
            isPrimarySource: true,
            cites: {
              cbeta: `${bk.author}, 《${bk.title}》, ${bk.publisher}, ${bk.year}, tr. ${pg.page} (ISBN ${bk.isbn}).`,
              apa: `${bk.author}. (${bk.year}). ${bk.title}${bk.edition ? ` (${bk.edition.replace(/^\((.*)\)$/, "$1").replace(/\(/g, "[").replace(/\)/g, "]").trim()})` : ""}. ${bk.place}: ${bk.publisher}, tr. ${pg.page}. ISBN: ${bk.isbn}.`,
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
