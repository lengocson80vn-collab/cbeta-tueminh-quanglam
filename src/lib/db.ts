import fs from "fs";
import path from "path";
import type { TueMinhDatabase } from "@/types/tueminh";

const DATA_DIR =
  process.env.VERCEL === "1"
    ? path.join("/tmp", "tueminh-data")
    : path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "tueminh-db.json");

export function createSeedDatabase(): TueMinhDatabase {
  return {
    sutras: {
      T0001: {
        id: "T0001",
        canon: "T",
        vol: "T01",
        volNum: 1,
        num: 1,
        juans: 22,
        currentJuan: 1,
        categoryId: "01",
        categoryName: "01. Bộ A-hàm",
        titleVn: "Kinh Trường A-hàm (Quyển 1 — Kinh Đại Bản)",
        titleHan: "佛說長阿含經卷第一",
        titleEn: "Dīrgha Āgama (Vol. 1 — Mahāpadāna Sutta)",
        paliParallel: "DN 14 (Mahāpadāna Sutta · Trường Bộ Kinh)",
        translator: "Phật-đà-da-xá & Trúc Phật Niệm",
        dynastyId: "hautan",
        dynasty: "Hậu Tần",
        year: 413,
        baseEdition: "CBETA 2026.R3, T01, no. 1, p. 1b08–1b20",
        toc: [
          { id: "p-001-1", label: "Đề kinh & Dịch giả", level: 0 },
          { id: "p-001-2", label: "Kinh thứ 1: Kinh Đại Bản (DN 14)", level: 1 },
          { id: "p-001-3", label: "Tán thán Trí tuệ Chư Phật quá khứ", level: 1 },
        ],
        translations: [],
        paragraphs: [
          {
            id: "p-001-1",
            type: "title",
            anchor: "0001b08",
            pali: "Dīgha Nikāya 14 · Mahāpadāna Sutta (Pāli Parallel)",
            sanskrit: "Dīrghāgamaḥ prathamaḥ parivartaḥ, Mahāvadāna-sūtram.",
            han: "佛說長阿含經卷第一",
            hanByline: "後秦弘始年佛陀耶舍共竺佛念譯",
            hv: "Phật Thuyết Trường A-hàm Kinh quyển đệ nhất, Hậu Tần Hoằng Thủy niên Phật-đà-da-xá cộng Trúc Phật Niệm dịch",
            en: "Dirgha Agama, Fascicle One, translated by Buddhayasas and Zhu Fonian, parallel to Pali Digha Nikaya Discourse 14.",
            collations: [
              { marker: "[1]", target: "弘始年", detail: "【宋】【元】【明】作「三藏」。" },
            ],
          },
          {
            id: "p-001-2",
            type: "prose",
            anchor: "0001b12",
            pali: "Evaṃ me sutaṃ. Ekaṃ samayaṃ bhagavā sāvatthiyaṃ viharati jetavane anāthapiṇḍikassa ārāme karerimaṇḍalamāle.",
            sanskrit: "Evaṃ mayā śrutam. Ekasmin samaye bhagavān śrāvastyāṃ viharati sma jetavane anāthapiṇḍadasyārāme.",
            han: "如是我聞：一時，佛在舍衛國祇樹花林窟，與大比丘眾千二百五十人俱。時，諸比丘於乞食後集花林堂，各共議言：「諸賢比丘！唯無上尊為最奇特，神通遠達，威力弘大，乃知過去無數諸佛，入於涅槃，斷諸結使，消滅戱論。」",
            hv: "Như thị ngã văn: Nhất thời, Phật tại Xá-vệ quốc Kỳ-thụ Hoa Lâm quật, dữ đại Tỳ-kheo chúng thiên nhị bách ngũ thập nhân câu. Thời, chư Tỳ-kheo ư khất thực hậu tập Hoa Lâm đường, các cộng nghị ngôn: “Chư hiền Tỳ-kheo! Duy vô thượng tôn vi tối kỳ đặc, thần thông viễn đạt, oai lực hoằng đại, nãi tri quá khứ vô số chư Phật, nhập ư Niết-bàn, đoạn chư kết sử, tiêu diệt hí luận.”",
            en: "Thus have I heard. At one time the Buddha was staying at Anathapindika's Park in Jeta's Grove near Savatthi, together with a great assembly of twelve hundred and fifty monks gathered in the Kareri Pavilion, praising the Tathagata's great spiritual power and wisdom in knowing past Buddhas who attained Nirvana.",
            aiPunctNote: true,
            collations: [],
          },
          {
            id: "p-001-3",
            type: "prose",
            anchor: "0001b17",
            pali: "Yatra hi nāma tathāgato atīte buddhe parinibbute chinnapapañce jātito pi anussarissati, nāmato pi anussarissati.",
            sanskrit: "Tathāgato atītānāṃ buddhānāṃ kalpaṃ nāma gotraṃ bodhivṛkṣaṃ ca samyak prajānāti.",
            han: "「又知彼佛劫數多少，名號、姓字，所生種族，其所飲食，壽命脩短，所更苦樂。又知彼佛有如是戒，有如是法，有如是慧，有如是解，有如是住。」",
            hv: "“Hựu tri bỉ Phật kiếp số đa thiểu, danh hiệu, tánh tự, sở sinh chủng tộc, kỳ sở ẩm thực, thọ mạng tu đoản, sở canh khổ lạc. Hựu tri bỉ Phật hữu như thị giới, hữu như thị pháp, hữu như thị tuệ, hữu như thị giải, hữu như thị trụ.”",
            en: "The Tathagata clearly remembers their aeons, names, lineages, trees of awakening, assemblies of disciples, attendants, parents, and royal cities.",
            collations: [],
          },
        ],
      },
      T0235: {
        id: "T0235",
        canon: "T",
        vol: "T08",
        volNum: 8,
        num: 235,
        juans: 1,
        currentJuan: 1,
        categoryId: "03",
        categoryName: "03. Bộ Bát-nhã",
        titleVn: "Kinh Kim Cang Bát-nhã Ba-la-mật",
        titleHan: "金剛般若波羅蜜經",
        titleEn: "Diamond Sutra (Vajracchedikā Prajñāpāramitā)",
        paliParallel: "Sanskrit Vajracchedikā · MN 22 (Dụ Chiếc Bè)",
        translator: "Cưu-ma-la-thập",
        dynastyId: "hautan",
        dynasty: "Hậu Tần (Diêu Tần)",
        year: 402,
        baseEdition: "CBETA 2026.R3, T08, no. 235, p. 748c17–752c18",
        toc: [
          { id: "p-235-1", label: "Đề kinh", level: 0 },
          { id: "p-235-6", label: "Phẩm 10 · Ưng Vô Sở Trụ", level: 1 },
          { id: "p-235-7", label: "Phẩm 32 · Kệ Lục Như", level: 1 },
        ],
        translations: [
          {
            id: "v1",
            label: "Bản dịch Thầy Thích Quảng Lâm (Tuệ Minh 2026.1)",
            translator: "Thích Quảng Lâm",
            release: "Tuệ Minh 2026.1",
            status: "published",
            paragraphs: {
              "p-235-1": {
                text: "Kinh Kim Cang Bát-nhã Ba-la-mật — Tam Tạng Pháp sư Cưu-ma-la-thập dịch.",
                note: "Bản cốt lõi của Thiền tông Đông Á.",
              },
              "p-235-6": {
                text: "“Cho nên, này Tu-bồ-đề! Các vị Đại Bồ-tát nên sanh tâm thanh tịnh như thế này: chẳng nên trụ vào sắc mà sanh tâm, chẳng nên trụ vào thanh, hương, vị, xúc, pháp mà sanh tâm; hãy không trụ vào bất cứ đâu mà sanh tâm ấy!”",
                note: "Câu kinh khai ngộ Lục Tổ Huệ Năng.",
              },
              "p-235-7": {
                text: "Tất cả pháp hữu vi,\nNhư mộng, huyễn, bọt, bóng,\nNhư sương, cũng như chớp,\nHãy quán chiếu như vậy.",
                note: "Bài kệ Lục Như cuối Kinh Kim Cang.",
              },
            },
          },
        ],
        paragraphs: [
          {
            id: "p-235-1",
            type: "title",
            anchor: "0748c17",
            pali: "Kullūpamaṃ vo bhikkhave dhammaṃ desessāmi nittharaṇatthāya no gahaṇatthāya.",
            sanskrit: "Vajracchedikā Prajñāpāramitā Sūtram.",
            han: "金剛般若波羅蜜經",
            hanByline: "姚秦天竺三藏鳩摩羅什譯",
            hv: "Kim Cang Bát-nhã Ba-la-mật Kinh, Diêu Tần Thiên Trúc Tam Tạng Cưu-ma-la-thập dịch",
            en: "The Diamond Perfection of Wisdom Sutra, translated by Master Kumarajiva.",
            collations: [
              { marker: "[25]", target: "姚秦", detail: "後秦龜茲國【麗】【宋】【元】【明】." },
            ],
          },
          {
            id: "p-235-6",
            type: "prose",
            anchor: "0749c20",
            pali: "Appatiṭṭhitaṃ cittaṃ uppādetabbaṃ, na rūpe patiṭṭhitaṃ cittaṃ uppādetabbaṃ.",
            sanskrit: "Tasmāt tarhi Subhūte bodhisattvena mahāsattvenaivaṃ apratiṣṭhitaṃ cittam utpādayitavyam, na rūpapratiṣṭhitaṃ cittam utpādayitavyam.",
            han: "「是故須菩提，諸菩薩摩訶薩應如是生清淨心，不應住色生心，不應住聲、香、味、觸、法生心，應無所住而生其心。」",
            hv: "“Thị cố Tu-bồ-đề, chư Bồ-tát Ma-ha-tát ưng như thị sanh thanh tịnh tâm, bất ưng trụ sắc sanh tâm, bất ưng trụ thanh, hương, vị, xúc, pháp sanh tâm, ưng vô sở trụ nhi sanh kỳ tâm.”",
            en: "Therefore, Subhuti, all great Bodhisattvas should give rise to a pure mind in this way: they should not give rise to a mind abiding in form, nor abiding in sound, smell, taste, touch, or mental objects. They should give rise to a mind that abides nowhere.",
            collations: [],
          },
          {
            id: "p-235-7",
            type: "gatha",
            anchor: "0752b28",
            pali: "Sabbe saṅkhārā aniccā ti yadā paññāya passati, atha nibbindati dukkhe.",
            sanskrit: "Tārakā timiraṃ dīpo māyāvaśyāya budbudam, supinaṃ vidyud abhraṃ ca evaṃ draṣṭavya saṃskṛtam.",
            hanLines: ["「一切有為法，", "如夢、幻、泡、影，", "如露亦如電，", "應作如是觀。」"],
            han: "「一切有為法，如夢、幻、泡、影，如露亦如電，應作如是觀。」",
            hv: "“Nhất thiết hữu vi pháp, như mộng, huyễn, bào, ảnh, như lộ diệc như điện, ưng tác như thị quán.”",
            en: "All conditioned phenomena are like a dream, an illusion, a bubble, a shadow, like dew and a flash of lightning; thus should you contemplate them.",
            collations: [],
          },
        ],
      },
      T0251: {
        id: "T0251",
        canon: "T",
        vol: "T08",
        volNum: 8,
        num: 251,
        juans: 1,
        currentJuan: 1,
        categoryId: "03",
        categoryName: "03. Bộ Bát-nhã",
        titleVn: "Bát-nhã Ba-la-mật-đa Tâm Kinh",
        titleHan: "般若波羅蜜多心經",
        titleEn: "Heart Sutra (Prajñāpāramitāhṛdaya)",
        paliParallel: "Sanskrit Prajñāpāramitāhṛdaya · SN 22 (Ngũ Uẩn)",
        translator: "Huyền Trang",
        dynastyId: "duong",
        dynasty: "Đường",
        year: 649,
        baseEdition: "CBETA 2026.R3, T08, no. 251, p. 848c03–848c23",
        toc: [
          { id: "p-251-1", label: "Đề kinh", level: 0 },
          { id: "p-251-2", label: "Ngũ uẩn giai không", level: 1 },
          { id: "p-251-4", label: "Vô khổ tập diệt đạo (Tứ Thánh Đế)", level: 1 },
        ],
        translations: [
          {
            id: "v1",
            label: "Bản dịch Thầy Thích Quảng Lâm (Tuệ Minh 2026.1)",
            translator: "Thích Quảng Lâm",
            release: "Tuệ Minh 2026.1",
            status: "published",
            paragraphs: {
              "p-251-1": {
                text: "Bát-nhã Ba-la-mật-đa Tâm Kinh — Tam Tạng Pháp sư Huyền Trang dịch.",
                note: "260 chữ Hán tinh hoa Bát-nhã.",
              },
              "p-251-2": {
                text: "Khi Bồ-tát Quán Tự Tại thực hành sâu xa trí tuệ Bát-nhã Ba-la-mật-đa, Ngài soi thấy năm uẩn đều không, vượt thoát mọi khổ ách.",
                note: "Ngũ uẩn: Sắc, Thọ, Tưởng, Hành, Thức.",
              },
              "p-251-4": {
                text: "Không có khổ, tập, diệt, đạo (Tứ Thánh Đế); không có trí tuệ cũng không có sự chứng đắc; tâm không ngăn ngại, đạt cứu cánh Niết-bàn.",
                note: "Phá chấp Tứ Thánh Đế trên bình diện thắng nghĩa đế.",
              },
            },
          },
        ],
        paragraphs: [
          {
            id: "p-251-1",
            type: "title",
            anchor: "0848c03",
            pali: "Paññāpāramitā hadaya suttaṃ.",
            sanskrit: "Prajñāpāramitāhṛdaya-sūtram.",
            han: "般若波羅蜜多心經",
            hanByline: "唐三藏法師玄奘譯",
            hv: "Bát-nhã Ba-la-mật-đa Tâm Kinh, Đường Tam Tạng Pháp sư Huyền Trang dịch",
            en: "The Heart of the Perfection of Wisdom Sutra, translated by Master Xuanzang.",
            collations: [],
          },
          {
            id: "p-251-2",
            type: "prose",
            anchor: "0848c06",
            pali: "Pañca khandhā suññā anattā ti yadā paññāya passati, sabba-dukkhaṃ atikkamati.",
            sanskrit: "Āryāvalokiteśvaro bodhisattvo gambhīrāṃ prajñāpāramitācaryāṃ caramāṇo vyavalokayati sma, pañca skandhās tāṃś ca svabhāvaśūnyān paśyati sma.",
            han: "觀自在菩薩行深般若波羅蜜多時，照見五蘊皆空，度一切苦厄。",
            hv: "Quán Tự Tại Bồ-tát hành thâm Bát-nhã Ba-la-mật-đa thời, chiếu kiến ngũ uẩn giai không, độ nhất thiết khổ ách.",
            en: "When Bodhisattva Avalokiteshvara was practicing the profound Perfection of Wisdom, he illuminated the five aggregates and saw that they are all empty, thus crossing beyond all suffering and distress.",
            collations: [],
          },
          {
            id: "p-251-4",
            type: "prose",
            anchor: "0848c15",
            pali: "Cattāri ariyasaccāni: dukkhaṃ, samudayo, nirodho, maggo. Nibbānaṃ paramaṃ sukhaṃ.",
            sanskrit: "Na duḥkhasamudayanirodhamārgāḥ, na jñānaṃ na prāptir nāprāptiḥ. Cittāvaraṇa-nāstitvād niṣṭha-nirvāṇa-prāptaḥ.",
            han: "無苦、集、滅、道；無智亦無得。心無[网*圭]礙，究竟涅槃。",
            gaijiDemo: "[网*圭]",
            hv: "Vô khổ, tập, diệt, đạo (Tứ Thánh đế); vô trí diệc vô đắc. Tâm vô quái ngại, cứu cánh Niết-bàn.",
            en: "There is no suffering, no origin, no cessation, and no path; no wisdom and also no attainment. With no hindrance in the mind, one reaches ultimate Nirvana.",
            collations: [
              { marker: "[A1]", revised: true, target: "[网*圭]", detail: "Chữ hiếm Gaiji [网*圭] = 罣 (CBETA Supplement)." },
            ],
          },
        ],
      },
    },

    dictionary: [
      {
        id: "d-panna",
        hv: "Bát-nhã",
        han: "般若",
        hanSimp: "般若",
        pali: "Paññā",
        sanskrit: "Prajñā",
        en: "Wisdom · Transcendental Insight",
        topic: "Bát-nhã & Trung Quán",
        vn: "Trí tuệ siêu việt thấu suốt thực tướng các pháp (duyên khởi, vô thường, vô ngã, tánh không), đoạn trừ vô minh và phiền não — khác với tri thức phân biệt thế gian.",
        etymology: "Từ gốc Phạn pra- (siêu việt, đi trước) + √jñā (biết). Trong Nam truyền (Pāli: Paññā) là đỉnh cao của Tam học Giới–Định–Tuệ; trong Bắc truyền Đại thừa được tôn xưng là “chư Phật chi mẫu”.",
        refs: [
          { sutraId: "T0251", paraId: "p-251-2", label: "Tâm Kinh (T08, no. 251, p. 848c06)" },
          { sutraId: "T0235", paraId: "p-235-1", label: "Kinh Kim Cang (T08, no. 235, p. 748c17)" },
        ],
      },
      {
        id: "d-sunnata",
        hv: "Không (Tánh Không)",
        han: "空・空性",
        hanSimp: "空・空性",
        pali: "Suññatā",
        sanskrit: "Śūnyatā",
        en: "Emptiness · Voidness · Non-substantiality",
        topic: "Bát-nhã & Trung Quán",
        vn: "Bản chất không có tự tánh cố định, độc lập của mọi sự vật hiện tượng vì tất cả đều do nhân duyên hòa hợp sinh khởi. Tuyệt đối không đồng nghĩa với hư vô đoạn diệt.",
        etymology: "Pāli suñña / Phạn śūnya (trống rỗng, không có tự thể). Kinh A-hàm và Nikāya nói “thế gian là không vì không có ngã và ngã sở”; Bát-nhã và Trung Quán phát triển thành “Sắc bất dị không, không bất dị sắc”.",
        refs: [{ sutraId: "T0251", paraId: "p-251-2", label: "Tâm Kinh: Ngũ uẩn giai không (T08, p. 848c06)" }],
      },
      {
        id: "d-cattari",
        hv: "Tứ Thánh Đế (Tứ Diệu Đế)",
        han: "四聖諦・四諦",
        hanSimp: "四圣谛・四谛",
        pali: "Cattāri ariyasaccāni",
        sanskrit: "Catvāri āryasatyāni",
        en: "Four Noble Truths",
        topic: "Giáo lý Cốt lõi",
        vn: "Bốn chân lý cao quý do Đức Phật chứng ngộ và tuyên thuyết lần đầu tại vườn Lộc Uyển: (1) Khổ đế (Dukkha), (2) Tập đế (Samudaya), (3) Diệt đế (Nirodha), và (4) Đạo đế (Magga).",
        etymology: "Ariya (bậc Thánh) + sacca (chân lý đích thực không điên đảo). Là trục xương sống chung của cả Nam truyền (Nikāya) lẫn Bắc truyền (A-hàm & Đại thừa).",
        refs: [{ sutraId: "T0251", paraId: "p-251-4", label: "Tâm Kinh: Vô khổ tập diệt đạo (T08, p. 848c15)" }],
      },
      {
        id: "d-paticca",
        hv: "Duyên Khởi (Thập Nhị Nhân Duyên)",
        han: "緣起・十二因緣",
        hanSimp: "缘起・十二因缘",
        pali: "Paṭiccasamuppāda",
        sanskrit: "Pratītyasamutpāda",
        en: "Dependent Origination · Conditioned Arising",
        topic: "Giáo lý Cốt lõi",
        vn: "Định luật duyên sinh nền tảng của Phật giáo: “Cái này có nên cái kia có; cái này sinh nên cái kia sinh; cái này không nên cái kia không; cái này diệt nên cái kia diệt.”",
        etymology: "Paṭicca (nương tựa vào) + samuppāda (cùng sinh khởi). Đức Phật dạy: “Ai thấy Duyên khởi là thấy Pháp; ai thấy Pháp là thấy Như Lai.”",
        refs: [{ sutraId: "T0001", paraId: "p-001-2", label: "Trường A-hàm Q.1 (T01, no. 1, p. 1b12)" }],
      },
      {
        id: "d-khandha",
        hv: "Ngũ Uẩn (Năm Uẩn)",
        han: "五蘊・五陰",
        hanSimp: "五蕴・五阴",
        pali: "Pañcakkhandhā",
        sanskrit: "Pañcaskandhāḥ",
        en: "Five Aggregates · Five Heaps",
        topic: "Giáo lý Cốt lõi",
        vn: "Năm nhóm yếu tố cấu thành đời sống thân tâm chúng sinh: Sắc (Rūpa), Thọ (Vedanā), Tưởng (Saññā), Hành (Saṅkhārā), và Thức (Viññāṇa).",
        etymology: "Khandha / Skandha nghĩa là nhóm, khối, chồng chất. Dịch cũ (Cưu-ma-la-thập) là Ngũ Ấm (五陰 — che lấp); dịch mới (Huyền Trang) là Ngũ Uẩn (五蘊 — nhóm tụ).",
        refs: [{ sutraId: "T0251", paraId: "p-251-2", label: "Tâm Kinh (T08, no. 251, p. 848c06)" }],
      },
      {
        id: "d-nibbana",
        hv: "Niết-bàn",
        han: "涅槃・泥洹",
        hanSimp: "涅槃・泥洹",
        pali: "Nibbāna",
        sanskrit: "Nirvāṇa",
        en: "Nirvana · Cessation · Unbinding",
        topic: "Giáo lý Cốt lõi",
        vn: "Cảnh giới tịch diệt an lạc tối thượng, khi ngọn lửa tham, sân, si hoàn toàn tắt lặng và vòng luân hồi khổ đau chấm dứt vĩnh viễn.",
        etymology: "Nir- (ra khỏi, tắt lặng) + √vā (thổi, bùng cháy) — nghĩa gốc là “thổi tắt lửa phiền não”. Chia làm Hữu dư y Niết-bàn và Vô dư y Niết-bàn.",
        refs: [
          { sutraId: "T0001", paraId: "p-001-2", label: "Trường A-hàm: Nhập ư Niết-bàn (T01, p. 1b16)" },
          { sutraId: "T0251", paraId: "p-251-4", label: "Tâm Kinh: Cứu cánh Niết-bàn (T08, p. 848c15)" },
        ],
      },
      {
        id: "d-anatta",
        hv: "Vô Ngã",
        han: "無我・非我",
        hanSimp: "无我・非我",
        pali: "Anattā",
        sanskrit: "Anātman",
        en: "Non-self · Not-self · No-soul",
        topic: "Giáo lý Cốt lõi",
        vn: "Một trong Tam Pháp Ấn (Vô thường, Khổ, Vô ngã): mọi hiện tượng (cả hữu vi lẫn vô vi) đều không có một cái “Tôi” bất biến, tự chủ độc lập.",
        etymology: "An- (phủ định) + attā / ātman (linh hồn thường hằng, bản ngã). Nhận rõ vô ngã giúp buông bỏ chấp thủ “tôi” và “của tôi”.",
        refs: [{ sutraId: "T0235", paraId: "p-235-6", label: "Kinh Kim Cang: Vô trụ sanh tâm (T08, p. 749c20)" }],
      },
      {
        id: "d-sati",
        hv: "Chánh Niệm",
        han: "正念・念",
        hanSimp: "正念・念",
        pali: "Sati (Sammā-sati)",
        sanskrit: "Smṛti (Samyak-smṛti)",
        en: "Mindfulness · Right Awareness",
        topic: "Thực hành & Thiền quán",
        vn: "Sự tỉnh giác ghi nhận rõ ràng, liên tục thân, thọ, tâm và các pháp ngay trong giây phút hiện tại (Tứ Niệm Xứ), không phóng dật hay chạy theo tham ưu.",
        etymology: "Sati / Smṛti vốn có nghĩa là “nhớ nghĩ không quên”; trong thực hành thiền quán chỉ sự an trú tỉnh thức hiện tiền (Bát Chánh Đạo chi thứ 7).",
        refs: [{ sutraId: "T0001", paraId: "p-001-3", label: "Trường A-hàm (T01, no. 1, p. 1b17)" }],
      },
      {
        id: "d-apratisthita",
        hv: "Ưng Vô Sở Trụ (Vô Trụ Tâm)",
        han: "應無所住而生其心",
        hanSimp: "应无所住而生其心",
        pali: "Appatiṭṭhita-citta",
        sanskrit: "Apratiṣṭhita-citta",
        en: "Non-abiding Mind · Unestablished Consciousness",
        topic: "Bát-nhã & Trung Quán",
        vn: "Không dừng trụ, bám chấp vào bất kỳ đối tượng nào của sáu trần (sắc, thanh, hương, vị, xúc, pháp) mà khởi tâm thanh tịnh rộng mở tự do.",
        etymology: "A- (không) + pratiṣṭhita (an trụ, bám tựa) + citta (tâm). Danh ngôn cốt lõi trong Kinh Kim Cang, từng khai ngộ Lục Tổ Huệ Năng.",
        refs: [{ sutraId: "T0235", paraId: "p-235-6", label: "Kinh Kim Cang (T08, no. 235, p. 749c20)" }],
      },
      {
        id: "d-kullupama",
        hv: "Như Phiệt Dụ (Dụ Chiếc Bè)",
        han: "如筏喻者",
        hanSimp: "如筏喻者",
        pali: "Kullūpama",
        sanskrit: "Kolopama",
        en: "Simile of the Raft",
        topic: "Thực hành & Thiền quán",
        vn: "Ẩn dụ nổi tiếng của Đức Phật: giáo pháp ví như chiếc bè để vượt qua dòng sông sinh tử; qua đến bờ bên kia rồi thì không vác chiếc bè trên vai — chánh pháp còn phải buông bỏ, huống chi phi pháp.",
        etymology: "Pāli kulla (chiếc bè) + upama (ví dụ). Xuất hiện song song tại Kinh Ví Dụ Con Rắn (MN 22) và Kinh Kim Cang (T0235).",
        refs: [{ sutraId: "T0235", paraId: "p-235-1", label: "Kinh Kim Cang (T08, no. 235)" }],
      },
      {
        id: "d-karuna",
        hv: "Bi (Đại Bi)",
        han: "悲・大悲",
        hanSimp: "悲・大悲",
        pali: "Karuṇā",
        sanskrit: "Karuṇā",
        en: "Compassion · Empathy for Suffering",
        topic: "Thực hành & Thiền quán",
        vn: "Lòng thương xót sâu sắc trước nỗi khổ của muôn loài và ý nguyện chân thành giúp chúng sinh thoát khỏi khổ đau (một trong Tứ Vô Lượng Tâm: Từ, Bi, Hỷ, Xả).",
        etymology: "Đồng nhất ở cả Pāli và Phạn (Karuṇā). Đại thừa nhấn mạnh Bi (Karuṇā) và Trí (Prajñā) như hai cánh chim không thể thiếu của Bồ-tát đạo.",
        refs: [{ sutraId: "T0251", paraId: "p-251-2", label: "Tâm Kinh: Quán Tự Tại Bồ-tát" }],
      },
      {
        id: "d-tathagata",
        hv: "Như Lai",
        han: "如來",
        hanSimp: "如来",
        pali: "Tathāgata",
        sanskrit: "Tathāgata",
        en: "The Thus-Come One · The Thus-Gone One",
        topic: "Nhân danh & Địa danh",
        vn: "Một trong mười danh hiệu tôn quý của Đức Phật: bậc đã đến và đã đi đúng như chân lý thực tướng (Như thật đạo lai, thành chánh giác).",
        etymology: "Phân tích theo hai cách cổ truyền: tathā + āgata (đến như vậy) hoặc tathā + gata (đi như vậy, vượt thoát như vậy).",
        refs: [{ sutraId: "T0001", paraId: "p-001-2", label: "Trường A-hàm Q.1 (T01, p. 1b12)" }],
      },
    ],

    books: [
      {
        id: "BK-001",
        title: "Khảo Luận Tư Tưởng Bát-nhã & Tánh Không Qua Tâm Kinh và Kim Cang",
        author: "Thích Quảng Lâm",
        translator: "Trung tâm Biên phiên dịch Phật giáo Tuệ Minh",
        publisher: "NXB Tôn Giáo",
        place: "Hà Nội",
        year: 2025,
        edition: "Tái bản lần 2 (có đối chiếu Phạn – Hán – Việt)",
        isbn: "978-604-61-8924-3",
        totalPages: 348,
        language: "Tiếng Việt (kèm Phạn & Hán)",
        topic: "Nghiên cứu Kinh điển",
        summary: "Chuyên khảo hệ thống hóa lịch sử hình thành văn học Bát-nhã, phân tích sâu cấu trúc phủ định song biên trong Kinh Kim Cang và nghĩa duyên khởi tánh không trong Tâm Kinh.",
        pages: [
          {
            page: 18,
            chapter: "Chương 1: Nguồn gốc Văn học Bát-nhã",
            text: "Văn học Bát-nhã (Prajñāpāramitā) khởi nguyên vào khoảng thế kỷ thứ I trước Công nguyên tại Ấn Độ, đóng vai trò cầu nối tư tưởng giữa giáo lý Duyên khởi trong A-hàm và triết học Trung Quán của Bồ-tát Long Thọ.",
            zh: "第一章：般若文獻的起源。般若波羅蜜多文獻大約起源於西元前一世紀的印度，成為阿含經緣起教理與龍樹菩薩中觀哲學之間的思想橋樑。",
            en: "Chapter 1: Origins of Prajnaparamita Literature. The Perfection of Wisdom scriptures emerged in India around the first century BCE, bridging Dependent Origination in the Agamas with Nagarjuna's Madhyamaka philosophy.",
            pali: "Paññāpāramitā dhamma-desanā paṭiccasamuppāda-ñāṇassa maggo hoti.",
            sanskrit: "Prajñāpāramitā pratītyasamutpādasya madhyamaka-darśanasya ca mūlam.",
          },
          {
            page: 64,
            chapter: "Chương 2: Tánh Không Không Phải Là Hư Vô",
            text: "Trong Tâm Kinh (T08, no. 251, p. 848c07–848c08), tánh không không phải là hư vô đoạn diệt mà là duyên khởi vô tự tánh: mọi sự vật đều nương nhau hiện hữu nên sắc chẳng khác không, không chẳng khác sắc. Hiểu sai tánh không thành hư vô gọi là ác thủ không.",
            zh: "第二章：空性並非虛無。在《般若波羅蜜多心經》中，空性絕非斷滅虛無，而是緣起無自性：萬法相依而生，故色不異空，空不異色。",
            en: "Chapter 2: Emptiness Is Not Nihilism. In the Heart Sutra, emptiness never means nothingness; it means dependent origination without an independent self-nature.",
            pali: "Suññatā nāma paṭiccasamuppādo, na uccheda-diṭṭhi. Sabbe dhammā anattā.",
            sanskrit: "Rūpaṃ śūnyatā, śūnyataiva rūpam. Pratītyasamutpādaḥ śūnyatā na tu abhāvaḥ.",
          },
          {
            page: 142,
            chapter: "Chương 3: Ẩn Dụ Chiếc Bè & Vô Trụ Sanh Tâm",
            text: "Ẩn dụ chiếc bè qua sông trong Trung Bộ Kinh (MN 22) và Kim Cang Kinh (T08, no. 235, p. 749b07) cùng chỉ thẳng một tinh thần giải thoát: giáo pháp là phương tiện đưa hành giả sang bờ giác, không phải vật để chấp thủ. Từ đó dẫn tới đỉnh cao thực hành “Ưng vô sở trụ nhi sanh kỳ tâm”.",
            zh: "第三章：筏喻與無住生心。《中部》第二十二經與《金剛經》中的渡河筏喻，同指解脫精神：正法乃渡至覺岸之方便，不應執著。",
            en: "Chapter 3: The Simile of the Raft and the Non-Abiding Mind. Both MN 22 and the Diamond Sutra teach that the Dharma is a raft for crossing over, culminating in a pure mind abiding nowhere.",
            pali: "Kullūpamaṃ vo bhikkhave dhammaṃ desessāmi nittharaṇatthāya no gahaṇatthāya.",
            sanskrit: "Kolopamaṃ dharmaparyāyam ājānadbhir dharmā eva prahātavyāḥ prāg evādharmāḥ.",
          },
        ],
      },
      {
        id: "BK-002",
        title: "Đối Chiếu Song Song Trường A-hàm (T0001) và Trường Bộ Kinh Pāli (Dīgha Nikāya)",
        author: "Ban Nghiên cứu Phật học Tuệ Minh",
        translator: "Nhóm Biên dịch Pāli – Hán – Việt",
        publisher: "NXB Hồng Đức",
        place: "TP. Hồ Chí Minh",
        year: 2026,
        edition: "Ấn bản Học thuật lần 1",
        isbn: "978-604-398-205-3",
        totalPages: 512,
        language: "Pāli – Hán – Việt",
        topic: "Đối chiếu Pāli – Hán",
        summary: "Công trình đối chiếu văn bản học từng đoạn giữa 30 kinh trong Trường A-hàm (Phật-đà-da-xá dịch năm 413 CN) và 34 kinh trong Trường Bộ Kinh Pāli, chỉ rõ các dị bản và thuật ngữ cốt lõi.",
        pages: [
          {
            page: 29,
            chapter: "Chương 1: Khảo sát Văn bản Kinh Đại Bản (DN 14 / T0001)",
            text: "Kinh Đại Bản trong Trường A-hàm (T01, no. 1, p. 1b12–1b13) tương ứng chặt chẽ với Mahāpadāna Sutta (DN 14) của Nam truyền. Bản Trường A-hàm ghi Đức Phật trú tại Kỳ-thụ Hoa Lâm quật (祇樹花林窟) và chư Tỳ-kheo họp tại Hoa Lâm đường (花林堂) ở nước Xá-vệ, tương ứng với giảng đường Karerimaṇḍalamāla trong tinh xá Kỳ-viên nước Sāvatthī của DN 14.",
            zh: "第一章：《長阿含》第一經《大本經》與巴利《長部》第十四經對勘。《長阿含》記佛住舍衛國祇樹花林窟、諸比丘集花林堂（T01, no. 1, p. 1b12–1b13），對應巴利《長部》的迦梨羅講堂。",
            en: "Chapter 1: Textual Comparison of Dirgha Agama 1 and Pali Mahapadana Sutta DN 14. Both open in the Kareri Pavilion at Jeta's Grove in Savatthi.",
            pali: "Evaṃ me sutaṃ. Ekaṃ samayaṃ bhagavā sāvatthiyaṃ viharati jetavane anāthapiṇḍikassa ārāme.",
            sanskrit: "Evaṃ mayā śrutam. Ekasmin samaye bhagavān śrāvastyāṃ viharati sma jetavane.",
          },
          {
            page: 115,
            chapter: "Chương 2: Hệ thống Thuật ngữ Tứ Thánh Đế & Duyên Khởi",
            text: "So sánh cách dịch thuật ngữ giữa Pāli và Hán tạng cho thấy Cattāri ariyasaccāni được dịch chuẩn là Tứ Thánh Đế (四聖諦), còn Paṭiccasamuppāda được dịch là Duyên Khởi (緣起). Đối chiếu song ngữ giúp học giả tránh ngộ nhận do khác biệt ngữ pháp cổ Hán.",
            zh: "第二章：四聖諦與緣起術語體系。對照巴利語與漢譯大藏經可知，四聖諦與十二緣起乃南北傳佛教共同的教理中軸。",
            en: "Chapter 2: Terminology of the Four Noble Truths and Dependent Origination across Pali and Chinese Buddhist canons.",
            pali: "Cattāri ariyasaccāni: dukkhaṃ, dukkha-samudayo, dukkha-nirodho, dukkha-nirodha-gāminī paṭipadā.",
            sanskrit: "Catvāri āryasatyāni: duḥkham, samudayaḥ, nirodhaḥ, mārgaḥ. Pratītyasamutpādaḥ.",
          },
        ],
      },
      {
        id: "BK-003",
        title: "Chánh Niệm & Thiền Quán Trong Đời Sống Thường Nhật",
        author: "Tỳ-kheo Tuệ Minh",
        translator: "Nguyên tác Tiếng Việt",
        publisher: "NXB Phương Đông",
        place: "TP. Hồ Chí Minh",
        year: 2024,
        edition: "In lần thứ 3",
        isbn: "978-604-33-5120-8",
        totalPages: 240,
        language: "Tiếng Việt",
        topic: "Thiền học & Thực hành",
        summary: "Hướng dẫn thực hành Tứ Niệm Xứ (Satipaṭṭhāna) và tinh thần vô trụ trong Kinh Kim Cang áp dụng trực tiếp vào sinh hoạt hằng ngày: đi, đứng, nằm, ngồi, ăn cơm, rửa chân.",
        pages: [
          {
            page: 45,
            chapter: "Chương 2: Thiền trong Từng Bước Chân Khất Thực",
            text: "Mở đầu Kinh Kim Cang không phải thần thông kỳ diệu, mà là hình ảnh Đức Phật đắp y, cầm bát đi khất thực, thọ trai, rửa chân và trải tòa ngồi. Chính sự trọn vẹn tỉnh giác (Chánh niệm — Sati) trong sinh hoạt bình dị ấy là nền tảng của trí tuệ Bát-nhã.",
            zh: "第二章：乞食步履中的禪修。《金剛經》開篇並非神通示現，而是佛陀著衣持缽、乞食洗足敷座的日常威儀。",
            en: "Chapter 2: Meditation in Every Step of Alms Walking. The Diamond Sutra opens with the Buddha's ordinary mindful daily routine as the ground of Prajna.",
            pali: "Sato sampajāno gacchanto vā gacchāmī ti pajānāti. Satipaṭṭhānaṃ ekāyano maggo.",
            sanskrit: "Smṛtyupasthānaṃ prajñāyāḥ mūlam. Bhagavān pūrvāhṇe nivāsya pātracīvaram ādāya.",
          },
          {
            page: 108,
            chapter: "Chương 4: Quán Sáu Ẩn Dụ Hữu Vi Pháp",
            text: "Bài kệ Lục Như cuối Kinh Kim Cang — mộng, huyễn, bọt, bóng, sương, chớp — không nhằm tạo thái độ bi quan chán đời, mà giúp hành giả thấy rõ tính vô thường của pháp hữu vi để sống tự tại, từ bi và không dính mắc.",
            zh: "第四章：觀照六如偈。《金剛經》末「夢幻泡影、露電」六喻，引導行者洞見有為法無常，從而自在慈悲。",
            en: "Chapter 4: Contemplating the Six Similes of Conditioned Phenomena—dream, illusion, bubble, shadow, dew, and lightning.",
            pali: "Sabbe saṅkhārā aniccā ti yadā paññāya passati, atha nibbindati dukkhe.",
            sanskrit: "Tārakā timiraṃ dīpo māyāvaśyāya budbudam, supinaṃ vidyud abhraṃ ca evaṃ draṣṭavya saṃskṛtam.",
          },
        ],
      },
    ],

    glossary: [
      { han: "四聖諦", hv: "Tứ Thánh đế", vn: "Bốn Chân Lý Cao Quý (Tứ Thánh Đế)", note: "Cattāri ariyasaccāni" },
      { han: "般若", hv: "Bát-nhã", vn: "trí tuệ Bát-nhã", note: "Paññā / Prajñā" },
      { han: "如是我聞", hv: "Như thị ngã văn", vn: "Chính tôi được nghe như vầy", note: "Evaṃ me sutaṃ" },
    ],

    members: [
      { id: "U-01", name: "Thầy Thích Quảng Lâm", email: "thichquanglam@gmail.com", phone: "0909 123 678", role: "admin", status: "Hoạt động" },
      { id: "U-02", name: "Sư cô Diệu Tuệ", email: "dieutue@phiendichphatgiao.com", phone: "0908 441 209", role: "editor", status: "Hoạt động" },
      { id: "U-03", name: "Cư sĩ Minh Tâm", email: "minhtam.phattu@gmail.com", phone: "0912 456 889", role: "member", status: "Hoạt động" },
      { id: "U-04", name: "Học giả Nguyễn An", email: "nguyenan.pali@edu.vn", phone: "0933 778 112", role: "reviewer", status: "Hoạt động" },
    ],

    otpLogs: [
      { time: "14/12/2026 07:32", email: "thichquanglam@gmail.com", phone: "0909 *** 678", channel: "Zalo ZNS", result: "Thành công (1.2s)" },
      { time: "14/12/2026 07:15", email: "minhtam.phattu@gmail.com", phone: "0912 *** 889", channel: "SMS Brandname", result: "Thành công (2.8s)" },
    ],

    bookmarks: [
      { sutraId: "T0235", paraId: "p-235-6", anchor: "0749c20", label: "Kinh Kim Cang · Ưng vô sở trụ", note: "Câu khai ngộ Lục Tổ Huệ Năng" },
    ],

    errorReports: [
      {
        id: "ERR-001",
        sutraId: "T0235",
        anchor: "0748c20",
        email: "nguyenan.pali@edu.vn",
        type: "Khảo dị",
        desc: "Bổ sung dị bản Cao Ly Tạng tại dòng mở đầu.",
        status: "Chờ duyệt",
        time: "14/12/2026",
      },
    ],

    socialChannels: [
      { id: "fb-vi", platform: "Facebook", lang: "VI", handle: "Trung tâm Phật giáo Tuệ Minh (VN)", followers: "18.4K", connected: true, api: "Meta Graph API" },
      { id: "fb-zh", platform: "Facebook", lang: "ZH", handle: "慧明佛教翻譯中心 (繁中)", followers: "6.2K", connected: true, api: "Meta Graph API" },
      { id: "fb-en", platform: "Facebook", lang: "EN", handle: "Tue Minh Buddhist Translation (EN)", followers: "4.1K", connected: true, api: "Meta Graph API" },
      { id: "tt-vi", platform: "TikTok", lang: "VI", handle: "@tueminh.phathoc (VN)", followers: "32.5K", connected: true, api: "TikTok Content API" },
      { id: "tt-en", platform: "TikTok", lang: "EN", handle: "@tueminh.dharma (EN)", followers: "9.8K", connected: true, api: "TikTok Content API" },
      { id: "yt-all", platform: "YouTube", lang: "VI/ZH/EN", handle: "Tuệ Minh Dharma 3-Lang Channel", followers: "24.1K", connected: true, api: "YouTube Data API v3" },
      { id: "zalo-vi", platform: "Zalo OA", lang: "VI", handle: "Phật Học Tuệ Minh Official", followers: "11.2K", connected: true, api: "Zalo OA API" },
      { id: "th-all", platform: "Threads", lang: "VI/EN", handle: "@tueminh.canon", followers: "5.3K", connected: true, api: "Threads Graph API" },
    ],

    socialQueue: [
      { id: "POST-103", sutraId: "T0235", title: "Kinh Kim Cang: Ưng vô sở trụ nhi sanh kỳ tâm", platforms: ["Facebook", "TikTok", "YouTube", "Zalo OA"], langs: ["VI", "ZH", "EN"], status: "Đã đăng tự động", time: "14/12/2026 06:00" },
      { id: "POST-102", sutraId: "T0251", title: "Tâm Kinh: Sắc bất dị không — Giải nghĩa 3 ngôn ngữ", platforms: ["Facebook", "YouTube", "Threads"], langs: ["VI", "ZH", "EN"], status: "Đang hẹn giờ", time: "15/12/2026 06:00" },
      { id: "POST-101", sutraId: "T0001", title: "Đối chiếu Pāli DN 14 & Trường A-hàm T0001", platforms: ["Facebook", "TikTok"], langs: ["VI", "EN"], status: "Đang hẹn giờ", time: "16/12/2026 06:00" },
    ],

    adminLogs: [
      "08:15 · Hệ thống CBETA Tuệ Minh khởi chạy chính thức (Cơ sở dữ liệu lưu trữ bền vững).",
      "07:40 · Hệ thống tự động kiểm tra nguồn CBETA 2026.R3 (Nhóm A hợp lệ, đã chặn Nhóm B).",
      "06:00 · Auto-Publisher đã đăng bài POST-103 (3 ngôn ngữ) lên Facebook, TikTok, YouTube & Zalo OA.",
    ],

    settings: {
      otpPrimaryChannel: "Zalo ZNS OTP (~250đ/tin · Tỉ lệ nhận 99%)",
      otpFallbackChannel: "SMS Brandname (Viettel / eSMS)",
      otpTtlSeconds: 60,
      blockGroupB: true,
      autoSocialAttribution: true,
      disableCommercialAds: true,
    },
  };
}

let cachedDb: TueMinhDatabase | null = null;

export function readDb(): TueMinhDatabase {
  if (cachedDb) return cachedDb;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seed = createSeedDatabase();
      fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), "utf-8");
      cachedDb = seed;
      return seed;
    }
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    cachedDb = JSON.parse(raw) as TueMinhDatabase;
    return cachedDb;
  } catch {
    const seed = createSeedDatabase();
    cachedDb = seed;
    return seed;
  }
}

export function writeDb(db: TueMinhDatabase): void {
  cachedDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Fallback to in-memory cache on strict read-only environments
  }
}

export function nowViTime(): string {
  return new Date().toLocaleString("vi-VN", { hour12: false, timeZone: "Asia/Ho_Chi_Minh" });
}
