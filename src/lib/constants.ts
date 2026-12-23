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
  { id: "22", name: "22. Nam Truyền (Tạng N, Pāli)", han: "南傳大藏經", works: 70 },
];

export const CBETA_DATA_VERSION = "2026.R3";
export const CBETA_TOTAL_WORKS = 4921;
export const CBETA_TOTAL_CANONS = 26;
export const CBETA_GROUP_A_WORKS = 4806;
export const CBETA_GROUP_A_CANONS = 22;
export const CBETA_GROUP_B_WORKS = 115;
export const CBETA_GROUP_B_CANONS = 4;

export const CANONS_GROUP_A = [
  { code: "T", name: "Đại Chính Tân Tu Đại Tạng Kinh", han: "大正新脩大藏經", vols: "T01–T85", works: "2.457 bộ", count: 2457, group: "A", enabled: true },
  { code: "X", name: "Vạn Tân Toản Tục Tạng Kinh", han: "卍新纂大日本續藏經", vols: "X01–X88", works: "1.230 bộ", count: 1230, group: "A", enabled: true },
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
  { id: "hautan", name: "Hậu Tần, Diêu Tần", start: 384, end: 417 },
  { id: "duong", name: "Nhà Đường", start: 618, end: 907 },
  { id: "tong", name: "Nhà Tống", start: 960, end: 1279 },
];

export interface SearchExpansionEntry {
  keys: string[];
  han: string;
  variants: string[];
  synonyms: string[];
  pali?: string[];
  sanskrit?: string[];
  en?: string[];
}

export const SEARCH_EXPANSIONS: SearchExpansionEntry[] = [
  // Các từ đơn cốt lõi (A8: phân biệt dấu, khớp trọn từ)
  { keys: ["khổ", "kho", "苦", "dukkha", "duhkha", "suffering"], han: "苦", variants: ["苦諦", "諸苦"], synonyms: ["Dukkha", "Duḥkha", "Suffering"], pali: ["Dukkha"], sanskrit: ["Duḥkha"], en: ["Suffering"] },
  { keys: ["sắc", "色", "rupa", "rūpa", "form", "matter"], han: "色", variants: ["色蘊", "色相"], synonyms: ["Rūpa", "Form"], pali: ["Rūpa"], sanskrit: ["Rūpa"], en: ["Form"] },
  { keys: ["tâm", "心", "citta", "mind", "heart"], han: "心", variants: ["一心", "清淨心"], synonyms: ["Citta", "Mind"], pali: ["Citta"], sanskrit: ["Citta"], en: ["Mind"] },
  { keys: ["không", "空", "sunna", "suñña", "śūnya", "sunya"], han: "空", variants: ["空性", "真空"], synonyms: ["Suñña", "Śūnya", "Empty"], pali: ["Suññatā"], sanskrit: ["Śūnyatā"], en: ["Emptiness"] },
  { keys: ["giới", "戒", "sila", "sīla", "śīla", "precepts", "virtue"], han: "戒", variants: ["戒律", "淨戒"], synonyms: ["Sīla", "Śīla", "Precepts"], pali: ["Sīla"], sanskrit: ["Śīla"], en: ["Precepts", "Virtue"] },
  { keys: ["định", "定", "samadhi", "samādhi", "concentration"], han: "定", variants: ["禪定", "三昧", "正定"], synonyms: ["Samādhi", "Concentration"], pali: ["Samādhi"], sanskrit: ["Samādhi"], en: ["Concentration"] },
  { keys: ["tuệ", "huệ", "慧", "panna", "paññā", "prajna", "prajñā"], han: "慧", variants: ["智慧", "般若"], synonyms: ["Paññā", "Prajñā", "Wisdom"], pali: ["Paññā"], sanskrit: ["Prajñā"], en: ["Wisdom"] },
  { keys: ["giới định tuệ", "gioi dinh tue", "tam học", "tam hoc", "戒定慧", "三學"], han: "戒定慧", variants: ["三學", "戒定智慧"], synonyms: ["Sīla Samādhi Paññā", "Three Trainings"], pali: ["Sīla · Samādhi · Paññā"], sanskrit: ["Śīla · Samādhi · Prajñā"], en: ["Threefold Training"] },
  { keys: ["ví dụ chiếc bè", "vi du chiec be", "dụ chiếc bè", "du chiec be", "chiếc bè", "chiec be", "như phiệt dụ", "nhu phiet du", "如筏喻", "如筏喻者", "kullupama", "kullūpama", "simile of the raft", "raft"], han: "如筏喻", variants: ["如筏喻者", "法尚應捨"], synonyms: ["Kullūpama", "Simile of the Raft"], pali: ["Kullūpama"], sanskrit: ["Kolopama"], en: ["Simile of the Raft", "raft"] },
  // Các cụm thuật ngữ 5 ngữ
  { keys: ["tu thanh de", "tứ thánh đế", "四聖諦", "四圣谛", "four noble truths", "cattari ariyasaccani", "catvari aryasatyani", "ariyasacca"], han: "四聖諦", variants: ["四諦", "聖諦"], synonyms: ["苦集滅道", "Cattāri ariyasaccāni", "Catvāri āryasatyāni", "Four Noble Truths"], pali: ["Cattāri ariyasaccāni"], sanskrit: ["Catvāri āryasatyāni"], en: ["Four Noble Truths"] },
  { keys: ["bat nha", "bát-nhã", "bát nhã", "般若", "prajna", "prajñā", "panna", "paññā", "wisdom", "transcendental wisdom", "tri tue", "trí tuệ"], han: "般若", variants: ["波若", "智慧"], synonyms: ["智慧", "Paññā", "Prajñā", "Wisdom"], pali: ["Paññā"], sanskrit: ["Prajñā"], en: ["Wisdom"] },
  { keys: ["ung vo so tru", "ưng vô sở trụ", "應無所住", "应无所住", "apratisthita", "apratiṣṭhita", "non-abiding"], han: "應無所住", variants: ["無所住"], synonyms: ["Apratiṣṭhita", "清淨心", "Non-abiding"], pali: ["Appatiṭṭhita"], sanskrit: ["Apratiṣṭhita"], en: ["Non-abiding"] },
  { keys: ["ngu uan", "ngũ uẩn", "五蘊", "五蕴", "pancakkhandha", "pancaskandha", "five aggregates", "khandha", "skandha"], han: "五蘊", variants: ["五陰"], synonyms: ["Pañcakkhandhā", "Pañcaskandha", "Five Aggregates", "色受想行識"], pali: ["Pañcakkhandhā"], sanskrit: ["Pañcaskandha"], en: ["Five Aggregates"] },
  { keys: ["niet ban", "niết-bàn", "niết bàn", "涅槃", "nibbana", "nibbāna", "nirvana", "nirvāṇa", "extinction", "liberation"], han: "涅槃", variants: ["泥洹", "般涅槃", "滅度"], synonyms: ["Nibbāna", "Nirvāṇa", "滅度", "Nirvana"], pali: ["Nibbāna"], sanskrit: ["Nirvāṇa"], en: ["Nirvana", "Extinguishment"] },
  { keys: ["tanh khong", "tánh không", "tính không", "tinh khong", "空性", "sunnata", "suññatā", "sunyata", "śūnyatā", "emptiness", "voidness"], han: "空性", variants: ["空", "真空", "畢竟空"], synonyms: ["Suññatā", "Śūnyatā", "Emptiness", "Voidness"], pali: ["Suññatā"], sanskrit: ["Śūnyatā"], en: ["Emptiness", "Voidness"] },
  { keys: ["duyen khoi", "duyên khởi", "緣起", "缘起", "paticcasamuppada", "paṭiccasamuppāda", "pratityasamutpada", "pratītyasamutpāda", "dependent origination", "dependent arising"], han: "緣起", variants: ["因緣", "十二因緣"], synonyms: ["Paṭiccasamuppāda", "Pratītyasamutpāda", "Dependent Origination"], pali: ["Paṭiccasamuppāda"], sanskrit: ["Pratītyasamutpāda"], en: ["Dependent Origination"] },
  { keys: ["bo tat", "bồ-tát", "bồ tát", "菩薩", "菩萨", "bodhisatta", "bodhisattva"], han: "菩薩", variants: ["菩提薩埵", "大士"], synonyms: ["Bodhisatta", "Bodhisattva"], pali: ["Bodhisatta"], sanskrit: ["Bodhisattva"], en: ["Bodhisattva"] },
  { keys: ["bo de", "bồ-đề", "bồ đề", "菩提", "bodhi", "awakening", "enlightenment"], han: "菩提", variants: ["覺悟", "正覺"], synonyms: ["Bodhi", "Enlightenment", "Awakening"], pali: ["Bodhi"], sanskrit: ["Bodhi"], en: ["Awakening", "Enlightenment"] },
  { keys: ["nhu lai", "như lai", "如來", "如来", "tathagata", "tathāgata"], han: "如來", variants: ["世尊", "佛陀"], synonyms: ["Tathāgata", "Thus Come One"], pali: ["Tathāgata"], sanskrit: ["Tathāgata"], en: ["Tathagata", "Thus Come One"] },
  { keys: ["phat", "phật", "phật-đà", "佛", "佛陀", "buddha"], han: "佛陀", variants: ["佛", "世尊", "如來"], synonyms: ["Buddha", "Awakened One"], pali: ["Buddha"], sanskrit: ["Buddha"], en: ["Buddha", "Awakened One"] },
  { keys: ["phap", "pháp", "chánh pháp", "chính pháp", "法", "正法", "dhamma", "dharma"], han: "正法", variants: ["法", "佛法", "妙法"], synonyms: ["Dhamma", "Dharma", "Teaching"], pali: ["Dhamma"], sanskrit: ["Dharma"], en: ["Dharma", "Teaching"] },
  { keys: ["tang", "tăng", "tăng-già", "tăng già", "僧", "僧伽", "sangha", "saṅgha", "samgha"], han: "僧伽", variants: ["僧", "和合眾"], synonyms: ["Saṅgha", "Saṃgha", "Monastic Community"], pali: ["Saṅgha"], sanskrit: ["Saṃgha"], en: ["Monastic Community"] },
  { keys: ["vo thuong", "vô thường", "無常", "无常", "anicca", "anitya", "impermanence"], han: "無常", variants: ["生滅"], synonyms: ["Anicca", "Anitya", "Impermanence"], pali: ["Anicca"], sanskrit: ["Anitya"], en: ["Impermanence"] },
  { keys: ["vo nga", "vô ngã", "無我", "无我", "anatta", "anattā", "anatman", "anātman", "non-self", "nonself", "no-self"], han: "無我", variants: ["非我"], synonyms: ["Anattā", "Anātman", "Non-self"], pali: ["Anattā"], sanskrit: ["Anātman"], en: ["Non-self"] },
  { keys: ["khổ đế", "kho de", "苦諦"], han: "苦諦", variants: ["苦", "諸苦"], synonyms: ["Dukkha", "Duḥkha", "Noble Truth of Suffering"], pali: ["Dukkha Ariyasacca"], sanskrit: ["Duḥkha Āryasatya"], en: ["Truth of Suffering"] },
  { keys: ["nghiep", "nghiệp", "業", "业", "kamma", "karma"], han: "業", variants: ["業力", "善惡業"], synonyms: ["Kamma", "Karma", "Action"], pali: ["Kamma"], sanskrit: ["Karma"], en: ["Action", "Karma"] },
  { keys: ["tu bi", "từ bi", "慈悲", "metta", "mettā", "karuna", "karuṇā", "maitri", "maitrī", "compassion", "loving-kindness"], han: "慈悲", variants: ["大悲", "慈心"], synonyms: ["Mettā", "Karuṇā", "Compassion", "Loving-kindness"], pali: ["Mettā", "Karuṇā"], sanskrit: ["Maitrī", "Karuṇā"], en: ["Compassion", "Loving-kindness"] },
  { keys: ["chanh niem", "chánh niệm", "chính niệm", "正念", "念處", "sati", "smrti", "smṛti", "satipatthana", "satipaṭṭhāna", "mindfulness"], han: "正念", variants: ["念處", "四念處"], synonyms: ["Sati", "Smṛti", "Satipaṭṭhāna", "Mindfulness"], pali: ["Sati", "Satipaṭṭhāna"], sanskrit: ["Smṛti"], en: ["Mindfulness"] },
  { keys: ["thien", "thiền", "thiền định", "thien dinh", "禪", "禅", "禪定", "jhana", "jhāna", "dhyana", "dhyāna", "zen", "meditation"], han: "禪定", variants: ["禪", "三昧", "靜慮"], synonyms: ["Jhāna", "Dhyāna", "Meditation", "Zen"], pali: ["Jhāna"], sanskrit: ["Dhyāna"], en: ["Meditation", "Zen"] },
  { keys: ["tam muoi", "tam-muội", "tam muội", "三昧", "三摩地"], han: "三昧", variants: ["三摩地", "正定"], synonyms: ["Samādhi", "Concentration"], pali: ["Samādhi"], sanskrit: ["Samādhi"], en: ["Concentration"] },
  { keys: ["giới luật", "gioi luat", "戒律", "vinaya", "morality"], han: "戒律", variants: ["戒", "毗奈耶"], synonyms: ["Sīla", "Vinaya", "Precepts"], pali: ["Sīla", "Vinaya"], sanskrit: ["Śīla", "Vinaya"], en: ["Precepts", "Monastic Discipline"] },
  { keys: ["vo minh", "vô minh", "無明", "无明", "avijja", "avijjā", "avidya", "avidyā", "ignorance"], han: "無明", variants: ["愚癡"], synonyms: ["Avijjā", "Avidyā", "Ignorance"], pali: ["Avijjā"], sanskrit: ["Avidyā"], en: ["Ignorance"] },
  { keys: ["giai thoat", "giải thoát", "解脫", "解脱", "vimutti", "vimukti", "moksa", "mokṣa", "emancipation"], han: "解脫", variants: ["出離"], synonyms: ["Vimutti", "Vimukti", "Liberation"], pali: ["Vimutti"], sanskrit: ["Vimukti"], en: ["Liberation"] },
  { keys: ["a la han", "a-la-hán", "a la hán", "阿羅漢", "阿罗汉", "arahant", "arhat", "arahat"], han: "阿羅漢", variants: ["羅漢", "應供"], synonyms: ["Arahant", "Arhat"], pali: ["Arahant"], sanskrit: ["Arhat"], en: ["Worthy One"] },
  { keys: ["bat chanh dao", "bát chánh đạo", "bát chính đạo", "八正道", "eightfold path", "ariyo atthangiko maggo", "aryastangamarga"], han: "八正道", variants: ["八聖道"], synonyms: ["Ariyo Aṭṭhaṅgiko Maggo", "Noble Eightfold Path"], pali: ["Ariyo Aṭṭhaṅgiko Maggo"], sanskrit: ["Āryāṣṭāṅgamārga"], en: ["Noble Eightfold Path"] },
  { keys: ["nhu thi nga van", "như thị ngã văn", "如是我聞", "如是我闻", "evam me sutam", "evaṃ me sutaṃ", "evam maya srutam", "thus have i heard"], han: "如是我聞", variants: ["聞如是"], synonyms: ["Evaṃ me sutaṃ", "Evaṃ mayā śrutam", "Thus have I heard"], pali: ["Evaṃ me sutaṃ"], sanskrit: ["Evaṃ mayā śrutam"], en: ["Thus have I heard"] },
  { keys: ["quan the am", "quán thế âm", "quán âm", "觀世音", "观世音", "觀自在", "avalokitesvara", "avalokiteśvara"], han: "觀世音", variants: ["觀自在", "觀音"], synonyms: ["Avalokiteśvara"], pali: [], sanskrit: ["Avalokiteśvara"], en: ["Avalokiteshvara"] },
  { keys: ["a di da", "a-di-đà", "a di đà", "阿彌陀", "阿弥陀", "amitabha", "amitābha", "amitayus", "amitāyus"], han: "阿彌陀", variants: ["無量光", "無量壽"], synonyms: ["Amitābha", "Amitāyus"], pali: [], sanskrit: ["Amitābha", "Amitāyus"], en: ["Amitabha"] },
  { keys: ["kim cang", "kim cương", "金剛", "金刚", "vajra", "diamond sutra"], han: "金剛", variants: ["金剛般若"], synonyms: ["Vajra", "Vajracchedikā", "Diamond Sutra"], pali: [], sanskrit: ["Vajra", "Vajracchedikā"], en: ["Diamond Sutra"] },
  { keys: ["tam kinh", "tâm kinh", "心經", "心经", "heart sutra", "prajnaparamitahrdaya"], han: "心經", variants: ["般若波羅蜜多心經"], synonyms: ["Prajñāpāramitāhṛdaya", "Heart Sutra"], pali: [], sanskrit: ["Prajñāpāramitāhṛdaya"], en: ["Heart Sutra"] },
  { keys: ["phap hoa", "pháp hoa", "法華", "法华", "lotus sutra", "saddharmapundarika"], han: "法華", variants: ["妙法蓮華經"], synonyms: ["Saddharmapuṇḍarīka", "Lotus Sutra"], pali: [], sanskrit: ["Saddharmapuṇḍarīka"], en: ["Lotus Sutra"] },
  { keys: ["hoa nghiem", "hoa nghiêm", "華嚴", "华严", "avatamsaka", "flower garland"], han: "華嚴", variants: ["大方廣佛華嚴經"], synonyms: ["Avataṃsaka", "Flower Garland Sutra"], pali: [], sanskrit: ["Avataṃsaka"], en: ["Flower Garland Sutra"] },
  { keys: ["cuc lac", "cực lạc", "極樂", "极乐", "sukhavati", "sukhāvatī", "pure land", "tinh do", "tịnh độ", "淨土", "净土"], han: "極樂", variants: ["淨土", "安養"], synonyms: ["Sukhāvatī", "Pure Land"], pali: [], sanskrit: ["Sukhāvatī"], en: ["Pure Land"] },
  { keys: ["ba la mat", "ba-la-mật", "ba la mật", "波羅蜜", "波罗蜜", "parami", "pāramī", "paramita", "pāramitā", "perfection"], han: "波羅蜜", variants: ["波羅蜜多", "度"], synonyms: ["Pāramī", "Pāramitā", "Perfection"], pali: ["Pāramī"], sanskrit: ["Pāramitā"], en: ["Perfection"] },
];

export const SAMPLE_DOCX_T0001 = [
  "Kinh Trường A-hàm (Quyển 1, Kinh Đại Bản, đối chiếu DN 14 Mahāpadāna Sutta).",
  "Như thị ngã văn: Một thuở nọ, Đức Phật trú tại Kỳ-thụ Hoa Lâm quật thuộc nước Xá-vệ, cùng đại chúng Tỳ-kheo 1.250 vị. Sau giờ khất thực, chư Tỳ-kheo hội họp nơi Hoa Lâm đường cùng tán thán thần thông và oai lực hoằng đại của Đức Thế Tôn, biết rõ vô số chư Phật quá khứ đã nhập Niết-bàn, dứt sạch kết sử, tiêu diệt hí luận.",
  "“Ngài còn biết rõ kiếp số, danh hiệu, dòng tộc, ẩm thực, thọ mạng dài ngắn, khổ lạc và giới, pháp, tuệ, giải thoát của chư Phật quá khứ.”",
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
    nav_daitang: "Đại Tạng chữ Hán",
    nav_cbeta: "Tra cứu CBETA",
    nav_path: "Lộ trình & So sánh",
    nav_guide: "Hướng dẫn",
    nav_source: "Kinh Văn Gốc",
    nav_studio: "Kho & Dịch",
    nav_admin: "Quản trị Admin",
    btn_login: "Đăng nhập OTP",
    hero_title: "Đại Tạng Kinh Điện Tử Việt Nam",
    hero_sub: "Tra cứu Pāli, Phạn, Hán, Việt và sách nói 5 ngôn ngữ",
    hero_desc:
      "Nền tảng nghiên cứu Phật học phi lợi nhuận do Trung tâm Biên phiên dịch Phật giáo Tuệ Minh xây dựng: giữ trọn sức mạnh học thuật CBETA, bổ sung Từ điển 5 ngữ, Công cụ Truy xuất Trích dẫn Học giả và Thư viện Sách Phật học Online.",
    hero_search_btn: "Tìm toàn tạng",
    hero_placeholder: "Nhập từ khóa Việt, Hán, Pāli, Phạn, Anh...",
    sec_featured: "Kinh điển nổi bật, đối chiếu Pāli, Hán, Việt",
    sec_canons: "Phạm vi kho tạng mở Nhóm A (22 Tạng · 4.806 bộ · CC BY-NC-SA 4.0)",
    sec_group_b: "4 Tạng Nhóm B (115 bộ · Đọc & tra cứu trực tiếp trên trang)",
    sec_library: "Thư viện sách Phật học",
    open_all: "Mở toàn bộ →",
    open_read: "Mở đọc",
    listen: "Nghe",
  },
  zh: {
    org_top: "慧明佛教翻譯中心 · 越南大藏經數位平台",
    org_sub: "CBETA 越南大藏經",
    nav_home: "首頁",
    nav_selector: "選擇佛典",
    nav_reader: "閱讀佛典",
    nav_search: "全文檢索",
    nav_dict: "佛學大辭典",
    nav_scholar: "佛學圖書館",
    nav_daitang: "漢文大藏經",
    nav_cbeta: "CBETA 檢索",
    nav_path: "修學路徑與對照",
    nav_guide: "使用指南",
    nav_source: "原典",
    nav_studio: "典藏與翻譯",
    nav_admin: "後台管理",
    btn_login: "會員登入",
    hero_title: "越南數位大藏經",
    hero_sub: "巴利、梵、漢、越對照檢索與五語有聲書",
    hero_desc:
      "由慧明佛教翻譯中心建置之非營利佛學研究平台：完整保留 CBETA 學術檢索功能，結合五語佛學大辭典、出處考據工具與線上佛學圖書館。",
    hero_search_btn: "全藏檢索",
    hero_placeholder: "輸入越文、中文、巴利、梵文或英文...",
    sec_featured: "精選佛典：巴利、漢、越對照",
    sec_canons: "A 組開放藏經（22 藏 · 4,806 部 · CC BY-NC-SA 4.0）",
    sec_group_b: "B 組近代藏經（4 藏 · 115 部）",
    sec_library: "佛學圖書館",
    open_all: "瀏覽全部 →",
    open_read: "開始閱讀",
    listen: "朗讀",
  },
  en: {
    org_top: "TUE MINH BUDDHIST TRANSLATION CENTER",
    org_sub: "CBETA VIETNAM DIGITAL CANON",
    nav_home: "Home",
    nav_selector: "Text Selector",
    nav_reader: "Canon Reader",
    nav_search: "Full-Text Search",
    nav_dict: "Great Dictionary",
    nav_scholar: "Buddhist Library",
    nav_daitang: "Chinese Canon",
    nav_cbeta: "CBETA Search",
    nav_path: "Study Path & Compare",
    nav_guide: "User Guide",
    nav_source: "Source Texts",
    nav_studio: "Repo & Studio",
    nav_admin: "Admin Portal",
    btn_login: "Member OTP",
    hero_title: "Vietnam Digital Buddhist Canon",
    hero_sub: "Pāli, Sanskrit, Chinese, Vietnamese search and 5-language audio",
    hero_desc:
      "A non-profit Buddhist studies platform built by Tue Minh Buddhist Translation Center, combining CBETA scholarly search with a 5-language dictionary, citation verifier, and online library.",
    hero_search_btn: "Search Canon",
    hero_placeholder: "Search Vietnamese, Chinese, Pāli, Sanskrit, English...",
    sec_featured: "Featured Scriptures: Pāli, Chinese, Vietnamese",
    sec_canons: "Group A Open Canons (22 Canons · 4,806 Works · CC BY-NC-SA 4.0)",
    sec_group_b: "Group B Modern Canons (4 Canons · 115 Works)",
    sec_library: "Buddhist Book Library",
    open_all: "View all →",
    open_read: "Read",
    listen: "Listen",
  },
};
