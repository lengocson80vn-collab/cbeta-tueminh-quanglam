import { NextResponse } from "next/server";
import { nowViTime } from "@/lib/db";
import { openDb, loadDb } from "@/lib/store";
import { getSessionUser, hasRole, forbidden, publicDb } from "@/lib/guard";
import type { LibraryBook } from "@/types/tueminh";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await loadDb();
  return NextResponse.json({ books: db.books });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!hasRole(user, "admin", "editor")) return forbidden();
    const body = await req.json();
    const { db, save } = await openDb();
    const rawParas = String(body.content || "")
      .split(/\r?\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!rawParas.length) {
      return NextResponse.json({ error: "Vui lòng nhập nội dung văn bản sách." }, { status: 400 });
    }
    const startPage = Math.max(1, Number(body.startPage) || 1);
    const chapter = String(body.chapter || "Chương 1").trim();
    const newId = `BK-${String(db.books.length + 1).padStart(3, "0")}`;

    const book: LibraryBook = {
      id: newId,
      title: String(body.title || "").trim(),
      author: String(body.author || "").trim(),
      translator: String(body.publisherName || "Ban Biên tập Tuệ Minh"),
      publisher: String(body.publisher || "NXB Hồng Đức").trim(),
      place: "Việt Nam",
      year: Number(body.year) || 2026,
      edition: "Ấn bản Thư viện Số Tuệ Minh",
      isbn: String(body.isbn || "978-604-398-000-0").trim(),
      totalPages: startPage + rawParas.length + 120,
      language: "Tiếng Việt",
      topic: String(body.topic || "Nghiên cứu Kinh điển"),
      summary: String(body.summary || "Tài liệu Phật học trong Thư viện Online Tuệ Minh.").trim(),
      pages: rawParas.map((txt, idx) => ({
        page: startPage + idx,
        chapter: idx === 0 ? chapter : `${chapter} (tiếp theo)`,
        text: txt,
      })),
    };

    db.books.unshift(book);
    db.adminLogs.unshift(`${nowViTime()} · Xuất bản sách “${book.title}” (${book.id}) lên Thư viện Online & chỉ mục Học giả.`);
    await save();
    return NextResponse.json({ ok: true, book, db: publicDb(db, user) });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
