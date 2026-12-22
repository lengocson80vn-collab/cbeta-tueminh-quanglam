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

/**
 * Các tủ sách Phật học tuyển chọn sẵn.
 * (A4: Ẩn tủ "Phật giáo Việt Nam" cho đến khi có danh sách sách đã duyệt.)
 */
export const CURATED_BUDDHIST_SHELVES: CuratedShelf[] = [
  {
    id: "featured",
    label: "Tủ sách Kinh điển Chọn lọc",
    description: "Các tác phẩm Phật học kinh điển đã kiểm chứng nguồn mở (đọc trực tiếp và nghe sách nói)",
    query: "",
    source: "all",
    lang: "all",
  },
  {
    id: "zen-chan",
    label: "Thiền học & Ngữ lục",
    description: "Đàn Kinh và thư tịch Thiền tông trên Wikisource và Internet Archive",
    query: "六祖壇經 禪宗",
    source: "wikisource-zh",
    lang: "zh",
  },
  {
    id: "pali-theravada",
    label: "Pāli & Theravāda",
    description: "Nghiên cứu Nikāya, Dhammapada, Visuddhimagga và Phật giáo Nguyên thủy",
    query: "Buddhism Pali Nikaya Dhammapada",
    source: "all",
    lang: "en",
  },
  {
    id: "mahayana-han",
    label: "Kinh Luận Hán Tạng",
    description: "Bát-nhã, Duy-ma-cật, Pháp Hoa, Trung Quán, Duy Thức (Wikisource Trung)",
    query: "般若 佛經",
    source: "wikisource-zh",
    lang: "zh",
  },
  {
    id: "history-philosophy",
    label: "Triết học & Lịch sử Phật giáo",
    description: "Chuyên khảo học thuật quốc tế (Open Library và Internet Archive)",
    query: "Buddhist philosophy history Mahayana Madhyamaka",
    source: "all",
    lang: "en",
  },
];

/**
 * Danh mục tác phẩm Phật học đã kiểm chứng nguồn còn hoạt động trên Wikisource và Internet Archive.
 * (A6: Đã gỡ 3 mục Khóa Hư Lục, Thiền Uyển Tập Anh, Kinh Pháp Cú vì trang nguồn vi.wikisource đã không còn.)
 */
export const FEATURED_OPEN_BOOKS: OpenLibraryBook[] = [
  {
    id: "ws-zh:六祖壇經",
    source: "wikisource-zh",
    sourceLabel: "Wikisource Trung (Mục lục & Chương)",
    title: "Lục Tổ Đại Sư Pháp Bảo Đàn Kinh (六祖壇經)",
    author: "Lục Tổ Huệ Năng thuyết · Pháp Hải tập ký",
    publisher: "Wikisource Tiếng Trung",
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
    publisher: "Wikisource Tiếng Trung",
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
    publisher: "Wikisource Tiếng Trung",
    year: "646 CN (Đời Đường)",
    language: "Hán văn",
    isbn: "WIKISOURCE-ZH-DATANG-XIYUJI",
    topic: "Lịch sử Phật giáo",
    summary: "Tác phẩm địa lý, lịch sử, Phật học kinh điển ghi chép tường tận hành trình 17 năm thỉnh kinh của Ngài Huyền Trang qua Trung Á và Ấn Độ thế kỷ VII.",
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
    title: "The Questions of King Milinda (Milindapañha, Na Tiên Tỳ-kheo Kinh)",
    author: "T. W. Rhys Davids (Dịch & Chú giải)",
    publisher: "Oxford: Clarendon Press · Internet Archive",
    year: "1890",
    language: "Tiếng Anh",
    isbn: "ARCHIVE-questionsofkingm01rhys",
    topic: "Đối chiếu Pāli và Hán",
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
    year: "1922",
    language: "Tiếng Anh",
    isbn: "ARCHIVE-buddhismintransl00warruoft",
    topic: "Nghiên cứu Kinh điển",
    summary: "Hợp tuyển dịch thuật kinh điển Pāli nổi tiếng của Harvard Oriental Series (ấn bản năm 1922), bao gồm cuộc đời Đức Phật, giáo lý Vô ngã, Duyên khởi, Thiền định và Tăng đoàn.",
    coverUrl: "https://archive.org/services/img/buddhismintransl00warruoft",
    readableMode: "archive-embed",
    readKey: "buddhismintransl00warruoft",
    externalUrl: "https://archive.org/details/buddhismintransl00warruoft",
  },
];
