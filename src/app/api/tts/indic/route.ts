import { NextResponse } from "next/server";
import { iastToDevanagari, iastToVnPhonetic, iastToLatinSpeechFallback } from "@/lib/indic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const text = String(body.text || "").trim();
    const lang = body.lang === "sanskrit" ? "sanskrit" : "pali";
    if (!text) {
      return NextResponse.json({ error: "Vui lòng nhập văn bản Pāli hoặc Phạn." }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      lang,
      iast: text,
      devanagari: iastToDevanagari(text),
      vnPhonetic: iastToVnPhonetic(text),
      latinSpeechFallback: iastToLatinSpeechFallback(text),
      engine: process.env.INDIC_TTS_ENDPOINT ? "Meta MMS-TTS Sanskrit / AI4Bharat" : "Devanāgarī Neural Bridge (Browser/Cloud Ready)",
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
