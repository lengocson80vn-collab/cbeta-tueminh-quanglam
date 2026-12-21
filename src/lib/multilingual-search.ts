import { SEARCH_EXPANSIONS } from "@/lib/constants";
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
    .filter((x) => x.length >= 2);
}

function addUnique(arr: string[], val: string) {
  const v = val.trim();
  if (v && !arr.includes(v)) arr.push(v);
}

/**
 * Phân giải truy vấn 5 ngôn ngữ (Việt · Hán Phồn/Giản · Pāli · Phạn IAST/Devanāgarī · Anh)
 * dựa trên bảng SEARCH_EXPANSIONS và từ điển 5 ngữ của trang.
 */
export function resolveMultilingualQuery(
  queryRaw: string,
  dictionary: DictionaryEntry[] = []
): MultilingualQueryResolution {
  const raw = queryRaw.trim();
  const normalized = normalizeSearchText(raw);
  const tradRaw = simpToTrad(raw);

  const han: string[] = [];
  const pali: string[] = [];
  const sanskrit: string[] = [];
  const en: string[] = [];
  const vi: string[] = [];
  const expandedSet = new Set<string>();

  if (normalized) expandedSet.add(normalized);
  if (hasCjk(tradRaw)) {
    addUnique(han, tradRaw);
    expandedSet.add(normalizeSearchText(tradRaw));
  }

  if (normalized.length >= 2) {
    // 1. Tra trong bảng thuật ngữ chuẩn 5 ngữ (SEARCH_EXPANSIONS)
    for (const exp of SEARCH_EXPANSIONS) {
      const hit =
        exp.keys.some((k) => {
          const nk = normalizeSearchText(k);
          return nk === normalized || (normalized.length >= 3 && nk.includes(normalized)) || (nk.length >= 3 && normalized.includes(nk));
        }) ||
        normalizeSearchText(exp.han) === normalized ||
        exp.variants.some((v) => normalizeSearchText(v) === normalized) ||
        exp.synonyms.some((s) => normalizeSearchText(s) === normalized);

      if (hit) {
        addUnique(han, exp.han);
        exp.variants.forEach((v) => addUnique(han, v));
        exp.keys.forEach((k) => expandedSet.add(normalizeSearchText(k)));
        expandedSet.add(normalizeSearchText(exp.han));
        exp.variants.forEach((v) => expandedSet.add(normalizeSearchText(v)));
        exp.synonyms.forEach((s) => {
          expandedSet.add(normalizeSearchText(s));
          if (hasCjk(s)) addUnique(han, s);
          else if (/[āīūṭḍṇṅñśṣṃṁḥḷṛṝ]/i.test(s)) addUnique(pali, s);
          else addUnique(en, s);
        });
      }
    }

    // 2. Tra trong Từ điển 5 ngữ của trang (db.dictionary)
    for (const d of dictionary) {
      const fields = [d.hv, d.han, d.hanSimp || "", d.pali, d.sanskrit, d.en];
      const matched = fields.some((f) => {
        if (!f) return false;
        const nf = normalizeSearchText(f);
        if (nf === normalized) return true;
        return splitTokens(f).some((tok) => {
          const nt = normalizeSearchText(tok);
          return nt === normalized || (normalized.length >= 4 && nt.includes(normalized));
        });
      });

      if (matched) {
        splitTokens(d.han).forEach((t) => {
          const tt = simpToTrad(t);
          addUnique(han, tt);
          expandedSet.add(normalizeSearchText(tt));
        });
        if (d.hv) {
          addUnique(vi, d.hv);
          expandedSet.add(normalizeSearchText(d.hv));
        }
        splitTokens(d.pali).forEach((t) => {
          addUnique(pali, t);
          expandedSet.add(normalizeSearchText(t));
        });
        splitTokens(d.sanskrit).forEach((t) => {
          addUnique(sanskrit, t);
          expandedSet.add(normalizeSearchText(t));
        });
        splitTokens(d.en).forEach((t) => {
          addUnique(en, t);
          expandedSet.add(normalizeSearchText(t));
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
