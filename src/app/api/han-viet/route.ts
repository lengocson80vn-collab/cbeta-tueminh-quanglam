import { NextResponse } from "next/server";
import hanVietRaw from "@/data/han-viet.json";

const UNIHAN_HV = hanVietRaw as Record<string, string>;

/** Từ ghép Phật học ưu tiên đọc chuẩn âm Hán–Việt Phật giáo (khớp dài nhất trước). */
const BUDDHIST_COMPOUNDS: [string, string][] = [
  ["阿耨多羅三藐三菩提", "a nậu đa la tam miệu tam bồ đề"],
  ["般若波羅蜜多", "bát nhã ba la mật đa"],
  ["般若波羅蜜", "bát nhã ba la mật"],
  ["祇樹給孤獨園", "kỳ thụ cấp cô độc viên"],
  ["釋迦牟尼", "thích ca mâu ni"],
  ["觀世音菩薩", "quán thế âm bồ tát"],
  ["觀自在菩薩", "quán tự tại bồ tát"],
  ["大勢至菩薩", "đại thế chí bồ tát"],
  ["阿彌陀佛", "a di đà phật"],
  ["南無阿彌陀佛", "nam mô a di đà phật"],
  ["如是我聞", "như thị ngã văn"],
  ["摩訶薩", "ma ha tát"],
  ["波羅蜜多", "ba la mật đa"],
  ["波羅蜜", "ba la mật"],
  ["阿彌陀", "a di đà"],
  ["阿羅漢", "a la hán"],
  ["須菩提", "tu bồ đề"],
  ["舍利弗", "xá lợi phất"],
  ["舍利子", "xá lợi tử"],
  ["舍利", "xá lợi"],
  ["舍衛國", "xá vệ quốc"],
  ["舍衛城", "xá vệ thành"],
  ["王舍城", "vương xá thành"],
  ["靈鷲山", "linh thứu sơn"],
  ["須彌山", "tu di sơn"],
  ["陀羅尼", "đà la ni"],
  ["曼荼羅", "mạn đà la"],
  ["維摩詰", "duy ma cật"],
  ["優婆塞", "ưu bà tắc"],
  ["優婆夷", "ưu bà di"],
  ["比丘尼", "tỳ kheo ni"],
  ["比丘", "tỳ kheo"],
  ["沙彌尼", "sa di ni"],
  ["沙彌", "sa di"],
  ["般若", "bát nhã"],
  ["菩薩", "bồ tát"],
  ["菩提", "bồ đề"],
  ["涅槃", "niết bàn"],
  ["南無", "nam mô"],
  ["摩訶", "ma ha"],
  ["彌勒", "di lặc"],
  ["文殊", "văn thù"],
  ["普賢", "phổ hiền"],
  ["地藏", "địa tạng"],
  ["三昧", "tam muội"],
  ["僧伽", "tăng già"],
  ["伽藍", "già lam"],
  ["佛陀", "phật đà"],
  ["禪那", "thiền na"],
  ["大乘", "đại thừa"],
  ["小乘", "tiểu thừa"],
  ["一乘", "nhất thừa"],
  ["三乘", "tam thừa"],
  ["五乘", "ngũ thừa"],
  ["一切", "nhất thiết"],
  ["爾時", "nhĩ thời"],
  ["世尊", "thế tôn"],
  ["長老", "trưởng lão"],
  ["和尚", "hòa thượng"],
  ["剎那", "sát na"],
  ["刹那", "sát na"],
  ["娑婆", "ta bà"],
  ["金剛", "kim cang"],
  ["華嚴", "hoa nghiêm"],
  ["法華", "pháp hoa"],
  ["楞嚴", "lăng nghiêm"],
  ["楞伽", "lăng già"],
  ["極樂", "cực lạc"],
  ["安樂", "an lạc"],
  ["喜樂", "hỷ lạc"],
  ["苦樂", "khổ lạc"],
  ["智慧", "trí tuệ"],
  ["煩惱", "phiền não"],
  ["解脫", "giải thoát"],
  ["緣起", "duyên khởi"],
  ["功德", "công đức"],
  ["莊嚴", "trang nghiêm"],
  ["清淨", "thanh tịnh"],
  ["慈悲", "từ bi"],
  ["眾生", "chúng sinh"],
  ["如來", "như lai"],
  ["法界", "pháp giới"],
  ["實相", "thực tướng"],
  ["無相", "vô tướng"],
  ["諸相", "chư tướng"],
  ["法相", "pháp tướng"],
  ["五蘊", "ngũ uẩn"],
  ["四諦", "tứ đế"],
  ["聖諦", "thánh đế"],
  ["八正道", "bát chánh đạo"],
  ["正念", "chánh niệm"],
  ["正見", "chánh kiến"],
  ["正定", "chánh định"],
  ["無明", "vô minh"],
  ["無常", "vô thường"],
  ["無我", "vô ngã"],
  ["空性", "không tánh"],
  ["佛性", "phật tánh"],
  ["自性", "tự tánh"],
  ["本性", "bản tánh"],
  ["阿賴耶", "a lại da"],
  ["末那", "mạt na"],
  ["唯識", "duy thức"],
  ["中觀", "trung quán"],
  ["止觀", "chỉ quán"],
  ["觀照", "quán chiếu"],
  ["花林窟", "hoa lâm quật"],
  ["花林堂", "hoa lâm đường"],
  ["揭帝", "yết đế"],
  ["般羅", "ba la"],
  ["莎婆訶", "ta bà ha"],
  ["恐怖", "khủng bố"],
  ["究竟", "cứu cánh"],
  ["薩埵", "tát đỏa"],
  ["三藐", "tam miệu"],
  ["修行", "tu hành"],
  ["行深", "hành thâm"],
  ["行者", "hành giả"],
  ["梵行", "phạm hạnh"],
  ["菩薩行", "bồ tát hạnh"],
];

/** Chữ đơn ưu tiên âm Hán Việt chuẩn Phật học (bổ sung / chỉnh âm chuẩn). */
const BUDDHIST_SINGLE: Record<string, string> = {
  "帝": "đế",
  "垢": "cấu",
  "死": "tử",
  "眼": "nhãn",
  "乃": "nãi",
  "子": "tử",
  "迦": "ca",
  "二": "nhị",
  "未": "vị",
  "每": "mỗi",
  "又": "hựu",
  "藉": "tạ",
  "愈": "dũ",
  "鏡": "kính",
  "茫": "mang",
  "唯": "duy",
  "更": "cánh",
  "爾": "nhĩ",
  "受": "thụ",
  "異": "dị",
  "鼻": "tị",
  "夢": "mộng",
  "虛": "hư",
  "祖": "tổ",
  "脫": "thoát",
  "猶": "do",
  "濟": "tế",
  "侍": "thị",
  "循": "tuần",
  "聞": "văn",
  "況": "huống",
  "謂": "vị",
  "妄": "vọng",
  "豈": "khởi",
  "詮": "thuyên",
  "浩": "hạo",
  "悟": "ngộ",
  "但": "đãn",
  "薩": "tát",
  "蘊": "uẩn",
  "行": "hành",
  "時": "thời",
  "觀": "quán",
  "乘": "thừa",
  "藏": "tạng",
  "說": "thuyết",
  "樂": "lạc",
  "重": "trùng",
  "數": "số",
  "覺": "giác",
  "長": "trưởng",
  "著": "trước",
  "相": "tướng",
  "解": "giải",
  "性": "tánh",
  "生": "sinh",
  "正": "chánh",
  "慧": "tuệ",
  "諦": "đế",
  "劫": "kiếp",
  "偈": "kệ",
  "呪": "chú",
  "咒": "chú",
  "疏": "sớ",
  "鈔": "sao",
  "經": "kinh",
  "論": "luận",
  "律": "luật",
  "品": "phẩm",
  "卷": "quyển",
  "譯": "dịch",
  "撰": "soạn",
  "釋": "thích",
  "業": "nghiệp",
  "禪": "thiền",
  "剎": "sát",
  "刹": "sát",
  "祇": "kỳ",
  "給": "cấp",
  "無": "vô",
  "不": "bất",
  "為": "vi",
  "於": "ư",
  "與": "dữ",
  "而": "nhi",
  "之": "chi",
  "其": "kỳ",
  "者": "giả",
  "也": "dã",
  "故": "cố",
  "即": "tức",
  "是": "thị",
  "非": "phi",
  "亦": "diệc",
  "復": "phục",
  "若": "nhược",
  "如": "như",
  "何": "hà",
  "以": "dĩ",
  "所": "sở",
  "能": "năng",
  "得": "đắc",
  "云": "vân",
  "曰": "viết",
  "佛": "phật",
  "法": "pháp",
  "僧": "tăng",
  "心": "tâm",
  "空": "không",
  "色": "sắc",
  "想": "tưởng",
  "識": "thức",
  "苦": "khổ",
  "集": "tập",
  "滅": "diệt",
  "道": "đạo",
  "真": "chân",
  "淨": "tịnh",
  "常": "thường",
  "我": "ngã",
  "眾": "chúng",
  "尊": "tôn",
  "界": "giới",
  "因": "nhân",
  "緣": "duyên",
  "果": "quả",
  "陀": "đà",
  "伽": "già",
  "訶": "ha",
  "婆": "bà",
  "羅": "la",
  "蜜": "mật",
  "提": "đề",
  "彌": "di",
  "勒": "lặc",
  "殊": "thù",
  "賢": "hiền",
  "梵": "phạm",
  "魔": "ma",
  "龍": "long",
  "願": "nguyện",
  "禮": "lễ",
  "讚": "tán",
  "歎": "thán",
  "誦": "tụng",
  "念": "niệm",
  "戒": "giới",
  "定": "định",
  "怖": "bố",
  "埵": "đỏa",
  "藐": "miệu",
  "莎": "ta",
  "罣": "quái",
  "揭": "yết",
  "戱": "hí",
  "鉢": "bát",
  "脩": "tu",
  "閑": "nhàn",
  "恒": "hằng",
};

const PUNCT_MAP: Record<string, string> = {
  "，": ", ",
  "。": ". ",
  "、": ", ",
  "；": "; ",
  "：": ": ",
  "？": "? ",
  "！": "! ",
  "「": "“",
  "」": "”",
  "『": "‘",
  "』": "’",
  "（": "(",
  "）": ")",
  "　": " ",
};

const CJK_RE = /[\u3400-\u9fff\u{20000}-\u{2fa1f}]/u;

function capitalizeSentences(s: string): string {
  return s.replace(/(^|[.!?]\s+|[“‘]\s*)([a-zàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ])/gu, (_, pre: string, ch: string) => {
    return pre + ch.toLocaleUpperCase("vi-VN");
  });
}

function convertToHanViet(text: string, missingSet: Set<string>): string {
  const trimmed = text.trim();
  // Không phiên âm dòng số hiệu tiếng Anh hoặc dòng không có chữ Hán (VD: "No. 251 [Nos. 250, 252-255]")
  if (!trimmed || !CJK_RE.test(trimmed)) return "";

  const tokens: string[] = [];
  let i = 0;
  while (i < trimmed.length) {
    // 1. Khớp cụm từ Phật học dài nhất trước
    let matchedCompound = false;
    for (const [han, hv] of BUDDHIST_COMPOUNDS) {
      if (trimmed.startsWith(han, i)) {
        tokens.push(hv);
        i += han.length;
        matchedCompound = true;
        break;
      }
    }
    if (matchedCompound) continue;

    // Xử lý surrogate pair cho chữ Hán mở rộng (Ext B..F)
    const cp = trimmed.codePointAt(i)!;
    const ch = String.fromCodePoint(cp);
    const step = ch.length;

    if (PUNCT_MAP[ch]) {
      if (tokens.length) tokens[tokens.length - 1] += PUNCT_MAP[ch];
      else tokens.push(PUNCT_MAP[ch]);
      i += step;
      continue;
    }

    const single = BUDDHIST_SINGLE[ch] || UNIHAN_HV[ch];
    if (single) {
      tokens.push(single);
    } else if (CJK_RE.test(ch)) {
      missingSet.add(ch);
      tokens.push(ch);
    } else if (ch.trim()) {
      tokens.push(ch);
    }
    i += step;
  }

  const joined = tokens
    .join(" ")
    .replace(/\s+([,.;:?!’”)])/g, "$1")
    .replace(/([“‘(])\s+/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  return capitalizeSentences(joined);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const lines = Array.isArray(body?.lines) ? (body.lines as unknown[]) : [];
    const safeLines = lines.slice(0, 1500).map((x) => String(x || ""));
    const missingSet = new Set<string>();
    const readings = safeLines.map((line) => convertToHanViet(line, missingSet));
    return NextResponse.json({ readings, missingChars: Array.from(missingSet) });
  } catch {
    return NextResponse.json({ error: "Không chuyển đổi được phiên âm Hán Việt." }, { status: 400 });
  }
}
