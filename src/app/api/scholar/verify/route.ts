import { NextResponse } from "next/server";
import { loadDb } from "@/lib/store";
import { verifyPassageInDb } from "@/lib/search";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = (searchParams.get("q") || "").trim();
    const scope = (searchParams.get("scope") || "all") as "all" | "canon" | "books";
    if (query.length < 3) {
      return NextResponse.json({ error: "Vui lòng nhập ít nhất 3 ký tự để truy tìm xuất xứ." }, { status: 400 });
    }
    const db = await loadDb();
    const matches = verifyPassageInDb(db, query, scope);
    return NextResponse.json({ matches });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const query = String(body.query || "").trim();
    const scope = (body.scope || "all") as "all" | "canon" | "books";
    if (query.length < 3) {
      return NextResponse.json({ error: "Vui lòng nhập ít nhất 3 ký tự để truy tìm xuất xứ." }, { status: 400 });
    }
    const db = await loadDb();
    const matches = verifyPassageInDb(db, query, scope);
    return NextResponse.json({ matches });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
