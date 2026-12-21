"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ShieldCheck, Share2, Users, Database, CheckSquare, Settings, Sparkles, Download, Plus, Trash2, HardDrive } from "lucide-react";
import { ALL_CANONS } from "@/lib/constants";
import type { MemberAccount, TueMinhDatabase, UserRole } from "@/types/tueminh";

interface AdminViewProps {
  db: TueMinhDatabase;
  initialTab: "overview" | "social" | "members" | "canons" | "revisions" | "settings";
  initialSocialSutraId: string;
  user: MemberAccount | null;
  onDbUpdated: (db: TueMinhDatabase) => void;
  onOpenSutra: (sid: string) => void;
  onOpenAuth: () => void;
  showToast: (msg: string) => void;
}

export function AdminView({
  db,
  initialTab,
  initialSocialSutraId,
  user,
  onDbUpdated,
  onOpenSutra,
  onOpenAuth,
  showToast,
}: AdminViewProps) {
  const sutras = Object.values(db.sutras);
  const [tab, setTab] = useState(initialTab);
  const [socSutraId, setSocSutraId] = useState(initialSocialSutraId || "T0235");
  const [socLang, setSocLang] = useState<"vi" | "zh" | "en">("vi");
  const [socPlats, setSocPlats] = useState<string[]>(["Facebook", "TikTok", "YouTube", "Zalo OA"]);
  const [socLangs, setSocLangs] = useState<string[]>(["VI", "ZH", "EN"]);
  const [socMode, setSocMode] = useState<"now" | "schedule">("schedule");
  const [socTime, setSocTime] = useState("2026-12-25 06:00");

  // Thống kê thực tế kho R2 (đếm số bộ đã đồng bộ)
  const [r2Stats, setR2Stats] = useState<{ total: number; inR2: number; byCanon: Record<string, number> } | null>(null);
  useEffect(() => {
    fetch("/api/dai-tang", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const muc: { canon: string; trongKho?: boolean }[] = Array.isArray(d.muc) ? d.muc : [];
        const byCanon: Record<string, number> = {};
        let inR2 = 0;
        for (const m of muc) {
          if (m.trongKho) {
            inR2++;
            byCanon[m.canon] = (byCanon[m.canon] || 0) + 1;
          }
        }
        setR2Stats({ total: muc.length, inR2, byCanon });
      })
      .catch(() => {});
  }, []);

  // Form thêm hội viên / biên tập viên mới
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("editor");

  // Form cấu hình hệ thống (controlled để bấm Lưu ghi thật vào R2)
  const [cfg, setCfg] = useState(db.settings);
  useEffect(() => {
    setCfg(db.settings);
  }, [db.settings]);

  const srcSutra = db.sutras[socSutraId] || sutras[0];
  const autoDrafts = useMemo(() => {
    const p = srcSutra.paragraphs[1] || srcSutra.paragraphs[0];
    const vnTxt = srcSutra.translations[0]?.paragraphs[p.id]?.text || p.hv;
    return {
      vi: {
        title: `Lời Phật Dạy Hôm Nay · ${srcSutra.titleVn} (${srcSutra.id})`,
        body: `🌿 ${srcSutra.titleVn} [${p.anchor}]\n\n“${vnTxt}”\n\n📖 Đọc đối chiếu Pāli – Hán – Việt & nghe Sách nói 5 ngữ tại: quanglam.net\nNguồn Hán văn: CBETA 2026.R3 (CC BY-NC-SA 4.0)\n#PhatHocTueMinh #CBETAVietNam #KinhDienPhatGiao`,
      },
      zh: {
        title: `今日法語 · 《${srcSutra.titleHan}》(${srcSutra.id})`,
        body: `🪷 《${srcSutra.titleHan}》[${p.anchor}]\n\n「${p.han}」\n\n📖 慧明佛教翻譯中心 — 巴利・漢文・越譯三語對勘與有聲佛典\n來源：CBETA 2026.R3 (CC BY-NC-SA 4.0)\n#慧明佛教 #CBETA #佛學研究`,
      },
      en: {
        title: `Daily Dharma · ${srcSutra.titleEn} (${srcSutra.id})`,
        body: `☸ ${srcSutra.titleEn} [${p.anchor}]\n\n“${p.en || p.pali || srcSutra.titleVn}”\n\n📖 Explore parallel Pāli–Chinese–Vietnamese texts & 5-language audio at Tue Minh Buddhist Center.\nSource: CBETA 2026.R3 (CC BY-NC-SA 4.0)\n#Buddhism #CBETA #TueMinhDharma`,
      },
    };
  }, [srcSutra]);

  const [customDrafts, setCustomDrafts] = useState<typeof autoDrafts | null>(null);
  const drafts = customDrafts || autoDrafts;

  const callAdmin = async (payload: Record<string, unknown>, successToast: string) => {
    const res = await fetch("/api/admin/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.db) {
      onDbUpdated(data.db);
      showToast(successToast);
      return true;
    } else {
      showToast(data.error || "Chưa lưu được, vui lòng thử lại.");
      return false;
    }
  };

  const downloadBackupJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tueminh-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã tải xuống tệp sao lưu toàn bộ dữ liệu quản trị (.json)!");
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await callAdmin(
      { action: "add_member", name: newName, email: newEmail, phone: newPhone, role: newRole },
      `Đã thêm tài khoản ${newName} (${newRole})!`
    );
    if (ok) {
      setNewName("");
      setNewEmail("");
      setNewPhone("");
    }
  };

  const togglePlat = (p: string) =>
    setSocPlats((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  const toggleSocLang = (l: string) =>
    setSocLangs((prev) => (prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]));

  const dispatchSocial = async () => {
    if (!user || user.role !== "admin") {
      showToast("Cần quyền Admin để đăng tự động đa nền tảng!");
      onOpenAuth();
      return;
    }
    if (!socPlats.length || !socLangs.length) {
      showToast("Chọn ít nhất 1 nền tảng và 1 ngôn ngữ!");
      return;
    }
    await callAdmin(
      {
        action: "dispatch_social",
        sutraId: srcSutra.id,
        title: drafts.vi.title,
        platforms: socPlats,
        langs: socLangs,
        mode: socMode,
        scheduleTime: socTime,
        drafts: { vi: drafts.vi.body, zh: drafts.zh.body, en: drafts.en.body },
      },
      `${socMode === "now" ? "Đã đăng tự động" : "Đã hẹn lịch đăng"} (${socLangs.join(" · ")}) lên ${socPlats.join(", ")}!`
    );
  };

  const navItems: { id: typeof tab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "1. Tổng quan & Kho R2", icon: <ShieldCheck className="w-4 h-4" /> },
    { id: "social", label: "2. Đăng MXH 3 Ngôn ngữ", icon: <Share2 className="w-4 h-4" /> },
    { id: "members", label: "3. Hội viên & Phân quyền", icon: <Users className="w-4 h-4" /> },
    { id: "canons", label: "4. 26 Tạng & Đồng bộ R2", icon: <Database className="w-4 h-4" /> },
    { id: "revisions", label: "5. Duyệt Báo lỗi Hiệu đính", icon: <CheckSquare className="w-4 h-4" /> },
    { id: "settings", label: "6. Cấu hình & Sao lưu", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-[1340px] w-full mx-auto px-4 py-5 flex flex-col lg:flex-row gap-5 text-xs">
      {/* Left Admin Sidebar */}
      <aside className="lg:w-64 shrink-0 rounded-xl overflow-hidden bg-white border border-[#5F3D23] h-fit shadow-xs">
        <div className="bg-[#8E1B22] text-white px-4 py-3">
          <div className="font-extrabold text-sm uppercase">Bảng Điều Khiển Admin</div>
          <div className="text-[11px] text-white/85">Trung tâm Phật giáo Tuệ Minh</div>
        </div>
        <div className="p-2 flex lg:flex-col gap-1 overflow-x-auto whitespace-nowrap">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg font-bold text-left cursor-pointer ${
                tab === item.id ? "bg-[#8E1B22] text-white" : "text-[#F3E6CC] hover:bg-[#432817]"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
          <a
            href="/quan-tri/dai-tang"
            className="mt-1 inline-flex items-center gap-2 px-3 py-2 rounded-lg font-bold bg-[#432817] text-[#F2BE5C] hover:bg-[#8E1B22] hover:text-white"
          >
            <HardDrive className="w-4 h-4" />
            <span>Trạm Nhập &amp; Đồng bộ R2 ▸</span>
          </a>
        </div>
      </aside>

      {/* Main Admin Content */}
      <div className="flex-1 min-w-0 space-y-4">
        {tab === "overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-white border border-[#5F3D23] p-4">
                <div className="text-[#CFB48E]">Kho CBETA trên R2</div>
                <div className="text-xl font-extrabold font-mono text-[#F2BE5C] mt-1">
                  {r2Stats ? `${r2Stats.inR2.toLocaleString("vi-VN")} / ${r2Stats.total.toLocaleString("vi-VN")}` : "..."}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-[#5F3D23] p-4">
                <div className="text-[#CFB48E]">Kinh Việt / Sách / Từ điển</div>
                <div className="text-xl font-extrabold font-mono text-[#F2BE5C] mt-1">
                  {sutras.length} · {db.books.length} · {db.dictionary.length}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-[#5F3D23] p-4">
                <div className="text-[#CFB48E]">Hội viên &amp; Biên tập viên</div>
                <div className="text-xl font-extrabold font-mono text-[#F2BE5C] mt-1">{db.members.length} tài khoản</div>
              </div>
              <div className="rounded-xl bg-white border border-[#5F3D23] p-4">
                <div className="text-[#CFB48E]">Báo lỗi chờ duyệt / MXH</div>
                <div className="text-xl font-extrabold font-mono text-[#F0A94B] mt-1">
                  {db.errorReports.filter((r) => r.status !== "Đã sửa").length} · {db.socialQueue.length}
                </div>
              </div>
            </div>

            {/* Thanh thao tác nhanh quản trị & sao lưu */}
            <div className="rounded-xl bg-white border border-[#5F3D23] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-extrabold text-sm text-[#F2BE5C]">Lưu trữ Cloudflare R2 &amp; Sao lưu dữ liệu</div>
                <div className="text-[#CFB48E]">
                  Mọi chỉnh sửa Kinh Việt, Sách, Đại Từ Điển và Hội viên được ghi trực tiếp vào kho R2 riêng tư (<code>quan-tri/du-lieu.json</code>).
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/quan-tri/dai-tang"
                  className="px-3.5 py-2 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Database className="w-3.5 h-3.5" /> Đồng bộ 26 Tạng vào R2
                </a>
                <button
                  type="button"
                  onClick={downloadBackupJson}
                  className="px-3.5 py-2 rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:bg-[#432817] text-[#F2BE5C] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Sao lưu JSON
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-2">
              <div className="font-extrabold text-sm text-[#F2BE5C] pb-2 border-b border-[#5F3D23]">
                Nhật ký Hoạt động Hệ thống (Audit Logs)
              </div>
              {db.adminLogs.slice(0, 12).map((log, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] font-mono text-[11px]">
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "social" && (
          <div className="space-y-4">
            <div className="rounded-xl bg-white border border-[#5F3D23] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2 pb-2.5 border-b border-[#5F3D23]">
                <div>
                  <h2 className="text-base font-extrabold sutra-serif text-[#F2BE5C]">
                    Trạm Soạn &amp; Đăng Bài Tự Động 3 Ngôn Ngữ (VI · 繁中 · EN)
                  </h2>
                  <p className="text-[#CFB48E]">Facebook · TikTok · YouTube Shorts · Threads · Zalo OA</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={socSutraId}
                    onChange={(e) => {
                      setSocSutraId(e.target.value);
                      setCustomDrafts(null);
                    }}
                    className="px-2.5 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D]"
                  >
                    {sutras.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} · {s.titleVn}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomDrafts(null);
                      showToast("Đã tự động sinh bài 3 ngôn ngữ (VI · 繁中 · EN)!");
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#D97706] text-white font-bold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Sinh bài 3 ngữ
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="flex gap-1.5">
                    {(
                      [
                        ["vi", "🇻🇳 Tiếng Việt"],
                        ["zh", "🇹🇼 繁體中文"],
                        ["en", "🌐 English"],
                      ] as ["vi" | "zh" | "en", string][]
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setSocLang(k)}
                        className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                          socLang === k ? "bg-[#8E1B22] text-white" : "bg-[#2A170D] border border-[#5F3D23]"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <input
                    value={drafts[socLang].title}
                    onChange={(e) =>
                      setCustomDrafts({
                        ...drafts,
                        [socLang]: { ...drafts[socLang], title: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#5F3D23] font-bold"
                  />
                  <textarea
                    rows={6}
                    value={drafts[socLang].body}
                    onChange={(e) =>
                      setCustomDrafts({
                        ...drafts,
                        [socLang]: { ...drafts[socLang], body: e.target.value },
                      })
                    }
                    className="w-full p-3 rounded-lg border border-[#5F3D23] bg-[#2A170D] leading-relaxed"
                  />

                  <div className="flex flex-wrap gap-3 pt-1">
                    <div>
                      <div className="font-bold mb-1">Nền tảng phát hành:</div>
                      <div className="flex flex-wrap gap-2">
                        {["Facebook", "TikTok", "YouTube", "Threads", "Zalo OA"].map((p) => (
                          <label key={p} className="inline-flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" checked={socPlats.includes(p)} onChange={() => togglePlat(p)} className="accent-[#8E1B22]" />
                            <span>{p}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="font-bold mb-1">Phiên bản ngôn ngữ:</div>
                      <div className="flex gap-2">
                        {["VI", "ZH", "EN"].map((l) => (
                          <label key={l} className="inline-flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" checked={socLangs.includes(l)} onChange={() => toggleSocLang(l)} className="accent-[#8E1B22]" />
                            <span className="font-mono font-bold">{l}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <select value={socMode} onChange={(e) => setSocMode(e.target.value as typeof socMode)} className="px-2.5 py-2 rounded border border-[#5F3D23]">
                      <option value="schedule">Hẹn giờ đăng tự động</option>
                      <option value="now">Đăng ngay lập tức</option>
                    </select>
                    <input value={socTime} onChange={(e) => setSocTime(e.target.value)} className="px-2.5 py-2 rounded border border-[#5F3D23] font-mono" />
                    <button type="button" onClick={dispatchSocial} className="px-5 py-2 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer">
                      Kích hoạt Đăng Tự Động
                    </button>
                  </div>
                </div>

                {/* Live Ceremonial Quote Card Preview */}
                <div className="lg:col-span-5 space-y-2">
                  <div className="font-bold text-[#F2BE5C]">Xem trước Ảnh Trích Dẫn (Quote Card tự động):</div>
                  <div className="rounded-xl buddhist-banner-bg text-white p-5 border-2 border-[#F5C663]/60 shadow-lg space-y-3">
                    <div className="flex justify-between items-center text-[11px] text-[#FFE7A8]">
                      <span className="font-bold uppercase">CBETA Tuệ Minh</span>
                      <span className="font-mono">{srcSutra.id} · {socLang.toUpperCase()}</span>
                    </div>
                    <div className="sutra-serif text-sm sm:text-base font-bold text-[#FFE7A8] leading-relaxed">
                      {drafts[socLang].title}
                    </div>
                    <p className="text-xs text-white/90 whitespace-pre-line line-clamp-5">{drafts[socLang].body}</p>
                    <div className="pt-2 border-t border-white/20 text-[10px] text-[#FFE7A8]">
                      quanglam.net · CBETA 2026.R3 (CC BY-NC-SA 4.0)
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Queue */}
            <div className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-2">
              <div className="font-extrabold text-sm text-[#F2BE5C] pb-2 border-b border-[#5F3D23]">
                Hàng đợi &amp; Lịch sử Đăng bài Tự động ({db.socialQueue.length})
              </div>
              {db.socialQueue.map((item) => (
                <div key={item.id} className="p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23] flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <strong>{item.id} · {item.title}</strong>
                    <div className="text-[#CFB48E]">
                      Nền tảng: <strong>{item.platforms.join(", ")}</strong> · Ngôn ngữ: <strong>{item.langs.join("/")}</strong> · {item.time}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full font-bold bg-[#432817] text-[#F2BE5C]">
                      {item.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => callAdmin({ action: "delete_social", id: item.id }, `Đã xóa ${item.id}`)}
                      className="p-1.5 rounded border border-[#5F3D23] text-[#F2BE5C] hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                      title="Xóa bài khỏi hàng đợi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "members" && (
          <div className="space-y-4">
            {/* Thêm tài khoản hội viên / biên tập viên mới */}
            <form onSubmit={handleAddMember} className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-3">
              <div className="font-extrabold text-sm text-[#F2BE5C] pb-1.5 border-b border-[#5F3D23]">
                Thêm Hội viên / Biên tập viên mới
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Họ tên (VD: Thầy Thích Minh Tâm)"
                  className="px-3 py-2 rounded border border-[#5F3D23]"
                />
                <input
                  required
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email"
                  className="px-3 py-2 rounded border border-[#5F3D23]"
                />
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Số điện thoại (tùy chọn)"
                  className="px-3 py-2 rounded border border-[#5F3D23]"
                />
                <div className="flex gap-2">
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="flex-1 px-2 py-2 rounded border border-[#5F3D23]"
                  >
                    <option value="editor">Biên tập (editor)</option>
                    <option value="member">Hội viên (member)</option>
                    <option value="admin">Quản trị (admin)</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm
                  </button>
                </div>
              </div>
            </form>

            <div className="rounded-xl bg-white border border-[#5F3D23] p-4 overflow-x-auto">
              <div className="font-extrabold text-sm text-[#F2BE5C] pb-2 mb-2 border-b border-[#5F3D23]">
                Danh sách Hội viên &amp; Phân quyền RBAC ({db.members.length})
              </div>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-[#5F3D23] text-left text-[#CFB48E]">
                    <th className="py-1.5">Họ tên</th>
                    <th>Email</th>
                    <th>SĐT</th>
                    <th>Vai trò</th>
                    <th>Trạng thái</th>
                    <th className="text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {db.members.map((m) => (
                    <tr key={m.id} className="border-b border-[#5F3D23]">
                      <td className="py-2 font-bold">{m.name}</td>
                      <td>{m.email}</td>
                      <td className="font-mono">{m.phone}</td>
                      <td>
                        <select
                          value={m.role}
                          onChange={(e) =>
                            callAdmin(
                              { action: "update_member", id: m.id, role: e.target.value, status: m.status },
                              `Đã đổi vai trò ${m.name} → ${e.target.value}`
                            )
                          }
                          className="px-2 py-1 rounded border border-[#5F3D23] text-[11px] font-bold"
                        >
                          <option value="admin">admin</option>
                          <option value="editor">editor</option>
                          <option value="member">member</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus = m.status === "Hoạt động" ? "Tạm khóa" : "Hoạt động";
                            callAdmin(
                              { action: "update_member", id: m.id, role: m.role, status: nextStatus },
                              `Đã chuyển ${m.name} sang ${nextStatus}`
                            );
                          }}
                          className={`px-2 py-0.5 rounded font-bold text-[11px] cursor-pointer ${
                            m.status === "Hoạt động" ? "bg-[#432817] text-[#F2BE5C]" : "bg-[#8E1B22] text-white"
                          }`}
                        >
                          {m.status}
                        </button>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Xóa tài khoản ${m.name} (${m.email})?`)) {
                              callAdmin({ action: "delete_member", id: m.id }, `Đã xóa tài khoản ${m.name}`);
                            }
                          }}
                          className="p-1 rounded border border-[#5F3D23] text-[#F2BE5C] hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                          title="Xóa tài khoản"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-2">
              <div className="font-extrabold text-sm text-[#F2BE5C] pb-2 border-b border-[#5F3D23]">
                Nhật ký Gửi Mã OTP gần nhất (Zalo ZNS / SMS)
              </div>
              {db.otpLogs.slice(0, 8).map((l, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] flex flex-wrap justify-between gap-2">
                  <span><strong>{l.email}</strong> → <span className="font-mono">{l.phone}</span> ({l.channel})</span>
                  <span className="text-[#F2BE5C] font-semibold">{l.result} · {l.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "canons" && (
          <div className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-[#5F3D23]">
              <h2 className="text-sm font-extrabold text-[#F2BE5C]">
                Quản lý Đủ 26 Tạng CBETA ({r2Stats ? `đã lưu R2: ${r2Stats.inR2}/${r2Stats.total} bộ` : "4.921 bộ"})
              </h2>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/quan-tri/dai-tang"
                  className="px-3.5 py-1.5 rounded bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold"
                >
                  Mở Trạm Đồng bộ R2 ▸
                </a>
                <button
                  type="button"
                  onClick={() => callAdmin({ action: "reindex_search" }, "Đã tái lập chỉ mục tìm kiếm toàn văn!")}
                  className="px-3 py-1.5 rounded border border-[#5F3D23] bg-[#2A170D] font-semibold cursor-pointer"
                >
                  Tái lập Chỉ mục (Re-index)
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {ALL_CANONS.map((c) => {
                const inR2 = r2Stats?.byCanon[c.code] || 0;
                return (
                  <div key={c.code} className="p-2.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <strong className="font-mono text-[#F2BE5C]">{c.code}</strong> · {c.name}{" "}
                      <span className="han-text text-[#CFB48E]">({c.han})</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full font-bold bg-[#432817] text-[#F2BE5C] font-mono">
                      Nhóm {c.group} · R2: {inR2}/{c.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "revisions" && (
          <div className="space-y-2.5">
            {db.errorReports.length ? (
              db.errorReports.map((rep) => (
                <div key={rep.id} className="rounded-xl bg-white border border-[#5F3D23] p-4 flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <strong>{rep.id} · {rep.sutraId} <span className="line-anchor">[{rep.anchor}]</span> · {rep.type}</strong>
                    <div className="mt-0.5">{rep.desc}</div>
                    <div className="text-[#CFB48E]">Người báo: {rep.email} · {rep.time}</div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => onOpenSutra(rep.sutraId)} className="px-3 py-1 rounded border border-[#5F3D23] bg-[#2A170D] font-semibold cursor-pointer">
                      Mở dòng kinh
                    </button>
                    <button
                      type="button"
                      onClick={() => callAdmin({ action: "resolve_error", id: rep.id }, `Đã đánh dấu hiệu đính xong ${rep.id}!`)}
                      className={`px-3 py-1 rounded font-bold cursor-pointer ${
                        rep.status === "Đã sửa" ? "bg-[#432817] text-[#F2BE5C]" : "bg-[#8E1B22] text-white"
                      }`}
                    >
                      {rep.status === "Đã sửa" ? "✔ Đã hiệu đính" : "Đánh dấu Đã sửa"}
                    </button>
                    <button
                      type="button"
                      onClick={() => callAdmin({ action: "delete_error", id: rep.id }, `Đã xóa báo lỗi ${rep.id}`)}
                      className="p-1.5 rounded border border-[#5F3D23] text-[#F2BE5C] hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                      title="Xóa báo lỗi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center rounded-xl bg-white border border-[#5F3D23] text-[#CFB48E]">
                Chưa có báo lỗi hiệu đính nào.
              </div>
            )}
          </div>
        )}

        {tab === "settings" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-2.5">
              <div className="font-extrabold text-sm text-[#F2BE5C] pb-1.5 border-b border-[#5F3D23]">
                Cổng gửi OTP Điện thoại (Việt Nam)
              </div>
              <label className="block space-y-1">
                <span className="text-[#CFB48E] font-semibold">Kênh chính:</span>
                <input
                  value={cfg.otpPrimaryChannel}
                  onChange={(e) => setCfg({ ...cfg, otpPrimaryChannel: e.target.value })}
                  className="w-full px-3 py-1.5 rounded border border-[#5F3D23]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[#CFB48E] font-semibold">Kênh dự phòng:</span>
                <input
                  value={cfg.otpFallbackChannel}
                  onChange={(e) => setCfg({ ...cfg, otpFallbackChannel: e.target.value })}
                  className="w-full px-3 py-1.5 rounded border border-[#5F3D23]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[#CFB48E] font-semibold">Thời hạn OTP (giây):</span>
                <input
                  type="number"
                  min={30}
                  max={600}
                  value={cfg.otpTtlSeconds}
                  onChange={(e) => setCfg({ ...cfg, otpTtlSeconds: Number(e.target.value) || 60 })}
                  className="w-32 px-3 py-1.5 rounded border border-[#5F3D23] font-mono"
                />
              </label>
            </div>
            <div className="rounded-xl bg-white border border-[#5F3D23] p-4 space-y-3">
              <div className="font-extrabold text-sm text-[#F2BE5C] pb-1.5 border-b border-[#5F3D23]">
                Chính sách Hệ thống &amp; Sao lưu dữ liệu
              </div>
              <label className="flex justify-between items-center cursor-pointer">
                <span>Tự động gắn nguồn CBETA vào bài đăng MXH</span>
                <input
                  type="checkbox"
                  checked={cfg.autoSocialAttribution}
                  onChange={(e) => setCfg({ ...cfg, autoSocialAttribution: e.target.checked })}
                  className="accent-[#8E1B22]"
                />
              </label>
              <label className="flex justify-between items-center cursor-pointer">
                <span>Tắt hoàn toàn quảng cáo thương mại (Phi lợi nhuận)</span>
                <input
                  type="checkbox"
                  checked={cfg.disableCommercialAds}
                  onChange={(e) => setCfg({ ...cfg, disableCommercialAds: e.target.checked })}
                  className="accent-[#8E1B22]"
                />
              </label>
              <button
                type="button"
                onClick={() => callAdmin({ action: "save_settings", settings: cfg }, "Đã lưu Cấu hình Hệ thống vào kho R2!")}
                className="w-full py-2 rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold cursor-pointer"
              >
                Lưu Cấu hình Hệ thống
              </button>
              <button
                type="button"
                onClick={downloadBackupJson}
                className="w-full py-2 rounded-lg border border-[#5F3D23] bg-[#2A170D] hover:bg-[#432817] text-[#F2BE5C] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Tải bản sao lưu toàn bộ dữ liệu (.json)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
