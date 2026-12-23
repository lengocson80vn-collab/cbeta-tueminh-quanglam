import { ALL_CANONS } from "@/lib/constants";

/**
 * Bảng tên dùng chung cho mọi trang (C4, C7, T3):
 * Chuẩn hóa nhãn Triều đại, Bộ loại, Tạng kinh và Dịch giả từ CBETA sang tiếng Việt kèm chữ Hán,
 * tuyệt đối không tạo ngoặc lồng ngoặc.
 */

interface DynastyEntry {
  vn: string;
  han: string;
}

const DYNASTY_CANONICAL_MAP: Record<string, DynastyEntry> = {
  後漢: { vn: "Đông Hán, Hậu Hán", han: "東漢, 後漢" },
  東漢: { vn: "Đông Hán, Hậu Hán", han: "東漢, 後漢" },
  "東漢/後漢": { vn: "Đông Hán, Hậu Hán", han: "東漢, 後漢" },
  "後漢/東漢": { vn: "Đông Hán, Hậu Hán", han: "東漢, 後漢" },
  漢: { vn: "Nhà Hán", han: "漢" },
  三國吳: { vn: "Tam Quốc Ngô", han: "三國吳" },
  吳: { vn: "Đông Ngô", han: "吳" },
  曹魏: { vn: "Tào Ngụy", han: "曹魏" },
  魏: { vn: "Nhà Ngụy", han: "魏" },
  西晉: { vn: "Tây Tấn", han: "西晉" },
  東晉: { vn: "Đông Tấn", han: "東晉" },
  晉: { vn: "Nhà Tấn", han: "晉" },
  前秦: { vn: "Tiền Tần, Phù Tần", han: "前秦, 符秦" },
  符秦: { vn: "Tiền Tần, Phù Tần", han: "前秦, 符秦" },
  苻秦: { vn: "Tiền Tần, Phù Tần", han: "前秦, 符秦" },
  "前秦/符秦": { vn: "Tiền Tần, Phù Tần", han: "前秦, 符秦" },
  "符秦/前秦": { vn: "Tiền Tần, Phù Tần", han: "前秦, 符秦" },
  後秦: { vn: "Hậu Tần, Diêu Tần", han: "後秦, 姚秦" },
  姚秦: { vn: "Hậu Tần, Diêu Tần", han: "後秦, 姚秦" },
  "後秦/姚秦": { vn: "Hậu Tần, Diêu Tần", han: "後秦, 姚秦" },
  "姚秦/後秦": { vn: "Hậu Tần, Diêu Tần", han: "後秦, 姚秦" },
  西秦: { vn: "Tây Tần", han: "西秦" },
  乞伏秦: { vn: "Tây Tần, Khất Phục Tần", han: "西秦, 乞伏秦" },
  秦: { vn: "Nhà Tần", han: "秦" },
  北涼: { vn: "Bắc Lương", han: "北涼" },
  前涼: { vn: "Tiền Lương", han: "前涼" },
  西涼: { vn: "Tây Lương", han: "西涼" },
  後涼: { vn: "Hậu Lương", han: "後涼" },
  劉宋: { vn: "Lưu Tống", han: "劉宋" },
  蕭齊: { vn: "Tiêu Tề", han: "蕭齊" },
  齊: { vn: "Nam Tề", han: "齊" },
  梁: { vn: "Lương, Tiêu Lương", han: "梁, 蕭梁" },
  蕭梁: { vn: "Lương, Tiêu Lương", han: "梁, 蕭梁" },
  "梁/蕭梁": { vn: "Lương, Tiêu Lương", han: "梁, 蕭梁" },
  "蕭梁/梁": { vn: "Lương, Tiêu Lương", han: "梁, 蕭梁" },
  陳: { vn: "Nhà Trần", han: "陳" },
  元魏: { vn: "Nguyên Ngụy, Bắc Ngụy, Hậu Ngụy", han: "元魏, 北魏, 後魏" },
  北魏: { vn: "Nguyên Ngụy, Bắc Ngụy, Hậu Ngụy", han: "元魏, 北魏, 後魏" },
  後魏: { vn: "Nguyên Ngụy, Bắc Ngụy, Hậu Ngụy", han: "元魏, 北魏, 後魏" },
  "元魏/北魏/後魏": { vn: "Nguyên Ngụy, Bắc Ngụy, Hậu Ngụy", han: "元魏, 北魏, 後魏" },
  "元魏/後魏": { vn: "Nguyên Ngụy, Bắc Ngụy, Hậu Ngụy", han: "元魏, 北魏, 後魏" },
  東魏: { vn: "Đông Ngụy", han: "東魏" },
  西魏: { vn: "Tây Ngụy", han: "西魏" },
  北齊: { vn: "Bắc Tề", han: "北齊" },
  北周: { vn: "Bắc Chu", han: "北周" },
  隋: { vn: "Nhà Tùy", han: "隋" },
  // X0343, X0451, X0582 trong CBETA ghi "胡 吉藏撰" (Thiền sư Cát Tạng, gốc Tây Vực/An Tức, đời Tùy–Đường)
  胡: { vn: "Hồ, gốc Tây Vực, Cát Tạng", han: "胡" },
  唐: { vn: "Nhà Đường", han: "唐" },
  五代: { vn: "Ngũ Đại", han: "五代" },
  後梁: { vn: "Hậu Lương", han: "後梁" },
  後唐: { vn: "Hậu Đường", han: "後唐" },
  後晉: { vn: "Hậu Tấn", han: "後晉" },
  後周: { vn: "Hậu Chu", han: "後周" },
  吳越: { vn: "Ngô Việt", han: "吳越" },
  南唐: { vn: "Nam Đường", han: "南唐" },
  南漢: { vn: "Nam Hán", han: "南漢" },
  遼: { vn: "Nhà Liêu", han: "遼" },
  宋: { vn: "Nhà Tống", han: "宋" },
  北宋: { vn: "Bắc Tống", han: "北宋" },
  南宋: { vn: "Nam Tống", han: "南宋" },
  西夏: { vn: "Tây Hạ", han: "西夏" },
  金: { vn: "Nhà Kim", han: "金" },
  元: { vn: "Nhà Nguyên", han: "元" },
  明: { vn: "Nhà Minh", han: "明" },
  清: { vn: "Nhà Thanh", han: "清" },
  民國: { vn: "Dân Quốc", han: "民國" },
  現代: { vn: "Hiện đại", han: "現代" },
  當代: { vn: "Đương đại", han: "當代" },
  新羅: { vn: "Tân La", han: "新羅" },
  高麗: { vn: "Cao Ly", han: "高麗" },
  朝鮮: { vn: "Triều Tiên", han: "朝鮮" },
  日本: { vn: "Nhật Bản", han: "日本" },
  印度: { vn: "Ấn Độ", han: "印度" },
  西域: { vn: "Tây Vực", han: "西域" },
  吐蕃: { vn: "Thổ Phồn, Tây Tạng", han: "吐蕃" },
  南齊: { vn: "Nam Tề", han: "南齊" },
  高齊: { vn: "Bắc Tề", han: "高齊" },
  宇文周: { vn: "Bắc Chu", han: "宇文周" },
  石晉: { vn: "Hậu Tấn", han: "石晉" },
  南北朝: { vn: "Nam Bắc Triều", han: "南北朝" },
  夏: { vn: "Tây Hạ", han: "夏" },
  唐宋: { vn: "Đường Tống", han: "唐宋" },
  失譯: { vn: "Thất dịch", han: "失譯" },
  闕譯: { vn: "Khuyết dịch", han: "闕譯" },
};

const CATEGORY_VN_MAP: Record<string, string> = {
  阿含部類: "Bộ A-hàm",
  本緣部類: "Bộ Bản Duyên",
  般若部類: "Bộ Bát-nhã",
  法華部類: "Bộ Pháp Hoa",
  華嚴部類: "Bộ Hoa Nghiêm",
  寶積部類: "Bộ Bảo Tích",
  涅槃部類: "Bộ Niết-bàn",
  大集部類: "Bộ Đại Tập",
  經集部類: "Bộ Kinh Tập",
  密教部類: "Bộ Mật Giáo",
  律部類: "Bộ Luật",
  釋經論部類: "Bộ Thích Kinh Luận",
  毘曇部類: "Bộ Tỳ-đàm",
  中觀部類: "Bộ Trung Quán",
  瑜伽部類: "Bộ Du-già",
  論集部類: "Bộ Luận Tập",
  經疏部類: "Bộ Kinh Sớ",
  律疏部類: "Bộ Luật Sớ",
  論疏部類: "Bộ Luận Sớ",
  諸宗部類: "Bộ Chư Tông",
  史傳部類: "Bộ Sử Truyện",
  事彙部類: "Bộ Sự Vựng, Từ Điển",
  目錄部類: "Bộ Mục Lục",
  古逸部類: "Bộ Cổ Dật",
  疑似部類: "Bộ Nghi Tự",
  禪宗部類: "Bộ Thiền Tông",
  淨土宗部類: "Bộ Tịnh Độ Tông",
  天台宗部類: "Bộ Thiên Thai Tông",
  華嚴宗部類: "Bộ Hoa Nghiêm Tông",
  法相宗部類: "Bộ Pháp Tướng Tông",
  三論宗部類: "Bộ Tam Luận Tông",
  外教部類: "Bộ Ngoại Giáo",
  南傳大藏經部類: "Bộ Nam Truyền Đại Tạng Kinh",
  國圖善本部類: "Bộ Thiện Bản Quốc Đồ",
  敦煌寫本部類: "Bộ Tả Bản Đôn Hoàng",
  南傳大藏經: "Nam Truyền, Tạng N",
  新編部類: "Bộ Tân Biên",
  現代佛教學術著作: "Phật học cận hiện đại",
  歷代藏經補遺: "Bổ di Đại Tạng lịch đại",
  藏外佛教文獻: "Văn hiến Phật giáo Tạng ngoại",
  大藏經補編: "Đại Tạng Kinh Bổ Biên",
  方廣大藏經: "Phương Quảng Đại Tạng Kinh",
  金藏: "Kim Tạng",
  高麗藏: "Cao Ly Tạng",
  嘉興藏: "Gia Hưng Tạng",
  乾隆藏: "Càn Long Tạng",
  正史佛教資料類編: "Tư liệu Phật giáo Chính sử",
};

/** Bảng dịch giả / tác giả phổ biến trong CBETA để luôn kèm tên Việt khi hiển thị (C4). */
const CREATOR_VN_MAP: Record<string, string> = {
  鳩摩羅什: "Cưu-ma-la-thập",
  玄奘: "Huyền Trang",
  真諦: "Chân Đế",
  義淨: "Nghĩa Tịnh",
  不空: "Bất Không",
  佛陀耶舍: "Phật-đà-da-xá",
  竺佛念: "Trúc Phật Niệm",
  支謙: "Chi Khiêm",
  竺法護: "Trúc Pháp Hộ",
  安世高: "An Thế Cao",
  曇無讖: "Đàm-vô-sấm",
  求那跋陀羅: "Cầu-na-bạt-đà-la",
  實叉難陀: "Thật-xoa-nan-đà",
  菩提流支: "Bồ-đề-lưu-chi",
  菩提流志: "Bồ-đề-lưu-chí",
  施護: "Thí Hộ",
  法賢: "Pháp Hiền",
  天息災: "Thiên Tức Tai",
  印順: "Thích Ấn Thuận",
  演培: "Thích Diễn Bồi",
  太虛: "Thích Thái Hư",
  呂澂: "Lữ Trừng",
  智顗: "Trí Khải",
  湛然: "Trạm Nhiên",
  吉藏: "Cát Tạng",
  窺基: "Khuy Cơ",
  法藏: "Pháp Tạng",
  澄觀: "Trừng Quán",
  宗密: "Tông Mật",
  道宣: "Đạo Tuyên",
  道世: "Đạo Thế",
  善導: "Thiện Đạo",
  智旭: "Ngẫu Ích Trí Húc",
  蕅益智旭: "Ngẫu Ích Trí Húc",
  祩宏: "Liên Trì Châu Hoằng",
  德清: "Hàm Sơn Đức Thanh",
  僧肇: "Tăng Triệu",
  僧祐: "Tăng Hựu",
  慧皎: "Huệ Kiểu",
  道原: "Đạo Nguyên",
  法顯: "Pháp Hiển",
  菩提達摩: "Bồ-đề-đạt-ma",
  慧能: "Huệ Năng",
  龍樹: "Long Thọ",
  世親: "Thế Thân",
  無著: "Vô Trước",
  馬鳴: "Mã Minh",
  僧伽提婆: "Tăng-già-đề-bà",
  僧伽婆羅: "Tăng-già-bà-la",
  佛陀跋陀羅: "Phật-đà-bạt-đà-la",
  地婆訶羅: "Địa-bà-ha-la",
  般剌蜜帝: "Bát-lạt-mật-đế",
  畺良耶舍: "Cương-lương-da-xá",
  康僧鎧: "Khang Tăng Khải",
  康僧會: "Khang Tăng Hội",
  支婁迦讖: "Chi-lâu-ca-sấm",
  瞿曇僧伽提婆: "Cù-đàm Tăng-già-đề-bà",
  闍那崛多: "Xà-na-quật-đa",
  達磨笈多: "Đạt-ma-cấp-đa",
  那連提耶舍: "Na-liên-đề-da-xá",
  金剛智: "Kim Cang Trí",
  善無畏: "Thiện Vô Úy",
  般若: "Bát-nhã",
  失譯: "Khuyết danh dịch",
  道安: "Đạo An",
  慧遠: "Huệ Viễn",
  智儼: "Trí Nghiễm",
  元曉: "Nguyên Hiểu",
  圓測: "Viên Trắc",
  慧琳: "Huệ Lâm",
  玄應: "Huyền Ứng",
  志磐: "Chí Bàn",
  念常: "Niệm Thường",
  贊寧: "Tán Ninh",
  延壽: "Vĩnh Minh Diên Thọ",
  大佑: "Đại Hựu",
  傳燈: "Truyền Đăng",
};

const CANON_VN_MAP = new Map<string, { name: string; han: string }>(
  ALL_CANONS.map((c) => [c.code, { name: c.name, han: c.han }])
);

/** Bảo đảm chuỗi kết quả không chứa ngoặc lồng ngoặc (T3). */
export function stripInnerParens(s: string): string {
  return s.replace(/[()（）]/g, " ").replace(/\s{2,}/g, " ").trim();
}

function isUnknown(raw?: string | null): boolean {
  if (!raw) return true;
  const s = raw.trim().toLowerCase();
  return !s || s === "unknown" || s === "n/a" || s === "none" || s === "null";
}

function resolveDynastyEntry(raw: string): DynastyEntry | null {
  const key = raw.trim();
  const direct = DYNASTY_CANONICAL_MAP[key];
  if (direct) return direct;
  if (key.includes("/")) {
    const parts = key.split("/").map((p) => p.trim()).filter(Boolean);
    const vnParts: string[] = [];
    const hanParts: string[] = [];
    for (const p of parts) {
      const hit = DYNASTY_CANONICAL_MAP[p];
      if (hit) {
        for (const v of hit.vn.split(",").map((x) => x.trim())) {
          if (v && !vnParts.includes(v)) vnParts.push(v);
        }
        for (const h of hit.han.split(",").map((x) => x.trim())) {
          if (h && !hanParts.includes(h)) hanParts.push(h);
        }
      } else {
        if (!hanParts.includes(p)) hanParts.push(p);
      }
    }
    if (vnParts.length > 0) {
      return { vn: vnParts.join(", "), han: hanParts.join(", ") || key };
    }
  }
  return null;
}

/** C4: Định dạng nhãn Triều đại chuẩn dùng chung (VD: "Hậu Tần, Diêu Tần (後秦, 姚秦)"). */
export function formatDynastyLabel(raw?: string | null): string {
  if (isUnknown(raw)) return "Chưa rõ";
  const key = raw!.trim();
  const hit = resolveDynastyEntry(key);
  return hit ? `${hit.vn} (${hit.han})` : key;
}

/** C4 & T3: Định dạng triều đại tự nhiên cho Truy tìm Xuất xứ (VD: "Đời Đường (唐)", không ngoặc lồng ngoặc). */
export function formatDynastyEra(raw?: string | null): string {
  if (isUnknown(raw)) return "Đại Tạng Kinh CBETA";
  const key = raw!.trim();
  const hit = resolveDynastyEntry(key);
  if (!hit) return `Thời ${stripInnerParens(key)}`;
  const clean = hit.vn.replace(/^Nhà\s+/i, "");
  return `Đời ${clean} (${hit.han})`;
}

/** T3: Chỉ lấy tên triều đại tiếng Việt không ngoặc (an toàn khi lồng trong trích dẫn APA có ngoặc ngoài). */
export function formatDynastyVnOnly(raw?: string | null): string {
  if (isUnknown(raw)) return "CBETA";
  const key = raw!.trim();
  const hit = resolveDynastyEntry(key);
  if (!hit) return stripInnerParens(key);
  const clean = hit.vn.replace(/^Nhà\s+/i, "");
  return `Đời ${clean}`;
}

/** C4: Định dạng Bộ loại chuẩn dùng chung (VD: "Bộ A-hàm (阿含部類)"). */
export function formatCategoryLabel(raw?: string | null): string {
  if (isUnknown(raw)) return "Chưa rõ";
  const key = raw!.trim();
  if (key.includes(",")) {
    return key
      .split(",")
      .map((part) => formatCategoryLabel(part))
      .join(", ");
  }
  const vn = CATEGORY_VN_MAP[key] || CATEGORY_VN_MAP[`${key}類`];
  return vn ? `${vn} (${stripInnerParens(key)})` : key;
}

/** C4: Tên tạng trong bộ lọc dùng tên tiếng Việt đã chuẩn hóa ở /dai-tang kèm mã tạng. */
export function formatCanonLabel(code?: string | null, fallbackName?: string | null): string {
  if (isUnknown(code)) return "Chưa rõ";
  const k = code!.trim();
  const hit = CANON_VN_MAP.get(k);
  if (hit) return `${k} · ${hit.name} (${hit.han})`;
  return fallbackName ? `${k} · ${fallbackName}` : k;
}

/** C4: Định dạng tên Tác giả / Dịch giả kèm âm Việt cho các vị kinh điển phổ biến. */
export function formatCreatorLabel(raw?: string | null): string {
  if (isUnknown(raw)) return "Chưa rõ";
  const key = raw!.trim();
  const direct = CREATOR_VN_MAP[key];
  if (direct) return `${direct} (${stripInnerParens(key)})`;
  return key;
}

const DYNASTY_PREFIX_KEYS = Object.keys(DYNASTY_CANONICAL_MAP)
  .filter((k) => !k.includes("/"))
  .sort((a, b) => b.length - a.length);

const CREATOR_KEYS = Object.keys(CREATOR_VN_MAP).sort((a, b) => b.length - a.length);

/**
 * C4 & T3: Gắn nhãn Việt kèm Hán cho dòng byline CBETA (VD: "姚秦 鳩摩羅什譯" -> "Hậu Tần, Diêu Tần · Cưu-ma-la-thập (姚秦 鳩摩羅什譯)").
 * Tránh mọi ngoặc lồng ngoặc nếu byline gốc có dấu ngoặc.
 */
export function formatBylineLabel(raw?: string | null): string {
  if (isUnknown(raw)) return "";
  const s = raw!.trim();
  if (!/[\u3400-\u9fff]/.test(s)) return s;

  let vnDyn = "";
  let rest = s;
  for (const dk of DYNASTY_PREFIX_KEYS) {
    if (s.startsWith(`${dk} `) || s.startsWith(`${dk}　`)) {
      vnDyn = DYNASTY_CANONICAL_MAP[dk].vn;
      rest = s.slice(dk.length).trim();
      break;
    }
  }

  let vnCreator = "";
  for (const ck of CREATOR_KEYS) {
    if (rest.includes(ck)) {
      vnCreator = CREATOR_VN_MAP[ck];
      break;
    }
  }

  const vnPrefix = [vnDyn, vnCreator].filter(Boolean).join(" · ");
  if (!vnPrefix) return s;
  const cleanOrig = stripInnerParens(s);
  return `${vnPrefix} (${cleanOrig})`;
}
