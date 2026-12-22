import type { TueMinhDatabase } from "@/types/tueminh";
import { tradToSimp } from "@/lib/indic";

/**
 * Chuẩn hóa dữ liệu kinh văn, mã dòng và trích dẫn theo đúng nguyên bản CBETA
 * cho cả dữ liệu mẫu cục bộ lẫn dữ liệu đang lưu trên kho R2 (không xóa dữ liệu R2).
 */
export function normalizeDatabase(db: TueMinhDatabase): TueMinhDatabase {
  // A1: T0001 nguyên bản CBETA (T01n0001 quyển 1: 0001b08, 0001b12–0001b20)
  if (db.sutras?.T0001) {
    const t1 = db.sutras.T0001;
    t1.titleVn = "Kinh Trường A-hàm (Quyển 1, Kinh Đại Bản)";
    t1.titleHan = "佛說長阿含經卷第一";
    t1.dynasty = "Hậu Tần, Diêu Tần";
    t1.baseEdition = "CBETA 2026.R3, T01, no. 1, p. 1b08–1b20";
    for (const p of t1.paragraphs || []) {
      if (p.id === "p-001-1" || p.anchor === "0001a04") {
        p.anchor = "0001b08";
        p.han = "佛說長阿含經卷第一";
        p.hanByline = "後秦弘始年佛陀耶舍共竺佛念譯";
        p.hv = "Phật Thuyết Trường A-hàm Kinh quyển đệ nhất, Hậu Tần Hoằng Thủy niên Phật-đà-da-xá cộng Trúc Phật Niệm dịch";
      } else if (p.id === "p-001-2" || p.anchor === "0001b03" || p.han.includes("迦梨羅講堂")) {
        p.anchor = "0001b12";
        p.han =
          "如是我聞：一時，佛在舍衛國祇樹花林窟，與大比丘眾千二百五十人俱。時，諸比丘於乞食後集花林堂，各共議言：「諸賢比丘！唯無上尊為最奇特，神通遠達，威力弘大，乃知過去無數諸佛，入於涅槃，斷諸結使，消滅戱論。」";
        p.hv =
          "Như thị ngã văn: Nhất thời, Phật tại Xá-vệ quốc Kỳ-thụ Hoa Lâm quật, dữ đại Tỳ-kheo chúng thiên nhị bách ngũ thập nhân câu. Thời, chư Tỳ-kheo ư khất thực hậu tập Hoa Lâm đường, các cộng nghị ngôn: “Chư hiền Tỳ-kheo! Duy vô thượng tôn vi tối kỳ đặc, thần thông viễn đạt, oai lực hoằng đại, nãi tri quá khứ vô số chư Phật, nhập ư Niết-bàn, đoạn chư kết sử, tiêu diệt hí luận.”";
      } else if (p.id === "p-001-3" || p.anchor === "0001b09" || p.han.includes("又能憶知彼佛劫數")) {
        p.anchor = "0001b17";
        p.han =
          "「又知彼佛劫數多少，名號、姓字，所生種族，其所飲食，壽命脩短，所更苦樂。又知彼佛有如是戒，有如是法，有如是慧，有如是解，有如是住。」";
        p.hv =
          "“Hựu tri bỉ Phật kiếp số đa thiểu, danh hiệu, tánh tự, sở sinh chủng tộc, kỳ sở ẩm thực, thọ mạng tu đoản, sở canh khổ lạc. Hựu tri bỉ Phật hữu như thị giới, hữu như thị pháp, hữu như thị tuệ, hữu như thị giải, hữu như thị trụ.”";
      }
    }
  }

  // A1 & B2: T0235 kiểm đối nguyên bản CBETA (T08n0235: đề kinh 0748c17, dịch giả 0748c19)
  if (db.sutras?.T0235) {
    const t235 = db.sutras.T0235;
    t235.dynasty = "Hậu Tần, Diêu Tần";
    t235.baseEdition = "CBETA 2026.R3, T08, no. 235, p. 748c17–752c18";
    for (const p of t235.paragraphs || []) {
      if (p.id === "p-235-1") {
        p.anchor = "0748c17";
        p.han = "金剛般若波羅蜜經";
        p.hanByline = "姚秦天竺三藏鳩摩羅什譯";
      } else if (p.id === "p-235-6") {
        p.anchor = "0749c20";
        p.han = "「是故須菩提，諸菩薩摩訶薩應如是生清淨心，不應住色生心，不應住聲、香、味、觸、法生心，應無所住而生其心。」";
      } else if (p.id === "p-235-7") {
        p.anchor = "0752b28";
        p.hanLines = ["「一切有為法，", "如夢、幻、泡、影，", "如露亦如電，", "應作如是觀。」"];
        p.han = "「一切有為法，如夢、幻、泡、影，如露亦如電，應作如是觀。」";
      }
    }
  }

  // A1, C3 & M2: T0251 kiểm đối nguyên bản CBETA (không đụng phần Việt dịch Tâm Kinh chờ Thầy quyết)
  if (db.sutras?.T0251) {
    const t251 = db.sutras.T0251;
    t251.baseEdition = "CBETA 2026.R3, T08, no. 251, p. 848c03–848c23";
    for (const p of t251.paragraphs || []) {
      if (p.id === "p-251-1") {
        p.anchor = "0848c03";
        p.han = "般若波羅蜜多心經";
        p.hanByline = "唐三藏法師玄奘譯";
      } else if (p.id === "p-251-2") {
        p.anchor = "0848c06";
        p.han = "觀自在菩薩行深般若波羅蜜多時，照見五蘊皆空，度一切苦厄。";
      } else if (p.id === "p-251-3" || p.id === "p-251-4" || p.anchor === "0848c15") {
        p.anchor = "0848c13";
        p.han = "無苦、集、滅、道；無智，亦無得。…心無罣礙，…究竟涅槃。";
        delete p.gaijiDemo;
        if (Array.isArray(p.collations)) {
          p.collations = p.collations.map((c) =>
            c.target === "[网*圭]"
              ? { ...c, target: "罣", detail: "Chữ hiếm Gaiji: 罣 (CBETA chuẩn hóa)." }
              : c
          );
        }
      }
    }
  }

  // A1 & B2: T0366 câu mở đầu là 0346b28 (không phải 0346b10)
  if (db.sutras?.T0366) {
    const t366 = db.sutras.T0366;
    t366.dynasty = "Hậu Tần, Diêu Tần";
    t366.baseEdition = "CBETA 2026.R3, T12, no. 366, p. 346b28";
    for (const p of t366.paragraphs || []) {
      if (p.anchor === "0346b10" || p.id === "p-T0366-1") {
        p.anchor = "0346b28";
        if (p.han.includes("如是我聞") && p.han.includes("給孤獨園")) {
          p.han = "如是我聞：一時，佛在舍衛國祇樹給孤獨園，";
        }
      }
    }
  }

  // C7 & T3: Đồng nhất tên triều đại Hậu Tần, Diêu Tần trên mọi bộ kinh (không ngoặc lồng ngoặc)
  for (const s of Object.values(db.sutras || {})) {
    if (
      s.dynasty === "Hậu Tần" ||
      s.dynasty === "Diêu Tần" ||
      s.dynasty === "Diêu Tần (Hậu Tần)" ||
      s.dynasty === "Hậu Tần (Diêu Tần)"
    ) {
      s.dynasty = "Hậu Tần, Diêu Tần";
    }
  }

  // A1, C9 & Chính tả sách (BK-001, BK-002, BK-004, BK-005)
  const cleanUiDashes = (s?: string) =>
    s
      ? s
          .replace(/Đối chiếu Pāli\s*[–—]\s*Hán/g, "Đối chiếu Pāli và Hán")
          .replace(/Pāli\s*[–—]\s*Hán/g, "Pāli và Hán")
          .replace(/Hán\s*[–—]\s*Pāli\s*[–—]\s*Phạn/g, "Hán, Pāli, Phạn")
          .replace(/Phạn\s*[–—]\s*Hán\s*[–—]\s*Việt/g, "Phạn, Hán, Việt")
          .replace(/Việt\s*[–—]\s*Hán/g, "Việt và Hán")
          .replace(/Giới\s*[–—]\s*Định\s*[–—]\s*Tuệ/g, "Giới, Định, Tuệ")
          .replace(/Thân\s*[–—]\s*Thọ\s*[–—]\s*Tâm\s*[–—]\s*Pháp/g, "Thân, Thọ, Tâm, Pháp")
          .replace(/Tín\s*[–—]\s*Nguyện\s*[–—]\s*Hạnh/g, "Tín, Nguyện, Hạnh")
          .replace(/Nam truyền\s*[–—]\s*Bắc truyền/g, "Nam truyền và Bắc truyền")
      : s;

  for (const bk of db.books || []) {
    if (bk.topic) bk.topic = cleanUiDashes(bk.topic) || bk.topic;
    if (bk.language) bk.language = cleanUiDashes(bk.language) || bk.language;
    if (bk.translator) bk.translator = cleanUiDashes(bk.translator) || bk.translator;
    if (bk.edition) bk.edition = cleanUiDashes(bk.edition) || bk.edition;
    if (bk.id === "BK-002") {
      for (const pg of bk.pages || []) {
        if (pg.page === 29) {
          pg.text =
            "Kinh Đại Bản trong Trường A-hàm (T01, no. 1, p. 1b12–1b13) tương ứng chặt chẽ với Mahāpadāna Sutta (DN 14) của Nam truyền. Bản Trường A-hàm ghi Đức Phật trú tại Kỳ-thụ Hoa Lâm quật (祇樹花林窟) và chư Tỳ-kheo họp tại Hoa Lâm đường (花林堂) ở nước Xá-vệ, tương ứng với giảng đường Karerimaṇḍalamāla trong tinh xá Kỳ-viên nước Sāvatthī của DN 14.";
          pg.zh =
            "第一章：《長阿含》第一經《大本經》與巴利《長部》第十四經對勘。《長阿含》記佛住舍衛國祇樹花林窟、諸比丘集花林堂（T01, no. 1, p. 1b12–1b13），對應巴利《長部》的迦梨羅講堂。";
        }
      }
    }
    if (bk.id === "BK-001") {
      for (const pg of bk.pages || []) {
        if (pg.page === 64 && pg.text.includes("p. 848c09")) {
          pg.text = pg.text.replace("p. 848c09", "p. 848c07–848c08");
        }
      }
    }
    if (bk.id === "BK-004") {
      if (bk.title.includes("—")) {
        bk.title = "Từ Điển Tịnh Độ Tông: Lời giới thiệu và Phàm lệ (bản chạy thử)";
      }
      for (const pg of bk.pages || []) {
        if (pg.page === 12) pg.text = pg.text.replace(/sang Tiếng Việt/g, "sang tiếng Việt");
        if (pg.page === 26) {
          pg.text = pg.text
            .replace(/Sakya Muni/g, "Śākyamuni")
            .replace(/Amita Buddha/g, "Amitābha");
        }
        if (pg.page === 30) pg.text = pg.text.replace(/Chính đạo正道/g, "Chính đạo 正道");
        if (pg.page === 32) pg.text = pg.text.replace(/từ mục/g, "mục từ");
      }
    }
    if (bk.id === "BK-005") {
      if (bk.title.includes("—")) {
        bk.title = "Di Đà Lược Giải Viên Trung Sao (trích đoạn, bản chạy thử)";
      }
      for (const pg of bk.pages || []) {
        if (pg.page === 1) {
          pg.text = pg.text.replace("‘Con đã từng được nghe thế này... Không riêng", "‘Con đã từng được nghe thế này...’ Không riêng");
        }
        if (pg.page === 29) {
          pg.text = pg.text.replace(/đông hạ/g, "Đông Hạ");
        }
      }
    }
  }

  // A1, B2, C9, T2 & Chính tả Đại Từ Điển
  for (const d of db.dictionary || []) {
    if (d.han) {
      d.hanSimp = tradToSimp(d.han);
    }
    if (d.etymology && d.etymology.includes("Biên soạn bởi Thích Quảng Lâm — đồng bộ trực tiếp vào Trình đọc & Đại Từ Điển.")) {
      d.etymology = "Biên soạn: Thích Quảng Lâm.";
    }
    if (d.etymology) {
      d.etymology = cleanUiDashes(d.etymology) || d.etymology;
    }
    if (d.vn) {
      if (d.vn.includes("đoạn trừ vô minh và phiền não — khác với tri thức phân biệt thế gian")) {
        d.vn = d.vn.replace(
          "đoạn trừ vô minh và phiền não — khác với tri thức phân biệt thế gian",
          "đoạn trừ vô minh và phiền não, khác với tri thức phân biệt thế gian"
        );
      }
      if (d.vn.includes("Chỉ pháp hội diễn giảng, Pháp hội này")) {
        d.vn = d.vn.replace("Chỉ pháp hội diễn giảng, Pháp hội này", "Chỉ pháp hội diễn giảng. Pháp hội này");
      }
      if (d.vn.includes("phương tiện cứu kính")) {
        d.vn = d.vn.replace(/phương tiện cứu kính/g, "phương tiện cứu cánh");
      }
      if (d.vn.includes("Hrīh")) {
        d.vn = d.vn.replace(/Hrīh/g, "hrīḥ");
      }
      if (d.vn.includes("黄智海")) {
        d.vn = d.vn.replace(/黄智海/g, "黃智海");
      }
    }
    for (const ref of d.refs || []) {
      if (ref.sutraId === "T0001") {
        if (ref.label.includes("1b03")) {
          ref.label = ref.label.replace("1b03", d.id === "d-nibbana" ? "1b16" : "1b12");
        }
        if (ref.label.includes("1b09")) {
          ref.label = ref.label.replace("1b09", "1b17");
        }
      }
      if (ref.sutraId === "T0235" && ref.paraId === "p-235-1" && ref.label.includes("748c20")) {
        ref.label = ref.label.replace("748c20", "748c17");
      }
      if (ref.sutraId === "T0251" && ref.paraId === "p-251-2" && ref.label.includes("848c07")) {
        ref.label = ref.label.replace("848c07", "848c06");
      }
    }
  }

  return db;
}
