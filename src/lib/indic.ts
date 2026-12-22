/**
 * Deterministic IAST (Pāli & Sanskrit) -> Devanāgarī Transliterator
 * & Vietnamese Phonetic Guide for Buddhist Audio Recitation & Learning.
 */

const IAST_CONSONANTS: [string, string][] = [
  ["kh", "ख"], ["gh", "घ"], ["ch", "छ"], ["jh", "झ"],
  ["ṭh", "ठ"], ["ḍh", "ढ"], ["th", "थ"], ["dh", "ध"],
  ["ph", "फ"], ["bh", "भ"],
  ["k", "क"], ["g", "ग"], ["ṅ", "ङ"], ["c", "च"], ["j", "ज"], ["ñ", "ञ"],
  ["ṭ", "ट"], ["ḍ", "ड"], ["ṇ", "ण"], ["t", "त"], ["d", "द"], ["n", "न"],
  ["p", "प"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"],
  ["ḷ", "ळ"], ["v", "व"], ["w", "व"], ["ś", "श"], ["ṣ", "ष"], ["s", "स"], ["h", "ह"],
];

const IAST_VOWELS: [string, string, string][] = [
  ["ai", "ऐ", "ै"], ["au", "औ", "ौ"],
  ["ā", "आ", "ा"], ["ī", "ई", "ी"], ["ū", "ऊ", "ू"],
  ["ṝ", "ॠ", "ॄ"], ["ṛ", "ऋ", "ृ"],
  ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["e", "ए", "े"], ["o", "ओ", "ो"],
];

export function iastToDevanagari(input: string): string {
  const s = String(input || "").normalize("NFC").toLowerCase();
  let out = "";
  let i = 0;

  const matchFrom = <T extends [string, ...string[]]>(table: T[], pos: number): T | null => {
    for (const item of table) {
      if (s.startsWith(item[0], pos)) return item;
    }
    return null;
  };

  while (i < s.length) {
    const ch = s[i];
    if (ch === "ṃ" || ch === "ṁ" || ch === "ŋ") {
      out += "ं";
      i++;
      continue;
    }
    if (ch === "ḥ") {
      out += "ः";
      i++;
      continue;
    }
    if (ch === ".") {
      const prevDigit = i > 0 && /\d/.test(s[i - 1]);
      const nextDigit = i + 1 < s.length && /\d/.test(s[i + 1]);
      out += prevDigit && nextDigit ? "." : "।";
      i++;
      continue;
    }
    const cMatch = matchFrom(IAST_CONSONANTS, i);
    if (cMatch) {
      i += cMatch[0].length;
      const vMatch = matchFrom(IAST_VOWELS, i);
      if (vMatch) {
        out += cMatch[1] + vMatch[2];
        i += vMatch[0].length;
      } else {
        out += cMatch[1] + "्";
      }
      continue;
    }
    const vMatch = matchFrom(IAST_VOWELS, i);
    if (vMatch) {
      out += vMatch[1];
      i += vMatch[0].length;
      continue;
    }
    out += s[i];
    i++;
  }
  return out;
}

export function iastToVnPhonetic(input: string): string {
  let t = String(input || "").normalize("NFC");
  const rules: [RegExp, string][] = [
    [/ññ/gi, "nh"], [/ñ/gi, "nh"], [/ṅ/gi, "ng"],
    [/kh/gi, "kh"], [/gh/gi, "g"], [/ch/gi, "ch"], [/jh/gi, "gi"],
    [/ṭh/gi, "th"], [/ḍh/gi, "đ"], [/th/gi, "th"], [/dh/gi, "đ"],
    [/ph/gi, "ph"], [/bh/gi, "b"],
    [/c/gi, "ch"], [/j/gi, "gi"], [/ś|ṣ/gi, "s"],
    [/ṭ/gi, "t"], [/ḍ/gi, "đ"], [/ṇ/gi, "n"], [/ḷ/gi, "l"],
    [/ā/gi, "a"], [/ī/gi, "i"], [/ū/gi, "u"], [/ṛ|ṝ/gi, "ri"],
    [/ṃ|ṁ/gi, "m"], [/ḥ/gi, "h"],
  ];
  for (const [re, rep] of rules) t = t.replace(re, rep);
  return t;
}

export function iastToLatinSpeechFallback(input: string): string {
  let t = String(input || "").normalize("NFC");
  const rules: [RegExp, string][] = [
    [/ñ/gi, "ny"], [/ṅ/gi, "ng"], [/c/gi, "ch"], [/ś|ṣ/gi, "sh"],
    [/ṭ/gi, "t"], [/ḍ/gi, "d"], [/ṇ/gi, "n"], [/ḷ/gi, "l"],
    [/ā/gi, "aa"], [/ī/gi, "ee"], [/ū/gi, "oo"], [/ṛ|ṝ/gi, "ri"],
    [/ṃ|ṁ/gi, "m"], [/ḥ/gi, "h"],
  ];
  for (const [re, rep] of rules) t = t.replace(re, rep);
  return t;
}

export function stripDiacritics(input: string): string {
  return String(input || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

const DEVA_INDEP_VOWELS: Record<string, string> = {
  "अ": "a", "आ": "ā", "इ": "i", "ई": "ī", "उ": "u", "ऊ": "ū",
  "ऋ": "ṛ", "ॠ": "ṝ", "ऌ": "ḷ", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
};

const DEVA_MATRAS: Record<string, string> = {
  "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū",
  "ृ": "ṛ", "ॄ": "ṝ", "ॢ": "ḷ", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};

const DEVA_CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ṅ",
  "च": "c", "छ": "ch", "ज": "j", "झ": "jh", "ञ": "ñ",
  "ट": "ṭ", "ठ": "ṭh", "ड": "ḍ", "ढ": "ḍh", "ण": "ṇ",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "ळ": "ḷ", "व": "v",
  "श": "ś", "ष": "ṣ", "स": "s", "ह": "h",
};

/** Chuyển chữ Devanāgarī (Phạn / Pāli) sang IAST để tìm kiếm thống nhất với Latin/IAST. */
export function devanagariToIast(input: string): string {
  const s = String(input || "");
  if (!/[\u0900-\u097F]/.test(s)) return s;
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (DEVA_CONSONANTS[ch]) {
      const next = s[i + 1];
      if (next === "्") {
        out += DEVA_CONSONANTS[ch];
        i++;
      } else if (next && DEVA_MATRAS[next]) {
        out += DEVA_CONSONANTS[ch] + DEVA_MATRAS[next];
        i++;
      } else {
        out += DEVA_CONSONANTS[ch] + "a";
      }
      continue;
    }
    if (DEVA_INDEP_VOWELS[ch]) {
      out += DEVA_INDEP_VOWELS[ch];
      continue;
    }
    if (ch === "ं" || ch === "ँ") {
      out += "ṃ";
      continue;
    }
    if (ch === "ः") {
      out += "ḥ";
      continue;
    }
    if (ch === "।" || ch === "॥") {
      out += " ";
      continue;
    }
    out += ch;
  }
  return out;
}

/** Bảng quy đổi chữ Hán Giản thể <-> Phồn thể chuẩn CBETA (mở rộng đầy đủ cho B12, đã kiểm chuẩn cặp đôi). */
const SIMP_TO_TRAD_PAIRS =
  "国國获獲训訓并並尝嘗将將堕墮里裏园園处處当當岁歲寿壽护護两兩观觀无無禅禪经經论論萨薩盘盤弥彌刚剛华華严嚴圣聖谛諦蕴蘊觉覺义義识識缘緣业業烦煩恼惱众眾庄莊净淨圆圓证證实實总總摄攝转轉轮輪宝寶万萬乐樂闻聞说說语語记記释釋师師传傳录錄广廣应應离離灭滅尽盡现現发發愿願称稱赞讚叹歎礼禮养養断斷习習气氣碍礙难難罗羅汉漢门門间間时時来來从從复復独獨听聽见見视視亲親爱愛忧憂欢歡忏懺舍捨与與为為书書长長开開关關问問对對导導专專临臨举舉于於云雲产產亿億仅僅仪儀们們价價优優会會伟偉伤傷伦倫体體余餘侧側俭儉债債倾傾偿償储儲儿兒兑兌党黨兰蘭兴興兽獸内內册冊写寫军軍农農减減几幾凤鳳凭憑击擊划劃则則创創删刪别別剑劍剂劑剧劇劝勸办辦务務动動励勵劲勁劳勞势勢勋勳区區医醫协協单單卖賣卫衛却卻历歷厉厲压壓厌厭参參双雙变變叙敘叠疊台臺叶葉号號后後吕呂员員响響哑啞唤喚丧喪场場坏壞块塊坚堅坛壇报報执執扩擴扫掃扬揚扰擾抚撫拟擬拥擁拦攔拨撥择擇挂掛挤擠挥揮损損捡撿换換据據掷擲搁擱搅攪摆擺摇搖摊攤撑撐扑撲担擔敌敵敛斂数數斋齋斩斬旧舊昼晝显顯晓曉暂暫术術机機杀殺杂雜权權条條杰傑极極构構枢樞标標树樹栖棲样樣档檔桥橋梦夢检檢楼樓横橫欧歐残殘毁毀毕畢汇匯汤湯沟溝没沒沦淪沧滄泪淚泽澤洁潔洒灑浅淺浊濁测測济濟浑渾浓濃涂塗涌湧涛濤润潤涨漲涩澀渊淵渐漸渔漁渗滲温溫湾灣湿濕溃潰满滿滤濾滥濫滨濱滩灘潜潛澜瀾灯燈灵靈灾災灿燦炉爐点點炼煉炽熾烂爛烛燭烟煙烧燒热熱焕煥爷爺牵牽牺犧状狀犹猶狭狹狮獅狱獄猎獵猪豬猫貓献獻环環琐瑣电電画畫畅暢异異疗療疯瘋痴癡瘫癱皱皺盗盜盏盞监監睁睜着著瞩矚矫矯矿礦码碼砖磚砚硯础礎硕碩确確碱鹼祸禍种種秽穢税稅稳穩穷窮窃竊窍竅竞競笔筆笼籠筑築筛篩筹籌签簽简簡节節范範篮籃类類粮糧纠糾红紅约約级級纪紀纯純纲綱纳納纵縱纷紛纸紙纹紋纺紡纽紐线線练練组組细細织織终終绊絆绍紹绑綁结結绕繞绘繪给給络絡绝絕统統继繼绩績绪緒续續绳繩维維绵綿综綜绿綠缓緩编編缚縛缝縫缠纏缩縮缴繳网網罚罰罢罷耸聳耻恥联聯聪聰声聲职職肃肅肠腸肤膚胁脅胆膽胜勝脉脈脑腦脱脫脸臉腾騰胶膠腻膩脏臟卧臥艰艱艳艷艺藝荣榮药藥营營萧蕭莲蓮苏蘇虑慮虚虛虫蟲虽雖蚁蟻补補衬襯袭襲装裝里裡裤褲规規觅覓览覽触觸计計订訂认認讨討让讓议議讯訊讲講讳諱许許讼訟讽諷设設访訪评評诈詐诉訴诊診词詞译譯试試诗詩诚誠话話诞誕询詢该該详詳误誤诱誘诵誦请請诸諸诺諾读讀课課谁誰调調谅諒谈談谊誼谋謀谓謂谐諧谜謎谢謝谨謹谦謙谱譜谴譴岂豈丰豐贝貝贞貞负負贡貢财財责責贤賢败敗账賬货貨质質贪貪贫貧贬貶购購贯貫贱賤贴貼贵貴贷貸贸貿费費贺賀贼賊贾賈资資赏賞赐賜赔賠赖賴赠贈赢贏赵趙赶趕趋趨跃躍迹跡躯軀车車轨軌轩軒软軟轰轟轻輕载載较較辅輔辆輛辈輩辉輝辑輯输輸辖轄辞辭辟闢辩辯边邊辽遼达達迁遷过過迈邁运運还還这這进進远遠违違连連迟遲适適选選逊遜递遞逻邏遗遺遥遙邓鄧邮郵邻鄰郁鬱郑鄭针針钉釘钟鐘钢鋼钦欽钱錢钻鑽铁鐵铃鈴铜銅铭銘银銀铸鑄铺鋪链鏈销銷锁鎖锋鋒错錯锡錫锦錦键鍵锻鍛镇鎮镜鏡闪閃闭閉闯闖闰閏闲閒闷悶闹鬧阁閣阅閱阔闊阳陽阴陰阵陣阶階际際陆陸陈陳险險随隨隐隱雾霧静靜韦韋韩韓韵韻页頁顶頂项項顺順须須顽頑顾顧顿頓颁頒颂頌预預领領颇頗颈頸频頻颗顆题題颜顏额額颠顛风風飘飄飞飛饥飢饭飯饮飲饰飾饱飽饲飼饼餅馆館马馬驭馭驰馳驱驅驳駁驻駐驾駕验驗骑騎骗騙骚騷骤驟鱼魚鲁魯鲜鮮鸟鳥鸡雞鸣鳴鸭鴨鸿鴻鹅鵝鹤鶴鹰鷹盐鹽麦麥黄黃齐齊齿齒龄齡龙龍龟龜" +
  "恶惡个個帮幫备備币幣惨慘仓倉层層厂廠彻徹尘塵惩懲冲衝丑醜带帶东東栋棟冻凍斗鬥赌賭吨噸夺奪饿餓尔爾阀閥坟墳奋奮愤憤枫楓冯馮妇婦盖蓋岗崗够夠归歸柜櫃恒恆壶壺怀懷伙夥积積夹夾荐薦舰艦鉴鑒奖獎酱醬脚腳届屆惊驚决決壳殼夸誇宽寬况況旷曠亏虧腊臘蜡蠟栏欄懒懶隶隸怜憐帘簾刘劉垄壟卢盧芦蘆乱亂萝蘿锣鑼妈媽玛瑪蚂螞骂罵吗嗎么麼庙廟亩畝宁寧苹蘋朴樸启啟弃棄枪槍墙牆抢搶乔喬侨僑鹊鵲饶饒锐銳赛賽纱紗刹剎晒曬陕陝审審婶嬸肾腎尸屍驶駛属屬竖豎帅帥丝絲颂頌孙孫笋筍态態厅廳烃烴头頭图圖团團驼駝椭橢袜襪弯彎伪偽纬緯喂餵吴吳虾蝦峡峽吓嚇纤纖咸鹹县縣宪憲馅餡乡鄉携攜泄洩泻瀉绣繡锈鏽学學寻尋亚亞鸦鴉杨楊窑窯谣謠忆憶婴嬰蝇蠅哟喲佣傭陨隕晕暈枣棗侦偵挣掙钟鍾轴軸嘱囑贮貯驻駐砖磚赚賺桩樁妆妝壮壯坠墜缀綴准準兹茲踪蹤";

const SIMP_TO_TRAD_MAP: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (let i = 0; i < SIMP_TO_TRAD_PAIRS.length - 1; i += 2) {
    const s = SIMP_TO_TRAD_PAIRS[i];
    const t = SIMP_TO_TRAD_PAIRS[i + 1];
    if (s !== t && !m[s]) m[s] = t;
  }
  return m;
})();

const TRAD_TO_SIMP_MAP: Record<string, string> = (() => {
  const m: Record<string, string> = { 呪: "咒", 罣: "挂" };
  for (let i = 0; i < SIMP_TO_TRAD_PAIRS.length - 1; i += 2) {
    const s = SIMP_TO_TRAD_PAIRS[i];
    const t = SIMP_TO_TRAD_PAIRS[i + 1];
    if (s !== t && !m[t]) m[t] = s;
  }
  return m;
})();

/** Quy đổi chữ Hán Giản thể sang Phồn thể để khớp chuẩn văn bản CBETA. */
export function simpToTrad(input: string): string {
  const s = String(input || "");
  if (!/[\u3400-\u9fff]/.test(s)) return s;
  let out = "";
  for (const ch of s) {
    out += SIMP_TO_TRAD_MAP[ch] || ch;
  }
  return out;
}

/** Quy đổi chữ Hán Phồn thể sang Giản thể để người đọc tùy chọn ngay trên trang đọc kinh. */
export function tradToSimp(input: string): string {
  const s = String(input || "");
  if (!/[\u3400-\u9fff]/.test(s)) return s;
  let out = "";
  for (const ch of s) {
    out += TRAD_TO_SIMP_MAP[ch] || ch;
  }
  return out;
}

/** Chuẩn hoá văn bản tìm kiếm đa ngữ: Devanāgarī -> IAST, Hán Giản thể -> Phồn thể, bỏ dấu Việt/Pāli/Phạn. */
export function normalizeSearchText(input: string): string {
  return stripDiacritics(simpToTrad(devanagariToIast(input)));
}

/** Kiểm tra chuỗi có chứa chữ Hán (CJK) hay không. */
export function hasCjk(input: string): boolean {
  return /[\u3400-\u9fff]/.test(input);
}

/** Kiểm tra chuỗi có chứa chữ Devanāgarī (Phạn/Pāli) hay không. */
export function hasDevanagari(input: string): boolean {
  return /[\u0900-\u097F]/.test(input);
}
