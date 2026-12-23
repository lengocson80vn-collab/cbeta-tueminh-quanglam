import { DOMParser as LinkedomParser } from "linkedom";
import catalogRaw from "@/data/cbeta-catalog.json";
import catalogGroupBRaw from "@/data/cbeta-group-b-catalog.json";
import { GROUP_B_BLOCKED_CODES } from "@/lib/constants";
import { sanitizeDoanGaiji } from "@/lib/cbeta-gaiji";
import { docXmlCbeta } from "@/lib/cbeta-xml";
import { docMucLuc, docQuyen, ghiQuyen, type Doan, type MucKinh } from "@/lib/daitang";
import { convertTitleToHanViet } from "@/lib/han-viet";

const XML_BASE = "https://raw.githubusercontent.com/cbeta-org/xml-p5/master";

/**
 * S8: Các bộ kinh chia nhiều tệp XML (như T0220) có tên lấy từ tệp đầu tiên dạng "(第1卷-第200卷)"
 * dù thực tế đã có đủ 600 quyển. Chuẩn hóa hậu tố phạm vi quyển theo đúng danh sách juans thật.
 */
function normalizeMultiFileTitle(han: string, juans?: number[]): string {
  if (!han || !juans || juans.length === 0) return han;
  const match = han.match(/\(第(\d+)卷[-－]第(\d+)卷\)/);
  if (!match) return han;
  let minJ = juans[0];
  let maxJ = juans[0];
  for (let i = 1; i < juans.length; i++) {
    if (juans[i] < minJ) minJ = juans[i];
    if (juans[i] > maxJ) maxJ = juans[i];
  }
  if (Number(match[1]) === minJ && Number(match[2]) === maxJ) return han;
  return han.replace(/\(第\d+卷[-－]第\d+卷\)/, `(第${minJ}卷-第${maxJ}卷)`);
}

function enrichCatalogEntry(m: MucKinh): MucKinh {
  const han = normalizeMultiFileTitle(m.han, m.juans);
  const hv = m.hv || convertTitleToHanViet(han);
  return { ...m, han, hv };
}

/** Mục lục 4 tạng Nhóm B (Y, LC, TX, YP · 115 bộ) — đọc trực tiếp trên trang kèm ghi chú bản quyền. */
export const CATALOG_GROUP_B_LIST: MucKinh[] = (catalogGroupBRaw as MucKinh[]).map((m) =>
  enrichCatalogEntry({
    ...m,
    trongKho: false,
    chiMucLuc: false,
  })
);
export const CATALOG_GROUP_B_MAP = new Map<string, MucKinh>(CATALOG_GROUP_B_LIST.map((m) => [m.id, m]));

export const CATALOG_LIST: MucKinh[] = [
  ...(catalogRaw as MucKinh[])
    .filter((m) => !GROUP_B_BLOCKED_CODES.has(m.canon))
    .map((m) => enrichCatalogEntry(m)),
  ...CATALOG_GROUP_B_LIST,
];
export const CATALOG_MAP = new Map<string, MucKinh>(CATALOG_LIST.map((m) => [m.id, m]));

const linkedomParser = new LinkedomParser();
const parseServerXml = (xml: string): Document =>
  linkedomParser.parseFromString(xml, "text/xml") as unknown as Document;

export function docXmlServer(xml: string, tenTep: string) {
  return docXmlCbeta(xml, tenTep, parseServerXml);
}

/** Hợp nhất mục lục R2 với toàn bộ danh mục 26 Tạng CBETA (4.921 bộ: 22 Nhóm A + 4 Nhóm B). */
export async function docMucLucDayDu(_opts?: { gomNhomB?: boolean }): Promise<MucKinh[]> {
  const r2 = await docMucLuc();
  const r2Map = new Map<string, MucKinh>();
  for (const m of r2) {
    if (!GROUP_B_BLOCKED_CODES.has(m.canon)) r2Map.set(m.id, m);
  }

  const ketQua: MucKinh[] = [];
  const daThem = new Set<string>();

  for (const cat of CATALOG_LIST) {
    const cu = r2Map.get(cat.id);
    if (cu) {
      const juans = cu.juans?.length ? cu.juans : cat.juans;
      const han = normalizeMultiFileTitle(cu.han || cat.han, juans);
      ketQua.push({
        ...cat,
        ...cu,
        han,
        vn: cu.vn || cat.vn || "",
        hv: cat.hv || convertTitleToHanViet(han),
        bo: cu.bo || cat.bo || "",
        tacGia: cu.tacGia || cat.tacGia || "",
        juans,
        tep: cu.tep?.length ? cu.tep : cat.tep,
        phamVi: cat.phamVi,
        trongKho: true,
        chiMucLuc: false,
      });
    } else {
      ketQua.push({ ...cat, trongKho: false, chiMucLuc: false });
    }
    daThem.add(cat.id);
  }

  for (const cu of r2Map.values()) {
    if (!daThem.has(cu.id)) {
      ketQua.push(enrichCatalogEntry({ ...cu, trongKho: true, chiMucLuc: false }));
    }
  }

  return ketQua;
}

function duongDanXml(canon: string, tep: string): string {
  const vol = tep.split("n")[0];
  return `${XML_BASE}/${encodeURIComponent(canon)}/${encodeURIComponent(vol)}/${encodeURIComponent(tep)}.xml`;
}

async function taiXmlCbeta(canon: string, tep: string): Promise<string> {
  const url = duongDanXml(canon, tep);
  const res = await fetch(url, {
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Không tải được ${tep}.xml từ CBETA (${res.status}).`);
  return res.text();
}

function chonTepChoQuyen(m: MucKinh, quyen: number): string[] {
  if (m.phamVi && m.tep.length > 1) {
    const khop = m.tep.filter((t) => {
      const r = m.phamVi![t];
      return r && quyen >= r[0] && quyen <= r[1];
    });
    if (khop.length) return khop;
  }
  return m.tep;
}

/** Đọc nội dung 1 quyển: ưu tiên kho R2, nếu chưa đồng bộ thì tải & giải mã trực tiếp từ CBETA GitHub. */
export async function docQuyenDayDu(m: MucKinh, quyen: number): Promise<Doan[] | null> {
  const tuR2 = await docQuyen(m.id, quyen);
  if (tuR2 && tuR2.length) return sanitizeDoanGaiji(tuR2);

  if (GROUP_B_BLOCKED_CODES.has(m.canon)) return null;
  const dsTep = chonTepChoQuyen(m, quyen);
  if (!dsTep.length) return null;

  const gop: Doan[] = [];
  for (const tep of dsTep) {
    try {
      const xml = await taiXmlCbeta(m.canon, tep);
      const parsed = docXmlServer(xml, tep);
      const q = parsed.quyen.find((x) => x.n === quyen);
      if (q) gop.push(...q.doan);
    } catch (e) {
      console.error(`docQuyenDayDu ${m.id} q${quyen} (${tep}):`, e);
    }
  }
  return gop.length ? sanitizeDoanGaiji(gop) : null;
}

/** Tải, giải mã và lưu toàn bộ các quyển của 1 bộ kinh lên kho R2 (gộp an toàn nếu 1 quyển tách nhiều tập). */
export async function dongBoMotKinhVaoR2(m: MucKinh): Promise<MucKinh> {
  if (GROUP_B_BLOCKED_CODES.has(m.canon)) {
    throw new Error(`Tạng ${m.canon} thuộc Nhóm B, không được phép đồng bộ.`);
  }
  const quyenMap = new Map<number, Doan[]>();
  let han = m.han;
  let tacGia = m.tacGia;
  let ngay = m.ngay;

  for (const tep of m.tep) {
    const xml = await taiXmlCbeta(m.canon, tep);
    const k = docXmlServer(xml, tep);
    if (!han) han = k.han;
    if (!tacGia) tacGia = k.tacGia;
    if (!ngay) ngay = k.ngay;
    for (const q of k.quyen) {
      const cu = quyenMap.get(q.n);
      quyenMap.set(q.n, cu ? [...cu, ...q.doan] : q.doan);
    }
  }

  const tatCa = Array.from(quyenMap.entries()).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < tatCa.length; i += 10) {
    await Promise.all(tatCa.slice(i, i + 10).map(([n, doan]) => ghiQuyen(m.id, n, doan)));
  }

  return {
    id: m.id,
    canon: m.canon,
    vol: m.vol,
    han,
    vn: m.vn || "",
    tacGia,
    bo: m.bo || "",
    juans: tatCa.map(([n]) => n),
    tep: m.tep,
    ngay,
  };
}
