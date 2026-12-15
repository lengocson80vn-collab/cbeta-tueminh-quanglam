import { NextResponse } from "next/server";
import { getSessionUser, hasRole, forbidden } from "@/lib/guard";
import { GROUP_B_BLOCKED_CODES } from "@/lib/constants";
import { r2WriteKeys } from "@/lib/r2";
import { docMucLuc, suaMucLuc, type MucKinh } from "@/lib/daitang";
import { CATALOG_LIST, CATALOG_MAP, dongBoMotKinhVaoR2 } from "@/lib/cbeta-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const chiAdmin = async () => hasRole(await getSessionUser(), "admin");

/**
 * Đồng bộ từng lô bộ kinh CBETA Nhóm A từ GitHub cbeta-org/xml-p5 vào kho R2 của trang.
 * Chạy an toàn trên Vercel (mỗi lần 1 lô nhỏ để không quá giờ).
 */
export async function POST(req: Request) {
  if (!(await chiAdmin())) return forbidden();
  if (!r2WriteKeys()) {
    return NextResponse.json(
      { error: "Máy chủ chưa cài đặt khoá ghi R2 (R2_WRITE_ACCESS_KEY_ID / R2_WRITE_SECRET_ACCESS_KEY)." },
      { status: 400 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "sync");
    const canon = typeof body.canon === "string" ? body.canon.trim().toUpperCase() : "";

    if (canon && GROUP_B_BLOCKED_CODES.has(canon)) {
      return NextResponse.json({ error: `Tạng ${canon} thuộc Nhóm B, tự động chặn.` }, { status: 403 });
    }

    if (action === "fix_bo") {
      let daSua = 0;
      const tong = await suaMucLuc((ds) =>
        ds.map((m) => {
          if (!m.bo) {
            const goiY = CATALOG_MAP.get(m.id)?.bo;
            if (goiY) {
              daSua++;
              return { ...m, bo: goiY };
            }
          }
          return m;
        })
      );
      return NextResponse.json({ ok: true, fixed: daSua, tong });
    }

    const r2 = await docMucLuc();
    const daCoId = new Set(r2.map((m) => m.id));
    const daCoTep = new Set(r2.flatMap((m) => m.tep || []));

    const thieu = CATALOG_LIST.filter((m) => {
      if (canon && m.canon !== canon) return false;
      if (!daCoId.has(m.id)) return true;
      // Nếu thiếu một phần tập (kinh nhiều tập) cũng đồng bộ lại đủ
      return m.tep.some((t) => !daCoTep.has(t));
    });

    if (!thieu.length) {
      return NextResponse.json({
        ok: true,
        synced: [],
        errors: [],
        remaining: 0,
        r2Total: r2.length,
      });
    }

    // Giới hạn khối lượng mỗi lần gọi để tránh vượt quá thời gian xử lý của Vercel
    const maxWorks = Math.min(Math.max(Number(body.batchSize) || 15, 1), 25);
    const lo: MucKinh[] = [];
    let tongQuyen = 0;
    for (const m of thieu) {
      if (lo.length && (lo.length >= maxWorks || tongQuyen + m.juans.length > 100)) break;
      lo.push(m);
      tongQuyen += m.juans.length;
    }

    const daGhi: MucKinh[] = [];
    const loi: string[] = [];
    let idx = 0;
    const worker = async () => {
      while (idx < lo.length) {
        const m = lo[idx++];
        try {
          const kq = await dongBoMotKinhVaoR2(m);
          daGhi.push(kq);
        } catch (e) {
          loi.push(`${m.id}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);

    let r2Total = r2.length;
    if (daGhi.length) {
      r2Total = await suaMucLuc((ds) => {
        const map = new Map(ds.map((x) => [x.id, x]));
        for (const m of daGhi) {
          const cu = map.get(m.id);
          map.set(m.id, {
            ...m,
            vn: cu?.vn || m.vn || "",
            bo: cu?.bo || m.bo || "",
            juans: [...new Set([...(cu?.juans || []), ...m.juans])].sort((a, b) => a - b),
            tep: [...new Set([...(cu?.tep || []), ...m.tep])],
          });
        }
        return [...map.values()];
      });
    }

    return NextResponse.json({
      ok: true,
      synced: daGhi.map((x) => x.id),
      errors: loi,
      remaining: Math.max(0, thieu.length - daGhi.length),
      r2Total,
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
