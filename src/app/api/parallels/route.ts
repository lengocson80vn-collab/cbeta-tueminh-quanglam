import { NextResponse } from "next/server";

export interface ParallelItem {
  sourceUid: string;
  uid: string;
  acronym: string;
  altAcronym: string;
  originalTitle: string;
  translatedTitle: string;
  rootLang: string;
  type: string; // full | resembling | mention | retelling
  volpages: string;
  internalHref: string | null;
  suttaCentralHref: string;
  tradition: "pali" | "chinese" | "other";
}

interface RawParallelEntry {
  to?: {
    to?: string;
    uid?: string;
    acronym?: string;
    alt_acronym?: string | null;
    original_title?: string | null;
    translated_title?: string | null;
    root_lang?: string | null;
    type?: string | null;
    volpages?: string | null;
  };
}

/**
 * Chuyển mã SuttaCentral của kinh Hán (vd da1, ma98, sa1, ea12.1, t2, t212...)
 * sang mã bộ kinh CBETA trên quanglam.net (/dai-tang/T0001...).
 */
function resolveChineseInternalHref(uid: string, altAcronym: string): string | null {
  const lower = uid.toLowerCase();
  // Kiểm tra alt_acronym dạng "T 125.12.1", "T 26.98", "T 1.1", "T 99.1"
  const altMatch = altAcronym.match(/^T\s*(\d{1,4}[a-z]?)(?:\.|$|\s)/i);
  if (altMatch) {
    const num = altMatch[1];
    const digits = num.match(/^\d+/)?.[0] || "";
    const suffix = num.slice(digits.length);
    if (digits) {
      return `/dai-tang/T${digits.padStart(4, "0")}${suffix}`;
    }
  }
  if (/^da\d+/i.test(lower)) return "/dai-tang/T0001";
  if (/^ma\d+/i.test(lower)) return "/dai-tang/T0026";
  if (/^sa-2\./i.test(lower)) return "/dai-tang/T0100";
  if (/^sa-3\./i.test(lower)) return "/dai-tang/T0101";
  if (/^sa\d+/i.test(lower)) return "/dai-tang/T0099";
  if (/^ea-2\./i.test(lower)) return "/dai-tang/T0150A";
  if (/^ea\d+/i.test(lower)) return "/dai-tang/T0125";

  const tMatch = lower.match(/^t(\d{1,4})([a-z]?)(?:\.|$)/);
  if (tMatch) {
    return `/dai-tang/T${tMatch[1].padStart(4, "0")}${tMatch[2]}`;
  }
  return null;
}

function resolvePaliInternalHref(uid: string): string | null {
  const clean = uid.split("#")[0].trim().toLowerCase();
  if (!clean || !/^[a-z0-9._-]+$/.test(clean)) return null;
  // Các bộ Nikāya Pāli đọc trực tiếp được trên /kinh-pali/[uid]
  if (/^(dn|mn|sn|an|kp|dhp|ud|iti|snp|vv|pv|thag|thig|ja|mil)\d/i.test(clean)) {
    return `/kinh-pali/${encodeURIComponent(clean)}`;
  }
  return null;
}

async function fetchParallelsForUid(uid: string): Promise<ParallelItem[]> {
  try {
    const res = await fetch(
      `https://suttacentral.net/api/parallels/${encodeURIComponent(uid)}`,
      {
        headers: { "User-Agent": "TueMinh-CBETA/1.0" },
        next: { revalidate: 86400 * 7 },
        signal: AbortSignal.timeout(12000),
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Record<string, RawParallelEntry[]>;
    if (!data || typeof data !== "object") return [];

    const items: ParallelItem[] = [];
    const seen = new Set<string>();

    for (const entries of Object.values(data)) {
      if (!Array.isArray(entries)) continue;
      for (const entry of entries) {
        const to = entry?.to;
        if (!to) continue;
        const targetUid = String(to.uid || to.to || "").split("#")[0].trim();
        if (!targetUid || targetUid.toLowerCase() === uid.toLowerCase()) continue;
        const dedupeKey = `${targetUid.toLowerCase()}|${to.type || "full"}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        const rootLang = String(to.root_lang || "").toLowerCase();
        const altAcronym = String(to.alt_acronym || "").trim();
        const acronym = String(to.acronym || targetUid.toUpperCase()).trim();
        const tradition: ParallelItem["tradition"] =
          rootLang === "pli" ? "pali" : rootLang === "lzh" || rootLang === "zh" ? "chinese" : "other";

        const internalHref =
          tradition === "pali"
            ? resolvePaliInternalHref(targetUid)
            : tradition === "chinese"
              ? resolveChineseInternalHref(targetUid, altAcronym)
              : null;

        items.push({
          sourceUid: uid,
          uid: targetUid,
          acronym,
          altAcronym,
          originalTitle: String(to.original_title || "").replace(/^\?$/, "").trim(),
          translatedTitle: String(to.translated_title || "").trim(),
          rootLang,
          type: String(to.type || "full"),
          volpages: String(to.volpages || "").trim(),
          internalHref,
          suttaCentralHref: `https://suttacentral.net/${encodeURIComponent(targetUid)}`,
          tradition,
        });
      }
    }

    // Ưu tiên full parallel trước, sau đó resembling / mention
    const rank = (t: string) => (t === "full" ? 0 : t === "resembling" ? 1 : 2);
    items.sort((a, b) => rank(a.type) - rank(b.type));
    return items;
  } catch {
    return [];
  }
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const uidsParam = (sp.get("uids") || sp.get("uid") || "").trim();
  if (!uidsParam) {
    return NextResponse.json({ parallels: [] });
  }

  const uids = uidsParam
    .split(",")
    .map((u) => u.trim().toLowerCase())
    .filter((u) => /^[a-z0-9._-]+$/.test(u))
    .slice(0, 6);

  if (!uids.length) {
    return NextResponse.json({ parallels: [] });
  }

  const results = await Promise.all(uids.map((u) => fetchParallelsForUid(u)));
  const merged: ParallelItem[] = [];
  const seen = new Set<string>();
  for (const list of results) {
    for (const item of list) {
      const k = `${item.sourceUid}|${item.uid}`;
      if (seen.has(k)) continue;
      seen.add(k);
      merged.push(item);
    }
  }

  return NextResponse.json({ uids, parallels: merged });
}
