import { NextResponse } from "next/server";

const FACET_BASE_URL = "https://cbdata.dila.edu.tw/stable/search/facet?q=%E4%BD%9B";

const FALLBACK_CATEGORIES = [
  "阿含部類",
  "本緣部類",
  "般若部類",
  "法華部類",
  "華嚴部類",
  "寶積部類",
  "涅槃部類",
  "大集部類",
  "經集部類",
  "密教部類",
  "律部類",
  "毘曇部類",
  "中觀部類",
  "瑜伽部類",
  "論集部類",
  "禪宗部類",
  "淨土宗部類",
  "史傳部類",
  "事彙部類",
  "新編部類",
  "南傳大藏經部類",
  "國圖善本部類",
  "敦煌寫本部類",
];

const FALLBACK_DYNASTIES = [
  "東漢",
  "曹魏",
  "吳",
  "西晉",
  "晉",
  "東晉",
  "前涼",
  "前秦/符秦",
  "後秦/姚秦",
  "西秦/乞伏秦",
  "北涼",
  "南北朝",
  "劉宋",
  "元魏/北魏/後魏",
  "東魏",
  "蕭齊/南齊",
  "梁/蕭梁",
  "北齊/高齊",
  "北周/宇文周",
  "陳",
  "隋",
  "唐",
  "後唐",
  "後晉/石晉",
  "南唐",
  "南漢",
  "遼",
  "宋",
  "北宋",
  "南宋",
  "夏/西夏",
  "元",
  "明",
  "清",
  "新羅",
  "高麗",
  "朝鮮",
  "民國",
  "唐宋",
  "胡",
];

interface RawFacetResponse {
  category?: { category_id: number; category_name: string; docs: number; hits: number }[];
  creator?: { creator_id: string; creator_name: string; docs: number; hits: number }[];
  dynasty?: { dynasty: string; docs: number; hits: number }[];
}

function cbetaHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) headers.Referer = site;
  const key = process.env.CBETA_API_KEY?.trim();
  if (key) headers.Authorization = `Bearer ${key}`;
  return headers;
}

/**
 * N5: Cung cấp danh sách đầy đủ Bộ loại, Triều đại và Dịch giả / Tác giả (kèm creator_id chuẩn CBETA)
 * để người dùng tích nhiều mục trong khung Phạm vi tự chọn.
 */
export async function GET() {
  try {
    const res = await fetch(FACET_BASE_URL, {
      headers: cbetaHeaders(),
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      return NextResponse.json({
        categories: FALLBACK_CATEGORIES,
        dynasties: FALLBACK_DYNASTIES,
        creators: [],
      });
    }
    const data = (await res.json()) as RawFacetResponse;
    const categories = Array.from(
      new Set([...(data.category || []).map((c) => c.category_name).filter(Boolean), ...FALLBACK_CATEGORIES])
    );
    const dynasties = Array.from(
      new Set([
        ...(data.dynasty || []).map((d) => d.dynasty).filter((d) => d && d !== "unknown"),
        ...FALLBACK_DYNASTIES,
      ])
    );
    const creators = (data.creator || [])
      .filter((c) => c.creator_id && c.creator_name)
      .sort((a, b) => (b.docs || 0) - (a.docs || 0))
      .map((c) => ({ id: c.creator_id, name: c.creator_name, docs: c.docs || 0 }));

    return NextResponse.json({ categories, dynasties, creators });
  } catch {
    return NextResponse.json({
      categories: FALLBACK_CATEGORIES,
      dynasties: FALLBACK_DYNASTIES,
      creators: [],
    });
  }
}
