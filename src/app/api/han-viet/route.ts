import { NextResponse } from "next/server";
import { convertToHanViet, HAN_VIET_SOURCE } from "@/lib/han-viet";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const lines = Array.isArray(body?.lines) ? (body.lines as unknown[]) : [];
    const safeLines = lines.slice(0, 1500).map((x) => String(x || ""));
    const missingSet = new Set<string>();
    const readings = safeLines.map((line) => convertToHanViet(line, missingSet));
    return NextResponse.json({
      readings,
      missingChars: Array.from(missingSet),
      source: HAN_VIET_SOURCE,
    });
  } catch {
    return NextResponse.json({ error: "Không chuyển đổi được phiên âm Hán Việt." }, { status: 400 });
  }
}
