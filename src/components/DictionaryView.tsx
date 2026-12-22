"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Volume2, Square, Plus, BookOpen, Copy, Search } from "lucide-react";
import { iastToDevanagari, normalizeSearchText, tradToSimp } from "@/lib/indic";
import { tx, useUiLang } from "@/lib/ui-i18n";
import { prepareIndicPayload } from "./AudioPlayerBar";
import { EditModal } from "./EditModal";
import type { AudioLang, MemberAccount, TueMinhDatabase, UILang } from "@/types/tueminh";

const DICT_TOPIC_I18N: Record<string, { en: string; zh: string }> = {
  "Tất cả": { en: "All", zh: "全部" },
  "Bát-nhã & Trung Quán": { en: "Prajñāpāramitā & Madhyamaka", zh: "般若與中觀" },
  "Giáo lý Cốt lõi": { en: "Core Teachings", zh: "核心教理" },
  "Nhân danh & Địa danh": { en: "Names & Places", zh: "人名與地名" },
  "Thực hành & Thiền quán": { en: "Practice & Meditation", zh: "修行與禪觀" },
  "Tịnh Độ": { en: "Pure Land", zh: "淨土" },
  "Tịnh Độ Tông": { en: "Pure Land School", zh: "淨土宗" },
  "Thiền tông": { en: "Chan / Zen", zh: "禪宗" },
  "Thiền học & Thực hành": { en: "Meditation & Practice", zh: "禪學與實修" },
  "Duy Thức": { en: "Yogācāra", zh: "唯識" },
  "Giới luật": { en: "Vinaya & Precepts", zh: "戒律" },
  "Nghiên cứu Kinh điển": { en: "Scriptural Studies", zh: "經典研究" },
};

function translateDictTopic(uiLang: UILang, topic: string): string {
  if (uiLang === "vi") return topic;
  const hit = DICT_TOPIC_I18N[topic];
  if (hit) return uiLang === "en" ? hit.en : hit.zh;
  return topic;
}

interface DictionaryViewProps {
  adminArea?: boolean;
  db: TueMinhDatabase;
  initialQuery: string;
  user: MemberAccount | null;
  onJumpSutra: (sid: string, pid?: string) => void;
  onRunSearch: (q: string) => void;
  onDbUpdated: (db: TueMinhDatabase) => void;
  onOpenAuth: () => void;
  showToast: (msg: string) => void;
}

export function DictionaryView({
  adminArea = false,
  db,
  initialQuery,
  user,
  onJumpSutra,
  onRunSearch,
  onDbUpdated,
  onOpenAuth,
  showToast,
}: DictionaryViewProps) {
  const [uiLang] = useUiLang();
  const [query, setQuery] = useState(initialQuery || "");
  const [langFilter, setLangFilter] = useState<"all" | "vi" | "en" | "pali" | "sanskrit" | "zh">("all");
  const [topicFilter, setTopicFilter] = useState("Tất cả");
  const [selectedId, setSelectedId] = useState(db.dictionary[0]?.id || "");
  const [mobileDetailOpen, setMobileDetailOpen] = useState(Boolean(initialQuery));
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(false);
  const canEdit = adminArea && (user?.role === "admin" || user?.role === "editor");

  // Add entry state
  const [inVn, setInVn] = useState("");
  const [inEn, setInEn] = useState("");
  const [inPali, setInPali] = useState("");
  const [inSkt, setInSkt] = useState("");
  const [inHan, setInHan] = useState("");
  const [inTopic, setInTopic] = useState("Giáo lý Cốt lõi");
  const [inDef, setInDef] = useState("");

  // Pāli & Sanskrit Audio Studio state
  const [indicLang, setIndicLang] = useState<"pali" | "sanskrit">("pali");
  const [indicText, setIndicText] = useState("Namo tassa bhagavato arahato sammāsambuddhassa. Evaṃ me sutaṃ.");

  const topics = useMemo(
    () => ["Tất cả", ...Array.from(new Set(db.dictionary.map((d) => d.topic || "Giáo lý Cốt lõi")))],
    [db.dictionary]
  );

  // B18: Xếp hạng mục từ khớp tên/đầu đề lên trước, có hỗ trợ lọc Tiếng Việt ("vi")
  const filtered = useMemo(() => {
    const qn = normalizeSearchText(query.trim());
    const matched = db.dictionary.filter((d) => {
      if (topicFilter !== "Tất cả" && d.topic !== topicFilter) return false;
      if (!qn) return true;
      if (langFilter === "vi") return normalizeSearchText(`${d.hv} ${d.vn}`).includes(qn);
      if (langFilter === "en") return normalizeSearchText(d.en).includes(qn);
      if (langFilter === "pali") return normalizeSearchText(d.pali).includes(qn);
      if (langFilter === "sanskrit") return normalizeSearchText(d.sanskrit).includes(qn);
      if (langFilter === "zh") return normalizeSearchText(`${d.han} ${d.hanSimp || tradToSimp(d.han)} ${d.hv}`).includes(qn);
      return normalizeSearchText(`${d.hv} ${d.han} ${d.hanSimp || tradToSimp(d.han)} ${d.pali} ${d.sanskrit} ${d.en} ${d.vn}`).includes(qn);
    });
    if (!qn) return matched;

    const scoreEntry = (d: (typeof db.dictionary)[number]): number => {
      const hv = normalizeSearchText(d.hv);
      const hvMain = hv.split("(")[0].trim();
      const han = normalizeSearchText(`${d.han} ${d.hanSimp || tradToSimp(d.han)}`);
      const pali = normalizeSearchText(d.pali);
      const skt = normalizeSearchText(d.sanskrit);
      const en = normalizeSearchText(d.en);
      if (hv === qn || hvMain === qn || pali === qn || skt === qn || en === qn || han === qn) return 100;
      if (hv.startsWith(qn) || pali.startsWith(qn) || skt.startsWith(qn) || en.startsWith(qn)) return 85;
      if (` ${hv} `.includes(` ${qn} `) || ` ${pali} `.includes(` ${qn} `) || ` ${skt} `.includes(` ${qn} `) || ` ${en} `.includes(` ${qn} `)) return 70;
      if (hv.includes(qn) || pali.includes(qn) || skt.includes(qn) || en.includes(qn) || han.includes(qn)) return 55;
      return 20;
    };

    return [...matched].sort((a, b) => scoreEntry(b) - scoreEntry(a));
  }, [db.dictionary, query, langFilter, topicFilter]);

  // B18: Khi gõ từ mới hoặc đổi bộ lọc, ô giải nghĩa tự động chuyển sang mục đứng đầu kết quả
  useEffect(() => {
    if (filtered.length > 0) {
      setSelectedId(filtered[0].id);
    }
  }, [query, langFilter, topicFilter, filtered]);

  const activeEntry = filtered.find((d) => d.id === selectedId) || filtered[0] || null;

  const speakTerm = (lang: AudioLang, rawText: string, rate = 0.9) => {
    if (!rawText) return;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const payload = prepareIndicPayload(lang, rawText);
        const u = new SpeechSynthesisUtterance(payload.text);
        u.lang = payload.langCode;
        u.rate = rate;
        if (payload.voice) u.voice = payload.voice;
        window.speechSynthesis.speak(u);
        showToast(`🔊 Đang phát âm (${lang.toUpperCase()}): “${rawText.slice(0, 44)}”`);
        return;
      } catch {
        // ignore
      }
    }
    showToast(`Chuyển tự Devanāgarī: ${iastToDevanagari(rawText)}`);
  };

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    showToast("Đã dừng đọc âm thanh.");
  };

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || (user.role !== "admin" && user.role !== "editor")) {
      showToast("Cần đăng nhập Admin / Dịch giả để thêm mục từ mới!");
      onOpenAuth();
      return;
    }
    const res = await fetch("/api/dictionary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hv: inVn,
        en: inEn,
        pali: inPali,
        sanskrit: inSkt,
        han: inHan,
        topic: inTopic,
        vn: inDef,
        authorName: user.name,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Lỗi thêm mục từ");
      return;
    }
    onDbUpdated(data.db);
    setSelectedId(data.entry.id);
    setInVn("");
    setInEn("");
    setInPali("");
    setInSkt("");
    setInHan("");
    setInDef("");
    setShowAdd(false);
    showToast(`Đã lưu “${data.entry.hv}” vào Tuệ Minh Phật Học Đại Từ Điển!`);
  };

  const sendEntry = async (method: "PUT" | "DELETE", payload: Record<string, string>) => {
    const res = await fetch("/api/dictionary", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Chưa lưu được, vui lòng thử lại.");
      return false;
    }
    onDbUpdated(data.db);
    showToast(method === "PUT" ? "Đã lưu thay đổi." : "Đã xoá mục từ.");
    return true;
  };

  return (
    <div className="max-w-[1340px] w-full mx-auto px-4 py-5 space-y-5 text-xs">
      {/* Header & Search Bar */}
      <div className="rounded-xl bg-white border border-[#5F3D23] p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-[#5F3D23]">
          <div>
            <span className="px-2 py-0.5 rounded bg-[#432817] text-[#F2BE5C] font-bold uppercase text-[10px]">
              {tx(uiLang, "Từ điển Đa ngữ 5 Ngôn ngữ · Kèm Đọc Âm Thanh", "5-Language Buddhist Dictionary · Audio Included", "五語佛學辭典 · 附發音朗讀")}
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold sutra-serif text-[#F3E6CC] mt-1">
              {tx(
                uiLang,
                "Tuệ Minh Phật Học Đại Từ Điển (Anh, Pāli, Phạn, Trung → Tiếng Việt)",
                "Tue Minh Great Buddhist Dictionary (English, Pāli, Sanskrit, Chinese, Vietnamese)",
                "慧明佛學大辭典（英、巴利、梵、中、越對照）"
              )}
            </h1>
          </div>
          {canEdit && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Thêm mục từ mới (Admin)
          </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-2">
          <div className="relative flex-1 min-w-0">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tx(uiLang, "Tra từ Việt, Hán, Pāli, Phạn, Anh...", "Search Vi, Zh, Pāli, Sanskrit, En...", "查詢越、漢、巴利、梵、英詞彙...")}
              className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] text-sm focus:outline-none focus:ring-2 focus:ring-[#8E1B22]"
            />
          </div>
          <div className="flex flex-wrap rounded-lg border border-[#5F3D23] bg-[#2A170D] p-0.5 gap-0.5">
            {(
              [
                ["all", tx(uiLang, "Tất cả", "All", "全部")],
                ["vi", tx(uiLang, "Việt", "Vietnamese", "越文")],
                ["en", tx(uiLang, "Anh", "English", "英文")],
                ["pali", "Pāli"],
                ["sanskrit", tx(uiLang, "Phạn", "Sanskrit", "梵文")],
                ["zh", tx(uiLang, "Trung", "Chinese", "中文")],
              ] as [typeof langFilter, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setLangFilter(k)}
                className={`px-3 min-h-[44px] sm:min-h-[36px] rounded font-bold cursor-pointer ${
                  langFilter === k ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[#CFB48E] font-semibold">{tx(uiLang, "Tra nhanh:", "Quick lookup:", "快速查詢：")}</span>
          {["Emptiness", "Paññā", "Śūnyatā", "四聖諦", "Mindfulness", "Anattā", "Kullūpama"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setLangFilter("all");
                setTopicFilter("Tất cả");
                setQuery(c);
                setMobileDetailOpen(true);
              }}
              className="px-3 min-h-[44px] sm:min-h-[32px] rounded-full bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer pali-text"
            >
              {c}
            </button>
          ))}
        </div>

        {/* Admin Add Entry Form */}
        {showAdd && (
          <form onSubmit={handleAddEntry} className="pt-3 border-t border-[#5F3D23] space-y-2.5">
            <div className="font-bold text-[#F2BE5C]">Biên soạn mục từ mới (Tự động lưu CSDL &amp; đồng bộ Trình đọc)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              <input required value={inVn} onChange={(e) => setInVn(e.target.value)} placeholder="Tiếng Việt / Hán Việt *" className="px-2.5 py-1.5 rounded border border-[#5F3D23]" />
              <input required value={inEn} onChange={(e) => setInEn(e.target.value)} placeholder="Tiếng Anh *" className="px-2.5 py-1.5 rounded border border-[#5F3D23]" />
              <input value={inPali} onChange={(e) => setInPali(e.target.value)} placeholder="Tiếng Pāli" className="px-2.5 py-1.5 rounded border border-[#5F3D23]" />
              <input value={inSkt} onChange={(e) => setInSkt(e.target.value)} placeholder="Tiếng Phạn (Sanskrit)" className="px-2.5 py-1.5 rounded border border-[#5F3D23]" />
              <input required value={inHan} onChange={(e) => setInHan(e.target.value)} placeholder="Tiếng Trung *" className="px-2.5 py-1.5 rounded border border-[#5F3D23] han-text" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <select value={inTopic} onChange={(e) => setInTopic(e.target.value)} className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#5F3D23]">
                <option>Giáo lý Cốt lõi</option>
                <option>Bát-nhã &amp; Trung Quán</option>
                <option>Thực hành &amp; Thiền quán</option>
                <option>Nhân danh &amp; Địa danh</option>
              </select>
              <input required value={inDef} onChange={(e) => setInDef(e.target.value)} placeholder="Giải nghĩa Tiếng Việt học thuật *" className="sm:col-span-7 px-2.5 py-1.5 rounded border border-[#5F3D23]" />
              <button type="submit" className="sm:col-span-2 py-1.5 rounded bg-[#8E1B22] text-white font-bold cursor-pointer">
                Lưu mục từ
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Topic Pills */}
      <div className="flex flex-wrap justify-between items-center gap-2 bg-white px-4 py-2.5 rounded-xl border border-[#5F3D23]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-[#CFB48E]">{tx(uiLang, "Chủ đề:", "Topic:", "主題：")}</span>
          {topics.map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setTopicFilter(tp)}
              className={`px-3 min-h-[44px] sm:min-h-[32px] rounded-full border cursor-pointer ${
                topicFilter === tp
                  ? "bg-[#8E1B22] text-white border-[#E0A94A] font-bold"
                  : "bg-[#2A170D] border-[#5F3D23] hover:border-[#E0A94A]"
              }`}
            >
              {translateDictTopic(uiLang, tp)}
            </button>
          ))}
        </div>
        <span className="text-[#CFB48E] font-semibold">
          {tx(uiLang, `Hiển thị ${filtered.length} / ${db.dictionary.length} mục từ`, `Showing ${filtered.length} / ${db.dictionary.length} entries`, `顯示 ${filtered.length} / ${db.dictionary.length} 筆詞條`)}
        </span>
      </div>

      {/* Master-Detail Dictionary (D5: trên điện thoại bấm mục từ thấy nghĩa ngay + nút quay lại danh sách) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <aside
          className={`${
            mobileDetailOpen ? "hidden lg:block" : "block"
          } lg:col-span-4 rounded-xl bg-white border border-[#5F3D23] p-3 space-y-2 lg:max-h-[560px] lg:overflow-y-auto`}
        >
          <div className="font-extrabold text-[#F2BE5C] uppercase pb-1.5 border-b border-[#5F3D23]">
            {tx(uiLang, "Danh mục Thuật ngữ", "Glossary Entries", "佛學詞目列表")}
          </div>
          {filtered.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setSelectedId(d.id);
                setMobileDetailOpen(true);
                if (typeof window !== "undefined" && window.innerWidth < 1024) {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={`w-full text-left p-3 min-h-[44px] rounded-lg border transition cursor-pointer ${
                activeEntry?.id === d.id
                  ? "border-[#E0A94A] bg-[#432817]"
                  : "border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A]"
              }`}
            >
              <div className="flex justify-between items-baseline gap-2">
                <strong className="text-sm text-[#F2BE5C]">{d.hv}</strong>
                <span className="han-text font-semibold">{d.han}</span>
              </div>
              {((d.pali && d.pali !== "—") || (d.sanskrit && d.sanskrit !== "—")) && (
                <div className="pali-text text-[#CFB48E] truncate mt-0.5">
                  {d.pali && d.pali !== "—" ? `Pāli: ${d.pali}` : ""}
                  {d.pali && d.pali !== "—" && d.sanskrit && d.sanskrit !== "—" ? " · " : ""}
                  {d.sanskrit && d.sanskrit !== "—" ? `${tx(uiLang, "Phạn", "Sanskrit", "梵文")}: ${d.sanskrit}` : ""}
                </div>
              )}
              {d.en && d.en !== "—" && <div className="italic text-[#CFB48E] truncate">EN: {d.en}</div>}
            </button>
          ))}
        </aside>

        <div
          className={`${
            mobileDetailOpen ? "block" : "hidden lg:block"
          } lg:col-span-8 rounded-xl bg-white border border-[#5F3D23] p-4 sm:p-5 space-y-4`}
        >
          <button
            type="button"
            onClick={() => setMobileDetailOpen(false)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#FAF4E8] text-[#8E1B22] font-bold text-sm cursor-pointer"
          >
            {tx(uiLang, `← Quay lại danh sách (${filtered.length})`, `← Back to list (${filtered.length})`, `← 返回詞表（${filtered.length}）`)}
          </button>
          {activeEntry ? (
            <>
              <div className="flex flex-wrap justify-between items-start gap-2 pb-3 border-b border-[#5F3D23]">
                <div>
                  <span className="px-2 py-0.5 rounded-full bg-[#432817] text-[#F2BE5C] font-bold">
                    {translateDictTopic(uiLang, activeEntry.topic)}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold sutra-serif text-[#F3E6CC] mt-1">{activeEntry.hv}</h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {canEdit && (
                    <>
                      <button type="button" onClick={() => setEditing(true)} className="px-3 min-h-[44px] sm:min-h-[34px] rounded border border-[#E0A94A] font-bold cursor-pointer">
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Xoá hẳn mục từ “${activeEntry.hv}”? Không lấy lại được.`)) {
                            sendEntry("DELETE", { id: activeEntry.id });
                          }
                        }}
                        className="px-3 min-h-[44px] sm:min-h-[34px] rounded border border-red-400 text-red-300 font-bold cursor-pointer"
                      >
                        Xoá
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const txt = `${activeEntry.hv} | Trung: ${activeEntry.han} | Pāli: ${activeEntry.pali} | Phạn: ${activeEntry.sanskrit} | Anh: ${activeEntry.en}\nNghĩa: ${activeEntry.vn}`;
                      navigator.clipboard?.writeText(txt).catch(() => {});
                      showToast(tx(uiLang, "Đã sao chép mục từ 5 ngôn ngữ!", "Copied 5-language entry!", "已複製五語詞條！"));
                    }}
                    className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[34px] rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> {tx(uiLang, "Sao chép", "Copy", "複製")}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunSearch(activeEntry.hv.split(" (")[0])}
                    className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[34px] rounded bg-[#8E1B22] text-white font-bold cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" /> {tx(uiLang, "Tìm trong Đại Tạng Kinh", "Search in Canon", "於大藏經檢索")}
                  </button>
                </div>
              </div>

              {/* 4 Source Languages + Pronunciation Buttons + Devanāgarī */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#CFB48E]">{tx(uiLang, "Tiếng Trung (Phồn · Giản)", "Chinese (Traditional · Simplified)", "中文（繁體 · 簡體）")}</span>
                    <button
                      type="button"
                      onClick={() => speakTerm("zh", activeEntry.han.split("・")[0])}
                      className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[36px] rounded bg-[#8E1B22]/15 text-[#F2BE5C] font-bold hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> {tx(uiLang, "Nghe", "Listen", "朗讀")}
                    </button>
                  </div>
                  {(() => {
                    const simp = tradToSimp(activeEntry.han || activeEntry.hanSimp || "");
                    return (
                      <div className="han-text text-base font-bold text-[#F2BE5C]">
                        <span>{tx(uiLang, "Phồn:", "Trad:", "繁：")} {activeEntry.han}</span>
                        <span className="mx-1.5 text-[#CFB48E]">·</span>
                        <span>{tx(uiLang, "Giản:", "Simp:", "簡：")} {simp}</span>
                      </div>
                    );
                  })()}
                </div>

                {activeEntry.en && activeEntry.en !== "—" && (
                  <div className="p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[#CFB48E]">{tx(uiLang, "Tiếng Anh (English)", "English", "英文")}</span>
                      <button
                        type="button"
                        onClick={() => speakTerm("en", activeEntry.en.split("·")[0].trim())}
                        className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[36px] rounded bg-[#8E1B22]/15 text-[#F2BE5C] font-bold hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> {tx(uiLang, "Nghe", "Listen", "朗讀")}
                      </button>
                    </div>
                    <div className="text-sm font-bold">{activeEntry.en}</div>
                  </div>
                )}

                {activeEntry.pali && activeEntry.pali !== "—" && (
                  <div className="p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[#CFB48E]">{tx(uiLang, "Tiếng Pāli (Nam truyền)", "Pāli (Theravāda)", "巴利語（南傳）")}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const w = activeEntry.pali.split("(")[0].trim();
                          setIndicLang("pali");
                          setIndicText(w);
                          speakTerm("pali", w, 0.88);
                        }}
                        className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[36px] rounded bg-[#D97706]/15 text-[#F0A94B] font-bold hover:bg-[#D97706] hover:text-white cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> {tx(uiLang, "Nghe Pāli", "Listen Pāli", "巴利發音")}
                      </button>
                    </div>
                    <div className="pali-text text-sm font-bold italic">{activeEntry.pali}</div>
                    <div className="text-[#F2BE5C] font-semibold">
                      Devanāgarī: {iastToDevanagari(activeEntry.pali.split("(")[0].trim())}
                    </div>
                  </div>
                )}

                {activeEntry.sanskrit && activeEntry.sanskrit !== "—" && (
                  <div className="p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[#CFB48E]">{tx(uiLang, "Tiếng Phạn (Sanskrit)", "Sanskrit", "梵文（Sanskrit）")}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const w = activeEntry.sanskrit.split("(")[0].trim();
                          setIndicLang("sanskrit");
                          setIndicText(w);
                          speakTerm("sanskrit", w, 0.88);
                        }}
                        className="inline-flex items-center gap-1 px-3 min-h-[44px] sm:min-h-[36px] rounded bg-[#8E1B22]/15 text-[#F2BE5C] font-bold hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> {tx(uiLang, "Nghe Phạn", "Listen Sanskrit", "梵文發音")}
                      </button>
                    </div>
                    <div className="pali-text text-sm font-bold italic">{activeEntry.sanskrit}</div>
                    <div className="text-[#F2BE5C] font-semibold">
                      Devanāgarī: {iastToDevanagari(activeEntry.sanskrit.split("(")[0].trim())}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <h3 className="font-extrabold uppercase tracking-wide text-[#F2BE5C]">
                  {tx(uiLang, "Giải nghĩa Tiếng Việt (Tuệ Minh Phật Học Đại Từ Điển)", "Definition (Tue Minh Great Buddhist Dictionary)", "釋義（慧明佛學大辭典）")}
                </h3>
                <p className="sutra-serif text-sm sm:text-base leading-relaxed">{activeEntry.vn}</p>
              </div>

              {activeEntry.etymology && (
                <div className="p-3.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
                  <div className="font-bold text-[#F3E6CC]">
                    {tx(uiLang, "Ngữ nguyên và đối chiếu Nam truyền, Bắc truyền", "Etymology & Theravāda, Mahāyāna Comparison", "語源與南北傳對照")}
                  </div>
                  <p className="text-[#CFB48E] leading-relaxed">{activeEntry.etymology}</p>
                </div>
              )}

              <div className="pt-2 border-t border-[#5F3D23] space-y-2">
                <div className="font-bold">
                  {tx(uiLang, "Kinh chứng liên kết trực tiếp trong Đại Tạng Kinh:", "Direct Scripture Citations:", "大藏經出處連結：")}
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeEntry.refs.length ? (
                    activeEntry.refs.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onJumpSutra(r.sutraId, r.paraId)}
                        className="inline-flex items-center gap-1.5 px-3 min-h-[44px] sm:min-h-[34px] rounded-lg bg-[#432817] text-[#F2BE5C] border border-[#E0A94A]/30 font-semibold hover:bg-[#8E1B22] hover:text-white transition cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> {r.label}
                      </button>
                    ))
                  ) : (
                    <span className="text-[#CFB48E]">
                      {tx(uiLang, "Nhấn “Tìm trong Đại Tạng Kinh” để tra toàn bộ xuất hiện.", "Click “Search in Canon” to view all occurrences.", "點選「於大藏經檢索」即可瀏覽全部出處。")}
                    </span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-[#CFB48E]">
              {tx(uiLang, "Không tìm thấy mục từ phù hợp.", "No matching entries found.", "查無符合詞條。")}
            </div>
          )}
        </div>
      </div>

      {/* PĀLI & SANSKRIT AUDIO PRONUNCIATION & CHANTING STUDIO */}
      <div className="rounded-xl bg-white border-2 border-[#E0A94A]/40 p-5 space-y-3.5 shadow-xs">
        <div className="flex flex-wrap justify-between items-center gap-2 pb-2.5 border-b border-[#5F3D23]">
          <div>
            <span className="px-2 py-0.5 rounded bg-[#8E1B22] text-white font-bold uppercase text-[10px]">
              {tx(uiLang, "Phòng Tập Đọc & Tụng Pāli, Phạn (IAST ↔ Devanāgarī)", "Pāli & Sanskrit Pronunciation Practice Room", "巴利與梵語朗讀練習室")}
            </span>
            <h2 className="text-base font-extrabold sutra-serif text-[#F3E6CC] mt-1">
              {tx(uiLang, "Công Cụ Đọc Âm Thanh Tiếng Pāli & Tiếng Phạn (Sanskrit)", "Pāli & Sanskrit Audio Pronunciation Tool", "巴利語與梵語語音朗讀工具")}
            </h2>
          </div>
          <div className="inline-flex rounded-lg border border-[#5F3D23] bg-[#2A170D] p-0.5">
            <button
              type="button"
              onClick={() => setIndicLang("pali")}
              className={`px-3 min-h-[44px] sm:min-h-[34px] rounded font-bold cursor-pointer ${
                indicLang === "pali" ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
              }`}
            >
              ☸ {tx(uiLang, "Tiếng Pāli", "Pāli", "巴利語")}
            </button>
            <button
              type="button"
              onClick={() => setIndicLang("sanskrit")}
              className={`px-3 min-h-[44px] sm:min-h-[34px] rounded font-bold cursor-pointer ${
                indicLang === "sanskrit" ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
              }`}
            >
              🕉 {tx(uiLang, "Tiếng Phạn (Sanskrit)", "Sanskrit", "梵文")}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 space-y-2.5">
            <textarea
              rows={3}
              value={indicText}
              onChange={(e) => setIndicText(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#5F3D23] bg-[#2A170D] pali-text text-sm focus:outline-none focus:ring-2 focus:ring-[#8E1B22]"
            />
            <div className="flex flex-wrap gap-1.5">
              {[
                { l: "pali" as const, lbl: "Pāli: Namo tassa…", txt: "Namo tassa bhagavato arahato sammāsambuddhassa." },
                { l: "pali" as const, lbl: "Pāli: Evaṃ me sutaṃ", txt: "Evaṃ me sutaṃ. Ekaṃ samayaṃ bhagavā sāvatthiyaṃ viharati." },
                { l: "sanskrit" as const, lbl: tx(uiLang, "Phạn: Chú Tâm Kinh", "Sanskrit: Heart Mantra", "梵文：心經咒"), txt: "Gate gate pāragate pārasaṃgate bodhi svāhā." },
                { l: "sanskrit" as const, lbl: tx(uiLang, "Phạn: Ưng vô sở trụ", "Sanskrit: Non-abiding", "梵文：應無所住"), txt: "Apratiṣṭhitaṃ cittam utpādayitavyam." },
              ].map((s) => (
                <button
                  key={s.lbl}
                  type="button"
                  onClick={() => {
                    setIndicLang(s.l);
                    setIndicText(s.txt);
                    speakTerm(s.l, s.txt, 0.88);
                  }}
                  className="px-3 min-h-[44px] sm:min-h-[32px] rounded-full bg-[#2A170D] border border-[#5F3D23] hover:border-[#E0A94A] cursor-pointer pali-text"
                >
                  {s.lbl}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => speakTerm(indicLang, indicText, 0.95)}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" /> {tx(uiLang, "Đọc chuẩn học thuật (0.95x)", "Normal speed (0.95x)", "標準語速朗讀 (0.95x)")}
              </button>
              <button
                type="button"
                onClick={() => speakTerm(indicLang, indicText, 0.74)}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold cursor-pointer"
              >
                ☸ {tx(uiLang, "Tụng đọc chậm (0.74x)", "Slow chanting (0.74x)", "慢速念誦 (0.74x)")}
              </button>
              <button
                type="button"
                onClick={stopSpeech}
                className="inline-flex items-center gap-1 px-3 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#2A170D] cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" /> {tx(uiLang, "Dừng", "Stop", "停止")}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-2.5">
            <div className="p-3.5 rounded-lg bg-[#432817] border border-[#E0A94A]/30 space-y-1">
              <div className="font-bold text-[#F2BE5C]">
                {tx(uiLang, "Chuyển tự tự động sang Devanāgarī (Cầu nối âm vị chuẩn Ấn Độ):", "Automatic Devanāgarī Transliteration:", "自動轉寫天城體（Devanāgarī）：")}
              </div>
              <div className="text-lg font-bold text-[#F3E6CC] leading-relaxed">{iastToDevanagari(indicText) || "—"}</div>
            </div>
          </div>
        </div>
      </div>
      {editing && activeEntry && (
        <EditModal
          title={`Sửa mục từ: ${activeEntry.hv}`}
          fields={[
            { key: "hv", label: "Tiếng Việt / Hán Việt", value: activeEntry.hv },
            { key: "en", label: "Tiếng Anh", value: activeEntry.en },
            { key: "pali", label: "Tiếng Pāli", value: activeEntry.pali },
            { key: "sanskrit", label: "Tiếng Phạn", value: activeEntry.sanskrit },
            { key: "han", label: "Tiếng Trung", value: activeEntry.han },
            { key: "topic", label: "Chủ đề", value: activeEntry.topic },
            { key: "vn", label: "Giải nghĩa", value: activeEntry.vn, rows: 4 },
          ]}
          onSave={(changed) => sendEntry("PUT", { id: activeEntry.id, ...changed })}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
