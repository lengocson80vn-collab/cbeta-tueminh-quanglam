import type { UILang } from "@/types/tueminh";

export const CATEGORIES_22 = [
  { id: "01", name: "01. Bộ A-hàm", han: "阿含部", works: 151 },
  { id: "02", name: "02. Bộ Bản Duyên", han: "本緣部", works: 74 },
  { id: "03", name: "03. Bộ Bát-nhã", han: "般若部", works: 42 },
  { id: "04", name: "04. Bộ Pháp Hoa", han: "法華部", works: 16 },
  { id: "05", name: "05. Bộ Hoa Nghiêm", han: "華嚴部", works: 31 },
  { id: "06", name: "06. Bộ Bảo Tích", han: "寶積部", works: 64 },
  { id: "07", name: "07. Bộ Niết-bàn", han: "涅槃部", works: 23 },
  { id: "08", name: "08. Bộ Đại Tập", han: "大集部", works: 28 },
  { id: "09", name: "09. Bộ Kinh Tập", han: "經集部", works: 423 },
  { id: "10", name: "10. Bộ Mật Giáo", han: "密教部", works: 573 },
  { id: "11", name: "11. Bộ Luật", han: "律部", works: 86 },
  { id: "12", name: "12. Bộ Thích Kinh Luận", han: "釋經論部", works: 30 },
  { id: "13", name: "13. Bộ Tỳ-đàm", han: "毘曇部", works: 28 },
  { id: "14", name: "14. Bộ Trung Quán", han: "中觀部", works: 15 },
  { id: "15", name: "15. Bộ Du-già", han: "瑜伽部", works: 49 },
  { id: "16", name: "16. Bộ Luận Tập", han: "論集部", works: 65 },
  { id: "17", name: "17. Bộ Kinh Sớ", han: "經疏部", works: 109 },
  { id: "18", name: "18. Bộ Luật Sớ & Luận Sớ", han: "律疏・論疏部", works: 52 },
  { id: "19", name: "19. Bộ Chư Tông", han: "諸宗部", works: 218 },
  { id: "20", name: "20. Bộ Sử Truyện", han: "史傳部", works: 95 },
  { id: "21", name: "21. Bộ Tự Điển & Mục Lục", han: "事彙・目錄部", works: 48 },
  { id: "22", name: "22. Nam Truyền (Tạng N — Pāli)", han: "南傳大藏經", works: 70 },
];

export const CANONS_GROUP_A = [
  { code: "T", name: "Đại Chính Tân Tu Đại Tạng Kinh", han: "大正新脩大藏經", vols: "T01–T85", works: "2.920 bộ", group: "A", enabled: true },
  { code: "X", name: "Vạn Tân Tuản Tục Tạng Kinh", han: "卍新纂續藏經", vols: "X01–X88", works: "1.613 bộ", group: "A", enabled: true },
  { code: "N", name: "Hán Dịch Nam Truyền Đại Tạng Kinh (Pāli)", han: "漢譯南傳大藏經 (元亨寺)", vols: "N01–N70", works: "70 tập", group: "A", enabled: true },
  { code: "J", name: "Gia Hưng Đại Tạng Kinh", han: "嘉興大藏經", vols: "J01–J40", works: "285 bộ", group: "A", enabled: true },
  { code: "K", name: "Cao Ly Đại Tạng Kinh", han: "高麗大藏經", vols: "K01–K42", works: "42 tập", group: "A", enabled: true },
  { code: "F", name: "Phòng Sơn Thạch Kinh", han: "房山石經", vols: "F01–F30", works: "30 tập", group: "A", enabled: true },
  { code: "D", name: "Quốc Đồ Thiện Bản Phật Điển", han: "國圖善本佛典", vols: "D01–D64", works: "64 tập", group: "A", enabled: true },
  { code: "ZW", name: "Tạng Ngoại Phật Giáo Văn Hiến", han: "藏外佛教文獻", vols: "ZW01–ZW11", works: "11 tập", group: "A", enabled: true },
  { code: "B", name: "Đại Tạng Kinh Bổ Biên", han: "大藏經補編", vols: "B01–B36", works: "36 tập", group: "A", enabled: true },
  { code: "GA", name: "Trung Quốc Phật Tự Chí Hối San", han: "中國佛寺史志彙刊", vols: "GA01–GA90", works: "90 tập", group: "A", enabled: true },
  { code: "Y/LC/TX/YP", name: "Nhóm B (Không thuộc CC BY-NC-SA — Tự động chặn)", han: "印順・呂澂・太虛・正史", vols: "Chặn bản quyền", works: "0 (Khóa)", group: "B", enabled: false },
];

export const GROUP_B_BLOCKED_CODES = new Set(["Y", "LC", "TX", "YP"]);

export const DYNASTIES = [
  { id: "donghan", name: "Đông Hán", start: 25, end: 220 },
  { id: "hautan", name: "Diêu Tần (Hậu Tần)", start: 384, end: 417 },
  { id: "duong", name: "Nhà Đường", start: 618, end: 907 },
  { id: "tong", name: "Nhà Tống", start: 960, end: 1279 },
];

export const SEARCH_EXPANSIONS = [
  { keys: ["tu thanh de", "tứ thánh đế", "四聖諦", "four noble truths"], han: "四聖諦", variants: ["四諦", "聖諦"], synonyms: ["苦集滅道", "Cattāri ariyasaccāni"] },
  { keys: ["bat nha", "bát-nhã", "般若", "prajna", "panna"], han: "般若", variants: ["波若"], synonyms: ["智慧", "Paññā", "Prajñā"] },
  { keys: ["ung vo so tru", "ưng vô sở trụ", "應無所住"], han: "應無所住", variants: ["無所住"], synonyms: ["Apratiṣṭhita", "清淨心"] },
  { keys: ["ngu uan", "ngũ uẩn", "五蘊"], han: "五蘊", variants: ["五陰"], synonyms: ["Pañcakkhandhā", "色受想行識"] },
  { keys: ["niet ban", "niết-bàn", "涅槃", "nibbana"], han: "涅槃", variants: ["泥洹", "般涅槃"], synonyms: ["Nibbāna", "Nirvāṇa", "滅度"] },
];

export const SAMPLE_DOCX_T0001 = [
  "Kinh Trường A-hàm — Quyển 1 (Kinh Đại Bản — Đối chiếu DN 14 Mahāpadāna Sutta).",
  "Chính tôi được nghe như vầy: Một thuở nọ, Đức Phật trú tại vườn Kỳ-thụ Cấp Cô Độc thuộc nước Xá-vệ, cùng đại chúng Tỳ-kheo 1.250 vị. Chư Tỳ-kheo hội họp nơi giảng đường Ca-lê-la cùng tán thán đại oai thần và trí tuệ của Đức Như Lai, biết rõ vô số chư Phật quá khứ đã nhập Bát-niết-bàn, dứt sạch hí luận, vượt thoát sinh tử.",
  "“Ngài nhớ rõ kiếp số, danh hiệu, dòng tộc, cội cây giác ngộ, số lượng Thanh văn, tên vị thị giả cùng song thân và kinh thành của chư Phật quá khứ.”",
];

export const I18N: Record<UILang, Record<string, string>> = {
  vi: {
    org_top: "TRUNG TÂM BIÊN PHIÊN DỊCH PHẬT GIÁO TUỆ MINH",
    org_sub: "ĐẠI TẠNG KINH CBETA VIỆT NAM · KHO KINH BA NGỮ PĀLI – HÁN – VIỆT",
    nav_home: "Trang chủ",
    nav_selector: "Chọn Kinh (6 chế độ)",
    nav_reader: "Đọc Kinh",
    nav_search: "Tìm kiếm",
    nav_dict: "Đại Từ Điển",
    nav_scholar: "Học giả & Thư viện",
    nav_studio: "Kho & Dịch",
    nav_admin: "Quản trị Admin",
    btn_login: "Đăng nhập OTP",
  },
  zh: {
    org_top: "慧明佛教翻譯中心 · 越南大藏經數位平台",
    org_sub: "CBETA 開放佛典 · 巴利・漢文・越譯三語對勘研究系統",
    nav_home: "首頁",
    nav_selector: "選擇佛典 (六模式)",
    nav_reader: "閱讀佛典",
    nav_search: "全文檢索",
    nav_dict: "佛學大辭典",
    nav_scholar: "學者與圖書館",
    nav_studio: "典藏與翻譯",
    nav_admin: "後台管理",
    btn_login: "會員登入",
  },
  en: {
    org_top: "TUE MINH BUDDHIST TRANSLATION CENTER",
    org_sub: "CBETA VIETNAM DIGITAL CANON · PĀLI – CHINESE – VIETNAMESE RESEARCH HUB",
    nav_home: "Home",
    nav_selector: "Text Selector (6)",
    nav_reader: "Canon Reader",
    nav_search: "Full-Text Search",
    nav_dict: "Great Dictionary",
    nav_scholar: "Scholar & Library",
    nav_studio: "Repo & Studio",
    nav_admin: "Admin Portal",
    btn_login: "Member OTP",
  },
};
