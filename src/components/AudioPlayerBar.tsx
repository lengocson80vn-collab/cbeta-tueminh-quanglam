"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Headphones, Play, Pause, SkipBack, SkipForward, Square, X } from "lucide-react";
import { iastToDevanagari, iastToLatinSpeechFallback } from "@/lib/indic";
import type { AudioLang } from "@/types/tueminh";

export interface AudioSegment {
  label: string;
  domAttr?: string;
  domVal?: string;
  vi: string;
  zh: string;
  en: string;
  pali: string;
  sanskrit: string;
}

export interface AudioTrackPayload {
  title: string;
  segments: AudioSegment[];
  initialLang?: AudioLang;
}

interface AudioPlayerBarProps {
  track: AudioTrackPayload | null;
  onClose: () => void;
  showToast: (msg: string) => void;
}

export function pickSpeechVoice(lang: AudioLang): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  let targets = ["en-US", "en-GB", "en"];
  if (lang === "vi") targets = ["vi-VN", "vi"];
  else if (lang === "zh") targets = ["zh-TW", "zh-CN", "zh-HK", "zh"];
  else if (lang === "pali" || lang === "sanskrit") targets = ["sa-IN", "hi-IN", "mr-IN", "en-IN", "hi", "sa"];
  for (const prefix of targets) {
    const hit = voices.find((v) => (v.lang || "").toLowerCase().startsWith(prefix.toLowerCase()));
    if (hit) return hit;
  }
  return null;
}

export function prepareIndicPayload(lang: AudioLang, rawText: string) {
  if (lang === "pali" || lang === "sanskrit") {
    const dev = iastToDevanagari(rawText);
    const indicVoice = pickSpeechVoice(lang);
    const isIndicScript = Boolean(indicVoice && /^(sa|hi|mr)/i.test(indicVoice.lang || ""));
    if (isIndicScript && indicVoice) {
      return { text: dev, langCode: indicVoice.lang, voice: indicVoice, label: `Devanāgarī (${indicVoice.lang})` };
    }
    const fallback = indicVoice || pickSpeechVoice("en");
    return {
      text: iastToLatinSpeechFallback(rawText),
      langCode: fallback ? fallback.lang : "en-IN",
      voice: fallback,
      label: fallback ? `Phiên âm (${fallback.lang})` : "Devanāgarī Bridge",
    };
  }
  const v = pickSpeechVoice(lang);
  const langCode = lang === "vi" ? "vi-VN" : lang === "zh" ? "zh-TW" : "en-US";
  return { text: rawText, langCode, voice: v, label: v ? v.lang : langCode };
}

export function AudioPlayerBar({ track, onClose, showToast }: AudioPlayerBarProps) {
  const [lang, setLang] = useState<AudioLang>("vi");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [sleepMode, setSleepMode] = useState(0);
  const [statusLabel, setStatusLabel] = useState("Sẵn sàng");

  const simTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playingRef = useRef(false);
  const sleepModeRef = useRef(0);
  const langRef = useRef<AudioLang>("vi");
  const rateRef = useRef(1.0);

  useEffect(() => {
    sleepModeRef.current = sleepMode;
  }, [sleepMode]);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);
  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  const clearHighlight = useCallback(() => {
    document.querySelectorAll(".audio-reading-hl").forEach((el) => {
      el.classList.remove("audio-reading-hl", "para-highlight");
    });
  }, []);

  const cancelSpeech = useCallback(() => {
    if (simTimerRef.current) clearTimeout(simTimerRef.current);
    simTimerRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const stopAll = useCallback(
    (msg = "Đã dừng") => {
      cancelSpeech();
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
      playingRef.current = false;
      setPlaying(false);
      setPaused(false);
      setStatusLabel(msg);
      clearHighlight();
    },
    [cancelSpeech, clearHighlight]
  );

  const speakAt = useCallback(
    (segs: AudioSegment[], targetIdx: number, targetLang: AudioLang, targetRate: number) => {
      if (!segs.length) return;
      if (targetIdx < 0) targetIdx = 0;
      if (targetIdx >= segs.length) {
        stopAll("Đã đọc xong");
        showToast("Đã nghe hoàn tất toàn bộ tài liệu!");
        return;
      }

      cancelSpeech();
      setIndex(targetIdx);
      playingRef.current = true;
      setPlaying(true);
      setPaused(false);

      const seg = segs[targetIdx];
      clearHighlight();
      if (seg.domAttr && seg.domVal) {
        const el = document.querySelector(`[${seg.domAttr}="${seg.domVal}"]`);
        if (el) {
          el.classList.add("audio-reading-hl", "para-highlight");
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }

      const langNames: Record<AudioLang, string> = {
        vi: "Tiếng Việt",
        zh: "Tiếng Trung",
        en: "English",
        pali: "Pāli (Devanāgarī)",
        sanskrit: "Phạn (Sanskrit)",
      };
      setStatusLabel(`Đang đọc · ${langNames[targetLang]}`);

      const rawText = (seg[targetLang] || seg.vi || "").trim();
      const onDone = () => {
        if (!playingRef.current) return;
        if (sleepModeRef.current === 1) {
          stopAll("Đã dừng (Hết đoạn)");
          showToast("Đã dừng sách nói sau khi đọc xong đoạn hiện tại.");
          return;
        }
        if (targetIdx + 1 < segs.length) {
          speakAt(segs, targetIdx + 1, langRef.current, rateRef.current);
        } else {
          stopAll("Đã đọc xong");
          showToast("Đã nghe hoàn tất!");
        }
      };

      if (typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") {
        try {
          const payload = prepareIndicPayload(targetLang, rawText);
          const u = new SpeechSynthesisUtterance(payload.text);
          u.lang = payload.langCode;
          u.rate = targetLang === "pali" || targetLang === "sanskrit" ? Math.max(0.65, targetRate * 0.9) : targetRate;
          if (payload.voice) u.voice = payload.voice;
          let ended = false;
          u.onend = () => {
            if (!ended) {
              ended = true;
              onDone();
            }
          };
          u.onerror = (ev) => {
            if (ended) return;
            ended = true;
            if (ev && (ev.error === "canceled" || ev.error === "interrupted")) return;
            setStatusLabel("Đang chạy chế độ đọc chữ nổi");
            simTimerRef.current = setTimeout(onDone, 5000);
          };
          window.speechSynthesis.speak(u);
          return;
        } catch {
          // fallback below
        }
      }
      setStatusLabel("Đang chạy chế độ đọc chữ nổi");
      simTimerRef.current = setTimeout(onDone, 5000);
    },
    [cancelSpeech, clearHighlight, showToast, stopAll]
  );

  // Auto-start when track changes
  useEffect(() => {
    if (!track) {
      stopAll("Đã đóng");
      return;
    }
    const nextLang = track.initialLang || langRef.current;
    setLang(nextLang);
    langRef.current = nextLang;
    speakAt(track.segments, 0, nextLang, rateRef.current);
    return () => {
      cancelSpeech();
      clearHighlight();
    };
  }, [track, speakAt, stopAll, cancelSpeech, clearHighlight]);

  if (!track) return null;
  const currentSeg = track.segments[index];
  const rawDisplay = currentSeg ? currentSeg[lang] || currentSeg.vi : "";
  const excerpt =
    (lang === "pali" || lang === "sanskrit") && rawDisplay
      ? `${rawDisplay}  |  ${iastToDevanagari(rawDisplay)}`
      : rawDisplay;

  const langOptions: { id: AudioLang; label: string }[] = [
    { id: "vi", label: "🇻🇳 Việt" },
    { id: "zh", label: "🇹🇼 Trung" },
    { id: "en", label: "🌐 Anh" },
    { id: "pali", label: "☸ Pāli" },
    { id: "sanskrit", label: "🕉 Phạn" },
  ];

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t-2 border-[#E0A94A] shadow-2xl px-3 sm:px-5 py-2.5 text-xs">
      <div className="max-w-[1340px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-lg bg-[#8E1B22] text-[#FFE7A8] flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-[#F3E6CC] truncate max-w-[230px] sm:max-w-sm">
                {track.title} {currentSeg ? `· ${currentSeg.label} (${index + 1}/${track.segments.length})` : ""}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#432817] text-[#F2BE5C] font-semibold">{statusLabel}</span>
            </div>
            <div className="text-[#CFB48E] truncate max-w-[260px] sm:max-w-lg">{excerpt}</div>
          </div>
        </div>

        {/* 5-Language Switcher */}
        <div className="inline-flex flex-wrap rounded-lg border border-[#5F3D23] bg-[#2A170D] p-0.5 shrink-0">
          {langOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setLang(opt.id);
                langRef.current = opt.id;
                if (playing && !paused) speakAt(track.segments, index, opt.id, rate);
                showToast(`Đã chuyển Sách nói sang ${opt.label}`);
              }}
              className={`px-2.5 min-h-[44px] sm:min-h-[32px] rounded font-semibold transition cursor-pointer ${
                lang === opt.id ? "bg-[#8E1B22] text-white" : "text-[#CFB48E] hover:text-[#F2BE5C]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => speakAt(track.segments, Math.max(0, index - 1), lang, rate)}
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] cursor-pointer"
            title="Đoạn trước"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (playing && !paused) {
                setPaused(true);
                playingRef.current = false;
                cancelSpeech();
                setStatusLabel("Tạm dừng");
              } else {
                speakAt(track.segments, index, lang, rate);
              }
            }}
            className="inline-flex items-center justify-center gap-1 px-3 min-h-[44px] sm:min-h-[34px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-semibold cursor-pointer"
          >
            {playing && !paused ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing && !paused ? "Tạm dừng" : paused ? "Tiếp tục" : "Phát"}</span>
          </button>
          <button
            type="button"
            onClick={() => speakAt(track.segments, Math.min(track.segments.length - 1, index + 1), lang, rate)}
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] cursor-pointer"
            title="Đoạn tiếp"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stopAll("Đã dừng")}
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded border border-[#5F3D23] bg-[#2A170D] hover:border-[#E0A94A] hover:text-[#F2BE5C] cursor-pointer"
            title="Dừng"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Speed, Sleep Timer & Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          <select
            value={rate}
            onChange={(e) => {
              const r = Number(e.target.value) || 1;
              setRate(r);
              rateRef.current = r;
              if (playing && !paused) speakAt(track.segments, index, lang, r);
            }}
            className="px-2 min-h-[44px] sm:min-h-[34px] rounded border border-[#5F3D23] bg-[#2A170D] font-mono"
          >
            <option value={0.75}>0.75x</option>
            <option value={0.9}>0.9x</option>
            <option value={1}>1.0x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
          </select>

          <select
            value={sleepMode}
            onChange={(e) => {
              const sm = Number(e.target.value) || 0;
              setSleepMode(sm);
              sleepModeRef.current = sm;
              if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
              if (sm === 15 || sm === 30) {
                sleepTimerRef.current = setTimeout(() => {
                  stopAll(`Tắt theo hẹn giờ (${sm}p)`);
                  showToast(`Sách nói tự động dừng sau ${sm} phút.`);
                }, sm * 60 * 1000);
              }
            }}
            className="hidden sm:block px-2 min-h-[34px] rounded border border-[#5F3D23] bg-[#2A170D]"
          >
            <option value={0}>Hẹn ngủ: Tắt</option>
            <option value={15}>Tắt sau 15p</option>
            <option value={30}>Tắt sau 30p</option>
            <option value={1}>Hết đoạn này</option>
          </select>

          <button
            type="button"
            onClick={() => {
              stopAll("Đã đóng");
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded border border-[#5F3D23] bg-[#2A170D] hover:text-[#F2BE5C] cursor-pointer"
            title="Đóng trình phát"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
