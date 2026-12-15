/**
 * Đưa toàn bộ Đại Tạng CBETA (nhóm A, 22 tạng, CC BY-NC-SA 4.0) lên kho R2 của trang.
 *   git clone --depth 1 https://github.com/cbeta-org/xml-p5.git
 *   R2_WRITE_ACCESS_KEY_ID=... R2_WRITE_SECRET_ACCESS_KEY=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... \
 *   npx tsx scripts/sync-cbeta.ts ./xml-p5 [X J ZW B N ...]
 * Chạy lại nhiều lần an toàn: tệp đã nhập (theo tên) được bỏ qua. Tự động gộp các bộ nhiều tập và xếp bộ 01–22.
 * Không bao giờ nhập Y, LC, TX, YP.
 */
import fs from "node:fs";
import path from "node:path";
import { GROUP_B_BLOCKED_CODES } from "../src/lib/constants";
import type { Doan, MucKinh } from "../src/lib/daitang";

async function main() {
  const { ghiQuyen, suaMucLuc, docMucLuc, ID_HOP_LE } = await import("../src/lib/daitang");
  const { CATALOG_MAP, docXmlServer } = await import("../src/lib/cbeta-server");

  const goc = process.argv[2] || "./xml-p5";
  const chon = process.argv.slice(3).map((s) => s.toUpperCase());
  const canons = fs
    .readdirSync(goc)
    .filter((d) => fs.statSync(path.join(goc, d)).isDirectory() && /^[A-Z]{1,2}$/.test(d))
    .filter((d) => !GROUP_B_BLOCKED_CODES.has(d) && (!chon.length || chon.includes(d)))
    .sort();

  const daCo = new Set((await docMucLuc()).flatMap((m) => m.tep));
  let ok = 0, boQua = 0, loi = 0;

  for (const c of canons) {
    const fileList: string[] = [];
    for (const vol of fs.readdirSync(path.join(goc, c)).sort()) {
      const thu = path.join(goc, c, vol);
      if (!fs.statSync(thu).isDirectory()) continue;
      for (const f of fs.readdirSync(thu).filter((x) => x.endsWith(".xml")).sort()) {
        fileList.push(path.join(thu, f));
      }
    }

    // Nhóm các tệp theo bộ kinh để gộp quyển nếu một bộ chia nhiều tập (ví dụ GA0037, L1557, T0220)
    const theoKinh = new Map<string, { meta: MucKinh; quyen: Map<number, Doan[]> }>();
    for (const fp of fileList) {
      const f = path.basename(fp, ".xml");
      if (daCo.has(f)) {
        boQua++;
        continue;
      }
      try {
        const t = docXmlServer(fs.readFileSync(fp, "utf8"), f);
        if (!ID_HOP_LE.test(t.id)) throw new Error("mã không hợp lệ " + t.id);
        const boMeta = CATALOG_MAP.get(t.id)?.bo || t.bo || "";
        let nhom = theoKinh.get(t.id);
        if (!nhom) {
          nhom = {
            meta: {
              id: t.id,
              canon: t.canon,
              vol: t.vol,
              han: t.han,
              vn: "",
              tacGia: t.tacGia,
              bo: boMeta,
              juans: [],
              tep: [],
              ngay: t.ngay,
            },
            quyen: new Map(),
          };
          theoKinh.set(t.id, nhom);
        }
        nhom.meta.tep.push(f);
        for (const q of t.quyen) {
          const cu = nhom.quyen.get(q.n);
          nhom.quyen.set(q.n, cu ? [...cu, ...q.doan] : q.doan);
        }
        ok++;
      } catch (e) {
        loi++;
        console.error("LỖI", f, (e as Error).message);
      }
    }

    const moi: MucKinh[] = [];
    for (const { meta, quyen } of theoKinh.values()) {
      const tatCa = Array.from(quyen.entries()).sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < tatCa.length; i += 10) {
        await Promise.all(tatCa.slice(i, i + 10).map(([n, doan]) => ghiQuyen(meta.id, n, doan)));
      }
      meta.juans = tatCa.map(([n]) => n);
      moi.push(meta);
    }

    if (moi.length) {
      await suaMucLuc((ds) => {
        const m = new Map(ds.map((x) => [x.id, x]));
        for (const t of moi) {
          const cu = m.get(t.id);
          m.set(t.id, {
            ...t,
            vn: cu?.vn || "",
            bo: cu?.bo || t.bo || "",
            juans: [...new Set([...(cu?.juans || []), ...t.juans])].sort((a, b) => a - b),
            tep: [...new Set([...(cu?.tep || []), ...t.tep])],
          });
        }
        return [...m.values()];
      });
    }
    console.log(`Xong tạng ${c}: ghi thêm ${moi.length} bộ kinh`);
  }
  console.log(`HOÀN TẤT: nhập ${ok} tệp, bỏ qua ${boQua} tệp đã có, lỗi ${loi}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
