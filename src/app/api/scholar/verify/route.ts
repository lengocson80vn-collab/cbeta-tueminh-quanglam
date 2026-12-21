import { NextResponse } from "next/server";
import { loadDb } from "@/lib/store";
import { hasCjk } from "@/lib/indic";
import { verifyPassageFederated, type VerifyScope } from "@/lib/scholar-verify";

const VALID_SCOPES = new Set<VerifyScope>(["all", "canon", "books", "cbeta", "pali"]);

function normalizeScope(raw: string | null | undefined): VerifyScope {
  const s = String(raw || "all") as VerifyScope;
  return VALID_SCOPES.has(s) ? s : "all";
}

function isTooShort(q: string): boolean {
  return hasCjk(q) ? q.length < 2 : q.length < 3;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = (searchParams.get("q") || "").trim();
    const scope = normalizeScope(searchParams.get("scope"));
    if (isTooShort(query)) {
      return NextResponse.json({ error: "Vui lòng nhập ít nhất 2 chữ Hán hoặc 3 ký tự để truy tìm xuất xứ." }, { status: 400 });
    }
    const db = await loadDb();
    const payload = await verifyPassageFederated(db, query, scope);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const query = String(body.query || "").trim();
    const scope = normalizeScope(body.scope);
    if (isTooShort(query)) {
      return NextResponse.json({ error: "Vui lòng nhập ít nhất 2 chữ Hán hoặc 3 ký tự để truy tìm xuất xứ." }, { status: 400 });
    }
    const db = await loadDb();
    const payload = await verifyPassageFederated(db, query, scope);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
