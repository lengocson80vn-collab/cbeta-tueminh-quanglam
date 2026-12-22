"use client";

import { useCallback, useEffect, useState } from "react";
import type { UILang } from "@/types/tueminh";

export const UI_LANG_STORAGE_KEY = "tueminh_ui_lang";
export const UI_LANG_EVENT = "tueminh-lang-change";

export function getStoredUiLang(): UILang {
  if (typeof window === "undefined") return "vi";
  try {
    const v = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (v === "en" || v === "zh" || v === "vi") return v;
  } catch {
    // ignore storage errors
  }
  return "vi";
}

export function setStoredUiLang(next: UILang): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(UI_LANG_STORAGE_KEY, next);
  } catch {
    // ignore
  }
  try {
    document.documentElement.lang = next === "zh" ? "zh-Hant" : next;
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(UI_LANG_EVENT, { detail: next }));
}

export function useUiLang(controlled?: UILang): [UILang, (next: UILang) => void] {
  const [internal, setInternal] = useState<UILang>(controlled || "vi");

  useEffect(() => {
    if (controlled) {
      setInternal(controlled);
      return;
    }
    setInternal(getStoredUiLang());
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<UILang>).detail;
      if (detail === "vi" || detail === "en" || detail === "zh") {
        setInternal(detail);
      } else {
        setInternal(getStoredUiLang());
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === UI_LANG_STORAGE_KEY) setInternal(getStoredUiLang());
    };
    window.addEventListener(UI_LANG_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(UI_LANG_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [controlled]);

  const setLang = useCallback((next: UILang) => {
    setInternal(next);
    setStoredUiLang(next);
  }, []);

  return [controlled || internal, setLang];
}

/** Chọn chuỗi hiển thị theo ngôn ngữ giao diện (giữ nguyên kinh văn & bản dịch). */
export function tx(lang: UILang, vi: string, en: string, zh: string): string {
  if (lang === "en") return en;
  if (lang === "zh") return zh;
  return vi;
}

const COMMON_UI: Record<string, { en: string; zh: string }> = {
  "Đại Tạng chữ Hán": { en: "Chinese Canon", zh: "漢文大藏經" },
  "Tra cứu CBETA": { en: "CBETA Search", zh: "CBETA 檢索" },
  "Lộ trình & So sánh": { en: "Study Path & Compare", zh: "修學路徑與對照" },
  "Hướng dẫn": { en: "User Guide", zh: "使用指南" },
  "Trang chủ": { en: "Home", zh: "首頁" },
  "Chọn Kinh": { en: "Select Sutra", zh: "選擇佛典" },
  "Đọc Kinh": { en: "Read Sutras", zh: "閱讀佛典" },
  "Tìm kiếm": { en: "Search", zh: "全文檢索" },
  "Đại Từ Điển": { en: "Dictionary", zh: "佛學大辭典" },
  "Thư viện Phật học": { en: "Buddhist Library", zh: "佛學圖書館" },
  "Đang tải...": { en: "Loading...", zh: "載入中..." },
  "Đang tìm...": { en: "Searching...", zh: "檢索中..." },
  "Đóng": { en: "Close", zh: "關閉" },
  "Lưu": { en: "Save", zh: "收藏" },
  "Đã lưu": { en: "Saved", zh: "已收藏" },
  "Trích dẫn": { en: "Cite", zh: "引用" },
  "Báo lỗi": { en: "Report", zh: "回報勘誤" },
  "Mở đọc": { en: "Read", zh: "開始閱讀" },
  "Nghe": { en: "Listen", zh: "朗讀" },
  "Mục lục": { en: "Contents", zh: "目次" },
  "Tham khảo": { en: "Reference", zh: "參考" },
  "Đối chiếu": { en: "Parallels", zh: "對照" },
  "Dấu trang": { en: "Bookmarks", zh: "書籤" },
  "Vừa đọc": { en: "Recent", zh: "最近閱讀" },
  "Tìm": { en: "Search", zh: "搜尋" },
  "Đặt lại": { en: "Reset", zh: "重設" },
  "Xuất file": { en: "Export", zh: "匯出檔案" },
  "In": { en: "Print", zh: "列印" },
  "Chưa rõ": { en: "Unknown", zh: "未詳" },
  "Không tìm thấy": { en: "No results found", zh: "查無結果" },
  "Quay lại": { en: "Back", zh: "返回" },
  "Trước": { en: "Previous", zh: "上一頁" },
  "Sau": { en: "Next", zh: "下一頁" },
  "Phồn thể": { en: "Traditional", zh: "繁體" },
  "Giản thể": { en: "Simplified", zh: "簡體" },
  "Giấy cổ": { en: "Parchment", zh: "古紙" },
  "Đọc ngay": { en: "Read now", zh: "立即閱讀" },
  "Mở kinh Hán": { en: "Open Chinese Sutra", zh: "開啟漢譯經典" },
  "Đọc theo chương": { en: "Read by chapter", zh: "按章節閱讀" },
  "Đại Tạng Kinh chữ Hán · 22 Tạng Nhóm A + 4 Tạng Nhóm B": {
    en: "Chinese Buddhist Canon · 22 Group A + 4 Group B Canons",
    zh: "漢文大藏經 · A 組 22 藏 + B 組 4 藏",
  },
  "Tra cứu toàn tạng CBETA · Đa ngữ (Hán, Việt, Pāli, Phạn, Anh)": {
    en: "Full-Text CBETA Search · 5 Languages (Chinese, Vietnamese, Pāli, Sanskrit, English)",
    zh: "CBETA 全藏檢索 · 五語對照（漢、越、巴利、梵、英）",
  },
  "Lộ trình Đọc kinh cho Người mới & So sánh Hán, Pāli, Phạn": {
    en: "Beginner Reading Path & Pāli, Sanskrit, Chinese Comparison",
    zh: "初學者讀經路徑與漢、巴、梵術語對照",
  },
  "Giới thiệu & Hướng dẫn Sử dụng · Tra cứu quanglam.net": {
    en: "About & User Guide · quanglam.net",
    zh: "簡介與檢索使用指南 · quanglam.net",
  },
};

export function tr(lang: UILang, vi: string): string {
  if (lang === "vi") return vi;
  const hit = COMMON_UI[vi];
  if (!hit) return vi;
  return lang === "en" ? hit.en : hit.zh;
}
