import type { Metadata } from "next";
import { notFound } from "next/navigation";
import React from "react";
import { loadDb } from "@/lib/store";
import { TrangKho } from "@/components/TrangKho";
import { PaliReader, type PaliSegment } from "@/components/PaliReader";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ uid: string }>;
  searchParams: Promise<{ q?: string; author?: string }>;
};

interface SuttaplexItem {
  acronym?: string;
  uid?: string;
  original_title?: string;
  translated_title?: string;
  blurb?: string;
  translations?: {
    lang: string;
    author_uid: string;
    author: string;
    segmented?: boolean;
  }[];
}

interface BilaraResponse {
  root_text?: Record<string, string>;
  translation_text?: Record<string, string>;
  reference_text?: Record<string, string>;
  keys_order?: string[];
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "TueMinh-CBETA/1.0" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function loadPaliSutta(uid: string, preferredAuthor?: string) {
  let cleanUid = uid.trim().toLowerCase();
  if (!/^[a-z0-9._-]+$/i.test(cleanUid)) return null;

  const tryFetchPlex = async (targetUid: string) => {
    const arr = await fetchJson<SuttaplexItem[]>(
      `https://suttacentral.net/api/suttaplex/${encodeURIComponent(targetUid)}`
    );
    const first = Array.isArray(arr) && arr[0] ? arr[0] : null;
    return first && first.uid ? first : null;
  };

  let plex = await tryFetchPlex(cleanUid);
  if (!plex) {
    const rangeMatch = cleanUid.match(/^(an|sn)(\d+)\.(\d+)$/);
    if (rangeMatch) {
      const prefix = `${rangeMatch[1]}${rangeMatch[2]}`;
      const num = Number(rangeMatch[3]);
      const start10 = Math.floor((num - 1) / 10) * 10 + 1;
      const candidateRanges = [
        `${prefix}.${start10}-${start10 + 9}`,
        `${prefix}.${Math.floor((num - 1) / 5) * 5 + 1}-${Math.floor((num - 1) / 5) * 5 + 5}`,
      ];
      for (const cand of candidateRanges) {
        const found = await tryFetchPlex(cand);
        if (found) {
          plex = found;
          cleanUid = cand;
          break;
        }
      }
    }
  }

  // Chọn bản dịch phân đoạn (Bilara) ưu tiên: author truyền vào -> sujato (English CC0) -> bản segmented English khác -> ms (Pāli gốc)
  const segmentedList = (plex?.translations || []).filter((t) => t.segmented);
  const chosen =
    (preferredAuthor && segmentedList.find((t) => t.author_uid === preferredAuthor)) ||
    segmentedList.find((t) => t.lang === "en" && t.author_uid === "sujato") ||
    segmentedList.find((t) => t.lang === "en") ||
    segmentedList.find((t) => t.lang === "pli") ||
    null;

  const authorUid = chosen?.author_uid || preferredAuthor || "sujato";
  let bilara = await fetchJson<BilaraResponse>(
    `https://suttacentral.net/api/bilarasuttas/${encodeURIComponent(cleanUid)}/${encodeURIComponent(authorUid)}`
  );

  // Fallback sang bản Pāli gốc (ms) nếu không có bản dịch tiếng Anh phân đoạn
  if (!bilara?.keys_order?.length && authorUid !== "ms") {
    bilara = await fetchJson<BilaraResponse>(
      `https://suttacentral.net/api/bilarasuttas/${encodeURIComponent(cleanUid)}/ms`
    );
  }

  if (!bilara?.keys_order?.length) return null;

  const root = bilara.root_text || {};
  const trans = bilara.translation_text || {};
  const refs = bilara.reference_text || {};

  const segments: PaliSegment[] = bilara.keys_order
    .map((id) => ({
      id,
      pali: (root[id] || "").trim(),
      en: (trans[id] || "").trim(),
      ref: refs[id] || "",
    }))
    .filter((s) => s.pali || s.en);

  return {
    uid: cleanUid,
    acronym: plex?.acronym || cleanUid.toUpperCase(),
    originalTitle: plex?.original_title || "",
    translatedTitle: plex?.translated_title || "",
    author: chosen?.author || (authorUid === "sujato" ? "Bhikkhu Sujato" : ""),
    blurb: plex?.blurb || "",
    segments,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { uid } = await params;
  return { title: `Kinh Pāli và Anh (${uid.toUpperCase()}) · Tuệ Minh` };
}

export default async function KinhPaliPage({ params, searchParams }: Props) {
  const { uid } = await params;
  const sp = await searchParams;
  const [sutta, db] = await Promise.all([
    loadPaliSutta(uid, sp.author),
    loadDb(),
  ]);

  if (!sutta) notFound();

  return (
    <TrangKho
      tieuDe={`${sutta.acronym} · ${sutta.translatedTitle || sutta.originalTitle || sutta.uid}`}
      footerText="Nguồn kinh Pāli gốc: Mahāsaṅgīti Tipiṭaka Buddhavasse 2500 và bản dịch tiếng Anh từ SuttaCentral (giấy phép CC0, sử dụng phi lợi nhuận)."
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <a href="/" className="text-[#F2BE5C] font-bold hover:underline">
          ← Về trang chủ &amp; Tìm kiếm đa ngữ
        </a>
        <span className="text-[#CFB48E]">
          Đọc trực tiếp trên <strong>quanglam.net</strong> (Nguồn mở Pāli Mahāsaṅgīti &amp; Bhikkhu Sujato CC0 qua SuttaCentral)
        </span>
      </div>

      <PaliReader
        uid={sutta.uid}
        acronym={sutta.acronym}
        originalTitle={sutta.originalTitle}
        translatedTitle={sutta.translatedTitle}
        author={sutta.author}
        blurb={sutta.blurb}
        segments={sutta.segments}
        initialQuery={(sp.q || "").trim()}
        dictionary={db.dictionary}
      />
    </TrangKho>
  );
}
