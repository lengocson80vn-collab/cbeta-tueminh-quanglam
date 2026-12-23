import hanVietRaw from "@/data/han-viet.json";

/**
 * Nguồn âm Hán Việt chính thức (A7, S2):
 * - Bảng gốc `src/data/han-viet.json`: Trích xuất trực tiếp từ trường `kVietnamese` của
 *   Unicode Consortium Unihan Database (biên tập dựa trên Từ điển Hán Việt Thiều Chửu,
 *   Đào Duy Anh và Hội Bảo tồn Di sản Chữ Nôm / Nom Foundation).
 * - Tầng bổ sung từ ghép & chữ đa âm Phật học bên dưới chỉ hiệu đính ngữ cảnh Phật điển
 *   (ví dụ: 般若 -> bát nhã, 願重 -> nguyện trọng, 廣長 -> quảng trường, 分 -> phần khi chỉ phần/đoạn).
 * - Chữ không có trong nguồn: hiển thị `[?]` và trả về danh sách `missingChars`, tuyệt đối không đoán.
 */
export const HAN_VIET_SOURCE =
  "Unicode Unihan kVietnamese (Hội Bảo tồn Di sản Chữ Nôm / Từ điển Hán Việt Thiều Chửu) & hiệu đính từ ghép Phật học";

const UNIHAN_HV = hanVietRaw as Record<string, string>;

/** Từ ghép Phật học và cụm ngữ cảnh chữ đa âm (khớp dài nhất trước). */
const BUDDHIST_COMPOUNDS: [string, string][] = [
  ["阿耨多羅三藐三菩提", "a nậu đa la tam miệu tam bồ đề"],
  ["般若波羅蜜多", "bát nhã ba la mật đa"],
  ["般若波羅蜜", "bát nhã ba la mật"],
  ["祇樹給孤獨園", "kì thụ cấp cô độc viên"],
  ["釋迦牟尼", "thích ca mâu ni"],
  ["觀世音菩薩", "quán thế âm bồ tát"],
  ["觀自在菩薩", "quán tự tại bồ tát"],
  ["大勢至菩薩", "đại thế chí bồ tát"],
  ["阿彌陀佛", "a di đà phật"],
  ["南無阿彌陀佛", "nam mô a di đà phật"],
  ["如是我聞", "như thị ngã văn"],
  ["廣長舌相", "quảng trường thiệt tướng"],
  ["廣長舌", "quảng trường thiệt"],
  ["百千萬分", "bách thiên vạn phần"],
  ["行深願重", "hành thâm nguyện trọng"],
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
  ["比丘尼", "tì kheo ni"],
  ["比丘", "tì kheo"],
  ["沙彌尼", "sa di ni"],
  ["沙彌", "sa di"],
  ["般若", "bát nhã"],
  ["菩薩", "bồ tát"],
  ["菩提", "bồ đề"],
  ["大般涅槃", "đại bát niết bàn"],
  ["般涅槃", "bát niết bàn"],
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
  ["喜樂", "hỉ lạc"],
  ["苦樂", "khổ lạc"],
  ["音樂", "âm nhạc"],
  ["天樂", "thiên nhạc"],
  ["伎樂", "kĩ nhạc"],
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
  ["布施", "bố thí"],
  ["財施", "tài thí"],
  ["法施", "pháp thí"],
  ["無畏施", "vô úy thí"],
  ["供養", "cúng dường"],
  ["差別", "sai biệt"],
  ["若干", "nhược can"],
  ["降伏", "hàng phục"],
  ["校勘", "hiệu khám"],
  ["校對", "hiệu đối"],
  ["點校", "điểm hiệu"],
  // A7: Chữ nhiều âm theo ngữ cảnh (重 -> trọng, 長 -> trường, 分 -> phần, 處 -> xứ, 退 -> thoái)
  ["七菩提分", "thất bồ đề phần"],
  ["八聖道分", "bát thánh đạo phần"],
  ["阿閦鞞佛", "A Súc Bệ Phật"],
  ["阿鞞跋致", "a bệ bạt trí"],
  ["一生補處", "nhất sinh bổ xứ"],
  ["俱會一處", "câu hội nhất xứ"],
  ["四重", "tứ trọng"],
  ["阿閦", "a súc"],
  ["菩提分", "bồ đề phần"],
  ["聖道分", "thánh đạo phần"],
  ["道分", "đạo phần"],
  ["處理", "xử lí"],
  ["處置", "xử trí"],
  ["處斷", "xử đoán"],
  ["處罰", "xử phạt"],
  ["處決", "xử quyết"],
  ["處分", "xử phân"],
  ["處治", "xử trị"],
  ["願重", "nguyện trọng"],
  ["尊重", "tôn trọng"],
  ["敬重", "kính trọng"],
  ["貴重", "quý trọng"],
  ["鄭重", "trịnh trọng"],
  ["輕重", "khinh trọng"],
  ["深重", "thâm trọng"],
  ["重大", "trọng đại"],
  ["重罪", "trọng tội"],
  ["重病", "trọng bệnh"],
  ["重恩", "trọng ân"],
  ["自重", "tự trọng"],
  ["厚重", "hậu trọng"],
  ["廣長", "quảng trường"],
  ["長夜", "trường dạ"],
  ["長壽", "trường thọ"],
  ["長遠", "trường viễn"],
  ["長久", "trường cửu"],
  ["長短", "trường đoản"],
  ["長時", "trường thời"],
  ["長阿含", "trường a hàm"],
  ["中阿含", "trung a hàm"],
  ["雜阿含", "tạp a hàm"],
  ["增壹阿含", "tăng nhất a hàm"],
  ["阿含", "a hàm"],
  ["一分", "nhất phần"],
  ["二分", "nhị phần"],
  ["三分", "tam phần"],
  ["四分", "tứ phần"],
  ["五分", "ngũ phần"],
  ["六分", "lục phần"],
  ["七分", "thất phần"],
  ["八分", "bát phần"],
  ["九分", "cửu phần"],
  ["十分", "thập phần"],
  ["百分", "bách phần"],
  ["千分", "thiên phần"],
  ["萬分", "vạn phần"],
  ["幾分", "kỉ phần"],
  ["少分", "thiểu phần"],
  ["多分", "đa phần"],
  ["半分", "bán phần"],
  ["全分", "toàn phần"],
  ["分衛", "phần vệ"],
  ["自性分", "tự tánh phần"],
  ["法分", "pháp phần"],
  ["支分", "chi phần"],
  ["本分", "bản phần"],
  ["福分", "phúc phần"],
  ["身分", "thân phần"],
  ["隨分", "tùy phần"],
  ["修行", "tu hành"],
  ["行深", "hành thâm"],
  ["行者", "hành giả"],
  ["梵行", "phạm hạnh"],
  ["菩薩行", "bồ tát hạnh"],
];

/** Chữ đơn hiệu đính âm Hán Việt chuẩn Phật học từ Unihan / Thiều Chửu (A7). */
const BUDDHIST_SINGLE: Record<string, string> = {
  // Các chữ Thầy yêu cầu hiệu đính trực tiếp
  "地": "địa",
  "號": "hiệu",
  "示": "thị",
  "哆": "đa",
  "沮": "trở",
  "幾": "kỉ",
  "退": "thoái",
  "處": "xứ",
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
  // Các chữ sai âm chính phát hiện khi rà T0235, T0251, T0366, T0099
  "牟": "mâu",
  "差": "sai",
  "筏": "phạt",
  "干": "can",
  "頂": "đỉnh",
  "任": "nhậm",
  "校": "hiệu",
  "離": "li",
  "喜": "hỉ",
  "奇": "kì",
  "理": "lí",
  "技": "kĩ",
  "美": "mĩ",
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
  "祇": "kì",
  "給": "cấp",
  "無": "vô",
  "不": "bất",
  "為": "vi",
  "於": "ư",
  "與": "dữ",
  "而": "nhi",
  "之": "chi",
  "其": "kì",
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
  "多": "đa",
  "波": "ba",
  "提": "đề",
  "菩": "bồ",
  "須": "tu",
  "舍": "xá",
  "利": "lợi",
  "弗": "phất",
  "阿": "a",
  "彌": "di",
  "南": "nam",
  "摩": "ma",
  "尼": "ni",
  "耶": "da",
  "那": "na",
  "跋": "bạt",
  "揭": "yết",
  "度": "độ",
  "渡": "độ",
  "智": "trí",
  "悲": "bi",
  "慈": "từ",
  "戒": "giới",
  "定": "định",
  "念": "niệm",
  "信": "tín",
  "願": "nguyện",
  "精": "tinh",
  "進": "tiến",
  "忍": "nhẫn",
  "辱": "nhục",
  "施": "thi",
  "布": "bố",
  "壇": "đàn",
  "圓": "viên",
  "滿": "mãn",
  "明": "minh",
  "光": "quang",
  "照": "chiếu",
  "見": "kiến",
  "聽": "thính",
  "言": "ngôn",
  "語": "ngữ",
  "名": "danh",
  "字": "tự",
  "句": "cú",
  "義": "nghĩa",
  "事": "sự",
  "體": "thể",
  "用": "dụng",
  "本": "bản",
  "末": "mạt",
  "始": "thủy",
  "終": "chung",
  "一": "nhất",
  "三": "tam",
  "四": "tứ",
  "五": "ngũ",
  "六": "lục",
  "七": "thất",
  "八": "bát",
  "九": "cửu",
  "十": "thập",
  "百": "bách",
  "千": "thiên",
  "萬": "vạn",
  "億": "ức",
  "大": "đại",
  "小": "tiểu",
  "上": "thượng",
  "下": "hạ",
  "中": "trung",
  "前": "tiền",
  "後": "hậu",
  "內": "nội",
  "外": "ngoại",
};

const PUNCT_MAP: Record<string, string> = {
  "，": ",",
  "。": ".",
  "、": ",",
  "；": ";",
  "：": ":",
  "？": "?",
  "！": "!",
  "「": "“",
  "」": "”",
  "『": "‘",
  "』": "’",
  "（": "(",
  "）": ")",
  "《": "«",
  "》": "»",
  "　": " ",
};

const CJK_RE = /[\u3400-\u9fff\uf900-\ufaff\u{20000}-\u{323af}]/u;
const CHAPTER_PHAN_RE = /^第([一二三四五六七八九十百千]+)分/;

// A7: Quy tắc viết "i" sau phụ âm đơn (kì, lí, kĩ, mĩ, hỉ, tỉ, li...)
const Y_TO_I_CONSONANT_RE = /\b(k|l|m|h|t|v|s|b|d|n|p|r|x)(y|ý|ỳ|ỷ|ỹ|ỵ)\b/g;
const Y_TO_I_MAP: Record<string, string> = { y: "i", ý: "í", ỳ: "ì", ỷ: "ỉ", ỹ: "ĩ", ỵ: "ị" };

function normalizeIAfterConsonant(syl: string): string {
  return syl.replace(Y_TO_I_CONSONANT_RE, (_, c: string, y: string) => c + (Y_TO_I_MAP[y] || y));
}

function capitalizeSentences(s: string): string {
  return s.replace(
    /(^|[.!?]\s+|[“‘]\s*)([a-zàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ])/gu,
    (_, pre: string, ch: string) => pre + ch.toUpperCase()
  );
}

function titleCaseVietnamese(s: string): string {
  return s.replace(
    /(^|[\s(\[/·-])([a-zàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ])/gu,
    (_, pre: string, ch: string) => pre + ch.toUpperCase()
  );
}

export function convertToHanViet(text: string, missingSet: Set<string>): string {
  const trimmed = String(text || "").trim();
  if (!trimmed) return "";
  // Không phiên âm dòng chỉ có số hiệu tiếng Anh (VD: "No. 251 [Nos. 250, 252-255]")
  if (!CJK_RE.test(trimmed)) return "";

  const tokens: string[] = [];
  let i = 0;
  while (i < trimmed.length) {
    // Khớp dạng "第...分" (VD: 第一分 -> đệ nhất phần, 第三十二分 -> đệ tam thập nhị phần)
    const slice = trimmed.slice(i);
    const chapMatch = slice.match(CHAPTER_PHAN_RE);
    if (chapMatch) {
      tokens.push("đệ");
      for (const nch of chapMatch[1]) {
        const nr = BUDDHIST_SINGLE[nch] || UNIHAN_HV[nch];
        tokens.push(nr ? normalizeIAfterConsonant(nr) : "[?]");
      }
      tokens.push("phần");
      i += chapMatch[0].length;
      continue;
    }

    let matchedCompound = false;
    for (const [han, hv] of BUDDHIST_COMPOUNDS) {
      if (trimmed.startsWith(han, i)) {
        tokens.push(normalizeIAfterConsonant(hv));
        i += han.length;
        matchedCompound = true;
        break;
      }
    }
    if (matchedCompound) continue;

    // Xử lý surrogate pair cho chữ Hán mở rộng (Ext B..J)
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
      tokens.push(normalizeIAfterConsonant(single));
    } else if (CJK_RE.test(ch)) {
      missingSet.add(ch);
      tokens.push("[?]");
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

/**
 * S2: Đọc âm Hán Việt cho tên bộ kinh từ nguồn Unihan + từ ghép Phật học.
 * Nếu tên kinh có chữ dị thể/ghép chữ ([...]) hoặc chữ chưa có trong bảng nguồn,
 * trả về chuỗi rỗng để giao diện giữ nguyên chữ Hán và báo lại cho người duyệt.
 */
export function convertTitleToHanViet(hanTitle: string): string {
  const raw = String(hanTitle || "").trim();
  if (!raw) return "";
  // Loại hậu tố phạm vi quyển "(第1卷-第600卷)" trước khi đọc tên kinh
  const core = raw.replace(/\(第\d+卷[-－]第\d+卷\)\s*$/, "").trim();
  if (!core || !CJK_RE.test(core)) return "";
  // Nếu chứa ký hiệu chữ ghép gaiji (như [口*梨]) -> chưa chắc âm, giữ nguyên chữ Hán
  if (/\[[^\]]+\]/.test(core)) return "";
  const missing = new Set<string>();
  const hv = convertToHanViet(core, missing);
  if (missing.size > 0 || !hv || hv.includes("[?]")) return "";
  return titleCaseVietnamese(hv);
}
