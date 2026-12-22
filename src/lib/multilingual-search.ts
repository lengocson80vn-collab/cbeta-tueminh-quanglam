import { SEARCH_EXPANSIONS, type SearchExpansionEntry } from "@/lib/constants";
import { devanagariToIast, hasCjk, normalizeSearchText, simpToTrad } from "@/lib/indic";
import type { DictionaryEntry } from "@/types/tueminh";

export interface MultilingualQueryResolution {
  raw: string;
  normalized: string;
  /** Cụm chữ Hán phồn thể dùng để gọi máy tìm kiếm toàn tạng CBETA (nếu có). */
  cjkQuery: string;
  /** True nếu cjkQuery được tự động ánh xạ từ từ khóa Việt / Pāli / Phạn / Anh. */
  mappedFromNonCjk: boolean;
  /** Tập hợp tất cả các từ khóa tương đương đã chuẩn hoá (5 ngữ) để tìm trong kho trên trang. */
  expandedTerms: string[];
  /** Các thuật ngữ gốc để hiển thị thanh ánh xạ đa ngữ cho người dùng. */
  equivalents: {
    han: string[];
    pali: string[];
    sanskrit: string[];
    en: string[];
    vi: string[];
  };
}

function splitTokens(s: string): string[] {
  return String(s || "")
    .split(/[·・,;/|()（）]+/)
    .map((x) => x.trim())
    .filter((x) => x.length >= 1 && x !== "—" && x !== "-");
}

function addUnique(arr: string[], val: string) {
  const v = val.trim();
  if (v && v !== "—" && !arr.includes(v)) arr.push(v);
}

/** Chuẩn hóa nhẹ giữ nguyên dấu tiếng Việt để so khớp ưu tiên có dấu (A8). */
function normalizeKeepDiacritics(s: string): string {
  return simpToTrad(devanagariToIast(String(s || "")))
    .normalize("NFC")
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasViDiacritics(s: string): boolean {
  return /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(s);
}

function normalizeNoDiacriticsClean(s: string): string {
  return normalizeSearchText(s)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Khớp trọn từ / trọn cụm, ưu tiên có dấu trước khi đối chiếu không dấu (A8). */
function matchExpansionList(raw: string): SearchExpansionEntry[] {
  const rawKeep = normalizeKeepDiacritics(raw);
  const rawNo = normalizeNoDiacriticsClean(raw);
  const queryHasViMarks = hasViDiacritics(raw);

  // Tầng 1: Khớp chính xác trọn cụm (giữ nguyên dấu)
  const exactDiacritic: SearchExpansionEntry[] = [];
  for (const exp of SEARCH_EXPANSIONS) {
    const allKeys = [
      ...exp.keys,
      exp.han,
      ...(exp.pali || []),
      ...(exp.sanskrit || []),
      ...(exp.en || []),
    ];
    if (allKeys.some((k) => normalizeKeepDiacritics(k) === rawKeep)) {
      exactDiacritic.push(exp);
    }
  }
  if (exactDiacritic.length > 0) return exactDiacritic;

  // Tầng 2: Nếu người dùng gõ tiếng Việt CÓ DẤU thì chỉ chấp nhận khớp trọn cụm với key KHÔNG có dấu khác nghĩa
  // (tránh "sắc" khớp sang key có dấu khác, hoặc "khổ" khớp sang "không")
  const exactNoDiacritic: SearchExpansionEntry[] = [];
  for (const exp of SEARCH_EXPANSIONS) {
    const allKeys = [
      ...exp.keys,
      exp.han,
      ...(exp.pali || []),
      ...(exp.sanskrit || []),
      ...(exp.en || []),
    ];
    const hit = allKeys.some((k) => {
      if (queryHasViMarks && hasViDiacritics(k)) {
        // Cả hai đều có dấu tiếng Việt nhưng khác nhau ở Tầng 1 -> không khớp (tránh "sắc" != "sác")
        return false;
      }
      return normalizeNoDiacriticsClean(k) === rawNo;
    });
    if (hit) exactNoDiacritic.push(exp);
  }
  if (exactNoDiacritic.length > 0) return exactNoDiacritic;

  // Tầng 3: Với cụm dài (>= 2 từ, >= 6 ký tự), cho phép khớp trọn cụm key nằm trong truy vấn theo ranh giới từ
  if (rawNo.length >= 6 && rawNo.includes(" ")) {
    const phraseHits: SearchExpansionEntry[] = [];
    for (const exp of SEARCH_EXPANSIONS) {
      const hit = exp.keys.some((k) => {
        const kk = normalizeKeepDiacritics(k);
        const kn = normalizeNoDiacriticsClean(k);
        if (kn.length < 5) return false;
        if (queryHasViMarks && hasViDiacritics(k)) {
          return ` ${rawKeep} `.includes(` ${kk} `);
        }
        return ` ${rawNo} `.includes(` ${kn} `);
      });
      if (hit) phraseHits.push(exp);
    }
    if (phraseHits.length > 0) return phraseHits;
  }

  return [];
}

/**
 * Phân giải truy vấn 5 ngôn ngữ (Việt · Hán Phồn/Giản · Pāli · Phạn IAST/Devanāgarī · Anh)
 * dựa trên bảng SEARCH_EXPANSIONS và từ điển 5 ngữ của trang.
 * A8: Chỉ khớp trọn từ/cụm, phân biệt dấu tiếng Việt trước; B17: Xếp đúng ô Pāli / Phạn / Anh.
 */
export function resolveMultilingualQuery(
  queryRaw: string,
  dictionary: DictionaryEntry[] = []
): MultilingualQueryResolution {
  const raw = queryRaw.trim();
  const normalized = normalizeNoDiacriticsClean(raw);
  const rawKeep = normalizeKeepDiacritics(raw);
  const tradRaw = simpToTrad(raw);
  const queryHasViMarks = hasViDiacritics(raw);

  const han: string[] = [];
  const pali: string[] = [];
  const sanskrit: string[] = [];
  const en: string[] = [];
  const vi: string[] = [];
  const expandedSet = new Set<string>();

  if (normalized) expandedSet.add(normalized);
  if (hasCjk(tradRaw)) {
    addUnique(han, tradRaw);
    expandedSet.add(normalizeNoDiacriticsClean(tradRaw));
  }

  if (normalized.length >= 1) {
    // 1. Tra trong bảng thuật ngữ chuẩn 5 ngữ (SEARCH_EXPANSIONS) — khớp trọn từ, phân biệt dấu
    const expHits = matchExpansionList(raw);
    for (const exp of expHits) {
      addUnique(han, exp.han);
      exp.variants.forEach((v) => addUnique(han, v));
      exp.keys.forEach((k) => expandedSet.add(normalizeNoDiacriticsClean(k)));
      expandedSet.add(normalizeNoDiacriticsClean(exp.han));
      exp.variants.forEach((v) => expandedSet.add(normalizeNoDiacriticsClean(v)));

      (exp.pali || []).forEach((p) => {
        addUnique(pali, p);
        expandedSet.add(normalizeNoDiacriticsClean(p));
      });
      (exp.sanskrit || []).forEach((s) => {
        addUnique(sanskrit, s);
        expandedSet.add(normalizeNoDiacriticsClean(s));
      });
      (exp.en || []).forEach((e) => {
        addUnique(en, e);
        expandedSet.add(normalizeNoDiacriticsClean(e));
      });
      // Bổ sung nhãn tiếng Việt gọn từ keys có dấu (nếu có)
      const viKey = exp.keys.find((k) => hasViDiacritics(k));
      if (viKey) addUnique(vi, viKey);
    }

    // 2. Tra trong Từ điển 5 ngữ của trang (chỉ khớp trọn từ / trọn cụm, không khớp chuỗi con ngắn)
    for (const d of dictionary) {
      const fields = [d.hv, d.han, d.hanSimp || "", d.pali, d.sanskrit, d.en];
      const matched = fields.some((f) => {
        if (!f || f === "—") return false;
        const tokens = [f, ...splitTokens(f)];
        return tokens.some((tok) => {
          const tk = normalizeKeepDiacritics(tok);
          if (tk === rawKeep) return true;
          if (queryHasViMarks && hasViDiacritics(tok)) return false;
          return normalizeNoDiacriticsClean(tok) === normalized;
        });
      });

      if (matched) {
        splitTokens(d.han).forEach((t) => {
          const tt = simpToTrad(t);
          addUnique(han, tt);
          expandedSet.add(normalizeNoDiacriticsClean(tt));
        });
        if (d.hv) {
          addUnique(vi, d.hv);
          expandedSet.add(normalizeNoDiacriticsClean(d.hv));
        }
        splitTokens(d.pali).forEach((t) => {
          addUnique(pali, t);
          expandedSet.add(normalizeNoDiacriticsClean(t));
        });
        splitTokens(d.sanskrit).forEach((t) => {
          addUnique(sanskrit, t);
          expandedSet.add(normalizeNoDiacriticsClean(t));
        });
        splitTokens(d.en).forEach((t) => {
          addUnique(en, t);
          expandedSet.add(normalizeNoDiacriticsClean(t));
        });
      }
    }
  }

  // Nếu người dùng nhập Devanāgarī, bổ sung bản chuyển tự IAST vào danh sách hiển thị
  if (/[\u0900-\u097F]/.test(raw)) {
    const iast = devanagariToIast(raw);
    if (iast) addUnique(sanskrit, iast);
  }

  const isDirectCjk = hasCjk(tradRaw);
  const cjkQuery = isDirectCjk ? tradRaw : han[0] || "";

  return {
    raw,
    normalized,
    cjkQuery,
    mappedFromNonCjk: !isDirectCjk && Boolean(cjkQuery),
    expandedTerms: Array.from(expandedSet).filter((t) => t.length >= 2 || hasCjk(t)),
    equivalents: { han, pali, sanskrit, en, vi },
  };
}
