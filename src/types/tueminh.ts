export type UILang = "vi" | "zh" | "en";
export type AudioLang = "vi" | "zh" | "en" | "pali" | "sanskrit";
export type UserRole = "admin" | "editor" | "reviewer" | "member";
export type ReadMode = "vn" | "parallel" | "trilingual" | "interlinear" | "han";

export interface CollationNote {
  marker: string;
  revised?: boolean;
  target: string;
  detail: string;
}

export interface SutraParagraph {
  id: string;
  type: "title" | "prose" | "gatha";
  anchor: string;
  pali?: string;
  sanskrit?: string;
  han: string;
  hanByline?: string;
  hanLines?: string[];
  hv: string;
  en?: string;
  gaijiDemo?: string;
  aiPunctNote?: boolean;
  collations: CollationNote[];
}

export interface TranslationVersion {
  id: string;
  label: string;
  translator: string;
  release: string;
  status: "published" | "draft";
  paragraphs: Record<string, { text: string; note?: string }>;
}

export interface SutraWork {
  id: string;
  canon: string;
  vol: string;
  volNum: number;
  num: number;
  juans: number;
  currentJuan: number;
  categoryId: string;
  categoryName: string;
  titleVn: string;
  titleHan: string;
  titleEn: string;
  paliParallel?: string;
  translator: string;
  dynastyId: string;
  dynasty: string;
  year: number;
  baseEdition: string;
  toc: { id: string; label: string; level: number }[];
  translations: TranslationVersion[];
  paragraphs: SutraParagraph[];
}

export interface DictionaryRef {
  sutraId: string;
  paraId: string;
  label: string;
}

export interface DictionaryEntry {
  id: string;
  hv: string;
  han: string;
  hanSimp?: string;
  pali: string;
  sanskrit: string;
  en: string;
  topic: string;
  vn: string;
  etymology?: string;
  refs: DictionaryRef[];
}

export interface BookPage {
  page: number;
  chapter: string;
  text: string;
  zh?: string;
  en?: string;
  pali?: string;
  sanskrit?: string;
}

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  translator: string;
  publisher: string;
  place: string;
  year: number;
  edition: string;
  isbn: string;
  totalPages: number;
  language: string;
  topic: string;
  summary: string;
  pages: BookPage[];
}

export interface MemberAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: "Hoạt động" | "Tạm khóa";
}

export interface OtpLog {
  time: string;
  email: string;
  phone: string;
  channel: string;
  result: string;
}

export interface BookmarkItem {
  sutraId: string;
  paraId: string;
  anchor: string;
  label: string;
  note: string;
}

export interface ErrorReport {
  id: string;
  sutraId: string;
  anchor: string;
  email: string;
  type: string;
  desc: string;
  status: "Chờ duyệt" | "Đã sửa";
  time: string;
}

export interface SocialChannel {
  id: string;
  platform: string;
  lang: string;
  handle: string;
  followers: string;
  connected: boolean;
  api: string;
}

export interface SocialPostItem {
  id: string;
  sutraId: string;
  title: string;
  platforms: string[];
  langs: string[];
  status: "Đã đăng tự động" | "Đang hẹn giờ";
  time: string;
  drafts?: {
    vi?: string;
    zh?: string;
    en?: string;
  };
}

export interface GlossaryItem {
  han: string;
  hv: string;
  vn: string;
  note: string;
}

export interface TueMinhDatabase {
  sutras: Record<string, SutraWork>;
  dictionary: DictionaryEntry[];
  books: LibraryBook[];
  glossary: GlossaryItem[];
  members: MemberAccount[];
  otpLogs: OtpLog[];
  bookmarks: BookmarkItem[];
  errorReports: ErrorReport[];
  socialChannels: SocialChannel[];
  socialQueue: SocialPostItem[];
  adminLogs: string[];
  settings: {
    otpPrimaryChannel: string;
    otpFallbackChannel: string;
    otpTtlSeconds: number;
    blockGroupB: boolean;
    autoSocialAttribution: boolean;
    disableCommercialAds: boolean;
  };
}
