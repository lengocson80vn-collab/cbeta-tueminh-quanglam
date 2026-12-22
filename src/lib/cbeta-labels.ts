import { ALL_CANONS } from "@/lib/constants";

/**
 * Chuẩn hóa nhãn Triều đại, Bộ loại, Tạng kinh và Dịch giả từ CBETA sang tiếng Việt + Hán (C4, C7).
 */

const DYNASTY_VN_MAP: Record<string, string> = {
  後漢: "Đông Hán (Hậu Hán)",
  東漢: "Đông Hán",
  漢: "Nhà Hán",
  三國吳: "Tam Quốc Ngô",
  吳: "Đông Ngô",
  曹魏: "Tào Ngụy",
  魏: "Nhà Ngụy",
  西晉: "Tây Tấn",
  東晉: "Đông Tấn",
  晉: "Nhà Tấn",
  前秦: "Tiền Tần (Phù Tần)",
  符秦: "Tiền Tần (Phù Tần)",
  苻秦: "Tiền Tần (Phù Tần)",
  姚秦: "Hậu Tần (Diêu Tần)",
  後秦: "Hậu Tần (Diêu Tần)",
  西秦: "Tây Tần",
  乞伏秦: "Tây Tần (Khất Phục Tần)",
  秦: "Nhà Tần",
  北涼: "Bắc Lương",
  前涼: "Tiền Lương",
  西涼: "Tây Lương",
  後涼: "Hậu Lương",
  劉宋: "Lưu Tống",
  蕭齊: "Tiêu Tề",
  齊: "Nam Tề",
  梁: "Nhà Lương",
  陳: "Nhà Trần",
  元魏: "Nguyên Ngụy (Bắc Ngụy, Hậu Ngụy)",
  後魏: "Nguyên Ngụy (Bắc Ngụy, Hậu Ngụy)",
  北魏: "Nguyên Ngụy (Bắc Ngụy, Hậu Ngụy)",
  東魏: "Đông Ngụy",
  西魏: "Tây Ngụy",
  北齊: "Bắc Tề",
  北周: "Bắc Chu",
  隋: "Nhà Tùy",
  // X0343, X0451, X0582 trong CBETA ghi "胡 吉藏撰" (Thiền sư Cát Tạng, gốc Tây Vực/An Tức, đời Tùy–Đường)
  胡: "Hồ · gốc Tây Vực (Cát Tạng)",
  唐: "Nhà Đường",
  五代: "Ngũ Đại",
  後梁: "Hậu Lương",
  後唐: "Hậu Đường",
  後晉: "Hậu Tấn",
  後周: "Hậu Chu",
  吳越: "Ngô Việt",
  南唐: "Nam Đường",
  南漢: "Nam Hán",
  遼: "Nhà Liêu",
  宋: "Nhà Tống",
  北宋: "Bắc Tống",
  南宋: "Nam Tống",
  西夏: "Tây Hạ",
  金: "Nhà Kim",
  元: "Nhà Nguyên",
  明: "Nhà Minh",
  清: "Nhà Thanh",
  民國: "Dân Quốc",
  現代: "Hiện đại",
  當代: "Đương đại",
  新羅: "Tân La",
  高麗: "Cao Ly",
  朝鮮: "Triều Tiên",
  日本: "Nhật Bản",
  印度: "Ấn Độ",
  西域: "Tây Vực",
  吐蕃: "Thổ Phồn (Tây Tạng)",
  失譯: "Thất dịch",
  闕譯: "Khuyết dịch",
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
  事彙部類: "Bộ Sự Vựng · Từ Điển",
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
  南傳大藏經: "Nam Truyền (Tạng N)",
  新編部類: "Bộ Tân Biên",
  現代佛教學術著作: "Phật học cận hiện đại",
};

const CANON_VN_MAP = new Map<string, { name: string; han: string }>(
  ALL_CANONS.map((c) => [c.code, { name: c.name, han: c.han }])
);

function isUnknown(raw?: string | null): boolean {
  if (!raw) return true;
  const s = raw.trim().toLowerCase();
  return !s || s === "unknown" || s === "n/a" || s === "none" || s === "null";
}

export function formatDynastyLabel(raw?: string | null): string {
  if (isUnknown(raw)) return "Chưa rõ";
  const key = raw!.trim();
  const vn = DYNASTY_VN_MAP[key];
  return vn ? `${vn} (${key})` : key;
}

/** C4: Định dạng triều đại tự nhiên cho Truy tìm Xuất xứ (VD: "Đời Đường (唐)", không ghi "Đời 唐"). */
export function formatDynastyEra(raw?: string | null): string {
  if (isUnknown(raw)) return "Đại Tạng Kinh CBETA";
  const key = raw!.trim();
  const vn = DYNASTY_VN_MAP[key];
  if (!vn) return `Thời ${key}`;
  const clean = vn.replace(/^Nhà\s+/i, "");
  return `Đời ${clean} (${key})`;
}

export function formatCategoryLabel(raw?: string | null): string {
  if (isUnknown(raw)) return "Chưa rõ";
  const key = raw!.trim();
  const vn = CATEGORY_VN_MAP[key] || CATEGORY_VN_MAP[`${key}類`];
  return vn ? `${vn} (${key})` : key;
}

/** C4: Tên tạng trong bộ lọc dùng tên tiếng Việt đã chuẩn hóa ở /dai-tang kèm mã tạng. */
export function formatCanonLabel(code?: string | null, fallbackName?: string | null): string {
  if (isUnknown(code)) return "Chưa rõ";
  const k = code!.trim();
  const hit = CANON_VN_MAP.get(k);
  if (hit) return `${k} · ${hit.name}`;
  return fallbackName ? `${k} · ${fallbackName}` : k;
}

export function formatCreatorLabel(raw?: string | null): string {
  if (isUnknown(raw)) return "Chưa rõ";
  return raw!.trim();
}
