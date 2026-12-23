/**
 * Deterministic IAST (Pāli & Sanskrit) -> Devanāgarī Transliterator
 * & Vietnamese Phonetic Guide for Buddhist Audio Recitation & Learning.
 */

const IAST_CONSONANTS: [string, string][] = [
  ["kh", "ख"], ["gh", "घ"], ["ch", "छ"], ["jh", "झ"],
  ["ṭh", "ठ"], ["ḍh", "ढ"], ["th", "थ"], ["dh", "ध"],
  ["ph", "फ"], ["bh", "भ"],
  ["k", "क"], ["g", "ग"], ["ṅ", "ङ"], ["c", "च"], ["j", "ज"], ["ñ", "ञ"],
  ["ṭ", "ट"], ["ḍ", "ड"], ["ṇ", "ण"], ["t", "त"], ["d", "द"], ["n", "न"],
  ["p", "प"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"],
  ["ḷ", "ळ"], ["v", "व"], ["w", "व"], ["ś", "श"], ["ṣ", "ष"], ["s", "स"], ["h", "ह"],
];

const IAST_VOWELS: [string, string, string][] = [
  ["ai", "ऐ", "ै"], ["au", "औ", "ौ"],
  ["ā", "आ", "ा"], ["ī", "ई", "ी"], ["ū", "ऊ", "ू"],
  ["ṝ", "ॠ", "ॄ"], ["ṛ", "ऋ", "ृ"],
  ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["e", "ए", "े"], ["o", "ओ", "ो"],
];

export function iastToDevanagari(input: string): string {
  const s = String(input || "").normalize("NFC").toLowerCase();
  let out = "";
  let i = 0;

  const matchFrom = <T extends [string, ...string[]]>(table: T[], pos: number): T | null => {
    for (const item of table) {
      if (s.startsWith(item[0], pos)) return item;
    }
    return null;
  };

  while (i < s.length) {
    const ch = s[i];
    if (ch === "ṃ" || ch === "ṁ" || ch === "ŋ") {
      out += "ं";
      i++;
      continue;
    }
    if (ch === "ḥ") {
      out += "ः";
      i++;
      continue;
    }
    if (ch === ".") {
      const prevDigit = i > 0 && /\d/.test(s[i - 1]);
      const nextChar = i + 1 < s.length ? s[i + 1] : "";
      const keepDot = prevDigit && (!nextChar || /\d|\s/.test(nextChar));
      out += keepDot ? "." : "।";
      i++;
      continue;
    }
    const cMatch = matchFrom(IAST_CONSONANTS, i);
    if (cMatch) {
      i += cMatch[0].length;
      const vMatch = matchFrom(IAST_VOWELS, i);
      if (vMatch) {
        out += cMatch[1] + vMatch[2];
        i += vMatch[0].length;
      } else {
        out += cMatch[1] + "्";
      }
      continue;
    }
    const vMatch = matchFrom(IAST_VOWELS, i);
    if (vMatch) {
      out += vMatch[1];
      i += vMatch[0].length;
      continue;
    }
    out += s[i];
    i++;
  }
  return out;
}

export function iastToVnPhonetic(input: string): string {
  let t = String(input || "").normalize("NFC");
  const rules: [RegExp, string][] = [
    [/ññ/gi, "nh"], [/ñ/gi, "nh"], [/ṅ/gi, "ng"],
    [/kh/gi, "kh"], [/gh/gi, "g"], [/ch/gi, "ch"], [/jh/gi, "gi"],
    [/ṭh/gi, "th"], [/ḍh/gi, "đ"], [/th/gi, "th"], [/dh/gi, "đ"],
    [/ph/gi, "ph"], [/bh/gi, "b"],
    [/c/gi, "ch"], [/j/gi, "gi"], [/ś|ṣ/gi, "s"],
    [/ṭ/gi, "t"], [/ḍ/gi, "đ"], [/ṇ/gi, "n"], [/ḷ/gi, "l"],
    [/ā/gi, "a"], [/ī/gi, "i"], [/ū/gi, "u"], [/ṛ|ṝ/gi, "ri"],
    [/ṃ|ṁ/gi, "m"], [/ḥ/gi, "h"],
  ];
  for (const [re, rep] of rules) t = t.replace(re, rep);
  return t;
}

export function iastToLatinSpeechFallback(input: string): string {
  let t = String(input || "").normalize("NFC");
  const rules: [RegExp, string][] = [
    [/ñ/gi, "ny"], [/ṅ/gi, "ng"], [/c/gi, "ch"], [/ś|ṣ/gi, "sh"],
    [/ṭ/gi, "t"], [/ḍ/gi, "d"], [/ṇ/gi, "n"], [/ḷ/gi, "l"],
    [/ā/gi, "aa"], [/ī/gi, "ee"], [/ū/gi, "oo"], [/ṛ|ṝ/gi, "ri"],
    [/ṃ|ṁ/gi, "m"], [/ḥ/gi, "h"],
  ];
  for (const [re, rep] of rules) t = t.replace(re, rep);
  return t;
}

export function stripDiacritics(input: string): string {
  return String(input || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

const DEVA_INDEP_VOWELS: Record<string, string> = {
  "अ": "a", "आ": "ā", "इ": "i", "ई": "ī", "उ": "u", "ऊ": "ū",
  "ऋ": "ṛ", "ॠ": "ṝ", "ऌ": "ḷ", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
};

const DEVA_MATRAS: Record<string, string> = {
  "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū",
  "ृ": "ṛ", "ॄ": "ṝ", "ॢ": "ḷ", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};

const DEVA_CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ṅ",
  "च": "c", "छ": "ch", "ज": "j", "झ": "jh", "ञ": "ñ",
  "ट": "ṭ", "ठ": "ṭh", "ड": "ḍ", "ढ": "ḍh", "ण": "ṇ",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "ळ": "ḷ", "व": "v",
  "श": "ś", "ष": "ṣ", "स": "s", "ह": "h",
};

/** Chuyển chữ Devanāgarī (Phạn / Pāli) sang IAST để tìm kiếm thống nhất với Latin/IAST. */
export function devanagariToIast(input: string): string {
  const s = String(input || "");
  if (!/[\u0900-\u097F]/.test(s)) return s;
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (DEVA_CONSONANTS[ch]) {
      const next = s[i + 1];
      if (next === "्") {
        out += DEVA_CONSONANTS[ch];
        i++;
      } else if (next && DEVA_MATRAS[next]) {
        out += DEVA_CONSONANTS[ch] + DEVA_MATRAS[next];
        i++;
      } else {
        out += DEVA_CONSONANTS[ch] + "a";
      }
      continue;
    }
    if (DEVA_INDEP_VOWELS[ch]) {
      out += DEVA_INDEP_VOWELS[ch];
      continue;
    }
    if (ch === "ं" || ch === "ँ") {
      out += "ṃ";
      continue;
    }
    if (ch === "ः") {
      out += "ḥ";
      continue;
    }
    if (ch === "।" || ch === "॥") {
      out += " ";
      continue;
    }
    out += ch;
  }
  return out;
}

import * as OpenCC from "opencc-js";

const openccSimpToTrad = OpenCC.Converter({ from: "cn", to: "t" });
const openccTradToSimp = OpenCC.Converter({ from: "t", to: "cn" });

/** Quy đổi chữ Hán Giản thể sang Phồn thể bằng trọn bảng OpenCC (cn -> t) để khớp chuẩn văn bản CBETA. */
export function simpToTrad(input: string): string {
  const s = String(input || "");
  if (!/[\u3400-\u9fff]/.test(s)) return s;
  return openccSimpToTrad(s);
}

const QIAN_PLACEHOLDER = "\uE000";

/**
 * T4 (N0): Bảo vệ chữ 乾 (qián) trong tên phiên âm Phạn/Pāli (目乾連, 乾陀訶提, 乾闥婆, 乾陀羅, 乾度, 乾陟, 尼乾...)
 * trước khi chuyển Giản thể bằng OpenCC, trong khi chữ 乾 nghĩa là khô (乾燥, 乾枯, 水乾, 乾慧...) vẫn đổi thành 干.
 */
const QIAN_TRANSLIT_PATTERNS: [RegExp, string][] = [
  [/目乾(?=連|蓮|连|莲|尊|比|沙|長|大|等|、|，|。|\s|$)/g, `目${QIAN_PLACEHOLDER}`],
  [/尼乾/g, `尼${QIAN_PLACEHOLDER}`],
  [/乾(?=連|蓮|陀|闥|達婆|沓|度|栗陀|栗多|陟|竺|毒|藍婆|婆羅|伽|迦|缽|鉢|吒|闍|訶|呵|羅婆|羅尼|囉|諦|闥婆)/g, QIAN_PLACEHOLDER],
];

/** Quy đổi chữ Hán Phồn thể sang Giản thể bằng trọn bảng OpenCC (t -> cn, B12, T4, N0). */
export function tradToSimp(input: string): string {
  const s = String(input || "");
  if (!/[\u3400-\u9fff]/.test(s)) return s;
  let prepared = s;
  if (prepared.includes("乾")) {
    for (const [re, rep] of QIAN_TRANSLIT_PATTERNS) {
      prepared = prepared.replace(re, rep);
    }
  }
  const converted = openccTradToSimp(prepared);
  return converted.includes(QIAN_PLACEHOLDER) ? converted.replaceAll(QIAN_PLACEHOLDER, "乾") : converted;
}

/** Chuẩn hoá văn bản tìm kiếm đa ngữ: Devanāgarī -> IAST, Hán Giản thể -> Phồn thể, bỏ dấu Việt/Pāli/Phạn. */
export function normalizeSearchText(input: string): string {
  return stripDiacritics(simpToTrad(devanagariToIast(input)));
}

/** Kiểm tra chuỗi có chứa chữ Hán (CJK) hay không. */
export function hasCjk(input: string): boolean {
  return /[\u3400-\u9fff\u{20000}-\u{323af}]/u.test(input);
}

/** Kiểm tra chuỗi có chứa chữ Devanāgarī (Phạn/Pāli) hay không. */
export function hasDevanagari(input: string): boolean {
  return /[\u0900-\u097F]/.test(input);
}
