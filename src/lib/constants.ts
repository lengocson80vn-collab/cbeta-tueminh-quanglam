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

export const CBETA_TOTAL_WORKS = 4921;
export const CBETA_TOTAL_CANONS = 26;
export const CBETA_GROUP_B_WORKS = 115;
export const CBETA_GROUP_B_CANONS = 4;

export const CANONS_GROUP_A = [
  { code: "T", name: "Đại Chính Tân Tu Đại Tạng Kinh", han: "大正新脩大藏經", vols: "T01–T85", works: "2.457 bộ", count: 2457, group: "A", enabled: true },
  { code: "X", name: "Vạn Tân Tuản Tục Tạng Kinh", han: "卍新纂大日本續藏經", vols: "X01–X88", works: "1.230 bộ", count: 1230, group: "A", enabled: true },
  { code: "J", name: "Gia Hưng Đại Tạng Kinh", han: "嘉興大藏經（新文豐版）", vols: "J01–J40", works: "285 bộ", count: 285, group: "A", enabled: true },
  { code: "ZW", name: "Tạng Ngoại Phật Giáo Văn Hiến", han: "藏外佛教文獻", vols: "ZW01–ZW12", works: "202 bộ", count: 202, group: "A", enabled: true },
  { code: "B", name: "Đại Tạng Kinh Bổ Biên", han: "大藏經補編", vols: "B00–B36", works: "200 bộ", count: 200, group: "A", enabled: true },
  { code: "I", name: "Bắc Triều Phật Giáo Thạch Khắc", han: "北朝佛教石刻拓片百品", vols: "I00–I01", works: "101 bộ", count: 101, group: "A", enabled: true },
  { code: "G", name: "Phật Giáo Đại Tạng Kinh", han: "佛教大藏經", vols: "G052–G160", works: "74 bộ", count: 74, group: "A", enabled: true },
  { code: "D", name: "Quốc Đồ Thiện Bản Phật Điển", han: "國家圖書館善本佛典", vols: "D01–D64", works: "64 bộ", count: 64, group: "A", enabled: true },
  { code: "GA", name: "Trung Quốc Phật Tự Sử Chí Hối San", han: "中國佛寺史志彙刊", vols: "GA000–GA090", works: "51 bộ", count: 51, group: "A", enabled: true },
  { code: "N", name: "Hán Dịch Nam Truyền Đại Tạng Kinh (Pāli)", han: "漢譯南傳大藏經（元亨寺版）", vols: "N01–N70", works: "38 bộ · 70 tập", count: 38, group: "A", enabled: true },
  { code: "F", name: "Phòng Sơn Thạch Kinh", han: "房山石經", vols: "F01–F29", works: "27 bộ", count: 27, group: "A", enabled: true },
  { code: "L", name: "Càn Long Đại Tạng Kinh", han: "乾隆大藏經（新文豐版）", vols: "L115–L164", works: "21 bộ", count: 21, group: "A", enabled: true },
  { code: "P", name: "Vĩnh Lạc Bắc Tạng", han: "永樂北藏", vols: "P154–P189", works: "13 bộ", count: 13, group: "A", enabled: true },
  { code: "C", name: "Trung Hoa Đại Tạng Kinh", han: "中華大藏經（中華書局版）", vols: "C056–C106", works: "11 bộ", count: 11, group: "A", enabled: true },
  { code: "A", name: "Triệu Thành Kim Tạng", han: "趙城金藏", vols: "A091–A121", works: "9 bộ", count: 9, group: "A", enabled: true },
  { code: "K", name: "Cao Ly Đại Tạng Kinh", han: "高麗大藏經（新文豐版）", vols: "K05–K41", works: "9 bộ", count: 9, group: "A", enabled: true },
  { code: "CC", name: "CBETA Tuyển Tập", han: "CBETA 選集", vols: "CC001–CC006", works: "6 bộ", count: 6, group: "A", enabled: true },
  { code: "GB", name: "Trung Quốc Phật Tự Chí Tùng San", han: "中國佛寺志叢刊", vols: "GB000–GB078", works: "2 bộ", count: 2, group: "A", enabled: true },
  { code: "S", name: "Tống Tạng Di Trân", han: "宋藏遺珍（新文豐版）", vols: "S06", works: "2 bộ", count: 2, group: "A", enabled: true },
  { code: "U", name: "Hồng Vũ Nam Tạng", han: "洪武南藏", vols: "U205–U223", works: "2 bộ", count: 2, group: "A", enabled: true },
  { code: "M", name: "Vạn Chính Tạng Kinh", han: "卍正藏經（新文豐版）", vols: "M59", works: "1 bộ", count: 1, group: "A", enabled: true },
  { code: "ZS", name: "Chính Sử Phật Giáo Tư Liệu Loại Biên", han: "正史佛教資料類編", vols: "ZS01", works: "1 bộ", count: 1, group: "A", enabled: true },
  { code: "Y/LC/TX/YP", name: "4 Tạng Nhóm B (Đọc & tra cứu trực tiếp trên trang)", han: "印順・呂澂・太虛・演培", vols: "115 bộ · Toàn văn", works: "115 bộ", count: 115, group: "B", enabled: true },
];

export const CANONS_GROUP_B = [
  {
    code: "Y",
    name: "Ấn Thuận Pháp Sư Phật Học Trước Tác Tập",
    han: "印順法師佛學著作集",
    vols: "Y01–Y44",
    works: "42 bộ",
    count: 42,
    group: "B",
    enabled: true,
    copyright: "印順文教基金會 © (Quỹ Văn giáo Ấn Thuận)",
  },
  {
    code: "YP",
    name: "Diễn Bồi Pháp Sư Toàn Tập",
    han: "演培法師全集",
    vols: "YP01–YP45",
    works: "45 bộ",
    count: 45,
    group: "B",
    enabled: true,
    copyright: "演培法師全集出版委員會 © (Ủy ban xuất bản Diễn Bồi Pháp Sư Toàn Tập)",
  },
  {
    code: "TX",
    name: "Thái Hư Đại Sư Toàn Thư",
    han: "太虛大師全書",
    vols: "TX01–TX32",
    works: "21 bộ",
    count: 21,
    group: "B",
    enabled: true,
    copyright: "印順文教基金會 © (Quỹ Văn giáo Ấn Thuận)",
  },
  {
    code: "LC",
    name: "Lữ Trừng Phật Học Trước Tác Tập",
    han: "呂澂佛學著作集",
    vols: "LC01–LC08",
    works: "7 bộ",
    count: 7,
    group: "B",
    enabled: true,
    copyright: "呂應中等 © (Lữ Ứng Trung và đồng thừa kế)",
  },
];

export const ALL_CANONS = [...CANONS_GROUP_A.filter((c) => c.group === "A"), ...CANONS_GROUP_B];

/** Mã 4 tạng Nhóm B (dùng để hiển thị ghi chú bản quyền tác giả khi đọc). */
export const GROUP_B_CODES = new Set(["Y", "LC", "TX", "YP"]);

/** Đã mở đọc trực tiếp cả 26 Tạng theo yêu cầu quản trị trang. */
export const GROUP_B_BLOCKED_CODES = new Set<string>();

export const DYNASTIES = [
  { id: "donghan", name: "Đông Hán", start: 25, end: 220 },
  { id: "hautan", name: "Diêu Tần (Hậu Tần)", start: 384, end: 417 },
  { id: "duong", name: "Nhà Đường", start: 618, end: 907 },
  { id: "tong", name: "Nhà Tống", start: 960, end: 1279 },
];

export const SEARCH_EXPANSIONS = [
  { keys: ["tu thanh de", "tứ thánh đế", "四聖諦", "四圣谛", "four noble truths", "cattari ariyasaccani", "catvari aryasatyani", "ariyasacca"], han: "四聖諦", variants: ["四諦", "聖諦"], synonyms: ["苦集滅道", "Cattāri ariyasaccāni", "Catvāri āryasatyāni", "Four Noble Truths"] },
  { keys: ["bat nha", "bát-nhã", "般若", "prajna", "panna", "wisdom", "transcendental wisdom", "tri tue"], han: "般若", variants: ["波若", "智慧"], synonyms: ["智慧", "Paññā", "Prajñā", "Wisdom"] },
  { keys: ["ung vo so tru", "ưng vô sở trụ", "應無所住", "应无所住", "apratisthita", "non-abiding"], han: "應無所住", variants: ["無所住"], synonyms: ["Apratiṣṭhita", "清淨心", "Non-abiding"] },
  { keys: ["ngu uan", "ngũ uẩn", "五蘊", "五蕴", "pancakkhandha", "pancaskandha", "five aggregates", "khandha", "skandha"], han: "五蘊", variants: ["五陰"], synonyms: ["Pañcakkhandhā", "Pañcaskandha", "Five Aggregates", "色受想行識"] },
  { keys: ["niet ban", "niết-bàn", "涅槃", "nibbana", "nirvana", "extinction", "liberation"], han: "涅槃", variants: ["泥洹", "般涅槃", "滅度"], synonyms: ["Nibbāna", "Nirvāṇa", "滅度", "Nirvana"] },
  { keys: ["tanh khong", "tánh không", "tính không", "空性", "空", "sunnata", "sunyata", "emptiness", "voidness"], han: "空性", variants: ["空", "真空", "畢竟空"], synonyms: ["Suññatā", "Śūnyatā", "Emptiness", "Voidness"] },
  { keys: ["duyen khoi", "duyên khởi", "緣起", "缘起", "paticcasamuppada", "pratityasamutpada", "dependent origination", "dependent arising"], han: "緣起", variants: ["因緣", "十二因緣"], synonyms: ["Paṭiccasamuppāda", "Pratītyasamutpāda", "Dependent Origination"] },
  { keys: ["bo tat", "bồ-tát", "bồ tát", "菩薩", "菩萨", "bodhisatta", "bodhisattva"], han: "菩薩", variants: ["菩提薩埵", "大士"], synonyms: ["Bodhisatta", "Bodhisattva"] },
  { keys: ["bo de", "bồ-đề", "bồ đề", "菩提", "bodhi", "awakening", "enlightenment"], han: "菩提", variants: ["覺悟", "正覺"], synonyms: ["Bodhi", "Enlightenment", "Awakening"] },
  { keys: ["nhu lai", "như lai", "如來", "如来", "tathagata"], han: "如來", variants: ["世尊", "佛陀"], synonyms: ["Tathāgata", "Thus Come One"] },
  { keys: ["phat", "phật", "phật-đà", "佛", "佛陀", "buddha"], han: "佛陀", variants: ["佛", "世尊", "如來"], synonyms: ["Buddha", "Awakened One"] },
  { keys: ["phap", "pháp", "chánh pháp", "法", "正法", "dhamma", "dharma"], han: "正法", variants: ["法", "佛法", "妙法"], synonyms: ["Dhamma", "Dharma", "Teaching"] },
  { keys: ["tang", "tăng", "tăng-già", "僧", "僧伽", "sangha", "samgha"], han: "僧伽", variants: ["僧", "和合眾"], synonyms: ["Saṅgha", "Saṃgha", "Monastic Community"] },
  { keys: ["vo thuong", "vô thường", "無常", "无常", "anicca", "anitya", "impermanence"], han: "無常", variants: ["生滅"], synonyms: ["Anicca", "Anitya", "Impermanence"] },
  { keys: ["vo nga", "vô ngã", "無我", "无我", "anatta", "anatman", "non-self", "nonself", "no-self"], han: "無我", variants: ["非我"], synonyms: ["Anattā", "Anātman", "Non-self"] },
  { keys: ["kho", "khổ", "khổ đế", "苦", "苦諦", "dukkha", "duhkha", "suffering"], han: "苦諦", variants: ["苦", "諸苦"], synonyms: ["Dukkha", "Duḥkha", "Suffering"] },
  { keys: ["nghiep", "nghiệp", "業", "业", "kamma", "karma"], han: "業", variants: ["業力", "善惡業"], synonyms: ["Kamma", "Karma", "Action"] },
  { keys: ["tu bi", "từ bi", "慈悲", "metta", "karuna", "maitri", "compassion", "loving-kindness"], han: "慈悲", variants: ["大悲", "慈心"], synonyms: ["Mettā", "Karuṇā", "Compassion", "Loving-kindness"] },
  { keys: ["chanh niem", "chánh niệm", "正念", "念處", "sati", "smrti", "satipatthana", "mindfulness"], han: "正念", variants: ["念處", "四念處"], synonyms: ["Sati", "Smṛti", "Satipaṭṭhāna", "Mindfulness"] },
  { keys: ["thien", "thiền", "thiền định", "禪", "禅", "禪定", "jhana", "dhyana", "zen", "meditation"], han: "禪定", variants: ["禪", "三昧", "靜慮"], synonyms: ["Jhāna", "Dhyāna", "Meditation", "Zen"] },
  { keys: ["tam muoi", "tam-muội", "三昧", "三摩地", "samadhi", "concentration"], han: "三昧", variants: ["三摩地", "正定"], synonyms: ["Samādhi", "Concentration"] },
  { keys: ["gioi", "giới", "giới luật", "戒", "戒律", "sila", "vinaya", "precepts", "morality"], han: "戒律", variants: ["戒", "毗奈耶"], synonyms: ["Sīla", "Śīla", "Vinaya", "Precepts"] },
  { keys: ["vo minh", "vô minh", "無明", "无明", "avijja", "avidya", "ignorance"], han: "無明", variants: ["愚癡"], synonyms: ["Avijjā", "Avidyā", "Ignorance"] },
  { keys: ["giai thoat", "giải thoát", "解脫", "解脱", "vimutti", "vimukti", "moksa", "emancipation"], han: "解脫", variants: ["出離"], synonyms: ["Vimutti", "Vimukti", "Liberation"] },
  { keys: ["a la han", "a-la-hán", "阿羅漢", "阿罗汉", "arahant", "arhat", "arahat"], han: "阿羅漢", variants: ["羅漢", "應供"], synonyms: ["Arahant", "Arhat"] },
  { keys: ["bat chanh dao", "bát chánh đạo", "八正道", "eightfold path", "ariyo atthangiko maggo", "aryastangamarga"], han: "八正道", variants: ["八聖道"], synonyms: ["Ariyo Aṭṭhaṅgiko Maggo", "Noble Eightfold Path"] },
  { keys: ["nhu thi nga van", "như thị ngã văn", "如是我聞", "如是我闻", "evam me sutam", "evam maya srutam", "thus have i heard"], han: "如是我聞", variants: ["聞如是"], synonyms: ["Evaṃ me sutaṃ", "Evaṃ mayā śrutam", "Thus have I heard"] },
  { keys: ["quan the am", "quán thế âm", "quán âm", "觀世音", "观世音", "觀自在", "avalokitesvara"], han: "觀世音", variants: ["觀自在", "觀音"], synonyms: ["Avalokiteśvara"] },
  { keys: ["a di da", "a-di-đà", "阿彌陀", "阿弥陀", "amitabha", "amitayus"], han: "阿彌陀", variants: ["無量光", "無量壽"], synonyms: ["Amitābha", "Amitāyus"] },
  { keys: ["kim cang", "kim cương", "金剛", "金刚", "vajra", "diamond sutra"], han: "金剛", variants: ["金剛般若"], synonyms: ["Vajra", "Vajracchedikā", "Diamond Sutra"] },
  { keys: ["tam kinh", "tâm kinh", "心經", "心经", "heart sutra", "prajnaparamitahrdaya"], han: "心經", variants: ["般若波羅蜜多心經"], synonyms: ["Prajñāpāramitāhṛdaya", "Heart Sutra"] },
  { keys: ["phap hoa", "pháp hoa", "法華", "法华", "lotus sutra", "saddharmapundarika"], han: "法華", variants: ["妙法蓮華經"], synonyms: ["Saddharmapuṇḍarīka", "Lotus Sutra"] },
  { keys: ["hoa nghiem", "hoa nghiêm", "華嚴", "华严", "avatamsaka", "flower garland"], han: "華嚴", variants: ["大方廣佛華嚴經"], synonyms: ["Avataṃsaka", "Flower Garland Sutra"] },
  { keys: ["cuc lac", "cực lạc", "極樂", "极乐", "sukhavati", "pure land", "tinh do", "tịnh độ", "淨土", "净土"], han: "極樂", variants: ["淨土", "安養"], synonyms: ["Sukhāvatī", "Pure Land"] },
  { keys: ["ba la mat", "ba-la-mật", "波羅蜜", "波罗蜜", "parami", "paramita", "perfection"], han: "波羅蜜", variants: ["波羅蜜多", "度"], synonyms: ["Pāramī", "Pāramitā", "Perfection"] },
];

export const SAMPLE_DOCX_T0001 = [
  "Kinh Trường A-hàm — Quyển 1 (Kinh Đại Bản — Đối chiếu DN 14 Mahāpadāna Sutta).",
  "Chính tôi được nghe như vầy: Một thuở nọ, Đức Phật trú tại vườn Kỳ-thụ Cấp Cô Độc thuộc nước Xá-vệ, cùng đại chúng Tỳ-kheo 1.250 vị. Chư Tỳ-kheo hội họp nơi giảng đường Ca-lê-la cùng tán thán đại oai thần và trí tuệ của Đức Như Lai, biết rõ vô số chư Phật quá khứ đã nhập Bát-niết-bàn, dứt sạch hí luận, vượt thoát sinh tử.",
  "“Ngài nhớ rõ kiếp số, danh hiệu, dòng tộc, cội cây giác ngộ, số lượng Thanh văn, tên vị thị giả cùng song thân và kinh thành của chư Phật quá khứ.”",
];

export const I18N: Record<UILang, Record<string, string>> = {
  vi: {
    org_top: "TRUNG TÂM BIÊN PHIÊN DỊCH PHẬT GIÁO TUỆ MINH",
    org_sub: "ĐẠI TẠNG KINH CBETA VIỆT NAM",
    nav_home: "Trang chủ",
    nav_selector: "Chọn Kinh",
    nav_reader: "Đọc Kinh",
    nav_search: "Tìm kiếm",
    nav_dict: "Đại Từ Điển",
    nav_scholar: "Thư viện Phật học",
    nav_source: "Kinh Văn Gốc",
    nav_studio: "Kho & Dịch",
    nav_admin: "Quản trị Admin",
    btn_login: "Đăng nhập OTP",
  },
  zh: {
    org_top: "慧明佛教翻譯中心 · 越南大藏經數位平台",
    org_sub: "CBETA 越南大藏經",
    nav_home: "首頁",
    nav_selector: "選擇佛典 (六模式)",
    nav_reader: "閱讀佛典",
    nav_search: "全文檢索",
    nav_dict: "佛學大辭典",
    nav_scholar: "佛學圖書館",
    nav_source: "原典",
    nav_studio: "典藏與翻譯",
    nav_admin: "後台管理",
    btn_login: "會員登入",
  },
  en: {
    org_top: "TUE MINH BUDDHIST TRANSLATION CENTER",
    org_sub: "CBETA VIETNAM DIGITAL CANON",
    nav_home: "Home",
    nav_selector: "Text Selector (6)",
    nav_reader: "Canon Reader",
    nav_search: "Full-Text Search",
    nav_dict: "Great Dictionary",
    nav_scholar: "Buddhist Library",
    nav_source: "Source Texts",
    nav_studio: "Repo & Studio",
    nav_admin: "Admin Portal",
    btn_login: "Member OTP",
  },
};
