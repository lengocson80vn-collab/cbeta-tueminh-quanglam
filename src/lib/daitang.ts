import { r2Request, r2WriteKeys, r2Json } from "@/lib/r2";

/** Đại Tạng nhập hàng loạt: mỗi quyển một tệp trong kho R2, kèm một tệp mục lục. */
export const KHOA_MUC_LUC = "dai-tang/muc-luc.json";
export const khoaQuyen = (id: string, quyen: number) => `dai-tang/${id}/${quyen}.json`;
export const ID_HOP_LE = /^[A-Z]{1,3}[ABa-z]?\d{2,4}[A-Za-z]?$/;

export interface MucKinh {
  id: string;
  canon: string;
  vol: string;
  han: string;
  vn: string;
  /** S2: Âm Hán Việt chuẩn từ Unihan + từ ghép Phật học (rỗng nếu tên kinh có chữ chưa rõ âm) */
  hv?: string;
  tacGia: string;
  /** Mã bộ (01–22); rỗng là chưa xếp */
  bo: string;
  juans: number[];
  /** Tên các tệp XML đã nhập, để lần sau bỏ qua */
  tep: string[];
  /** Phạm vi quyển theo từng tệp khi một bộ chia nhiều tập */
  phamVi?: Record<string, [number, number]>;
  /** Ngày bản XML của CBETA */
  ngay: string;
  /** Chỉ dùng ở giao diện: đã lưu sẵn bản JSON trong kho R2 hay đọc trực tiếp từ CBETA */
  trongKho?: boolean;
  /** Nhóm B bảo hộ bản quyền: chỉ hiển thị mục lục và dẫn sang CBETA Online, không lưu toàn văn */
  chiMucLuc?: boolean;
}

/** Một đoạn: k là loại (p, h, b, v, j), s là các dòng [mã dòng, chữ] */
export interface Doan {
  k: string;
  s: [string, string][];
}

export async function docMucLuc(): Promise<MucKinh[]> {
  return (await r2Json<MucKinh[]>(KHOA_MUC_LUC)) || [];
}

export async function docQuyen(id: string, quyen: number): Promise<Doan[] | null> {
  return r2Json<Doan[]>(khoaQuyen(id, quyen));
}

function khoaGhi() {
  const keys = r2WriteKeys();
  if (!keys) throw new Error("Chưa cài khoá ghi vào kho R2.");
  return keys;
}

export async function ghiQuyen(id: string, quyen: number, doan: Doan[]) {
  const res = await r2Request(khoaGhi(), "PUT", khoaQuyen(id, quyen), JSON.stringify(doan), {
    "content-type": "application/json",
  });
  if (!res.ok) throw new Error(`Chưa lưu được quyển (mã ${res.status}).`);
}

/** Sửa mục lục; nếu có người ghi cùng lúc thì đọc lại và làm lại. */
export async function suaMucLuc(sua: (ds: MucKinh[]) => MucKinh[]): Promise<number> {
  const keys = khoaGhi();
  for (let lan = 0; lan < 5; lan++) {
    const res = await r2Request(keys, "GET", KHOA_MUC_LUC);
    if (!res.ok && res.status !== 404) throw new Error(`Không đọc được mục lục (mã ${res.status}).`);
    const etag = res.ok ? res.headers.get("etag")?.replace(/^W\//, "") : null;
    const ds = sua(res.ok ? ((await res.json()) as MucKinh[]) : []);
    ds.sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
    const condition: Record<string, string> = etag ? { "if-match": etag } : { "if-none-match": "*" };
    const put = await r2Request(keys, "PUT", KHOA_MUC_LUC, JSON.stringify(ds), {
      ...condition,
      "content-type": "application/json",
    });
    if (put.ok) return ds.length;
    if (put.status !== 412) throw new Error(`Chưa lưu được mục lục (mã ${put.status}).`);
  }
  throw new Error("Mục lục đang được sửa liên tục, vui lòng thử lại.");
}
