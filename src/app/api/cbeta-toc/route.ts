import { NextResponse } from "next/server";

export interface CbetaTocNode {
  title: string;
  juan: number;
  lb: string;
  type?: string;
  n?: number;
  children?: CbetaTocNode[];
}

interface RawMuluNode {
  title?: string;
  juan?: number;
  lb?: string;
  type?: string;
  n?: number;
  children?: RawMuluNode[];
}

function normalizeNodes(nodes: RawMuluNode[] | undefined): CbetaTocNode[] {
  if (!Array.isArray(nodes)) return [];
  const out: CbetaTocNode[] = [];
  for (const item of nodes) {
    if (!item || typeof item !== "object") continue;
    const title = String(item.title || "").trim();
    const juan = Number(item.juan) || 1;
    const lb = String(item.lb || "").trim();
    const children = normalizeNodes(item.children);
    if (!title && children.length === 0) continue;
    out.push({
      title: title || `Quyển ${juan}`,
      juan,
      lb,
      type: item.type ? String(item.type) : undefined,
      n: typeof item.n === "number" ? item.n : undefined,
      ...(children.length > 0 ? { children } : {}),
    });
  }
  return out;
}

export async function GET(req: Request) {
  const work = (new URL(req.url).searchParams.get("work") || "").trim();
  if (!work || !/^[A-Z]{1,3}[A-Za-z]?\d{2,4}[A-Za-z]?$/.test(work)) {
    return NextResponse.json({ work, toc: [] });
  }

  const headers: Record<string, string> = {};
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) headers.Referer = site;
  const key = process.env.CBETA_API_KEY?.trim();
  if (key) headers.Authorization = `Bearer ${key}`;

  try {
    const res = await fetch(
      `https://cbdata.dila.edu.tw/stable/works/toc?work=${encodeURIComponent(work)}`,
      {
        headers,
        next: { revalidate: 86400 * 7 },
        signal: AbortSignal.timeout(12000),
      }
    );
    if (!res.ok) {
      return NextResponse.json({ work, toc: [] });
    }
    const data = (await res.json()) as {
      results?: { mulu?: RawMuluNode[]; juan?: RawMuluNode[] }[];
    };
    const mulu = normalizeNodes(data?.results?.[0]?.mulu);
    if (mulu.length > 0) {
      return NextResponse.json({ work, toc: mulu });
    }
    const juans = normalizeNodes(data?.results?.[0]?.juan);
    return NextResponse.json({ work, toc: juans });
  } catch {
    return NextResponse.json({ work, toc: [] });
  }
}
