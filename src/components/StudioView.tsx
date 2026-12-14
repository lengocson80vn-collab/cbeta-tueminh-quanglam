"use client";

import React, { useEffect, useState } from "react";
import { Upload, CheckCircle2, Trash2 } from "lucide-react";
import { SAMPLE_DOCX_T0001 } from "@/lib/constants";
import { extractDocxParagraphs } from "@/lib/docx";
import type { MemberAccount, TueMinhDatabase } from "@/types/tueminh";

interface StudioViewProps {
  db: TueMinhDatabase;
  initialSutraId: string;
  initialTab: "repo" | "direct" | "docx" | "glossary";
  user: MemberAccount | null;
  onDbUpdated: (db: TueMinhDatabase) => void;
  onOpenSutra: (sid: string) => void;
  onOpenAuth: () => void;
  showToast: (msg: string) => void;
}

export function StudioView({
  db,
  initialSutraId,
  initialTab,
  user,
  onDbUpdated,
  onOpenSutra,
  onOpenAuth,
  showToast,
}: StudioViewProps) {
  const sutras = Object.values(db.sutras);
  const [tab, setTab] = useState<"repo" | "direct" | "docx" | "glossary">(initialTab);
  const [sutraId, setSutraId] = useState(initialSutraId || sutras[0]?.id || "T0001");
  const sutra = db.sutras[sutraId] || sutras[0];

  const [verLabel, setVerLabel] = useState(`Bản dịch ${user?.name || "Thầy Thích Quảng Lâm"} (Tuệ Minh 2026.1)`);
  const [verTranslator, setVerTranslator] = useState(user?.name || "Thầy Thích Quảng Lâm");
  const [draftParas, setDraftParas] = useState<Record<string, { text: string; note?: string }>>({});
  const [docxAligned, setDocxAligned] = useState<Record<string, string> | null>(null);
  const [docxFileName, setDocxFileName] = useState("");
  const [pipelineMsg, setPipelineMsg] = useState<string | null>(null);

  // Ingest New Sutra Form
  const [ingId, setIngId] = useState("T0366");
  const [ingCat, setIngCat] = useState("06");
  const [ingTitleVn, setIngTitleVn] = useState("Kinh Phật Thuyết A Di Đà");
  const [ingTitleHan, setIngTitleHan] = useState("佛說阿彌陀經");
  const [ingTrans, setIngTrans] = useState("Cưu-ma-la-thập (Diêu Tần)");
  const [ingHan, setIngHan] = useState(
    "爾時，佛告長老舍利弗：「從是西方，過十萬億佛土，有世界名曰極樂，其土有佛，號阿彌陀，今現在說法。」"
  );
  const [ingHv, setIngHv] = useState(
    "Nhĩ thời, Phật cáo Trưởng lão Xá-lợi-phất: “Tùng thị tây phương, quá thập vạn ức Phật độ, hữu thế giới danh viết Cực Lạc, kỳ độ hữu Phật, hiệu A Di Đà, kim hiện tại thuyết pháp.”"
  );
  const [ingVn, setIngVn] = useState(
    "Bấy giờ, Đức Phật bảo Trưởng lão Xá-lợi-phất: “Từ đây đi về phương Tây, qua mười vạn ức cõi Phật, có một thế giới tên là Cực Lạc. Trong cõi ấy có Đức Phật hiệu A Di Đà, hiện đang thuyết pháp.”"
  );
  const [ingAutoSocial, setIngAutoSocial] = useState(true);

  // Glossary form
  const [glHan, setGlHan] = useState("");
  const [glHv, setGlHv] = useState("");
  const [glVn, setGlVn] = useState("");
  const [glNote, setGlNote] = useState("");

  useEffect(() => {
    const existing = sutra.translations[0];
    const next: Record<string, { text: string; note?: string }> = {};
    sutra.paragraphs.forEach((p) => {
      next[p.id] = existing?.paragraphs[p.id] || { text: "", note: "" };
    });
    setDraftParas(next);
  }, [sutra]);

  const publishTranslation = async (overrideParas?: Record<string, { text: string; note?: string }>, customLabel?: string) => {
    if (!user || (user.role !== "admin" && user.role !== "editor")) {
      showToast("Cần đăng nhập Admin / Dịch giả để công bố bản dịch lên Kho!");
      onOpenAuth();
      return;
    }
    const res = await fetch("/api/sutras", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "publish_translation",
        sutraId: sutra.id,
        versionId: "new",
        label: customLabel || verLabel,
        translator: verTranslator,
        release: "Tuệ Minh 2026.1",
        paragraphs: overrideParas || draftParas,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Lỗi công bố bản dịch");
      return;
    }
    onDbUpdated(data.db);
    setPipelineMsg(`Đã công bố bản dịch cho ${sutra.id} (${sutra.titleVn}) → Tự động phân phối vào 6 chế độ Chọn kinh, Tìm kiếm & Trình đọc!`);
    showToast(`Đã lưu và phân phối bản dịch ${sutra.id} thành công!`);
  };

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.role !== "admin") {
      showToast("Cần đăng nhập quyền Admin để đưa kinh mới vào Kho!");
      onOpenAuth();
      return;
    }
    const res = await fetch("/api/sutras", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ingest",
        id: ingId,
        categoryId: ingCat,
        titleVn: ingTitleVn,
        titleHan: ingTitleHan,
        translator: ingTrans,
        han: ingHan,
        hv: ingHv,
        vn: ingVn,
        autoSocial: ingAutoSocial,
        publisherName: user.name,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Không thể nhập kinh");
      return;
    }
    onDbUpdated(data.db);
    setSutraId(data.sutra.id);
    setPipelineMsg(`Đã nhập Kho kinh mới ${data.sutra.id} (${data.sutra.titleVn}) kèm nền Hán–Việt → tự động vào Chọn kinh, Tìm kiếm & Hàng đợi MXH 3 ngữ!`);
    showToast(`Đã công bố ${data.sutra.id} lên Kho Dữ Liệu!`);
  };

  const handleDocxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const paras = await extractDocxParagraphs(f);
      const map: Record<string, string> = {};
      sutra.paragraphs.forEach((p, idx) => {
        map[p.id] = paras[idx] || "";
      });
      setDocxAligned(map);
      setDocxFileName(f.name);
      showToast(`Đã đọc ${paras.length} đoạn từ file Word “${f.name}”!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lỗi đọc file .docx");
    }
    e.target.value = "";
  };

  const loadSampleDocx = () => {
    setSutraId("T0001");
    const target = db.sutras["T0001"] || sutra;
    const map: Record<string, string> = {};
    target.paragraphs.forEach((p, idx) => {
      map[p.id] = SAMPLE_DOCX_T0001[idx] || "";
    });
    setDocxAligned(map);
    setDocxFileName("Truong_A_Ham_Q1.docx");
  };

  const handleAddGlossary = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_glossary", han: glHan, hv: glHv, vn: glVn, note: glNote }),
    });
    const data = await res.json();
    if (data.db) {
      onDbUpdated(data.db);
      setGlHan("");
      setGlHv("");
      setGlVn("");
      setGlNote("");
      showToast("Đã thêm thuật ngữ vào Bảng chuẩn 3 ngữ!");
    }
  };

  return (
    <div className="max-w-[1340px] w-full mx-auto px-4 py-5 space-y-4 text-xs">
      <div className="rounded-xl bg-white border border-[#5F3D23] p-4 flex flex-wrap justify-between items-center gap-3 shadow-xs">
        <div>
          <h1 className="text-lg font-extrabold sutra-serif text-[#F2BE5C]">
            Kho Dữ Liệu Trung Tâm &amp; Studio Biên Dịch Kinh Điển
          </h1>
          <p className="text-[#CFB48E]">
            Dịch trực tiếp hoặc tải lên file Word (.docx) kèm nền Hán–Việt → Hệ thống tự động đưa vào đúng 6 chế độ Chọn kinh, Tìm kiếm &amp; Trình đọc.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={sutraId} onChange={(e) => setSutraId(e.target.value)} className="px-3 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] font-semibold">
            {sutras.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} · {s.titleVn}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => publishTranslation()}
            className="px-4 py-1.5 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
          >
            Công bố &amp; Phân phối Kho
          </button>
        </div>
      </div>

      {pipelineMsg && (
        <div className="rounded-xl bg-[#432817] border border-[#E0A94A]/40 p-3.5 flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2 font-bold text-[#F2BE5C]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{pipelineMsg}</span>
          </div>
          <button type="button" onClick={() => onOpenSutra(sutra.id)} className="px-3 py-1 rounded bg-[#8E1B22] text-white font-bold cursor-pointer">
            Mở xem ngay trên Trình đọc ▸
          </button>
        </div>
      )}

      <div className="inline-flex rounded-lg border border-[#5F3D23] bg-white p-1 overflow-x-auto max-w-full">
        {(
          [
            ["repo", "1. Đưa kinh mới lên Kho"],
            ["direct", "2. Khung dịch trực tiếp (Pāli–Hán–Việt)"],
            ["docx", "3. Nhập file Word (.docx)"],
            ["glossary", "4. Bảng Thuật ngữ 3 ngữ"],
          ] as [typeof tab, string][]
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3 py-1.5 rounded-md font-bold whitespace-nowrap cursor-pointer ${
              tab === k ? "bg-[#8E1B22] text-white" : "text-[#CFB48E]"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === "repo" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl bg-white border border-[#5F3D23] p-4 space-y-2.5">
            <div className="font-extrabold text-sm text-[#F2BE5C] pb-2 border-b border-[#5F3D23]">
              Kinh đang lưu trữ bền vững trong Kho ({sutras.length} bộ)
            </div>
            {sutras.map((s) => (
              <div key={s.id} className="p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23] flex justify-between items-center gap-2">
                <div>
                  <span className="font-mono font-bold text-[#F2BE5C]">{s.id}</span> <strong>{s.titleVn}</strong>{" "}
                  <span className="han-text text-[#CFB48E]">{s.titleHan}</span>
                  <div className="text-[#CFB48E] mt-0.5">
                    {s.categoryName} · {s.translations.length} bản dịch Việt · {s.paragraphs.length} đoạn
                  </div>
                </div>
                <button type="button" onClick={() => onOpenSutra(s.id)} className="px-3 py-1 rounded bg-[#8E1B22] text-white font-semibold cursor-pointer">
                  Mở đọc
                </button>
                {user?.role === "admin" && !["T0001", "T0235", "T0251"].includes(s.id) && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Xoá hẳn bộ kinh ${s.id} “${s.titleVn}”? Không lấy lại được.`)) return;
                      const res = await fetch("/api/sutras", {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: s.id }),
                      });
                      if (res.ok) window.location.reload();
                      else showToast((await res.json()).error || "Chưa xoá được.");
                    }}
                    className="px-2.5 py-1 rounded border border-red-400 text-red-300 font-bold cursor-pointer"
                  >
                    Xoá
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleIngest} className="lg:col-span-5 rounded-xl bg-white border border-[#5F3D23] p-4 space-y-2.5">
            <div className="font-extrabold text-sm text-[#F2BE5C] pb-2 border-b border-[#5F3D23]">
              Đưa bộ kinh mới (Hán + Phiên âm + Việt dịch) lên Kho
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={ingId} onChange={(e) => setIngId(e.target.value)} required placeholder="Mã CBETA (VD: T0366)" className="px-2.5 py-1.5 rounded border border-[#5F3D23] font-mono" />
              <select value={ingCat} onChange={(e) => setIngCat(e.target.value)} className="px-2.5 py-1.5 rounded border border-[#5F3D23]">
                <option value="06">06. Bộ Bảo Tích</option>
                <option value="01">01. Bộ A-hàm</option>
                <option value="03">03. Bộ Bát-nhã</option>
                <option value="22">22. Nam Truyền (N)</option>
              </select>
            </div>
            <input value={ingTitleVn} onChange={(e) => setIngTitleVn(e.target.value)} required placeholder="Tên Tiếng Việt" className="w-full px-2.5 py-1.5 rounded border border-[#5F3D23]" />
            <div className="grid grid-cols-2 gap-2">
              <input value={ingTitleHan} onChange={(e) => setIngTitleHan(e.target.value)} required className="px-2.5 py-1.5 rounded border border-[#5F3D23] han-text" />
              <input value={ingTrans} onChange={(e) => setIngTrans(e.target.value)} required className="px-2.5 py-1.5 rounded border border-[#5F3D23]" />
            </div>
            <textarea rows={2} value={ingHan} onChange={(e) => setIngHan(e.target.value)} required className="w-full p-2 rounded border border-[#5F3D23] han-text" />
            <textarea rows={2} value={ingHv} onChange={(e) => setIngHv(e.target.value)} required className="w-full p-2 rounded border border-[#5F3D23]" />
            <textarea rows={2} value={ingVn} onChange={(e) => setIngVn(e.target.value)} required className="w-full p-2 rounded border border-[#5F3D23] sutra-serif" />
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={ingAutoSocial} onChange={(e) => setIngAutoSocial(e.target.checked)} className="accent-[#8E1B22]" />
              <span>Tự động tạo lịch đăng bài 3 ngôn ngữ lên Facebook/TikTok/YouTube</span>
            </label>
            <button type="submit" className="w-full py-2 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer">
              Đưa lên Kho → Tự động Phân phối Toàn trang
            </button>
          </form>
        </div>
      )}

      {tab === "direct" && (
        <div className="space-y-3">
          <div className="rounded-xl bg-white border border-[#5F3D23] p-3.5 flex flex-wrap gap-3">
            <label className="flex items-center gap-1.5">
              <span className="font-semibold">Tên bản dịch:</span>
              <input value={verLabel} onChange={(e) => setVerLabel(e.target.value)} className="px-2.5 py-1 rounded border border-[#5F3D23] w-60" />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="font-semibold">Dịch giả:</span>
              <input value={verTranslator} onChange={(e) => setVerTranslator(e.target.value)} className="px-2.5 py-1 rounded border border-[#5F3D23] w-44" />
            </label>
          </div>

          {sutra.paragraphs.map((p) => (
            <div key={p.id} className="grid grid-cols-1 lg:grid-cols-2 gap-3 rounded-xl bg-white border border-[#5F3D23] p-4">
              <div className="space-y-1.5">
                <span className="line-anchor">[{p.anchor}]</span>
                {p.pali && <div className="pali-text text-[#F2BE5C]">{p.pali}</div>}
                <div className="han-text text-base">{p.han}</div>
                <div className="italic text-[#CFB48E]">{p.hv}</div>
              </div>
              <div className="space-y-1.5">
                <textarea
                  rows={4}
                  value={draftParas[p.id]?.text || ""}
                  onChange={(e) =>
                    setDraftParas((prev) => ({
                      ...prev,
                      [p.id]: { ...prev[p.id], text: e.target.value },
                    }))
                  }
                  placeholder="Gõ bản dịch Tiếng Việt tại đây..."
                  className="w-full p-2.5 rounded-lg border border-[#5F3D23] sutra-serif text-sm"
                />
                <input
                  value={draftParas[p.id]?.note || ""}
                  onChange={(e) =>
                    setDraftParas((prev) => ({
                      ...prev,
                      [p.id]: { text: prev[p.id]?.text || "", note: e.target.value },
                    }))
                  }
                  placeholder="Chú thích dịch giả ① (tùy chọn)"
                  className="w-full px-2.5 py-1 rounded border border-[#5F3D23]"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "docx" && (
        <div className="rounded-xl bg-white border border-[#5F3D23] p-5 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div>
              <div className="text-sm font-extrabold text-[#F2BE5C]">Nhập file Word (.docx) → Tự ghép Hán–Việt &amp; Công bố Kho</div>
              <p className="text-[#CFB48E]">Đọc trực tiếp cấu trúc word/document.xml trên trình duyệt.</p>
            </div>
            <button type="button" onClick={loadSampleDocx} className="px-3.5 py-2 rounded-lg bg-[#8E1B22] text-white font-bold cursor-pointer">
              Nạp thử Word mẫu (Trường A-hàm Q.1)
            </button>
          </div>

          <label className="block border-2 border-dashed border-[#E0A94A]/40 hover:border-[#E0A94A] rounded-xl p-6 text-center cursor-pointer bg-[#2A170D]">
            <input type="file" accept=".docx,.txt" onChange={handleDocxUpload} className="hidden" />
            <Upload className="w-6 h-6 text-[#F2BE5C] mx-auto mb-1.5" />
            <div className="font-bold text-sm">Nhấn để chọn file Word (.docx) hoặc .txt từ máy tính</div>
          </label>

          {docxAligned && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <strong className="text-[#F2BE5C]">Đã ghép khớp file “{docxFileName}” với kinh {sutra.id}:</strong>
                <button
                  type="button"
                  onClick={() => {
                    const out: Record<string, { text: string; note?: string }> = {};
                    Object.entries(docxAligned).forEach(([pid, txt]) => {
                      out[pid] = { text: txt.trim(), note: `Nhập từ Word (${docxFileName}).` };
                    });
                    publishTranslation(out, `Bản dịch Word (${docxFileName})`);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[#8E1B22] text-white font-bold cursor-pointer"
                >
                  Áp dụng &amp; Công bố lên Kho
                </button>
              </div>
              {sutra.paragraphs.map((p) => (
                <div key={p.id} className="grid grid-cols-1 md:grid-cols-2 gap-2 p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23]">
                  <div>
                    <div className="line-anchor">[{p.anchor}]</div>
                    <div className="han-text">{p.han}</div>
                  </div>
                  <textarea
                    rows={3}
                    value={docxAligned[p.id] || ""}
                    onChange={(e) => setDocxAligned((prev) => ({ ...(prev || {}), [p.id]: e.target.value }))}
                    className="w-full p-2 rounded border border-[#5F3D23] bg-white sutra-serif"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "glossary" && (
        <div className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-3">
          <div className="font-extrabold text-sm text-[#F2BE5C]">Bảng Thuật Ngữ Dịch Chuẩn Ba Ngữ</div>
          <form onSubmit={handleAddGlossary} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input required value={glHan} onChange={(e) => setGlHan(e.target.value)} placeholder="Hán tự" className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#5F3D23]" />
            <input required value={glHv} onChange={(e) => setGlHv(e.target.value)} placeholder="Hán–Việt" className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#5F3D23]" />
            <input required value={glVn} onChange={(e) => setGlVn(e.target.value)} placeholder="Dịch chuẩn Tiếng Việt" className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#5F3D23]" />
            <input value={glNote} onChange={(e) => setGlNote(e.target.value)} placeholder="Pāli / Phạn" className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#5F3D23]" />
            <button type="submit" className="sm:col-span-2 py-1.5 rounded bg-[#8E1B22] text-white font-bold cursor-pointer">+ Thêm</button>
          </form>
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-[#5F3D23] text-left text-[#CFB48E]">
                <th className="py-1.5">Hán</th>
                <th>Hán–Việt</th>
                <th>Dịch chuẩn</th>
                <th>Pāli / Phạn</th>
                <th className="text-right">Xóa</th>
              </tr>
            </thead>
            <tbody>
              {db.glossary.map((g, idx) => (
                <tr key={idx} className="border-b border-[#5F3D23]">
                  <td className="py-2 han-text font-bold">{g.han}</td>
                  <td>{g.hv}</td>
                  <td className="font-semibold text-[#F2BE5C]">{g.vn}</td>
                  <td className="italic text-[#CFB48E]">{g.note}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/admin/action", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "delete_glossary", index: idx }),
                        });
                        const data = await res.json();
                        if (data.db) onDbUpdated(data.db);
                      }}
                      className="text-[#F2BE5C] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
