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
      out += "।";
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
    [/kh/gi, "kh"], [/gh/gi, "gờ-h"], [/ch/gi, "chờ-h"], [/jh/gi, "giờ-h"],
    [/ṭh/gi, "th(uốn lưỡi)"], [/ḍh/gi, "đ(uốn lưỡi)"], [/th/gi, "th"], [/dh/gi, "đh"],
    [/ph/gi, "pờ-h"], [/bh/gi, "bờ-h"],
    [/ññ/gi, "nh-nh"], [/ñ/gi, "nh"], [/ṅ/gi, "ng"],
    [/c/gi, "ch"], [/j/gi, "gi"], [/ś|ṣ/gi, "sh"],
    [/ṭ/gi, "t"], [/ḍ/gi, "đ"], [/ṇ/gi, "n"], [/ḷ/gi, "l"],
    [/ā/gi, "aa"], [/ī/gi, "ii"], [/ū/gi, "uu"], [/ṛ|ṝ/gi, "ri"],
    [/ṃ|ṁ/gi, "ng"], [/ḥ/gi, "h"],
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
