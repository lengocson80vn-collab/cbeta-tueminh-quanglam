"use client";

import React, { useMemo, useState } from "react";
import { Compass, Scale, BookOpen, Search } from "lucide-react";
import { iastToDevanagari, normalizeSearchText } from "@/lib/indic";
import { tx, useUiLang } from "@/lib/ui-i18n";

type Tradition = "all" | "theravada" | "mahayana" | "zen" | "pureland" | "yogacara";
type Level = 1 | 2 | 3;

interface ReadingItem {
  id: string;
  title: string;
  subtitle: string;
  tradition: Exclude<Tradition, "all">;
  level: Level;
  why: string;
  href: string;
  langBadge: string;
  isPali?: boolean;
}

const READING_PATH: ReadingItem[] = [
  // Bậc 1: Nhập môn
  {
    id: "t0251",
    title: "Bát-nhã Ba-la-mật-đa Tâm Kinh (T0251)",
    subtitle: "般若波羅蜜多心經 · 260 chữ tinh yếu",
    tradition: "mahayana",
    level: 1,
    why: "Ngắn nhất (1 trang), thâu tóm trọn vẹn tinh hoa Bát-nhã và Tánh Không.",
    href: "/dai-tang/T0251?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "sn56.11",
    title: "Kinh Chuyển Pháp Luân (SN 56.11)",
    subtitle: "Dhammacakkappavattana Sutta",
    tradition: "theravada",
    level: 1,
    why: "Bài pháp đầu tiên của Đức Phật giảng về Trung Đạo, Tứ Thánh Đế và Bát Chánh Đạo.",
    href: "/kinh-pali/sn56.11",
    langBadge: "Pāli và Anh song ngữ",
    isPali: true,
  },
  {
    id: "t0366",
    title: "Kinh Phật Thuyết A-di-đà (T0366)",
    subtitle: "佛說阿彌陀經 · 1 quyển",
    tradition: "pureland",
    level: 1,
    why: "Ngắn gọn, dễ tụng đọc, nền tảng nhập môn pháp môn Tịnh Độ niệm Phật.",
    href: "/dai-tang/T0366?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t0784",
    title: "Kinh Tứ Thập Nhị Chương (T0784)",
    subtitle: "佛說四十二章經 · 42 đoạn ngắn",
    tradition: "zen",
    level: 1,
    why: "42 lời dạy cô đọng về buông bỏ tham ái, tu tâm và giữ giới cho người mới bắt đầu.",
    href: "/dai-tang/T0784?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t0779",
    title: "Kinh Bát Đại Nhân Giác (T0779)",
    subtitle: "佛說八大人覺經 · 8 điều giác ngộ",
    tradition: "mahayana",
    level: 1,
    why: "8 điều quán chiếu cốt lõi về vô thường, thiểu dục tri túc, bố thí và đại bi.",
    href: "/dai-tang/T0779?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t1614",
    title: "Đại Thừa Bách Pháp Minh Môn Luận (T1614)",
    subtitle: "大乘百法明門論 · Bồ-tát Thế Thân",
    tradition: "yogacara",
    level: 1,
    why: "Bản đồ 100 pháp cô đọng nhất để bước vào học thuyết Duy Thức (Tâm lý học Phật giáo).",
    href: "/dai-tang/T1614?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },

  // Bậc 2: Trung cấp
  {
    id: "dn22",
    title: "Kinh Đại Niệm Xứ (DN 22)",
    subtitle: "Mahāsatipaṭṭhāna Sutta",
    tradition: "theravada",
    level: 2,
    why: "Cẩm nang thực hành thiền Tứ Niệm Xứ (Thân, Thọ, Tâm, Pháp) chi tiết nhất.",
    href: "/kinh-pali/dn22",
    langBadge: "Pāli và Anh song ngữ",
    isPali: true,
  },
  {
    id: "mn118",
    title: "Kinh Nhập Xuất Tức Niệm (MN 118)",
    subtitle: "Ānāpānasati Sutta",
    tradition: "theravada",
    level: 2,
    why: "16 bước thực hành chánh niệm hơi thở kết nối Tứ Niệm Xứ và Thất Giác Chi.",
    href: "/kinh-pali/mn118",
    langBadge: "Pāli và Anh song ngữ",
    isPali: true,
  },
  {
    id: "t0235",
    title: "Kinh Kim Cang Bát-nhã Ba-la-mật (T0235)",
    subtitle: "金剛般若波羅蜜經 · HT. Cưu-ma-la-thập dịch",
    tradition: "zen",
    level: 2,
    why: "Phá chấp tướng, khai mở tinh thần “Ưng vô sở trụ nhi sinh kì tâm”, trụ cột của Thiền tông.",
    href: "/dai-tang/T0235?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t2008",
    title: "Kinh Pháp Bảo Đàn (T2008)",
    subtitle: "六祖大師法寶壇經 · Lục Tổ Huệ Năng",
    tradition: "zen",
    level: 2,
    why: "Tác phẩm nền tảng của Thiền tông Đông Á: Kiến tánh thành Phật, Định Tuệ nhất như.",
    href: "/dai-tang/T2008?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t0262",
    title: "Kinh Diệu Pháp Liên Hoa (T0262)",
    subtitle: "妙法蓮華經 · 7 quyển, 28 phẩm",
    tradition: "mahayana",
    level: 2,
    why: "Khai thị Nhất thừa Phật tánh, Phẩm Phổ Môn Quán Thế Âm và tinh thần phương tiện cứu độ.",
    href: "/dai-tang/T0262?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t0360",
    title: "Kinh Vô Lượng Thọ (T0360)",
    subtitle: "佛說無量壽經 · 2 quyển",
    tradition: "pureland",
    level: 2,
    why: "Trình bày 48 đại nguyện của Đức Phật A-di-đà và công đức trang nghiêm cõi Cực Lạc.",
    href: "/dai-tang/T0360?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t0676",
    title: "Kinh Giải Thâm Mật (T0676)",
    subtitle: "解深密經 · 5 quyển",
    tradition: "yogacara",
    level: 2,
    why: "Kinh căn bản của Duy Thức tông: Tam tánh, Tam vô tánh, A-lại-da thức và Chỉ Quán.",
    href: "/dai-tang/T0676?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },

  // Bậc 3: Chuyên sâu
  {
    id: "t0001",
    title: "Kinh Trường A-hàm (T0001)",
    subtitle: "長阿含經 · 22 quyển",
    tradition: "theravada",
    level: 3,
    why: "Đối chiếu trực tiếp kinh văn Hán truyền với Trường Bộ Kinh (Dīgha Nikāya) Pāli.",
    href: "/dai-tang/T0001?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t1564",
    title: "Trung Luận (T1564)",
    subtitle: "中論 · Bồ-tát Long Thọ (Nāgārjuna)",
    tradition: "mahayana",
    level: 3,
    why: "Đỉnh cao triết học Trung Quán: Duyên khởi tức Tánh Không, Nhị đế và Bát bất trung đạo.",
    href: "/dai-tang/T1564?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t0670",
    title: "Kinh Lăng Già (T0670)",
    subtitle: "楞伽阿跋多羅寶經 · 4 quyển",
    tradition: "zen",
    level: 3,
    why: "Tổ Đạt-ma truyền tâm ấn: hợp nhất Như Lai Tạng, Duy Thức và Thiền quán nội chứng.",
    href: "/dai-tang/T0670?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t0279",
    title: "Kinh Đại Phương Quảng Phật Hoa Nghiêm (T0279)",
    subtitle: "大方廣佛華嚴經 · 80 quyển",
    tradition: "yogacara",
    level: 3,
    why: "Cảnh giới Pháp giới duyên khởi trùng trùng vô tận, Thập địa Bồ-tát và Phổ Hiền hạnh nguyện.",
    href: "/dai-tang/T0279?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t1585",
    title: "Thành Duy Thức Luận (T1585)",
    subtitle: "成唯識論 · HT. Huyền Trang dịch",
    tradition: "yogacara",
    level: 3,
    why: "Hệ thống phân tích 8 thức (A-lại-da, Mạt-na, Ý thức, 5 tiền thức) và chuyển thức thành trí.",
    href: "/dai-tang/T1585?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
  {
    id: "t1758",
    title: "Quán Vô Lượng Thọ Phật Kinh Sớ (T1753)",
    subtitle: "觀無量壽佛經疏 · Đại sư Thiện Đạo",
    tradition: "pureland",
    level: 3,
    why: "Bộ sớ giải chuẩn mực nhất của Tịnh Độ tông về Tín, Nguyện, Hạnh và 16 phép quán.",
    href: "/dai-tang/T1753?quyen=1",
    langBadge: "CBETA Hán + Âm Hán Việt",
  },
];

interface TermComparison {
  id: string;
  vi: string;
  han: string;
  pali: string;
  sanskrit: string;
  en: string;
  theravada: string;
  mahayana: string;
  refs: { label: string; href: string }[];
}

const TERM_COMPARISONS: TermComparison[] = [
  {
    id: "sunyata",
    vi: "Tánh Không",
    han: "空性・空",
    pali: "Suññatā",
    sanskrit: "Śūnyatā",
    en: "Emptiness",
    theravada: "Nhấn mạnh thế gian trống rỗng không có “Ngã” và “của Ngã” (vô ngã); cũng là trạng thái tâm an trú không còn phiền não (Không giải thoát môn).",
    mahayana: "Bồ-tát Long Thọ và hệ Bát-nhã mở rộng thành nguyên lý bản thể: mọi pháp do duyên khởi nên không có tự tánh cố định (“Sắc tức thị không, không tức thị sắc”), làm nền cho hạnh Bồ-tát vô trụ.",
    refs: [
      { label: "Tâm Kinh (T0251)", href: "/dai-tang/T0251?quyen=1&q=%E7%A9%BA" },
      { label: "Trung Luận (T1564)", href: "/dai-tang/T1564?quyen=1&q=%E7%A9%BA" },
      { label: "Kinh Tiểu Không (MN 121 · Pāli và Anh)", href: "/kinh-pali/mn121?q=emptiness" },
    ],
  },
  {
    id: "paticca",
    vi: "Duyên Khởi",
    han: "緣起・因緣",
    pali: "Paṭiccasamuppāda",
    sanskrit: "Pratītyasamutpāda",
    en: "Dependent Origination",
    theravada: "Trình bày quy luật 12 nhân duyên (từ Vô minh → Hành → Thức ... → Lão tử) giải thích sự sinh khởi và đoạn diệt của khổ đau mà không cần đấng sáng tạo.",
    mahayana: "Mở rộng từ 12 nhân duyên sang Nghiệp cảm duyên khởi, A-lại-da duyên khởi (Duy Thức), Như Lai Tạng duyên khởi và Pháp giới duyên khởi trùng trùng vô tận (Hoa Nghiêm).",
    refs: [
      { label: "Đại Duyên Phương Tiện (T0001)", href: "/dai-tang/T0001?quyen=10&q=%E5%9B%A0%E7%B7%A3" },
      { label: "Kinh Đại Duyên (DN 15 · Pāli và Anh)", href: "/kinh-pali/dn15?q=dependent" },
    ],
  },
  {
    id: "panna",
    vi: "Bát-nhã (Trí Tuệ)",
    han: "般若・智慧",
    pali: "Paññā",
    sanskrit: "Prajñā",
    en: "Wisdom / Transcendental Insight",
    theravada: "Là đỉnh cao của Tam học (Giới, Định, Tuệ): cái thấy như thật về Vô thường, Khổ, Vô ngã để đoạn tận lậu hoặc và chứng Niết-bàn.",
    mahayana: "Tôn xưng là “mẹ của chư Phật” (Bát-nhã Ba-la-mật), là trí tuệ vô phân biệt thấu suốt thực tướng các pháp, dẫn đường cho 5 Ba-la-mật còn lại (Bố thí, Trì giới, Nhẫn nhục, Tinh tấn, Thiền định).",
    refs: [
      { label: "Kinh Kim Cang (T0235)", href: "/dai-tang/T0235?quyen=1&q=%E8%88%AC%E8%8B%A5" },
      { label: "Đại Bát-nhã (T0220)", href: "/dai-tang/T0220?quyen=1&q=%E8%88%AC%E8%8B%A5" },
      { label: "Tăng Chi Bộ (AN 4.1 · Pāli và Anh)", href: "/kinh-pali/an4.1?q=wisdom" },
    ],
  },
  {
    id: "nibbana",
    vi: "Niết-bàn",
    han: "涅槃・滅度",
    pali: "Nibbāna",
    sanskrit: "Nirvāṇa",
    en: "Nirvana / Extinguishing",
    theravada: "Sự dập tắt hoàn toàn ngọn lửa Tham, Sân, Si; chia thành Hữu dư Niết-bàn (khi A-la-hán còn thân ngũ uẩn) và Vô dư Niết-bàn (khi nhập diệt, chấm dứt luân hồi).",
    mahayana: "Đề xuất “Vô trụ xứ Niết-bàn” (không mắc kẹt sinh tử cũng không an trú tịch diệt một mình) và “Phiền não tức Bồ-đề, Sinh tử tức Niết-bàn” do thấu suốt bản tánh thanh tịnh.",
    refs: [
      { label: "Kinh Đại Bát Niết-bàn (T0374)", href: "/dai-tang/T0374?quyen=1&q=%E6%B6%85%E6%A7%83" },
      { label: "Kinh Đại Bát Niết-bàn (DN 16 · Pāli và Anh)", href: "/kinh-pali/dn16?q=extinguishment" },
    ],
  },
  {
    id: "anatta",
    vi: "Vô Ngã",
    han: "無我・非我",
    pali: "Anattā",
    sanskrit: "Anātman",
    en: "Non-self",
    theravada: "Một trong Tam Pháp Ấn: năm uẩn (Sắc, Thọ, Tưởng, Hành, Thức) đều vô thường và không có một linh hồn/cái tôi bất biến làm chủ.",
    mahayana: "Phát triển thành Nhị vô ngã: không chỉ “Nhân vô ngã” (con người không có tự ngã) mà còn “Pháp vô ngã” (mọi sự vật hiện tượng cũng không có tự tánh độc lập).",
    refs: [
      { label: "Kinh Vô Ngã Tướng (SN 22.59 · Pāli và Anh)", href: "/kinh-pali/sn22.59?q=not-self" },
      { label: "Tạp A-hàm (T0099)", href: "/dai-tang/T0099?quyen=2&q=%E7%84%A1%E6%88%91" },
    ],
  },
  {
    id: "bodhisattva",
    vi: "Bồ-tát",
    han: "菩薩・菩提薩埵",
    pali: "Bodhisatta",
    sanskrit: "Bodhisattva",
    en: "Bodhisattva",
    theravada: "Chủ yếu chỉ Đức Phật Thích-ca trong các tiền kiếp (Bổn Sanh / Jātaka) trước khi thành đạo dưới cội Bồ-đề, và Đức Phật Di-lặc tương lai.",
    mahayana: "Trở thành lý tưởng phổ quát cho mọi hành giả phát tâm Bồ-đề: trên cầu Phật đạo, dưới độ chúng sinh, thực hành Lục độ Ba-la-mật và Tứ nhiếp pháp qua Thập địa.",
    refs: [
      { label: "Kinh Pháp Hoa (T0262)", href: "/dai-tang/T0262?quyen=1&q=%E8%8F%A9%E8%96%A9" },
      { label: "Kinh Hoa Nghiêm (T0279)", href: "/dai-tang/T0279?quyen=34&q=%E8%8F%A9%E8%96%A9" },
      { label: "Kinh Thánh Cầu (MN 26 · Pāli và Anh)", href: "/kinh-pali/mn26?q=bodhisatta" },
    ],
  },
  {
    id: "sati",
    vi: "Chánh Niệm",
    han: "正念・念處",
    pali: "Sati",
    sanskrit: "Smṛti",
    en: "Mindfulness",
    theravada: "Chi phần thứ 7 của Bát Chánh Đạo; là sự tỉnh giác, ghi nhận rõ ràng hiện tại trên 4 lãnh vực Tứ Niệm Xứ (Thân, Thọ, Tâm, Pháp), con đường độc nhất thanh lọc chúng sinh.",
    mahayana: "Gắn liền với Chỉ Quán (Śamatha, Vipaśyanā), Thiền quán vô niệm (tâm không dính mắc cảnh trần) và Niệm Phật tam-muội trong Tịnh Độ.",
    refs: [
      { label: "Kinh Đại Niệm Xứ (DN 22 · Pāli và Anh)", href: "/kinh-pali/dn22?q=mindfulness" },
      { label: "Trung A-hàm · Niệm Xứ Kinh (T0026)", href: "/dai-tang/T0026?quyen=24&q=%E5%BF%B5%E8%99%95" },
    ],
  },
  {
    id: "four-truths",
    vi: "Tứ Thánh Đế",
    han: "四聖諦・四諦",
    pali: "Cattāri ariyasaccāni",
    sanskrit: "Catvāri āryasatyāni",
    en: "Four Noble Truths",
    theravada: "Nền tảng cốt lõi nhất của Phật pháp: Khổ (cần hiểu rõ), Tập (cần đoạn trừ), Diệt (cần chứng ngộ), Đạo (cần tu tập, tức Bát Chánh Đạo).",
    mahayana: "Kinh Thắng Man và Thiên Thai tông phân tích thêm Tứ Đế thành Hữu tác (Thanh văn) và Vô tác (Bồ-tát), nối kết Diệt Đế với Pháp thân và Như Lai Tạng.",
    refs: [
      { label: "Kinh Chuyển Pháp Luân (SN 56.11 · Pāli và Anh)", href: "/kinh-pali/sn56.11?q=noble+truth" },
      { label: "Kinh Thắng Man (T0353)", href: "/dai-tang/T0353?quyen=1&q=%E8%81%96%E8%AB%A6" },
    ],
  },
  {
    id: "khandha",
    vi: "Ngũ Uẩn",
    han: "五蘊・五陰",
    pali: "Pañcakkhandhā",
    sanskrit: "Pañcaskandha",
    en: "Five Aggregates",
    theravada: "Phân tích toàn bộ thân tâm con người thành 5 nhóm: Sắc (vật chất), Thọ (cảm giác), Tưởng (tri giác), Hành (tâm hành/ý chí), Thức (nhận thức); tất cả đều vô thường, khổ, vô ngã.",
    mahayana: "Tâm Kinh dạy “Chiếu kiến ngũ uẩn giai không”, quán chiếu thấy rõ 5 uẩn vốn không tự tánh để vượt qua mọi khổ ách; Duy Thức phân tích sâu hơn về mối liên hệ giữa 5 uẩn và 8 thức.",
    refs: [
      { label: "Tâm Kinh (T0251)", href: "/dai-tang/T0251?quyen=1&q=%E4%BA%94%E8%98%8A" },
      { label: "Tương Ưng Uẩn (SN 22.48 · Pāli và Anh)", href: "/kinh-pali/sn22.48?q=aggregates" },
    ],
  },
  {
    id: "karuna",
    vi: "Từ Bi",
    han: "慈悲・大悲",
    pali: "Mettā · Karuṇā",
    sanskrit: "Maitrī · Karuṇā",
    en: "Loving-kindness & Compassion",
    theravada: "Nằm trong Tứ Vô Lượng Tâm (Từ, Bi, Hỷ, Xả): Từ là mong chúng sinh an vui, Bi là mong chúng sinh thoát khổ; thực hành bằng tâm giải thoát rải khắp 10 phương.",
    mahayana: "Nâng lên thành “Vô duyên đại từ, đồng thể đại bi”: lấy Đại Bi làm gốc của tâm Bồ-đề, song hành với Trí tuệ Bát-nhã (Bi Trí song vận) như hai cánh chim.",
    refs: [
      { label: "Kinh Từ Bi (Snp 1.8 · Pāli và Anh)", href: "/kinh-pali/snp1.8?q=love" },
      { label: "Phẩm Phổ Môn · Pháp Hoa (T0262)", href: "/dai-tang/T0262?quyen=7&q=%E6%85%88%E6%82%B2" },
    ],
  },
  {
    id: "tathagatagarbha",
    vi: "Như Lai Tạng / Phật Tánh",
    han: "如來藏・佛性",
    pali: "Pabhassara citta",
    sanskrit: "Tathāgatagarbha",
    en: "Buddha-nature / Womb of Tathāgata",
    theravada: "Không dùng thuật ngữ “Như Lai Tạng”, nhưng Tăng Chi Bộ (AN 1.49) có nhắc đến “Tâm chói sáng” (Pabhassara citta) bị ô nhiễm bởi các phiền não khách trần.",
    mahayana: "Kinh Niết-bàn, Kinh Như Lai Tạng và Thiền tông khẳng định “Nhất thiết chúng sinh giai hữu Phật tánh”, mọi chúng sinh đều sẵn có tiềm năng giác ngộ thanh tịnh.",
    refs: [
      { label: "Kinh Đại Bát Niết-bàn (T0374)", href: "/dai-tang/T0374?quyen=27&q=%E4%BD%9B%E6%80%A7" },
      { label: "Kinh Như Lai Tạng (T0666)", href: "/dai-tang/T0666?quyen=1&q=%E5%A6%82%E4%BE%86%E8%97%8F" },
      { label: "Tăng Chi Bộ (AN 1.41–50 · Pāli và Anh)", href: "/kinh-pali/an1.41-50?q=radiant" },
    ],
  },
  {
    id: "alaya",
    vi: "A-lại-da Thức",
    han: "阿賴耶識・藏識",
    pali: "Bhavaṅga (Hữu phần)",
    sanskrit: "Ālayavijñāna",
    en: "Storehouse Consciousness",
    theravada: "A-tỳ-đạt-ma Nam truyền dùng khái niệm Tâm Hữu phần (Bhavaṅga) để giải thích dòng chảy liên tục của tâm thức giữa các sát-na và giữa hai đời sống.",
    mahayana: "Duy Thức tông hệ thống hoá thành Thức thứ 8 (A-lại-da thức / Tạng thức), nơi cất giữ mọi chủng tử nghiệp thiện ác, và khi tu chứng sẽ chuyển thành Đại Viên Cảnh Trí.",
    refs: [
      { label: "Thành Duy Thức Luận (T1585)", href: "/dai-tang/T1585?quyen=2&q=%E9%98%BF%E8%B3%B4%E8%80%B6" },
      { label: "Kinh Giải Thâm Mật (T0676)", href: "/dai-tang/T0676?quyen=1&q=%E9%98%BF%E9%99%80%E9%82%A3" },
    ],
  },
];

export function StudyPathAndCompare() {
  const [uiLang] = useUiLang();
  const [tradition, setTradition] = useState<Tradition>("all");
  const [termQuery, setTermQuery] = useState("");
  const [activeTermId, setActiveTermId] = useState(TERM_COMPARISONS[0].id);

  const traditions: { id: Tradition; label: string }[] = [
    { id: "all", label: tx(uiLang, "Tất cả truyền thống", "All Traditions", "所有傳承") },
    { id: "theravada", label: tx(uiLang, "Nguyên thủy (Pāli)", "Theravāda (Pāli)", "南傳上座部（巴利）") },
    { id: "mahayana", label: tx(uiLang, "Đại thừa (Bát-nhã · Pháp Hoa)", "Mahāyāna (Prajñā · Lotus)", "大乘（般若・法華）") },
    { id: "zen", label: tx(uiLang, "Thiền tông", "Zen / Chan", "禪宗") },
    { id: "pureland", label: tx(uiLang, "Tịnh Độ", "Pure Land", "淨土宗") },
    { id: "yogacara", label: tx(uiLang, "Duy Thức · Hoa Nghiêm", "Yogācāra · Huayan", "唯識・華嚴") },
  ];

  const filteredReading = useMemo(
    () => READING_PATH.filter((r) => tradition === "all" || r.tradition === tradition),
    [tradition]
  );

  const filteredTerms = useMemo(() => {
    const q = normalizeSearchText(termQuery.trim());
    if (!q) return TERM_COMPARISONS;
    return TERM_COMPARISONS.filter((t) =>
      normalizeSearchText(`${t.vi} ${t.han} ${t.pali} ${t.sanskrit} ${t.en}`).includes(q)
    );
  }, [termQuery]);

  const activeTerm = filteredTerms.find((t) => t.id === activeTermId) || filteredTerms[0] || TERM_COMPARISONS[0];

  return (
    <div className="space-y-6">
      {/* PHẦN 1: GÓC LỘ TRÌNH ĐỌC KINH CHO NGƯỜI MỚI */}
      <section id="lo-trinh" className="rounded-xl border border-[#5F3D23] bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#5F3D23]">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#F2BE5C] shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#F2BE5C]">
                {tx(
                  uiLang,
                  "Lộ trình Đọc kinh cho Người mới (3 Bậc · 5 Truyền thống)",
                  "Beginner Reading Path (3 Levels · 5 Traditions)",
                  "初學者讀經路徑（三階 · 五大傳承）"
                )}
              </h2>
              <p className="text-xs text-[#CFB48E]">
                {tx(
                  uiLang,
                  "Chọn truyền thống bạn quan tâm rồi đọc lần lượt từ Bậc 1 (Nhập môn) → Bậc 2 (Trung cấp) → Bậc 3 (Chuyên sâu).",
                  "Choose a tradition and progress from Level 1 (Introductory) → Level 2 (Intermediate) → Level 3 (Advanced).",
                  "選擇有興趣的傳承，依序從初階（入門）→ 中階 → 進階深入研讀。"
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {traditions.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTradition(t.id)}
              className={`px-3 min-h-[44px] sm:min-h-[36px] rounded-full border text-xs font-bold cursor-pointer ${
                tradition === t.id
                  ? "bg-[#8E1B22] border-[#F5C663] text-white"
                  : "bg-[#2A170D] border-[#5F3D23] text-[#F3E6CC] hover:border-[#8E1B22]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {(
            [
              [
                1,
                tx(uiLang, "① Bậc Nhập môn", "① Level 1 · Introductory", "① 初階・入門"),
                tx(uiLang, "Ngắn gọn, dễ hiểu, nắm gốc giáo lý", "Concise, accessible, core teachings", "簡明易讀，掌握根本教理"),
              ],
              [
                2,
                tx(uiLang, "② Bậc Trung cấp", "② Level 2 · Intermediate", "② 中階・進修"),
                tx(uiLang, "Thực hành thiền định & hệ thống kinh điển", "Meditation practice & major scriptures", "禪觀實修與重要經典"),
              ],
              [
                3,
                tx(uiLang, "③ Bậc Chuyên sâu", "③ Level 3 · Advanced", "③ 高階・深入"),
                tx(uiLang, "Triết học, Luận tạng & đối chiếu nguyên bản", "Philosophy, Treatises & textual comparison", "哲理、論藏與原典對勘"),
              ],
            ] as [Level, string, string][]
          ).map(([lvl, heading, sub]) => {
            const items = filteredReading.filter((r) => r.level === lvl);
            return (
              <div key={lvl} className="rounded-xl border border-[#5F3D23] bg-[#2A170D] p-3.5 space-y-2.5">
                <div className="pb-2 border-b border-[#5F3D23]">
                  <div className="font-extrabold text-sm text-[#F2BE5C]">{heading}</div>
                  <div className="text-[11px] text-[#CFB48E]">{sub}</div>
                </div>
                {items.length ? (
                  items.map((item) => {
                    const badgeLabel =
                      item.langBadge === "CBETA Hán + Âm Hán Việt"
                        ? tx(uiLang, "CBETA Hán + Âm Hán Việt", "CBETA Chinese + Sino-Vietnamese", "CBETA 漢文 + 越音")
                        : item.langBadge === "Pāli và Anh song ngữ"
                          ? tx(uiLang, "Pāli và Anh song ngữ", "Bilingual Pāli & English", "巴英雙語對照")
                          : item.langBadge;
                    const subtitleParts = item.subtitle.split(/([\u3400-\u9fff\u{20000}-\u{323af}]+)/u).filter(Boolean);
                    return (
                    <div key={item.id} className="p-3 rounded-lg bg-white border border-[#5F3D23] space-y-1.5">
                      <div className="font-bold text-xs sm:text-sm text-[#F2BE5C]">{item.title}</div>
                      <div className="text-[11px] text-[#CFB48E]">
                        {item.isPali ? (
                          <span className="pali-text">{item.subtitle}</span>
                        ) : (
                          subtitleParts.map((part, pIdx) =>
                            /[\u3400-\u9fff\u{20000}-\u{323af}]/u.test(part) ? (
                              <span key={pIdx} className="han-text">{part}</span>
                            ) : (
                              <span key={pIdx} className="pali-text">{part}</span>
                            )
                          )
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-[#F3E6CC]">{item.why}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="px-2 py-1 rounded bg-[#432817] text-[10px] font-semibold text-[#F2BE5C]">
                          {badgeLabel}
                        </span>
                        <a
                          href={item.href}
                          className="px-3 min-h-[44px] sm:min-h-[34px] inline-flex items-center justify-center rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white text-xs font-bold"
                        >
                          {tx(uiLang, "Đọc ngay ▸", "Read now ▸", "立即閱讀 ▸")}
                        </a>
                      </div>
                    </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-[#CFB48E] italic">
                    {tx(uiLang, "Chưa có kinh ở bậc này cho bộ lọc hiện tại.", "No scriptures at this level for the selected tradition.", "此傳承在此階段尚無推薦經典。")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* PHẦN 2: HỘP HỎI NHANH THUẬT NGỮ & SO SÁNH HÁN, PĀLI, PHẠN */}
      <section id="so-sanh" className="rounded-xl border border-[#5F3D23] bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#5F3D23]">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#F2BE5C] shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#F2BE5C]">
                {tx(
                  uiLang,
                  "Hỏi nhanh Thuật ngữ & So sánh Nam truyền (Pāli) và Bắc truyền (Hán, Phạn)",
                  "Quick Concept Comparison: Theravāda (Pāli) & Mahāyāna (Chinese, Sanskrit)",
                  "核心術語快查與南傳（巴利）及北傳（漢、梵）對照"
                )}
              </h2>
              <p className="text-xs text-[#CFB48E]">
                {tx(
                  uiLang,
                  "Bấm vào một khái niệm cốt lõi để xem ngay: Nam truyền hiểu thế nào? Bắc truyền phát triển ra sao? Kinh nào nói rõ nhất?",
                  "Click a core concept to compare Theravāda and Mahāyāna perspectives and open key primary scriptures.",
                  "點擊任一核心佛學概念，立即對照南傳與北傳闡釋並開啟原典。"
                )}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#CFB48E] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={termQuery}
              onChange={(e) => setTermQuery(e.target.value)}
              placeholder={tx(uiLang, "Lọc thuật ngữ (Việt, Hán, Pāli, Anh)...", "Filter concept (Vi, Han, Pāli, En)...", "篩選術語（越、漢、巴、英）...")}
              className="w-full pl-8 pr-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#5F3D23] text-xs"
            />
          </div>
        </div>

        {/* Các nút chọn nhanh thuật ngữ */}
        <div className="flex flex-wrap gap-1.5">
          {filteredTerms.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTermId(t.id)}
              className={`px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border text-xs font-bold cursor-pointer ${
                activeTerm.id === t.id
                  ? "bg-[#8E1B22] border-[#F5C663] text-white"
                  : "bg-[#2A170D] border-[#5F3D23] text-[#F3E6CC] hover:border-[#8E1B22]"
              }`}
            >
              {t.vi} <span className="han-text font-normal opacity-85">({t.han.split("・")[0]})</span>
            </button>
          ))}
        </div>

        {/* Thẻ so sánh chi tiết */}
        <div className="rounded-xl border border-[#8E5B2D] bg-[#2A170D] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#5F3D23]">
            <div>
              <h3 className="text-lg font-extrabold text-[#F2BE5C]">
                {activeTerm.vi} · <span className="han-text">{activeTerm.han}</span>
              </h3>
              <div className="flex flex-wrap gap-2 mt-1.5 text-xs">
                <span className="px-2 py-0.5 rounded bg-white border border-[#5F3D23]">
                  <strong>Pāli:</strong> <span className="pali-text">{activeTerm.pali}</span>
                </span>
                <span className="px-2 py-0.5 rounded bg-white border border-[#5F3D23]">
                  <strong>{tx(uiLang, "Phạn:", "Sanskrit:", "梵文：")}</strong>{" "}
                  <span className="pali-text">{activeTerm.sanskrit}</span> ({iastToDevanagari(activeTerm.sanskrit.split("·")[0].trim())})
                </span>
                <span className="px-2 py-0.5 rounded bg-white border border-[#5F3D23]">
                  <strong>English:</strong> {activeTerm.en}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-white border border-[#5F3D23] space-y-1.5">
              <div className="font-extrabold text-[#F2BE5C] uppercase text-xs tracking-wide">
                {tx(uiLang, "Nam truyền (Pāli · Nikāya) hiểu thế nào?", "Theravāda (Pāli Nikāya) Perspective", "南傳（巴利尼柯耶）闡釋")}
              </div>
              <p className="leading-relaxed text-[#F3E6CC]">{activeTerm.theravada}</p>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#5F3D23] space-y-1.5">
              <div className="font-extrabold text-[#F2BE5C] uppercase text-xs tracking-wide">
                {tx(uiLang, "Bắc truyền (Hán, Phạn Đại thừa) phát triển ra sao?", "Mahāyāna (Chinese & Sanskrit) Development", "北傳（漢譯大乘）發展")}
              </div>
              <p className="leading-relaxed text-[#F3E6CC]">{activeTerm.mahayana}</p>
            </div>
          </div>

          <div className="pt-1 space-y-2">
            <div className="font-bold text-xs text-[#F2BE5C] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />{" "}
              {tx(
                uiLang,
                "Kinh nào nói rõ nhất? (Bấm để đọc trực tiếp trên quanglam.net):",
                "Key Primary Scriptures (click to read directly on quanglam.net):",
                "主要參考原典（點擊直接閱讀）："
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {activeTerm.refs.map((ref) => (
                <a
                  key={ref.href}
                  href={ref.href}
                  className="px-3 min-h-[44px] sm:min-h-[36px] inline-flex items-center rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white text-xs font-bold"
                >
                  {ref.label} ▸
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
