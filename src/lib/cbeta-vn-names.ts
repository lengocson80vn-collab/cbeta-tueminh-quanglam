import { hasCjk, normalizeSearchText, simpToTrad } from "@/lib/indic";
import type { MucKinh } from "@/lib/daitang";

/**
 * Bảng ánh xạ tên kinh & tên dịch giả tiếng Việt (có dấu hoặc không dấu) sang chữ Hán chuẩn CBETA
 * dùng chung cho /dai-tang, Chọn Kinh và tìm kiếm tên kinh (A5, B7).
 */
const VN_TO_CBETA_KEYWORDS: [string[], string[]][] = [
  // Tên kinh phổ biến
  [["kim cang", "kim cuong"], ["金剛"]],
  [["a di da", "di da"], ["阿彌陀", "彌陀"]],
  [["tam kinh", "bat nha tam kinh"], ["心經", "般若波羅蜜多心經"]],
  [["dai bat nha"], ["大般若"]],
  [["bat nha"], ["般若"]],
  [["phap hoa", "dieu phap lien hoa"], ["法華", "妙法蓮華"]],
  [["hoa nghiem", "dai phuong quang"], ["華嚴", "大方廣佛華嚴"]],
  [["truong a ham"], ["長阿含"]],
  [["trung a ham"], ["中阿含"]],
  [["tap a ham"], ["雜阿含"]],
  [["tang nhat a ham", "tang nhat"], ["增壹阿含"]],
  [["a ham"], ["阿含"]],
  [["vo luong tho"], ["無量壽"]],
  [["quan vo luong tho"], ["觀無量壽"]],
  [["dia tang"], ["地藏"]],
  [["duoc su"], ["藥師"]],
  [["lang nghiem", "thu lang nghiem"], ["楞嚴", "首楞嚴"]],
  [["lang gia"], ["楞伽"]],
  [["duy ma cat", "duy ma"], ["維摩詰", "維摩"]],
  [["niet ban", "dai bat niet ban"], ["涅槃"]],
  [["dan kinh", "phap bao dan"], ["壇經"]],
  [["vien giac"], ["圓覺"]],
  [["giai tham mat"], ["解深密"]],
  [["trung luan", "trung quan"], ["中論", "中觀"]],
  [["thanh duy thuc", "duy thuc"], ["成唯識", "唯識"]],
  [["dai tri do"], ["大智度"]],
  [["pham vong"], ["梵網"]],
  [["tu thap nhi chuong"], ["四十二章"]],
  [["bat dai nhan giac"], ["八大人覺"]],
  [["thang man"], ["勝鬘"]],
  [["nhu lai tang"], ["如來藏"]],
  [["phap cu"], ["法句"]],
  [["bao tich", "dai bao tich"], ["寶積"]],
  [["dai tap"], ["大集"]],
  [["khoi tin", "dai thua khoi tin"], ["起信"]],
  [["bach phap"], ["百法"]],
  [["ca du", "cau xa", "cau xa luan"], ["俱舍"]],
  [["du gia su dia"], ["瑜伽師地"]],
  [["tu phan luat"], ["四分律"]],
  [["thap tung luat"], ["十誦律"]],
  [["quan the am", "pho mon"], ["觀世音", "普門"]],
  [["vien trung sao"], ["圓中鈔"]],
  // Tên dịch giả & tác giả phổ biến
  [["cuu ma la thap", "la thap"], ["鳩摩羅什", "羅什"]],
  [["huyen trang"], ["玄奘"]],
  [["nghia tinh"], ["義淨"]],
  [["chan de"], ["真諦"]],
  [["phat da da xa"], ["佛陀耶舍"]],
  [["truc phat niem", "phat niem"], ["竺佛念", "佛念"]],
  [["an the cao"], ["安世高"]],
  [["chi lau ca sam"], ["支婁迦讖"]],
  [["truc phap ho", "phap ho"], ["竺法護"]],
  [["cau na bat da la"], ["求那跋陀羅"]],
  [["dam vo sam"], ["曇無懺"]],
  [["bat khong"], ["不空"]],
  [["thien vo uy"], ["善無畏"]],
  [["kim cang tri"], ["金剛智"]],
  [["thuc xoa nan da"], ["實叉難陀"]],
  [["phap hien"], ["法顯"]],
  [["bo de luu chi"], ["菩提流支"]],
  [["an thuan"], ["印順"]],
  [["thai hu"], ["太虛"]],
  [["dien boi"], ["演培"]],
  [["lu trung"], ["呂澂"]],
  [["long tho"], ["龍樹"]],
  [["the than"], ["世親"]],
  [["vo truoc"], ["無著"]],
  [["tri khai", "tri gia"], ["智顗"]],
  [["thien dao"], ["善導"]],
  [["hue nang", "luc to"], ["慧能", "惠能"]],
  [["tang trieu"], ["僧肇"]],
  [["phap tang"], ["法藏"]],
  [["khuy co"], ["窺基"]],
  [["dao tuyen"], ["道宣"]],
  [["dao an"], ["道安"]],
  [["hue vien"], ["慧遠"]],
  [["chi khiem"], ["支謙"]],
  [["tang gia de ba"], ["僧伽提婆"]],
  [["phat da bat da la"], ["佛陀跋陀羅"]],
  [["bat nha luu chi"], ["般若流支"]],
  [["nguyet ba thu la"], ["月婆首那"]],
  [["ma dang gia", "ca diep ma dang"], ["迦葉摩騰"]],
  [["truc phap lan"], ["竺法蘭"]],
  [["truyen dang"], ["傳燈"]],
  [["dai huu"], ["大佑"]],
  [["lien tri", "chu hoang"], ["袾宏", "蓮池"]],
  [["ngau ich", "tri huc"], ["智旭", "蕅益"]],
];

/** Chuẩn hóa chuỗi tìm kiếm tên kinh tiếng Việt: bỏ dấu, bỏ gạch nối, bỏ tiền tố chung như "kinh", "bộ", "luận". */
function cleanVnQuery(q: string): string {
  return normalizeSearchText(q)
    .replace(/[-_·・,.;:!?()（）]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripLeadingTypeWords(s: string): string {
  return s
    .replace(/^(?:bo\s+)?(?:kinh|luan|luat|phat\s+thuyet|dai\s+phuong\s+quang|phat\s+hoc)\s+/i, "")
    .trim();
}

/**
 * Rút ra các cụm chữ Hán ứng viên từ từ khóa tiếng Việt (có dấu hoặc không dấu).
 */
export function resolveCbetaTitleCjkTerms(rawQuery: string): string[] {
  const q = rawQuery.trim();
  if (!q) return [];
  if (hasCjk(q)) return [simpToTrad(q)];

  const norm = cleanVnQuery(q);
  const stripped = stripLeadingTypeWords(norm);
  const cands = new Set<string>();

  for (const [vnKeys, hanList] of VN_TO_CBETA_KEYWORDS) {
    const matched = vnKeys.some((vk) => {
      if (norm === vk || stripped === vk) return true;
      if (vk.length >= 4 && (` ${norm} `.includes(` ${vk} `) || (stripped && ` ${stripped} `.includes(` ${vk} `)))) {
        return true;
      }
      if (norm.length >= 4 && vk.includes(norm)) return true;
      if (stripped.length >= 4 && vk.includes(stripped)) return true;
      return false;
    });
    if (matched) {
      for (const h of hanList) cands.add(h);
    }
  }

  return Array.from(cands);
}

const CANON_ORDER: Record<string, number> = {
  T: 0,
  X: 1,
  N: 2,
  J: 3,
  ZW: 4,
  B: 5,
  I: 6,
  G: 7,
  D: 8,
  GA: 9,
  F: 10,
  L: 11,
  P: 12,
  C: 13,
  A: 14,
  K: 15,
  CC: 16,
  GB: 17,
  S: 18,
  U: 19,
  M: 20,
  ZS: 21,
  Y: 22,
  YP: 23,
  TX: 24,
  LC: 25,
};

/** Phát hiện sớ giải / chú thích / giảng ký để xếp kinh gốc lên trước (B7). */
export function isCommentaryTitle(han: string): boolean {
  return /(?:疏|鈔|抄|註|注|解|記|義|科|纂|略|演|述|講義|玄義|文句|直解|集註|會解|箋|釋|箋註|補註|指歸|宗鏡|管見|懸談)$/.test(
    han.trim()
  );
}

/** Sắp xếp danh sách kinh mặc định: Tạng T trước (B7), sau đó các tạng chính theo thứ tự chuẩn. */
export function sortMucDefault(list: MucKinh[]): MucKinh[] {
  return [...list].sort((a, b) => {
    const ca = CANON_ORDER[a.canon] ?? 99;
    const cb = CANON_ORDER[b.canon] ?? 99;
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id, "en", { numeric: true });
  });
}

/** Lọc & xếp hạng mục lục CBETA hỗ trợ tên kinh, âm Hán Việt & dịch giả tiếng Việt có dấu / không dấu (A5, B7, S2). */
export function filterAndRankMuc(list: MucKinh[], rawQuery: string): MucKinh[] {
  const q = rawQuery.trim();
  if (!q) return sortMucDefault(list);

  const norm = cleanVnQuery(q);
  const stripped = stripLeadingTypeWords(norm);
  const cjkTerms = resolveCbetaTitleCjkTerms(q);
  const directCjk = hasCjk(q) ? simpToTrad(q) : "";

  const scored: { item: MucKinh; score: number }[] = [];

  for (const m of list) {
    const titleLatin = cleanVnQuery(`${m.vn || ""} ${m.hv || ""}`);
    const idVolLatin = cleanVnQuery(`${m.id} ${m.canon} ${m.vol}`);
    const authorLatin = cleanVnQuery(m.tacGia || "");

    let score = 0;
    if (m.id.toLowerCase() === q.toLowerCase()) {
      score = 1000;
    } else if (directCjk) {
      if (m.han.includes(directCjk)) {
        score = m.han.startsWith(directCjk) ? 640 : 600;
      } else if (m.tacGia.includes(directCjk)) {
        score = 360;
      }
    }

    if (norm) {
      if (titleLatin && titleLatin.includes(norm)) {
        score = Math.max(score, titleLatin.startsWith(norm) ? 620 : 570);
      } else if (stripped && stripped.length >= 3 && titleLatin && titleLatin.includes(stripped)) {
        score = Math.max(score, titleLatin.startsWith(stripped) ? 590 : 540);
      } else if (idVolLatin.includes(norm)) {
        score = Math.max(score, 520);
      } else if (authorLatin && authorLatin.includes(norm)) {
        score = Math.max(score, 340);
      }
    }

    if (cjkTerms.length > 0) {
      for (const term of cjkTerms) {
        if (m.han.includes(term)) {
          score = Math.max(score, m.han.startsWith(term) ? 610 : 560);
        } else if (m.tacGia.includes(term)) {
          score = Math.max(score, 350);
        }
      }
    }

    if (score > 0) {
      // B7, S2: Kinh gốc xếp trên sớ giải, Tạng T ưu tiên trước
      if (!isCommentaryTitle(m.han)) score += 120;
      if (m.canon === "T") score += 80;
      if (/經(?:\(第\d+卷[-－]第\d+卷\))?$/.test(m.han.trim())) score += 40;
      scored.push({ item: m, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ca = CANON_ORDER[a.item.canon] ?? 99;
    const cb = CANON_ORDER[b.item.canon] ?? 99;
    if (ca !== cb) return ca - cb;
    return a.item.id.localeCompare(b.item.id, "en", { numeric: true });
  });

  return scored.map((x) => x.item);
}
