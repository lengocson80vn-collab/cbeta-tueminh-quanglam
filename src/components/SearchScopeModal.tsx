"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, Search, BookmarkPlus, Trash2, Pencil, Check, Clock, Layers } from "lucide-react";
import { ALL_CANONS } from "@/lib/constants";
import {
  formatCanonLabel,
  formatCategoryLabel,
  formatCreatorLabel,
  formatDynastyLabel,
} from "@/lib/cbeta-labels";
import { filterAndRankMuc } from "@/lib/cbeta-vn-names";
import { simpToTrad, stripDiacritics } from "@/lib/indic";
import { loadRecentReads, type RecentReadItem } from "@/lib/reader-prefs";
import {
  countScopeSelection,
  EMPTY_SCOPE_SELECTION,
  normalizeScopeSelection,
  removeSavedScope,
  upsertSavedScope,
  type SavedSearchScope,
  type SearchScopeSelection,
} from "@/lib/search-scopes";
import { tx, useUiLang } from "@/lib/ui-i18n";
import type { MucKinh } from "@/lib/daitang";

export interface ScopeCreatorOption {
  id: string;
  name: string;
  docs: number;
}

interface SearchScopeModalProps {
  open: boolean;
  initialSelection: SearchScopeSelection;
  activeScopeName?: string;
  catalogMuc: MucKinh[];
  categories: string[];
  dynasties: string[];
  creators: ScopeCreatorOption[];
  savedScopes: SavedSearchScope[];
  onSavedScopesChange: (next: SavedSearchScope[]) => void;
  onApply: (selection: SearchScopeSelection, scopeName?: string) => void;
  onClose: () => void;
}

type ScopeTab = "work" | "category" | "canon" | "creator" | "dynasty" | "recent";

function normalizeFilterStr(s: string): string {
  return stripDiacritics(s)
    .replace(/[-_·・,.;:!?()（）]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesFilter(haystack: string, rawNeedle: string): boolean {
  const q = rawNeedle.trim();
  if (!q) return true;
  const hayNorm = normalizeFilterStr(haystack);
  const qNorm = normalizeFilterStr(q);
  if (qNorm && hayNorm.includes(qNorm)) return true;
  const qTrad = simpToTrad(q);
  if (qTrad !== q && haystack.includes(qTrad)) return true;
  return false;
}

export function SearchScopeModal({
  open,
  initialSelection,
  activeScopeName = "",
  catalogMuc,
  categories,
  dynasties,
  creators,
  savedScopes,
  onSavedScopesChange,
  onApply,
  onClose,
}: SearchScopeModalProps) {
  const [uiLang] = useUiLang();
  const [tab, setTab] = useState<ScopeTab>("work");
  const [draft, setDraft] = useState<SearchScopeSelection>(normalizeScopeSelection(initialSelection));
  const [filterText, setFilterText] = useState("");
  const [recentReads, setRecentReads] = useState<RecentReadItem[]>([]);

  // Lưu / sửa phạm vi trên máy người dùng
  const [saveName, setSaveName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [currentScopeName, setCurrentScopeName] = useState(activeScopeName);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (!open) return;
    setDraft(normalizeScopeSelection(initialSelection));
    setCurrentScopeName(activeScopeName);
    setFilterText("");
    setEditingId(null);
    setSaveName("");
    setSaveMessage("");
    setRecentReads(loadRecentReads().filter((r) => r.kind === "cbeta"));
  }, [open, initialSelection, activeScopeName]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const toggleItem = (group: keyof SearchScopeSelection, value: string) => {
    setDraft((prev) => {
      const list = prev[group];
      const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
      return { ...prev, [group]: next };
    });
    if (!editingId) setCurrentScopeName("");
  };

  const totalSelected = countScopeSelection(draft);

  const filteredCategories = useMemo(
    () =>
      categories
        .map((c) => ({ val: c, label: formatCategoryLabel(c) }))
        .filter((x) => matchesFilter(`${x.val} ${x.label}`, filterText)),
    [categories, filterText]
  );

  const filteredCanons = useMemo(
    () =>
      ALL_CANONS.map((c) => ({
        val: c.code,
        label: formatCanonLabel(c.code, c.name),
        meta: c.works,
      })).filter((x) => matchesFilter(`${x.val} ${x.label}`, filterText)),
    [filterText]
  );

  const filteredDynasties = useMemo(
    () =>
      dynasties
        .map((d) => ({ val: d, label: formatDynastyLabel(d) }))
        .filter((x) => matchesFilter(`${x.val} ${x.label}`, filterText)),
    [dynasties, filterText]
  );

  const filteredCreators = useMemo(() => {
    const selectedSet = new Set(draft.creator);
    const matched = creators
      .map((c) => ({
        val: c.id,
        label: formatCreatorLabel(c.name),
        rawName: c.name,
        docs: c.docs,
      }))
      .filter((x) => matchesFilter(`${x.val} ${x.rawName} ${x.label}`, filterText));
    const pinned = matched.filter((x) => selectedSet.has(x.val));
    const rest = matched.filter((x) => !selectedSet.has(x.val));
    return { total: matched.length, items: [...pinned, ...rest].slice(0, 120) };
  }, [creators, draft.creator, filterText]);

  const filteredWorks = useMemo(() => {
    const selectedSet = new Set(draft.work);
    const matched = filterAndRankMuc(catalogMuc, filterText);
    const pinned = matched.filter((m) => selectedSet.has(m.id.toUpperCase()));
    const rest = matched.filter((m) => !selectedSet.has(m.id.toUpperCase()));
    return { total: matched.length, items: [...pinned, ...rest].slice(0, 100) };
  }, [catalogMuc, draft.work, filterText]);

  const filteredRecent = useMemo(
    () => recentReads.filter((r) => matchesFilter(`${r.id} ${r.title} ${r.subtitle || ""}`, filterText)),
    [recentReads, filterText]
  );

  if (!open) return null;

  const handleSaveScope = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = saveName.trim();
    if (!cleanName || totalSelected === 0) return;
    const { list, saved } = upsertSavedScope(cleanName, draft, editingId || undefined);
    onSavedScopesChange(list);
    setCurrentScopeName(saved.name);
    setSaveName("");
    setEditingId(null);
    setSaveMessage(
      editingId
        ? tx(uiLang, `Đã cập nhật phạm vi “${saved.name}”.`, `Updated scope “${saved.name}”.`, `已更新範圍「${saved.name}」。`)
        : tx(uiLang, `Đã lưu phạm vi “${saved.name}” trên máy.`, `Saved scope “${saved.name}” locally.`, `已儲存範圍「${saved.name}」。`)
    );
    setTimeout(() => setSaveMessage(""), 2600);
  };

  const handleLoadSaved = (sc: SavedSearchScope) => {
    setDraft(normalizeScopeSelection(sc.selection));
    setCurrentScopeName(sc.name);
    setEditingId(null);
    setSaveName("");
  };

  const handleStartEditSaved = (sc: SavedSearchScope) => {
    setDraft(normalizeScopeSelection(sc.selection));
    setEditingId(sc.id);
    setSaveName(sc.name);
    setCurrentScopeName(sc.name);
  };

  const handleDeleteSaved = (id: string) => {
    const next = removeSavedScope(id);
    onSavedScopesChange(next);
    if (editingId === id) {
      setEditingId(null);
      setSaveName("");
    }
  };

  const tabs: { key: ScopeTab; label: string; count: number }[] = [
    { key: "work", label: tx(uiLang, "Tên kinh", "Sutras", "經典"), count: draft.work.length },
    { key: "category", label: tx(uiLang, "Bộ loại", "Categories", "部類"), count: draft.category.length },
    { key: "canon", label: tx(uiLang, "Tạng", "Canons", "藏別"), count: draft.canon.length },
    { key: "creator", label: tx(uiLang, "Dịch giả", "Translators", "作譯者"), count: draft.creator.length },
    { key: "dynasty", label: tx(uiLang, "Triều đại", "Dynasties", "朝代"), count: draft.dynasty.length },
    { key: "recent", label: tx(uiLang, "Kinh vừa đọc", "Recently read", "最近閱讀"), count: recentReads.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tx(uiLang, "Chọn phạm vi tìm kiếm", "Custom search scope", "自訂檢索範圍")}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl h-[92vh] sm:h-auto sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#FFFDF9] border-2 border-[#8E1B22] text-[#23150B] shadow-2xl overflow-hidden text-xs"
      >
        {/* Tiêu đề */}
        <div className="px-4 py-3 bg-[#FAF4E8] border-b border-[#D8C3A5] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 text-[#8E1B22] shrink-0" />
            <h2 className="font-bold text-sm text-[#8E1B22] truncate">
              {tx(uiLang, "Phạm vi tìm kiếm tự chọn", "Custom Search Scope", "自訂檢索範圍")}
            </h2>
            {totalSelected > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#8E1B22] text-white font-bold text-[11px] shrink-0">
                {totalSelected}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tx(uiLang, "Đóng", "Close", "關閉")}
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] inline-flex items-center justify-center rounded-lg hover:bg-[#EADAC0] text-[#5C4028] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Phạm vi đã lưu trên máy người dùng */}
        {savedScopes.length > 0 && (
          <div className="px-4 py-2.5 bg-[#F2E6CE]/70 border-b border-[#D8C3A5] space-y-1.5 shrink-0">
            <div className="font-bold text-[#8E1B22] text-[11px]">
              {tx(uiLang, "Phạm vi đã lưu trên máy này:", "Saved scopes on this device:", "本機已儲存範圍：")}
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {savedScopes.map((sc) => {
                const cnt = countScopeSelection(sc.selection);
                return (
                  <div
                    key={sc.id}
                    className={`inline-flex items-center rounded-lg border overflow-hidden ${
                      editingId === sc.id
                        ? "border-[#8E1B22] bg-[#8E1B22]/10"
                        : "border-[#C69B63] bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSaved(sc)}
                      className="px-2.5 min-h-[36px] text-left font-semibold text-[#23150B] hover:bg-[#FAF4E8] cursor-pointer"
                      title={tx(uiLang, "Nạp phạm vi này", "Load this scope", "載入此範圍")}
                    >
                      {sc.name} <span className="font-mono text-[10px] text-[#5C4028]">({cnt})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartEditSaved(sc)}
                      className="px-2 min-h-[36px] border-l border-[#E3D3BA] hover:bg-[#FAF4E8] text-[#5C4028] cursor-pointer"
                      title={tx(uiLang, "Sửa phạm vi này", "Edit this scope", "編輯此範圍")}
                      aria-label={tx(uiLang, `Sửa ${sc.name}`, `Edit ${sc.name}`, `編輯 ${sc.name}`)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(sc.id)}
                      className="px-2 min-h-[36px] border-l border-[#E3D3BA] hover:bg-[#FEE2E2] text-[#8E1B22] cursor-pointer"
                      title={tx(uiLang, "Xóa phạm vi này", "Delete this scope", "刪除此範圍")}
                      aria-label={tx(uiLang, `Xóa ${sc.name}`, `Delete ${sc.name}`, `刪除 ${sc.name}`)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Thanh 6 thẻ chọn mục */}
        <div className="px-3 pt-2.5 pb-2 border-b border-[#D8C3A5] flex flex-nowrap overflow-x-auto gap-1.5 shrink-0 bg-white">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                setFilterText("");
              }}
              className={`shrink-0 whitespace-nowrap px-3 min-h-[44px] sm:min-h-[34px] rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                tab === t.key
                  ? "bg-[#8E1B22] text-white"
                  : "bg-[#FAF4E8] border border-[#D8C3A5] text-[#5C4028] hover:bg-[#EADAC0]"
              }`}
            >
              {t.key === "recent" && <Clock className="w-3.5 h-3.5" />}
              <span>{t.label}</span>
              {t.count > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    tab === t.key ? "bg-white/25 text-white" : "bg-[#8E1B22]/15 text-[#8E1B22]"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Ô lọc theo tên (hiểu tiếng Việt có dấu, không dấu và chữ Hán) */}
        <div className="px-4 py-2.5 bg-[#FFFDF9] border-b border-[#E3D3BA] shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7D6248] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={
                tab === "work"
                  ? tx(uiLang, "Lọc mã kinh, tên Việt có dấu/không dấu, chữ Hán (VD: T0099, tap a ham, 心經)...", "Filter by ID, Vietnamese, or Chinese title...", "篩選經號、越文或漢文經名...")
                  : tx(uiLang, "Lọc theo tên (tiếng Việt có dấu, không dấu hoặc chữ Hán)...", "Filter by name (Vietnamese or Chinese)...", "依名稱篩選...")
              }
              className="w-full pl-9 pr-9 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#C69B63] bg-white text-[#23150B] text-xs"
            />
            {filterText && (
              <button
                type="button"
                onClick={() => setFilterText("")}
                aria-label={tx(uiLang, "Xóa chữ lọc", "Clear filter", "清除篩選")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7D6248] hover:text-[#23150B] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Danh sách mục có thể tích nhiều ô cùng lúc */}
        <div className="flex-1 overflow-y-auto px-4 py-3 pb-16 sm:pb-6 space-y-1.5">
          {tab === "work" && (
            <>
              <div className="text-[11px] text-[#5C4028] pb-1">
                {filteredWorks.total > 0
                  ? tx(
                      uiLang,
                      `Hiển thị ${filteredWorks.items.length} / ${filteredWorks.total.toLocaleString("vi-VN")} bộ kinh. Tích nhiều bộ cùng lúc (VD: T0099 và T0220).`,
                      `Showing ${filteredWorks.items.length} of ${filteredWorks.total.toLocaleString("en-US")} sutras.`,
                      `顯示 ${filteredWorks.items.length} / ${filteredWorks.total.toLocaleString("zh-TW")} 部經典。`
                    )
                  : tx(uiLang, "0 bộ kinh khớp.", "0 matching sutras.", "0 部符合經典。")}
              </div>
              {filteredWorks.total === 0 ? (
                <div
                  role="status"
                  className="p-6 text-center rounded-xl border border-[#E3D3BA] bg-[#FAF4E8] text-[#5C4028] font-medium"
                >
                  {tx(uiLang, "Không thấy bộ nào khớp.", "No matching sutras found.", "找不到符合的經典。")}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {filteredWorks.items.map((m) => {
                    const id = m.id.toUpperCase();
                    const checked = draft.work.includes(id);
                    const vnOrHv = (m.vn || m.hv || "").trim();
                    return (
                      <label
                        key={m.id}
                        className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer transition ${
                          checked
                            ? "border-[#8E1B22] bg-[#8E1B22]/8"
                            : "border-[#E3D3BA] bg-white hover:bg-[#FAF4E8]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem("work", id)}
                          className="accent-[#8E1B22] mt-0.5 shrink-0 w-4 h-4"
                        />
                        <span className="min-w-0 leading-snug break-words">
                          <span className="font-mono font-bold text-[#8E1B22] mr-1.5">{m.id}</span>
                          {vnOrHv && <strong className="text-[#23150B] mr-1.5">{vnOrHv}</strong>}
                          <span className="han-text text-[#5C4028]">{m.han}</span>
                          {m.juans && m.juans.length > 1 && (
                            <span className="text-[10px] text-[#7D6248] ml-1 whitespace-nowrap">
                              ({m.juans.length.toLocaleString("vi-VN")}{" "}
                              {tx(uiLang, "quyển", "fasc.", "卷")})
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "category" && (
            filteredCategories.length === 0 ? (
              <div role="status" className="p-6 text-center rounded-xl border border-[#E3D3BA] bg-[#FAF4E8] text-[#5C4028] font-medium">
                {tx(uiLang, "Không thấy mục nào khớp.", "No matching categories.", "找不到符合的部類。")}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredCategories.map((c) => {
                  const checked = draft.category.includes(c.val);
                  return (
                    <label
                      key={c.val}
                      className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer ${
                        checked ? "border-[#8E1B22] bg-[#8E1B22]/8" : "border-[#E3D3BA] bg-white hover:bg-[#FAF4E8]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem("category", c.val)}
                        className="accent-[#8E1B22] shrink-0 w-4 h-4"
                      />
                      <span className="han-text font-medium">{c.label}</span>
                    </label>
                  );
                })}
              </div>
            )
          )}

          {tab === "canon" && (
            filteredCanons.length === 0 ? (
              <div role="status" className="p-6 text-center rounded-xl border border-[#E3D3BA] bg-[#FAF4E8] text-[#5C4028] font-medium">
                {tx(uiLang, "Không thấy tạng nào khớp.", "No matching canons.", "找不到符合的藏別。")}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredCanons.map((c) => {
                  const checked = draft.canon.includes(c.val);
                  return (
                    <label
                      key={c.val}
                      className={`flex items-center justify-between gap-2 p-2.5 pr-3 rounded-lg border cursor-pointer ${
                        checked ? "border-[#8E1B22] bg-[#8E1B22]/8" : "border-[#E3D3BA] bg-white hover:bg-[#FAF4E8]"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem("canon", c.val)}
                          className="accent-[#8E1B22] shrink-0 w-4 h-4"
                        />
                        <span className="han-text truncate font-medium">{c.label}</span>
                      </span>
                      <span className="text-[10px] text-[#5C4028] shrink-0">{c.meta}</span>
                    </label>
                  );
                })}
              </div>
            )
          )}

          {tab === "creator" && (
            <>
              <div className="text-[11px] text-[#5C4028] pb-1">
                {tx(
                  uiLang,
                  `Hiển thị ${filteredCreators.items.length} / ${filteredCreators.total.toLocaleString("vi-VN")} tác giả, dịch giả.`,
                  `Showing ${filteredCreators.items.length} of ${filteredCreators.total.toLocaleString("en-US")} creators.`,
                  `顯示 ${filteredCreators.items.length} / ${filteredCreators.total.toLocaleString("zh-TW")} 位作譯者。`
                )}
              </div>
              {filteredCreators.total === 0 ? (
                <div role="status" className="p-6 text-center rounded-xl border border-[#E3D3BA] bg-[#FAF4E8] text-[#5C4028] font-medium">
                  {tx(uiLang, "Không thấy dịch giả nào khớp.", "No matching translators.", "找不到符合的作譯者。")}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {filteredCreators.items.map((c) => {
                    const checked = draft.creator.includes(c.val);
                    return (
                      <label
                        key={c.val}
                        className={`flex items-center justify-between gap-2 p-2.5 pr-3 rounded-lg border cursor-pointer ${
                          checked ? "border-[#8E1B22] bg-[#8E1B22]/8" : "border-[#E3D3BA] bg-white hover:bg-[#FAF4E8]"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleItem("creator", c.val)}
                            className="accent-[#8E1B22] shrink-0 w-4 h-4"
                          />
                          <span className="han-text truncate font-medium">{c.label}</span>
                        </span>
                        <span className="font-mono text-[10px] text-[#5C4028] shrink-0 whitespace-nowrap">
                          {c.docs.toLocaleString("vi-VN")} {tx(uiLang, "quyển", "fasc.", "卷")}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "dynasty" && (
            filteredDynasties.length === 0 ? (
              <div role="status" className="p-6 text-center rounded-xl border border-[#E3D3BA] bg-[#FAF4E8] text-[#5C4028] font-medium">
                {tx(uiLang, "Không thấy triều đại nào khớp.", "No matching dynasties.", "找不到符合的朝代。")}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredDynasties.map((d) => {
                  const checked = draft.dynasty.includes(d.val);
                  return (
                    <label
                      key={d.val}
                      className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer ${
                        checked ? "border-[#8E1B22] bg-[#8E1B22]/8" : "border-[#E3D3BA] bg-white hover:bg-[#FAF4E8]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem("dynasty", d.val)}
                        className="accent-[#8E1B22] shrink-0 w-4 h-4"
                      />
                      <span className="han-text font-medium">{d.label}</span>
                    </label>
                  );
                })}
              </div>
            )
          )}

          {tab === "recent" && (
            <div className="space-y-2">
              {filteredRecent.length > 0 ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#5C4028]">
                      {tx(
                        uiLang,
                        "Chọn các bộ kinh Đại Tạng bạn vừa mở đọc gần đây:",
                        "Select recently read CBETA sutras:",
                        "選取您最近閱讀過的經典："
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const ids = Array.from(new Set([...draft.work, ...filteredRecent.map((r) => r.id.toUpperCase())]));
                        setDraft((prev) => ({ ...prev, work: ids }));
                      }}
                      className="px-3 min-h-[36px] rounded-lg border border-[#8E1B22] text-[#8E1B22] font-bold hover:bg-[#8E1B22] hover:text-white cursor-pointer"
                    >
                      {tx(uiLang, "Chọn tất cả kinh vừa đọc", "Select all recent", "全選最近閱讀")}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {filteredRecent.map((r) => {
                      const id = r.id.toUpperCase();
                      const checked = draft.work.includes(id);
                      return (
                        <label
                          key={r.key}
                          className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer ${
                            checked ? "border-[#8E1B22] bg-[#8E1B22]/8" : "border-[#E3D3BA] bg-white hover:bg-[#FAF4E8]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleItem("work", id)}
                            className="accent-[#8E1B22] mt-0.5 shrink-0 w-4 h-4"
                          />
                          <span className="min-w-0 leading-snug">
                            <span className="font-mono font-bold text-[#8E1B22] mr-1.5">{r.id}</span>
                            <strong className="text-[#23150B]">{r.title}</strong>
                            {r.juan ? <span className="text-[#5C4028]"> · Q.{r.juan}</span> : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="p-6 text-center rounded-xl border border-[#E3D3BA] bg-[#FAF4E8] text-[#5C4028]">
                  {tx(
                    uiLang,
                    "Chưa có kinh Đại Tạng nào trong danh sách vừa đọc. Khi bạn mở đọc một bộ kinh, bộ đó sẽ tự động hiện tại đây.",
                    "No recently read CBETA sutras yet. Open any sutra and it will appear here.",
                    "尚無最近閱讀紀錄。開啟任一部經典後即會顯示於此。"
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Lưu phạm vi + Áp dụng */}
        <div className="px-4 py-3 bg-[#FAF4E8] border-t border-[#D8C3A5] space-y-2.5 shrink-0">
          <form onSubmit={handleSaveScope} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder={
                editingId
                  ? tx(uiLang, "Đổi tên phạm vi đang sửa...", "Rename scope being edited...", "修改範圍名稱...")
                  : tx(uiLang, "Đặt tên để lưu phạm vi trên máy (VD: Tạp A-hàm & Đại Bát-nhã)...", "Name this scope to save locally...", "輸入名稱以儲存此範圍...")
              }
              className="flex-1 min-w-[180px] px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#C69B63] bg-white text-[#23150B] text-xs"
            />
            <button
              type="submit"
              disabled={!saveName.trim() || totalSelected === 0}
              className="px-3.5 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#8E1B22] bg-white hover:bg-[#8E1B22] hover:text-white disabled:opacity-45 text-[#8E1B22] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <BookmarkPlus className="w-4 h-4" />
              <span>
                {editingId
                  ? tx(uiLang, "Cập nhật phạm vi", "Update scope", "更新範圍")
                  : tx(uiLang, "Lưu phạm vi", "Save scope", "儲存範圍")}
              </span>
            </button>
          </form>

          {saveMessage && (
            <div className="text-[11px] font-bold text-[#8E1B22] flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> {saveMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(EMPTY_SCOPE_SELECTION);
                setCurrentScopeName("");
                setEditingId(null);
              }}
              className="px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#C69B63] bg-white hover:bg-[#EADAC0] text-[#5C4028] font-bold cursor-pointer"
            >
              {tx(uiLang, "Bỏ chọn tất cả", "Clear selection", "清除全選")}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[#C69B63] bg-white hover:bg-[#EADAC0] text-[#5C4028] font-bold cursor-pointer"
              >
                {tx(uiLang, "Đóng", "Cancel", "取消")}
              </button>
              <button
                type="button"
                onClick={() => {
                  onApply(normalizeScopeSelection(draft), currentScopeName || undefined);
                  onClose();
                }}
                className="px-5 min-h-[44px] sm:min-h-[36px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {tx(uiLang, "Áp dụng phạm vi", "Apply scope", "套用範圍")}
                  {totalSelected > 0 ? ` (${totalSelected})` : ""}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
