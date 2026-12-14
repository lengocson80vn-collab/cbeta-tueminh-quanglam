import { NextResponse } from "next/server";
import { nowViTime, createSeedDatabase } from "@/lib/db";
import { openDb, loadDb } from "@/lib/store";
import { getSessionUser, hasRole, forbidden, publicDb } from "@/lib/guard";
import { CATEGORIES_22, GROUP_B_BLOCKED_CODES } from "@/lib/constants";
import type { SutraWork, TranslationVersion } from "@/types/tueminh";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await loadDb();
  return NextResponse.json({ sutras: db.sutras });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!hasRole(user, "admin", "editor")) return forbidden();
    const body = await req.json();
    const { db, save } = await openDb();

    if (body.action === "ingest") {
      if (!hasRole(user, "admin")) return forbidden();
      const id = String(body.id || "").trim().toUpperCase();
      const canonMatch = id.match(/^[A-Z]+/);
      const canon = canonMatch ? canonMatch[0] : "T";

      if (db.settings.blockGroupB && GROUP_B_BLOCKED_CODES.has(canon)) {
        return NextResponse.json(
          { error: `Tạng "${canon}" thuộc Nhóm B CBETA (không thuộc giấy phép CC BY-NC-SA 4.0) — hệ thống tự động chặn.` },
          { status: 403 }
        );
      }

      const cat = CATEGORIES_22.find((c) => c.id === body.categoryId) || CATEGORIES_22[0];
      const num = Number(id.replace(/^[A-Z]+/, "")) || 366;
      const authorName = String(body.publisherName || "Thầy Thích Quảng Lâm");

      const newSutra: SutraWork = {
        id,
        canon,
        vol: `${canon}12`,
        volNum: 12,
        num,
        juans: 1,
        currentJuan: 1,
        categoryId: cat.id,
        categoryName: cat.name,
        titleVn: String(body.titleVn || "").trim(),
        titleHan: String(body.titleHan || "").trim(),
        titleEn: String(body.titleVn || "").trim(),
        paliParallel: "Kho tự động (Hán + Phiên âm + Việt dịch)",
        translator: String(body.translator || "Cưu-ma-la-thập").trim(),
        dynastyId: "hautan",
        dynasty: "Diêu Tần",
        year: 402,
        baseEdition: `CBETA 2026.R3, ${canon}12, no. ${num}, p. 0346b10`,
        toc: [{ id: `p-${id}-1`, label: "Chánh văn", level: 0 }],
        translations: [
          {
            id: "v1",
            label: `Bản dịch ${authorName} (Tuệ Minh 2026.1)`,
            translator: authorName,
            release: "Tuệ Minh 2026.1",
            status: "published",
            paragraphs: {
              [`p-${id}-1`]: {
                text: String(body.vn || "").trim(),
                note: "Nhập Kho kèm nền Hán–Việt.",
              },
            },
          },
        ],
        paragraphs: [
          {
            id: `p-${id}-1`,
            type: "prose",
            anchor: "0346b10",
            pali: String(body.pali || "").trim() || "Evaṃ me sutaṃ. Namo tassa bhagavato.",
            sanskrit: String(body.sanskrit || "").trim() || "Evaṃ mayā śrutam.",
            han: String(body.han || "").trim(),
            hv: String(body.hv || "").trim(),
            en: String(body.en || "").trim() || `English rendering of ${body.titleVn || id}.`,
            collations: [],
          },
        ],
      };

      db.sutras[id] = newSutra;
      if (body.autoSocial) {
        db.socialQueue.unshift({
          id: `POST-${104 + db.socialQueue.length}`,
          sutraId: id,
          title: `Mới công bố: ${newSutra.titleVn} (${id})`,
          platforms: ["Facebook", "TikTok", "YouTube", "Zalo OA"],
          langs: ["VI", "ZH", "EN"],
          status: "Đang hẹn giờ",
          time: "Tự động · 06:00 sáng mai",
        });
      }
      db.adminLogs.unshift(`${nowViTime()} · Đưa bộ kinh mới ${id} (${newSutra.titleVn}) vào Kho & lập chỉ mục tìm kiếm.`);
      await save();
      return NextResponse.json({ ok: true, sutra: newSutra, db });
    }

    if (body.action === "publish_translation") {
      const sutra = db.sutras[String(body.sutraId)];
      if (!sutra) return NextResponse.json({ error: "Không tìm thấy bộ kinh." }, { status: 404 });

      const versionId =
        body.versionId && body.versionId !== "new"
          ? String(body.versionId)
          : `v${sutra.translations.length + 1}`;
      const existing = sutra.translations.find((t) => t.id === versionId);

      const nextVersion: TranslationVersion = {
        id: versionId,
        label: String(body.label || `Bản dịch Tuệ Minh (${sutra.id})`),
        translator: String(body.translator || "Thầy Thích Quảng Lâm"),
        release: String(body.release || "Tuệ Minh 2026.1"),
        status: "published",
        paragraphs: body.paragraphs || {},
      };

      if (existing) {
        Object.assign(existing, nextVersion);
      } else {
        sutra.translations.unshift(nextVersion);
      }
      db.adminLogs.unshift(`${nowViTime()} · Công bố bản dịch “${nextVersion.label}” cho kinh ${sutra.id}.`);
      await save();
      return NextResponse.json({ ok: true, sutra, db: publicDb(db, user) });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

/** Chỉ xoá kinh do quản trị đưa lên; ba bộ kinh mẫu có sẵn được giữ vì nhiều màn hình dùng tới. */
export async function DELETE(req: Request) {
  try {
    const user = await getSessionUser();
    if (!hasRole(user, "admin")) return forbidden();
    const id = String((await req.json()).id || "");
    if (createSeedDatabase().sutras[id]) {
      return NextResponse.json({ error: "Đây là kinh mẫu có sẵn, không xoá được." }, { status: 400 });
    }
    const { db, save } = await openDb();
    const sutra = db.sutras[id];
    if (!sutra) return NextResponse.json({ error: "Không tìm thấy bộ kinh." }, { status: 404 });
    delete db.sutras[id];
    db.bookmarks = db.bookmarks.filter((b) => b.sutraId !== id);
    db.socialQueue = db.socialQueue.filter((q) => q.sutraId !== id);
    db.adminLogs.unshift(`${nowViTime()} · ${user!.email} xoá bộ kinh ${id} (${sutra.titleVn}).`);
    await save();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
