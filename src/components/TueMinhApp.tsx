"use client";

import React, { useCallback, useEffect, useState } from "react";
import { HeaderBanner, type ActiveView } from "./HeaderBanner";
import { Footer } from "./Footer";
import { SelectorDrawer, type SelectorMode } from "./SelectorDrawer";
import { HomeView } from "./HomeView";
import { ReaderView } from "./ReaderView";
import { SearchView } from "./SearchView";
import { DictionaryView } from "./DictionaryView";
import { ScholarLibraryView } from "./ScholarLibraryView";
import { StudioView } from "./StudioView";
import { AdminView } from "./AdminView";
import { AuthModal } from "./AuthModal";
import { AudioPlayerBar, type AudioTrackPayload } from "./AudioPlayerBar";
import { setStoredUiLang } from "@/lib/ui-i18n";
import type { LibraryBook, MemberAccount, SutraWork, TueMinhDatabase, UILang } from "@/types/tueminh";

interface TueMinhAppProps {
  initialDb: TueMinhDatabase;
  initialUser: MemberAccount | null;
  /** Khu quản trị /quan-tri: Kho & Dịch và Quản trị Admin. */
  adminArea?: boolean;
  /** True chỉ khi cổng gửi OTP (Zalo ZNS / SMS) đã được cấu hình. */
  otpEnabled?: boolean;
}

const UI_LANG_KEY = "tueminh_ui_lang";

export function TueMinhApp({ initialDb, initialUser, adminArea = false, otpEnabled = false }: TueMinhAppProps) {
  const [db, setDb] = useState<TueMinhDatabase>(initialDb);
  const [user, setUser] = useState<MemberAccount | null>(initialUser);
  const [uiLang, setUiLangState] = useState<UILang>("vi");
  const [view, setView] = useState<ActiveView>(adminArea ? "studio" : "home");

  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorMode, setSelectorMode] = useState<SelectorMode>("category");
  const [authOpen, setAuthOpen] = useState(false);

  // Navigation sub-states
  const [activeSutraId, setActiveSutraId] = useState("T0235");
  const [searchQuery, setSearchQuery] = useState("Tứ Thánh đế");
  const [dictQuery, setDictQuery] = useState("");
  const [scholarTab, setScholarTab] = useState<"finder" | "library" | "addbook">("finder");
  const [scholarBookId, setScholarBookId] = useState<string | null>(null);
  const [studioSutraId, setStudioSutraId] = useState("T0001");
  const [studioTab, setStudioTab] = useState<"repo" | "direct" | "docx" | "glossary">("repo");
  const [adminTab, setAdminTab] = useState<"overview" | "social" | "members" | "canons" | "revisions" | "settings">("overview");
  const [adminSocialSutraId, setAdminSocialSutraId] = useState("T0235");

  const [audioTrack, setAudioTrack] = useState<AudioTrackPayload | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [urlHydrated, setUrlHydrated] = useState(false);

  // B4: Khôi phục & ghi nhớ ngôn ngữ giao diện sau khi tải lại trang
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(UI_LANG_KEY);
      if (saved === "vi" || saved === "zh" || saved === "en") {
        setUiLangState(saved);
        setStoredUiLang(saved);
      }
    } catch {
      // ignore
    }

    const applyFromLocation = () => {
      if (adminArea) return;
      const sp = new URLSearchParams(window.location.search);
      const qKinh = sp.get("kinh");
      const qView = sp.get("view") as ActiveView | null;
      const qSearch = sp.get("q");
      const qOpen = sp.get("open");
      if (qOpen === "selector") {
        setSelectorMode("category");
        setSelectorOpen(true);
      }
      if (qKinh && initialDb.sutras[qKinh]) {
        setActiveSutraId(qKinh);
        setView("reader");
      } else if (qView && ["home", "reader", "search", "dict", "scholar"].includes(qView)) {
        setView(qView);
        if (qView === "search" && qSearch) setSearchQuery(qSearch);
        if (qView === "dict" && qSearch) setDictQuery(qSearch);
      } else {
        setView("home");
      }
    };

    applyFromLocation();
    setUrlHydrated(true);

    const onPopState = () => applyFromLocation();
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [adminArea, initialDb.sutras]);

  const setUiLang = useCallback((next: UILang) => {
    setUiLangState(next);
    setStoredUiLang(next);
  }, []);

  // B13 & N4: Đồng bộ đường dẫn (giữ trọn tham số tìm kiếm khi ở view=search, chỉ dọn khi rời khỏi search)
  useEffect(() => {
    if (!urlHydrated || adminArea || typeof window === "undefined") return;
    const SEARCH_ONLY_PARAMS = [
      "q",
      "mode",
      "n1",
      "n2",
      "nd",
      "adv",
      "tab",
      "order",
      "page",
      "canon",
      "cat",
      "works",
      "creator",
      "dynasty",
      "scopeName",
      "lang",
      "scl",
      "cl",
    ];
    const url = new URL(window.location.href);
    if (view === "search") {
      url.searchParams.set("view", "search");
      url.searchParams.delete("kinh");
    } else {
      SEARCH_ONLY_PARAMS.forEach((k) => url.searchParams.delete(k));
      if (view === "reader") {
        url.searchParams.set("view", "reader");
        url.searchParams.set("kinh", activeSutraId);
      } else if (view === "home") {
        url.searchParams.delete("view");
        url.searchParams.delete("kinh");
      } else {
        url.searchParams.set("view", view);
        url.searchParams.delete("kinh");
      }
    }
    const nextHref = url.pathname + (url.search ? url.search : "");
    const curHref = window.location.pathname + window.location.search;
    if (nextHref !== curHref) {
      window.history.replaceState({}, "", nextHref);
    }
  }, [view, activeSutraId, adminArea, urlHydrated]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const openSutra = useCallback((sid: string, pid?: string) => {
    setActiveSutraId(sid);
    setView("reader");
    if (pid) {
      setTimeout(() => {
        const el = document.querySelector(`[data-para-id="${pid}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.classList.add("para-highlight");
          setTimeout(() => el.classList.remove("para-highlight"), 2200);
        }
      }, 120);
    }
  }, []);

  const listenSutra = useCallback(
    (sutra: SutraWork) => {
      const tr = sutra.translations[0];
      setAudioTrack({
        title: `${sutra.id} · ${sutra.titleVn}`,
        segments: sutra.paragraphs.map((p, i) => ({
          label: `Đoạn ${i + 1} [${p.anchor}]`,
          domAttr: "data-para-id",
          domVal: p.id,
          vi: tr?.paragraphs[p.id]?.text || p.hv,
          zh: p.han.replace(/\[网\*圭\]/g, "罣"),
          en: p.en || `${sutra.titleEn}, section ${i + 1}`,
          pali: p.pali || "Evaṃ me sutaṃ. Namo tassa bhagavato.",
          sanskrit: p.sanskrit || p.pali || "Evaṃ mayā śrutam. Prajñāpāramitā.",
        })),
      });
      showToast(`Đang phát Kinh nói 5 ngôn ngữ: ${sutra.titleVn}`);
    },
    [showToast]
  );

  const listenBook = useCallback(
    (book: LibraryBook) => {
      setScholarTab("library");
      setScholarBookId(book.id);
      setView("scholar");
      setAudioTrack({
        title: book.title,
        segments: book.pages.map((pg, idx) => ({
          label: `Trang ${pg.page}`,
          domAttr: "data-book-page",
          domVal: String(pg.page),
          vi: idx === 0 ? `${book.title}. ${pg.chapter}. ${pg.text}` : `${pg.chapter}. ${pg.text}`,
          zh: pg.zh || pg.text,
          en: pg.en || pg.text,
          pali: pg.pali || "Namo tassa bhagavato arahato sammāsambuddhassa.",
          sanskrit: pg.sanskrit || "Namo buddhāya. Prajñāpāramitā.",
        })),
      });
      showToast(`Đang phát Sách nói: ${book.title}`);
    },
    [showToast]
  );

  // B21: Phát sách nói ngay tại chỗ (không chuyển sang Kệ sách Tuệ Minh) dùng cho Thư viện Mở
  const playAudioInPlace = useCallback(
    (track: AudioTrackPayload) => {
      setAudioTrack(track);
      showToast(`Đang phát Sách nói: ${track.title}`);
    },
    [showToast]
  );

  const sutrasList = Object.values(db.sutras);
  // A13: Chỉ đếm bộ đã dịch trọn (từ 10 đoạn Việt dịch trở lên; các bộ hiện tại đang ở dạng trích 1–3 đoạn)
  const vnDone = sutrasList.filter((s) => {
    const tr = s.translations[0];
    if (!tr) return false;
    const count = Object.values(tr.paragraphs || {}).filter((p) => p?.text?.trim()).length;
    return count >= 10;
  }).length;

  return (
    <div className={`min-h-screen flex flex-col ${audioTrack ? "pb-24" : ""}`}>
      <HeaderBanner
        adminArea={adminArea}
        otpEnabled={otpEnabled}
        uiLang={uiLang}
        setUiLang={setUiLang}
        activeView={view}
        onNavigate={(v) => setView(v)}
        onOpenSelector={() => {
          setSelectorMode("category");
          setSelectorOpen(true);
        }}
        onQuickSearch={(q) => {
          setSearchQuery(q);
          setView("search");
        }}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        repoBadge={`${vnDone}/${sutrasList.length}`}
        socialQueueCount={db.socialQueue.length}
      />

      <main className="flex-1 flex flex-col">
        {view === "home" && (
          <HomeView
            uiLang={uiLang}
            onOpenDict={(q) => {
              setDictQuery(q);
              setView("dict");
            }}
            adminArea={adminArea}
            otpEnabled={otpEnabled}
            db={db}
            user={user}
            onOpenSutra={openSutra}
            onOpenStudio={(sid, t) => {
              setStudioSutraId(sid);
              setStudioTab(t);
              setView("studio");
            }}
            onOpenSocialFor={(sid) => {
              setAdminSocialSutraId(sid);
              setAdminTab("social");
              setView("admin");
            }}
            onOpenSelector={(m) => {
              setSelectorMode(m);
              setSelectorOpen(true);
            }}
            onRunSearch={(q) => {
              setSearchQuery(q);
              setView("search");
            }}
            onNavigate={(v) => setView(v)}
            onOpenScholar={(t, bid) => {
              setScholarTab(t);
              setScholarBookId(bid || null);
              setView("scholar");
            }}
            onListenBook={listenBook}
            onListenSutra={listenSutra}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}

        {view === "reader" && (
          <ReaderView
            adminArea={adminArea}
            key={activeSutraId}
            db={db}
            sutraId={activeSutraId}
            user={user}
            onSelectSutra={openSutra}
            onOpenStudio={(sid) => {
              setStudioSutraId(sid);
              setStudioTab("docx");
              setView("studio");
            }}
            onOpenSocialFor={(sid) => {
              setAdminSocialSutraId(sid);
              setAdminTab("social");
              setView("admin");
            }}
            onOpenGreatDict={(q) => {
              setDictQuery(q);
              setView("dict");
            }}
            onListenSutra={listenSutra}
            onDbUpdated={setDb}
            onOpenAuth={() => setAuthOpen(true)}
            showToast={showToast}
          />
        )}

        {view === "search" && <SearchView db={db} initialQuery={searchQuery} onOpenSutra={openSutra} />}

        {view === "dict" && (
          <DictionaryView
            adminArea={adminArea}
            db={db}
            initialQuery={dictQuery}
            user={user}
            onJumpSutra={openSutra}
            onRunSearch={(q) => {
              setSearchQuery(q);
              setView("search");
            }}
            onDbUpdated={setDb}
            onOpenAuth={() => setAuthOpen(true)}
            showToast={showToast}
          />
        )}

        {view === "scholar" && (
          <ScholarLibraryView
            adminArea={adminArea}
            key={`${scholarTab}-${scholarBookId || "shelf"}`}
            db={db}
            initialTab={scholarTab}
            initialBookId={scholarBookId}
            user={user}
            onJumpSutra={openSutra}
            onListenBook={listenBook}
            onPlayAudioTrack={playAudioInPlace}
            onDbUpdated={setDb}
            onOpenAuth={() => setAuthOpen(true)}
            showToast={showToast}
          />
        )}

        {adminArea && view === "studio" && (
          <StudioView
            key={`${studioSutraId}-${studioTab}`}
            db={db}
            initialSutraId={studioSutraId}
            initialTab={studioTab}
            user={user}
            onDbUpdated={setDb}
            onOpenSutra={openSutra}
            onOpenAuth={() => setAuthOpen(true)}
            showToast={showToast}
          />
        )}

        {adminArea && view === "admin" && (
          <AdminView
            key={`${adminTab}-${adminSocialSutraId}`}
            db={db}
            initialTab={adminTab}
            initialSocialSutraId={adminSocialSutraId}
            user={user}
            onDbUpdated={setDb}
            onOpenSutra={openSutra}
            onOpenAuth={() => setAuthOpen(true)}
            showToast={showToast}
          />
        )}
      </main>

      <Footer uiLang={uiLang} />

      <SelectorDrawer
        open={selectorOpen}
        initialMode={selectorMode}
        sutras={sutrasList}
        onClose={() => setSelectorOpen(false)}
        onSelectSutra={openSutra}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        onAuthenticated={(u, nextDb) => {
          setUser(u);
          if (nextDb) setDb(nextDb);
        }}
        showToast={showToast}
      />

      <AudioPlayerBar track={audioTrack} onClose={() => setAudioTrack(null)} showToast={showToast} />

      {toastMsg && (
        <div
          className={`fixed right-4 z-50 max-w-[90vw] px-4 py-2.5 rounded-lg bg-[#8E1B22] border border-[#F5C663]/60 text-white text-xs font-semibold shadow-xl ${
            audioTrack ? "top-20" : "bottom-6"
          }`}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
