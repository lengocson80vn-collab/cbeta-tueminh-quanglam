import { NextResponse } from "next/server";
import { readDb, writeDb, nowViTime } from "@/lib/db";
import { getSessionUser, hasRole, forbidden, publicDb } from "@/lib/guard";
import type { DictionaryEntry } from "@/types/tueminh";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ dictionary: db.dictionary });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!hasRole(user, "admin", "editor")) return forbidden();
    const body = await req.json();
    const db = readDb();
    const entry: DictionaryEntry = {
      id: `d-custom-${Date.now()}`,
      hv: String(body.hv || "").trim(),
      en: String(body.en || "").trim(),
      pali: String(body.pali || "—").trim() || "—",
      sanskrit: String(body.sanskrit || "—").trim() || "—",
      han: String(body.han || "").trim(),
      hanSimp: String(body.han || "").trim(),
      topic: String(body.topic || "Giáo lý Cốt lõi"),
      vn: String(body.vn || "").trim(),
      etymology: `Biên soạn bởi ${body.authorName || "Ban Biên tập Tuệ Minh"} — đồng bộ trực tiếp vào Trình đọc & Đại Từ Điển.`,
      refs: [],
    };
    if (!entry.hv || !entry.han || !entry.vn) {
      return NextResponse.json({ error: "Vui lòng điền đủ Tiếng Việt, Tiếng Trung và Giải nghĩa." }, { status: 400 });
    }
    db.dictionary.unshift(entry);
    db.adminLogs.unshift(`${nowViTime()} · Thêm mục từ “${entry.hv}” (${entry.en}) vào Tuệ Minh Phật Học Đại Từ Điển.`);
    writeDb(db);
    return NextResponse.json({ ok: true, entry, db: publicDb(db, user) });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
