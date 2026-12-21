import { NextResponse } from "next/server";
import { gunzipSync } from "zlib";
import { getSessionUser, hasRole, forbidden } from "@/lib/guard";
import { docMucLuc, ghiQuyen, suaMucLuc, ID_HOP_LE, type MucKinh, type Doan } from "@/lib/daitang";
import { CATALOG_MAP, docMucLucDayDu } from "@/lib/cbeta-server";

const loi = (e: unknown) => NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const chiAdmin = async () => hasRole(await getSessionUser(), "admin");

export async function GET(req: Request) {
  const gomNhomB = new URL(req.url).searchParams.get("nhomB") === "1";
  return NextResponse.json({ muc: await docMucLucDayDu({ gomNhomB }) });
}

/** Lưu một quyển, hoặc ghi một lô mục vào mục lục. */
export async function POST(req: Request) {
  if (!(await chiAdmin())) return forbidden();
  try {
    // Quyển kinh được trình duyệt nén gzip để gửi cho nhanh
    const body =
      req.headers.get("content-type") === "application/gzip"
        ? JSON.parse(gunzipSync(Buffer.from(await req.arrayBuffer()), { maxOutputLength: 60_000_000 }).toString("utf8"))
        : await req.json();
    if (Array.isArray(body.muc)) {
      const moi = (body.muc as MucKinh[]).filter((m) => ID_HOP_LE.test(m.id));
      const tong = await suaMucLuc((ds) => {
        const map = new Map(ds.map((m) => [m.id, m]));
        for (const m of moi) {
          const cu = map.get(m.id);
          const boTuMeta = CATALOG_MAP.get(m.id)?.bo || "";
          map.set(m.id, {
            ...m,
            // Giữ phần quản trị đã sửa tay
            vn: cu?.vn || m.vn || "",
            bo: cu?.bo || m.bo || boTuMeta || "",
            juans: [...new Set([...(cu?.juans || []), ...m.juans])].sort((a, b) => a - b),
            tep: [...new Set([...(cu?.tep || []), ...m.tep])],
          });
        }
        return [...map.values()];
      });
      return NextResponse.json({ ok: true, tong });
    }
    const cac: { n: number; doan: Doan[] }[] = Array.isArray(body.cac) ? body.cac : [{ n: body.quyen, doan: body.doan }];
    const hopLe = cac.every((q) => Number.isInteger(q.n) && q.n >= 1 && Array.isArray(q.doan));
    if (!ID_HOP_LE.test(body.id) || !hopLe) {
      return NextResponse.json({ error: "Dữ liệu quyển không hợp lệ." }, { status: 400 });
    }
    for (let i = 0; i < cac.length; i += 10) {
      await Promise.all(cac.slice(i, i + 10).map((q) => ghiQuyen(body.id, q.n, q.doan)));
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return loi(e);
  }
}

/** Xếp bộ, đổi tên Việt cho một hoặc nhiều bộ kinh. */
export async function PATCH(req: Request) {
  if (!(await chiAdmin())) return forbidden();
  try {
    const { ids, bo, vn } = await req.json();
    const chon = new Set<string>(ids);
    await suaMucLuc((ds) =>
      ds.map((m) =>
        chon.has(m.id)
          ? { ...m, ...(typeof bo === "string" ? { bo } : {}), ...(typeof vn === "string" ? { vn: vn.trim() } : {}) }
          : m
      )
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    return loi(e);
  }
}

/** Gỡ khỏi mục lục (tệp quyển vẫn nằm trong kho, nhập lại sẽ ghi đè). */
export async function DELETE(req: Request) {
  if (!(await chiAdmin())) return forbidden();
  try {
    const chon = new Set<string>((await req.json()).ids);
    const tong = await suaMucLuc((ds) => ds.filter((m) => !chon.has(m.id)));
    return NextResponse.json({ ok: true, tong });
  } catch (e) {
    return loi(e);
  }
}
