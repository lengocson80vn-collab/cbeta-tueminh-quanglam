export type OpenBookSource = "archive" | "wikisource-vi" | "wikisource-zh" | "openlibrary";

export interface OpenLibraryBook {
  id: string;
  source: OpenBookSource;
  sourceLabel: string;
  title: string;
  author: string;
  publisher: string;
  year: string;
  language: string;
  isbn: string;
  topic: string;
  summary: string;
  coverUrl?: string;
  /** True nếu có thể đọc toàn văn trực tiếp bằng trình đọc Tuệ Minh (Wikisource) hoặc BookReader nhúng (Archive). */
  readableMode: "wikisource" | "archive-embed" | "metadata-only";
  /** Mã định danh Internet Archive (để nhúng BookReader) hoặc tiêu đề trang Wikisource. */
  readKey: string;
  externalUrl: string;
  downloads?: number;
}

export interface CuratedShelf {
  id: string;
  label: string;
  description: string;
  query: string;
  source: "all" | OpenBookSource;
  lang: "all" | "vi" | "zh" | "en";
}

/** Các tủ sách Phật học tuyển chọn sẵn — bấm 1 lần là nạp ngay sách từ kho mở quốc tế. */
export const CURATED_BUDDHIST_SHELVES: CuratedShelf[] = [
  {
    id: "featured",
    label: "Tủ sách Kinh điển Chọn lọc",
    description: "Các tác phẩm Phật học kinh điển phạm vi công cộng (đọc trực tiếp & nghe sách nói)",
    query: "",
    source: "all",
    lang: "all",
  },
  {
    id: "vn-buddhism",
    label: "Phật giáo Việt Nam",
    description: "Lịch sử, thiền học & kinh sách Phật giáo Việt Nam trên Internet Archive & Wikisource",
    query: "Phật giáo Việt Nam",
    source: "all",
    lang: "vi",
  },
  {
    id: "zen-chan",
    label: "Thiền học & Ngữ lục",
    description: "Đàn Kinh, Khóa Hư Lục, Thiền Uyển Tập Anh và thư tịch Thiền tông",
    query: "Thiền tông Phật học",
    source: "all",
    lang: "all",
  },
  {
    id: "pali-theravada",
    label: "Pāli & Theravāda",
    description: "Nghiên cứu Nikāya, Dhammapada, Visuddhimagga & Phật giáo Nguyên thủy",
    query: "Buddhism Pali Nikaya Dhammapada",
    source: "all",
    lang: "en",
  },
  {
    id: "mahayana-han",
    label: "Kinh Luận Hán Tạng",
    description: "Bát-nhã, Duy-ma-cật, Pháp Hoa, Trung Quán, Duy Thức (Wikisource Trung & Archive)",
    query: "般若 佛經",
    source: "wikisource-zh",
    lang: "zh",
  },
  {
    id: "history-philosophy",
    label: "Triết học & Lịch sử Phật giáo",
    description: "Chuyên khảo học thuật quốc tế (Open Library & Internet Archive)",
    query: "Buddhist philosophy history Mahayana Madhyamaka",
    source: "all",
    lang: "en",
  },
];

/**
 * Danh mục tác phẩm Phật học phạm vi công cộng (Public Domain) đã kiểm chứng sẵn
 * trên Wikisource Việt, Wikisource Trung và Internet Archive — hiển thị ngay khi mở kệ sách mở.
 */
export const FEATURED_OPEN_BOOKS: OpenLibraryBook[] = [
  {
    id: "ws-vi:Khóa_hư_lục",
    source: "wikisource-vi",
    sourceLabel: "Wikisource Việt (Toàn văn)",
    title: "Khóa Hư Lục (課虛錄)",
    author: "Trần Thái Tông (1218–1277)",
    publisher: "Wikisource Tiếng Việt (Phạm vi công cộng)",
    year: "Thế kỷ XIII",
    language: "Tiếng Việt",
    isbn: "WIKISOURCE-VI-KHOA-HU-LUC",
    topic: "Thiền học & Thực hành",
    summary: "Tác phẩm Thiền học tiêu biểu bậc nhất của Phật giáo đời Trần, gồm các bài thuyết pháp về Phổ thuyết sắc thân, Giới sát sinh, Niệm Phật luận và Lục thời sám hối khoa nghi.",
    readableMode: "wikisource",
    readKey: "Khóa hư lục",
    externalUrl: "https://vi.wikisource.org/wiki/Kh%C3%B3a_h%C6%B0_l%E1%BB%A5c",
  },
  {
    id: "ws-vi:Thiền_uyển_tập_anh",
    source: "wikisource-vi",
    sourceLabel: "Wikisource Việt (Toàn văn)",
    title: "Thiền Uyển Tập Anh (禪苑集英)",
    author: "Khuyết danh (đời Trần biên soạn)",
    publisher: "Wikisource Tiếng Việt (Phạm vi công cộng)",
    year: "Thế kỷ XIV",
    language: "Tiếng Việt",
    isbn: "WIKISOURCE-VI-THIEN-UYEN-TAP-ANH",
    topic: "Lịch sử Phật giáo",
    summary: "Bộ sử liệu quý giá ghi chép hành trạng và ngữ lục của các Thiền sư Việt Nam thuộc ba dòng Thiền Tỳ-ni-đa-lưu-chi, Vô Ngôn Thông và Thảo Đường từ thế kỷ VI đến thế kỷ XIII.",
    readableMode: "wikisource",
    readKey: "Thiền uyển tập anh",
    externalUrl: "https://vi.wikisource.org/wiki/Thi%E1%BB%81n_uy%E1%BB%83n_t%E1%BA%ADp_anh",
  },
  {
    id: "ws-vi:Kinh_Pháp_Cú",
    source: "wikisource-vi",
    sourceLabel: "Wikisource Việt (Toàn văn)",
    title: "Kinh Pháp Cú (Dhammapada)",
    author: "Kinh tạng Tiểu Bộ Pāli",
    publisher: "Wikisource Tiếng Việt (Phạm vi công cộng)",
    year: "Kinh điển Nguyên thủy",
    language: "Tiếng Việt",
    isbn: "WIKISOURCE-VI-KINH-PHAP-CU",
    topic: "Nghiên cứu Kinh điển",
    summary: "Tuyển tập 423 bài kệ ngắn gọn, súc tích kết tinh tinh hoa đạo đức, thiền quán và trí tuệ giải thoát của Đức Phật trong Kinh tạng Pāli.",
    readableMode: "wikisource",
    readKey: "Kinh Pháp Cú",
    externalUrl: "https://vi.wikisource.org/wiki/Kinh_Ph%C3%A1p_C%C3%BA",
  },
  {
    id: "ws-zh:六祖壇經",
    source: "wikisource-zh",
    sourceLabel: "Wikisource Trung (Toàn văn)",
    title: "Lục Tổ Đại Sư Pháp Bảo Đàn Kinh (六祖壇經)",
    author: "Lục Tổ Huệ Năng thuyết · Pháp Hải tập ký",
    publisher: "Wikisource Tiếng Trung (Phạm vi công cộng)",
    year: "Đời Đường",
    language: "Hán văn",
    isbn: "WIKISOURCE-ZH-LIUZU-TANJING",
    topic: "Thiền học & Thực hành",
    summary: "Bộ kinh nền tảng của Thiền tông Đông Á, ghi lại cuộc đời cầu đạo và các bài pháp khai thị về kiến tánh, định tuệ bất nhị của Lục Tổ Huệ Năng.",
    readableMode: "wikisource",
    readKey: "六祖壇經",
    externalUrl: "https://zh.wikisource.org/wiki/%E5%85%AD%E7%A5%96%E5%A3%87%E7%B6%93",
  },
  {
    id: "ws-zh:維摩詰所說經",
    source: "wikisource-zh",
    sourceLabel: "Wikisource Trung (Toàn văn)",
    title: "Duy Ma Cật Sở Thuyết Kinh (維摩詰所說經)",
    author: "Tam Tạng Pháp sư Cưu-ma-la-thập dịch",
    publisher: "Wikisource Tiếng Trung (Phạm vi công cộng)",
    year: "406 CN (Hậu Tần)",
    language: "Hán văn",
    isbn: "WIKISOURCE-ZH-VIMALAKIRTI",
    topic: "Nghiên cứu Kinh điển",
    summary: "Bộ kinh Đại thừa trứ danh về Pháp môn Bất Nhị thông qua hình tượng cư sĩ Duy Ma Cật, có ảnh hưởng sâu rộng tới tư tưởng Bát-nhã và Thiền tông.",
    readableMode: "wikisource",
    readKey: "維摩詰所說經",
    externalUrl: "https://zh.wikisource.org/wiki/%E7%B6%AD%E6%91%A9%E8%A9%B0%E6%89%80%E8%AA%AA%E7%B6%93",
  },
  {
    id: "ws-zh:大唐西域記",
    source: "wikisource-zh",
    sourceLabel: "Wikisource Trung (Toàn văn)",
    title: "Đại Đường Tây Vực Ký (大唐西域記)",
    author: "Huyền Trang thuật · Biện Cơ soạn",
    publisher: "Wikisource Tiếng Trung (Phạm vi công cộng)",
    year: "646 CN (Đời Đường)",
    language: "Hán văn",
    isbn: "WIKISOURCE-ZH-DATANG-XIYUJI",
    topic: "Lịch sử Phật giáo",
    summary: "Tác phẩm địa lý – lịch sử – Phật học kinh điển ghi chép tường tận hành trình 17 năm thỉnh kinh của Ngài Huyền Trang qua Trung Á và Ấn Độ thế kỷ VII.",
    readableMode: "wikisource",
    readKey: "大唐西域記",
    externalUrl: "https://zh.wikisource.org/wiki/%E5%A4%A7%E5%94%90%E8%A5%BF%E5%9F%9F%E8%A8%98",
  },
  {
    id: "ia:dhammapadacollec00mulluoft",
    source: "archive",
    sourceLabel: "Internet Archive (BookReader)",
    title: "The Dhammapada: A Collection of Verses (Sacred Books of the East, Vol. 10)",
    author: "F. Max Müller (Dịch & Chú giải)",
    publisher: "Oxford: Clarendon Press · Internet Archive",
    year: "1881",
    language: "Tiếng Anh",
    isbn: "ARCHIVE-dhammapadacollec00mulluoft",
    topic: "Nghiên cứu Kinh điển",
    summary: "Bản dịch học thuật kinh điển Kinh Pháp Cú từ nguyên bản Pāli trong tùng thư Sacred Books of the East, kèm khảo cứu văn bản và chú giải chi tiết.",
    coverUrl: "https://archive.org/services/img/dhammapadacollec00mulluoft",
    readableMode: "archive-embed",
    readKey: "dhammapadacollec00mulluoft",
    externalUrl: "https://archive.org/details/dhammapadacollec00mulluoft",
  },
  {
    id: "ia:questionsofkingm01rhys",
    source: "archive",
    sourceLabel: "Internet Archive (BookReader)",
    title: "The Questions of King Milinda (Milindapañha — Na Tiên Tỳ-kheo Kinh)",
    author: "T. W. Rhys Davids (Dịch & Chú giải)",
    publisher: "Oxford: Clarendon Press · Internet Archive",
    year: "1890",
    language: "Tiếng Anh",
    isbn: "ARCHIVE-questionsofkingm01rhys",
    topic: "Đối chiếu Pāli – Hán",
    summary: "Cuộc đối thoại triết học kinh điển giữa vua Hy Lạp Menander (Di-lan-đà) và Tôn giả Na-tiên (Nāgasena) về vô ngã, nghiệp báo, tái sinh và Niết-bàn.",
    coverUrl: "https://archive.org/services/img/questionsofkingm01rhys",
    readableMode: "archive-embed",
    readKey: "questionsofkingm01rhys",
    externalUrl: "https://archive.org/details/questionsofkingm01rhys",
  },
  {
    id: "ia:buddhismintransl00warruoft",
    source: "archive",
    sourceLabel: "Internet Archive (BookReader)",
    title: "Buddhism in Translations: Passages Selected from the Buddhist Sacred Books",
    author: "Henry Clarke Warren",
    publisher: "Harvard University Press · Internet Archive",
    year: "1896",
    language: "Tiếng Anh",
    isbn: "ARCHIVE-buddhismintransl00warruoft",
    topic: "Nghiên cứu Kinh điển",
    summary: "Hợp tuyển dịch thuật kinh điển Pāli nổi tiếng của Harvard Oriental Series, bao gồm cuộc đời Đức Phật, giáo lý Vô ngã, Duyên khởi, Thiền định và Tăng đoàn.",
    coverUrl: "https://archive.org/services/img/buddhismintransl00warruoft",
    readableMode: "archive-embed",
    readKey: "buddhismintransl00warruoft",
    externalUrl: "https://archive.org/details/buddhismintransl00warruoft",
  },
];
