/**
 * Bảng kí hiệu bản in (校勘版本簡稱) theo chuẩn CBETA / Đại Chính Tạng / Vạn Tục Tạng.
 * Kí hiệu nào chưa có trong bảng chuẩn sẽ trả về null để giao diện giữ nguyên kí hiệu gốc.
 */

export interface WitnessInfo {
  code: string;
  vi: string;
  zh: string;
  en: string;
  detailVi?: string;
}

const WITNESS_BASE_MAP: Record<string, Omit<WitnessInfo, "code">> = {
  // Các bản in chính trong Đại Chính Tạng (大正藏) và CBETA
  大: {
    vi: "Đại Chính Tân Tu Đại Tạng Kinh",
    zh: "大正新脩大藏經",
    en: "Taishō Tripiṭaka",
    detailVi: "Bản in gốc Đại Chính Tạng (Nhật Bản, 1924 đến 1934)",
  },
  CB: {
    vi: "Bản hiệu đính CBETA",
    zh: "CBETA 校訂本",
    en: "CBETA Electronic Edition",
    detailVi: "Văn bản đã được Ban biên tập CBETA hiệu đính",
  },
  CBETA: {
    vi: "Bản hiệu đính CBETA",
    zh: "CBETA 校訂本",
    en: "CBETA Electronic Edition",
  },
  宋: {
    vi: "Tống bản (Tư Khê Tạng, Đại Tạng đời Tống)",
    zh: "宋本（思溪藏）",
    en: "Song Edition (Sixi Canon)",
    detailVi: "Bản khắc Tư Khê đời Tống lưu tại chùa Tăng Thượng, Nhật Bản",
  },
  元: {
    vi: "Nguyên bản (Phổ Ninh Tạng, Đại Tạng đời Nguyên)",
    zh: "元本（普寧藏）",
    en: "Yuan Edition (Puning Canon)",
    detailVi: "Bản khắc Phổ Ninh đời Nguyên lưu tại chùa Tăng Thượng, Nhật Bản",
  },
  明: {
    vi: "Minh bản (Gia Hưng Tạng / Kính Sơn Tạng đời Minh)",
    zh: "明本（嘉興藏／徑山藏）",
    en: "Ming Edition (Jiaxing Canon)",
    detailVi: "Bản khắc đời Minh lưu tại chùa Tăng Thượng, Nhật Bản",
  },
  宮: {
    vi: "Cung bản (Cung Nội Tỉnh Đồ Thư Liêu, Nhật Bản)",
    zh: "宮本（宮內省圖書寮本，即舊宋本）",
    en: "Imperial Household Library Edition (Old Song)",
    detailVi: "Bản Tống cổ (Tư Khê Tạng) lưu tại Cung Nội Sảnh Nhật Bản",
  },
  三: {
    vi: "Tam bản (cả ba bản Tống, Nguyên, Minh)",
    zh: "三本（宋、元、明三本）",
    en: "Three Editions (Song, Yuan, Ming)",
  },
  麗: {
    vi: "Cao Ly Đại Tạng Kinh (bản khắc chùa Hải Ấn)",
    zh: "高麗大藏經",
    en: "Korean Tripiṭaka (Goryeo Canon)",
  },
  高麗: {
    vi: "Cao Ly Đại Tạng Kinh",
    zh: "高麗大藏經",
    en: "Korean Tripiṭaka (Goryeo Canon)",
  },
  高: {
    vi: "Cao Ly Đại Tạng Kinh",
    zh: "高麗大藏經",
    en: "Korean Tripiṭaka (Goryeo Canon)",
  },
  聖: {
    vi: "Thánh Ngữ Tạng (bản viết tay cổ đời Đường tại Chánh Thương Viện)",
    zh: "聖語藏（正倉院古寫經）",
    en: "Shōgozō (Ancient Manuscripts at Shōsōin)",
  },
  聖乙: {
    vi: "Thánh Ngữ Tạng bản Ất (Chánh Thương Viện)",
    zh: "聖語藏乙本",
    en: "Shōgozō Manuscript B",
  },
  甲: {
    vi: "Bản Giáp (bản đối chiếu thứ nhất theo phàm lệ của từng kinh)",
    zh: "甲本（依各經凡例所列對校本）",
    en: "Witness A (per text apparatus)",
  },
  乙: {
    vi: "Bản Ất (bản đối chiếu thứ hai theo phàm lệ của từng kinh)",
    zh: "乙本（依各經凡例所列對校本）",
    en: "Witness B (per text apparatus)",
  },
  丙: {
    vi: "Bản Bính (bản đối chiếu thứ ba theo phàm lệ của từng kinh)",
    zh: "丙本（依各經凡例所列對校本）",
    en: "Witness C (per text apparatus)",
  },
  丁: {
    vi: "Bản Đinh (bản đối chiếu thứ tư theo phàm lệ của từng kinh)",
    zh: "丁本（依各經凡例所列對校本）",
    en: "Witness D (per text apparatus)",
  },
  知: {
    vi: "Bản chùa Tri Ân Viện (Kyoto)",
    zh: "知恩院本",
    en: "Chion-in Temple Edition",
  },
  森: {
    vi: "Bản nhà sưu tập Sâm Điền (Morita)",
    zh: "森田本",
    en: "Morita Edition",
  },
  博: {
    vi: "Bản Bảo tàng (Đông Kinh Đế Quốc Bảo Tàng Quán)",
    zh: "博物館本",
    en: "Museum Manuscript",
  },
  石: {
    vi: "Bản khắc đá (Thạch kinh)",
    zh: "石經本",
    en: "Stone Inscription Edition",
  },
  房山: {
    vi: "Phòng Sơn Thạch Kinh (bản khắc đá chùa Vân Cư)",
    zh: "房山石經",
    en: "Fangshan Stone Canon",
  },
  敦煌: {
    vi: "Bản tả bản Đôn Hoàng",
    zh: "敦煌寫本",
    en: "Dunhuang Manuscript",
  },
  敦: {
    vi: "Bản tả bản Đôn Hoàng",
    zh: "敦煌寫本",
    en: "Dunhuang Manuscript",
  },
  磧: {
    vi: "Tích Sa Đại Tạng Kinh",
    zh: "磧砂大藏經",
    en: "Qisha Canon",
  },
  磧砂: {
    vi: "Tích Sa Đại Tạng Kinh",
    zh: "磧砂大藏經",
    en: "Qisha Canon",
  },
  金: {
    vi: "Triệu Thành Kim Tạng",
    zh: "趙城金藏",
    en: "Jin Canon (Zhaocheng)",
  },
  金藏: {
    vi: "Triệu Thành Kim Tạng",
    zh: "趙城金藏",
    en: "Jin Canon (Zhaocheng)",
  },
  嘉興: {
    vi: "Gia Hưng Đại Tạng Kinh",
    zh: "嘉興大藏經",
    en: "Jiaxing Canon",
  },
  嘉: {
    vi: "Gia Hưng Đại Tạng Kinh",
    zh: "嘉興大藏經",
    en: "Jiaxing Canon",
  },
  徑山: {
    vi: "Kính Sơn Tạng (Gia Hưng Tạng)",
    zh: "徑山藏",
    en: "Jingshan Canon",
  },
  徑: {
    vi: "Kính Sơn Tạng (Gia Hưng Tạng)",
    zh: "徑山藏",
    en: "Jingshan Canon",
  },
  永樂北藏: {
    vi: "Vĩnh Lạc Bắc Tạng",
    zh: "永樂北藏",
    en: "Yongle Northern Canon",
  },
  永北: {
    vi: "Vĩnh Lạc Bắc Tạng",
    zh: "永樂北藏",
    en: "Yongle Northern Canon",
  },
  永樂南藏: {
    vi: "Vĩnh Lạc Nam Tạng",
    zh: "永樂南藏",
    en: "Yongle Southern Canon",
  },
  永南: {
    vi: "Vĩnh Lạc Nam Tạng",
    zh: "永樂南藏",
    en: "Yongle Southern Canon",
  },
  洪武南藏: {
    vi: "Hồng Vũ Nam Tạng",
    zh: "洪武南藏",
    en: "Hongwu Southern Canon",
  },
  龍: {
    vi: "Càn Long Đại Tạng Kinh (Long Tạng)",
    zh: "乾隆大藏經（龍藏）",
    en: "Qianlong Canon (Dragon Canon)",
  },
  龍藏: {
    vi: "Càn Long Đại Tạng Kinh (Long Tạng)",
    zh: "乾隆大藏經（龍藏）",
    en: "Qianlong Canon (Dragon Canon)",
  },
  乾隆: {
    vi: "Càn Long Đại Tạng Kinh",
    zh: "乾隆大藏經",
    en: "Qianlong Canon",
  },
  卍續: {
    vi: "Vạn Tân Toản Tục Tạng Kinh",
    zh: "卍新纂續藏經",
    en: "Manji Shinsan Zokuzōkyō",
  },
  卍: {
    vi: "Vạn Chính Tạng Kinh / Vạn Tục Tạng",
    zh: "卍藏經",
    en: "Manji Canon",
  },
  續: {
    vi: "Vạn Tục Tạng Kinh",
    zh: "卍續藏經",
    en: "Zokuzōkyō",
  },
  資: {
    vi: "Tư Phúc Tạng (Tống bản)",
    zh: "資福藏",
    en: "Zifu Canon",
  },
  普: {
    vi: "Phổ Ninh Tạng (Nguyên bản)",
    zh: "普寧藏",
    en: "Puning Canon",
  },
  思: {
    vi: "Tư Khê Tạng (Tống bản)",
    zh: "思溪藏",
    en: "Sixi Canon",
  },
  開寶: {
    vi: "Khai Bảo Tạng (bản khắc đầu đời Bắc Tống)",
    zh: "開寶藏",
    en: "Kaibao Canon",
  },
  崇寧: {
    vi: "Sùng Ninh Tạng",
    zh: "崇寧藏",
    en: "Chongning Canon",
  },
  毘盧: {
    vi: "Tỳ-lô Tạng",
    zh: "毘盧藏",
    en: "Pilu Canon",
  },
  流布本: {
    vi: "Bản lưu hành phổ biến",
    zh: "流布本",
    en: "Popular Circulating Edition",
  },
  原: {
    vi: "Nguyên bản (bản gốc dùng làm bản nền)",
    zh: "原本",
    en: "Original Edition",
  },
  底: {
    vi: "Bản nền (để đối chiếu)",
    zh: "底本",
    en: "Base Edition",
  },
  國圖: {
    vi: "Thiện bản Thư viện Quốc gia Đài Loan",
    zh: "國家圖書館善本",
    en: "National Central Library Rare Book",
  },
  北圖: {
    vi: "Bản Thư viện Quốc gia Trung Quốc (Bắc Kinh)",
    zh: "北京圖書館藏本",
    en: "National Library of China Manuscript",
  },
  南傳: {
    vi: "Hán dịch Nam Truyền Đại Tạng Kinh",
    zh: "漢譯南傳大藏經",
    en: "Chinese Translation of Pāli Canon",
  },
  元亨: {
    vi: "Bản chùa Nguyên Hanh (Hán dịch Nam Truyền)",
    zh: "元亨寺版",
    en: "Yuanheng Temple Edition",
  },
  德: {
    vi: "Bản Đức (Tăng Thượng Tự / Đức Xuyên)",
    zh: "德本",
    en: "Tokugawa Edition",
  },
  和: {
    vi: "Bản in cổ Nhật Bản (Hòa bản)",
    zh: "和本",
    en: "Japanese Edition",
  },
  東: {
    vi: "Bản Đông Tự (Tōji, Kyoto)",
    zh: "東寺本",
    en: "Tōji Temple Manuscript",
  },
  內: {
    vi: "Bản Nội Các Văn Khố (Nhật Bản)",
    zh: "內閣文庫本",
    en: "Cabinet Library Edition",
  },
  正: {
    vi: "Bản Chánh Thương Viện",
    zh: "正倉院本",
    en: "Shōsōin Manuscript",
  },
  校異: {
    vi: "Ghi chú đối chiếu bản khác",
    zh: "校異",
    en: "Collation Note",
  },
};

export function resolveCbetaWitness(rawCode: string): WitnessInfo | null {
  const code = rawCode.trim();
  if (!code) return null;

  const direct = WITNESS_BASE_MAP[code];
  if (direct) return { code, ...direct };

  // Xử lý hậu tố "-CB" của CBETA (VD: 房山-CB, 麗-CB, 磧-CB, 宋-CB...)
  if (code.endsWith("-CB")) {
    const base = code.slice(0, -3).trim();
    const hit = WITNESS_BASE_MAP[base];
    if (hit) {
      return {
        code,
        vi: `${hit.vi} (CBETA đối chiếu bổ sung)`,
        zh: `${hit.zh}（CBETA 補校）`,
        en: `${hit.en} (verified by CBETA)`,
        detailVi: hit.detailVi,
      };
    }
  }

  // Xử lý hậu tố "？" (bản nghi vấn)
  if (code.endsWith("？") || code.endsWith("?")) {
    const base = code.slice(0, -1).trim();
    const hit = WITNESS_BASE_MAP[base];
    if (hit) {
      return {
        code,
        vi: `${hit.vi} (nghi vấn)`,
        zh: `${hit.zh}（存疑）`,
        en: `${hit.en} (uncertain)`,
      };
    }
  }

  return null;
}
