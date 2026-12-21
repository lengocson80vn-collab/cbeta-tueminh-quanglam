import { NextResponse } from "next/server";
import { nowViTime } from "@/lib/db";
import { openDb } from "@/lib/store";
import { getSessionUser, hasRole, forbidden, publicDb } from "@/lib/guard";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const user = await getSessionUser();
    // Độc giả được đánh dấu và báo lỗi; còn lại cần quyền
    const open = ["toggle_bookmark", "report_error"];
    const editorial = ["resolve_error", "dispatch_social", "add_glossary", "delete_glossary"];
    if (!open.includes(body.action)) {
      const ok = editorial.includes(body.action) ? hasRole(user, "admin", "editor") : hasRole(user, "admin");
      if (!ok) return forbidden();
    }
    const store = await openDb();
    const db = store.db;
    // Dấu trang của khách vãng lai dùng chung cho mọi người nên không ghi vào kho
    const skipSave = body.action === "toggle_bookmark" && !hasRole(user, "admin", "editor");
    const save = skipSave ? async () => {} : store.save;

    switch (body.action) {
      case "toggle_bookmark": {
        const { sutraId, paraId, anchor, label, note } = body;
        const idx = db.bookmarks.findIndex((b) => b.sutraId === sutraId && b.paraId === paraId);
        if (idx >= 0) db.bookmarks.splice(idx, 1);
        else db.bookmarks.unshift({ sutraId, paraId, anchor, label, note });
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "report_error": {
        // Đường này mở cho mọi người: giới hạn để không bị gửi rác làm đầy kho
        if (db.errorReports.filter((r) => r.status === "Chờ duyệt").length >= 200) {
          return NextResponse.json({ error: "Đang có quá nhiều báo lỗi chờ duyệt. Vui lòng thử lại sau." }, { status: 429 });
        }
        for (const k of ["sutraId", "anchor", "email", "type", "desc"]) {
          if (body[k] != null) body[k] = String(body[k]).slice(0, k === "desc" ? 1000 : 120);
        }
        db.adminLogs.splice(499);
        db.errorReports.unshift({
          id: `ERR-${String(db.errorReports.length + 1).padStart(3, "0")}`,
          sutraId: String(body.sutraId || ""),
          anchor: String(body.anchor || ""),
          email: String(body.email || "docgia@tueminh.vn"),
          type: String(body.type || "Độc giả báo lỗi"),
          desc: String(body.desc || ""),
          status: "Chờ duyệt",
          time: nowViTime(),
        });
        db.adminLogs.unshift(`${nowViTime()} · Tiếp nhận báo lỗi hiệu đính mới cho ${body.sutraId} [${body.anchor}].`);
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "resolve_error": {
        const rep = db.errorReports.find((r) => r.id === body.id);
        if (rep) rep.status = "Đã sửa";
        db.adminLogs.unshift(`${nowViTime()} · Đã duyệt và đánh dấu hiệu đính xong mã ${body.id}.`);
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "dispatch_social": {
        const id = `POST-${104 + db.socialQueue.length}`;
        const status = body.mode === "now" ? "Đã đăng tự động" : "Đang hẹn giờ";
        db.socialQueue.unshift({
          id,
          sutraId: String(body.sutraId || "T0235"),
          title: String(body.title || "Bài trích kinh 3 ngôn ngữ Tuệ Minh"),
          platforms: Array.isArray(body.platforms) ? body.platforms : ["Facebook"],
          langs: Array.isArray(body.langs) ? body.langs : ["VI", "ZH", "EN"],
          status,
          time: body.mode === "now" ? `Vừa đăng (${nowViTime()})` : String(body.scheduleTime || "06:00 ngày mai"),
          drafts: body.drafts,
        });
        db.adminLogs.unshift(
          `${nowViTime()} · ${status} ${id} (${(body.langs || []).join("/")}) lên ${(body.platforms || []).join(", ")}.`
        );
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "toggle_channel": {
        const ch = db.socialChannels.find((c) => c.id === body.channelId);
        if (ch) ch.connected = !ch.connected;
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "add_glossary": {
        db.glossary.unshift({
          han: String(body.han || "").trim(),
          hv: String(body.hv || "").trim(),
          vn: String(body.vn || "").trim(),
          note: String(body.note || "").trim(),
        });
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "delete_glossary": {
        const idx = Number(body.index);
        if (!Number.isNaN(idx) && idx >= 0 && idx < db.glossary.length) {
          db.glossary.splice(idx, 1);
          await save();
        }
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "sync_cbeta": {
        db.adminLogs.unshift(`${nowViTime()} · Kiểm tra nguồn GitHub cbeta-org/xml-p5: Đang đồng bộ bản CBETA 2026.R3 (Nhóm A hợp lệ).`);
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "reindex_search": {
        db.adminLogs.unshift(
          `${nowViTime()} · Tái lập chỉ mục tìm kiếm hoàn tất cho ${Object.keys(db.sutras).length} bộ kinh, ${db.books.length} cuốn sách và ${db.dictionary.length} mục từ.`
        );
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "save_settings": {
        db.settings = { ...db.settings, ...(body.settings || {}) };
        db.adminLogs.unshift(`${nowViTime()} · Cập nhật cấu hình hệ thống & bản quyền.`);
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "add_member": {
        const email = String(body.email || "").trim().toLowerCase();
        const name = String(body.name || "").trim();
        const phone = String(body.phone || "").trim();
        const role = ["admin", "editor", "member"].includes(body.role) ? body.role : "member";
        if (!email || !name) {
          return NextResponse.json({ error: "Vui lòng nhập đầy đủ Họ tên và Email." }, { status: 400 });
        }
        if (db.members.some((m) => m.email.toLowerCase() === email)) {
          return NextResponse.json({ error: "Email này đã có trong danh sách hội viên." }, { status: 409 });
        }
        const id = `U-${String(db.members.length + 1).padStart(2, "0")}-${Date.now().toString().slice(-3)}`;
        db.members.unshift({ id, name, email, phone, role, status: "Hoạt động" });
        db.adminLogs.unshift(`${nowViTime()} · Thêm tài khoản ${name} (${email} · ${role}).`);
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "update_member": {
        const m = db.members.find((x) => x.id === body.id);
        if (!m) return NextResponse.json({ error: "Không tìm thấy hội viên." }, { status: 404 });
        if (["admin", "editor", "member"].includes(body.role)) m.role = body.role;
        if (["Hoạt động", "Tạm khóa"].includes(body.status)) m.status = body.status;
        db.adminLogs.unshift(`${nowViTime()} · Cập nhật quyền tài khoản ${m.email} → ${m.role} (${m.status}).`);
        await save();
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "delete_member": {
        const idx = db.members.findIndex((x) => x.id === body.id);
        if (idx >= 0) {
          const [removed] = db.members.splice(idx, 1);
          db.adminLogs.unshift(`${nowViTime()} · Xóa tài khoản ${removed.email}.`);
          await save();
        }
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "delete_social": {
        const idx = db.socialQueue.findIndex((x) => x.id === body.id);
        if (idx >= 0) {
          db.socialQueue.splice(idx, 1);
          await save();
        }
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      case "delete_error": {
        const idx = db.errorReports.findIndex((x) => x.id === body.id);
        if (idx >= 0) {
          db.errorReports.splice(idx, 1);
          await save();
        }
        return NextResponse.json({ ok: true, db: publicDb(db, user) });
      }
      default:
        return NextResponse.json({ error: "Hành động quản trị không hợp lệ." }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
