import type { Doan } from "@/lib/daitang";
import { GROUP_B_BLOCKED_CODES } from "@/lib/constants";
import { replaceCbetaIds } from "@/lib/cbeta-gaiji";

/** Đọc tệp XML (TEI P5) của CBETA ngay trong trình duyệt của quản trị. */
export interface TepKinh {
  tep: string;
  id: string;
  canon: string;
  vol: string;
  han: string;
  tacGia: string;
  ngay: string;
  bo: string;
  quyen: { n: number; doan: Doan[] }[];
}

/** Số cuối của mỗi bộ trong Đại Chính Tạng (bộ 01 đến 21) */
const HET_BO = [151, 219, 261, 277, 309, 373, 396, 424, 847, 1420, 1504, 1535, 1563, 1578, 1627, 1692, 1803, 1850, 2025, 2120, 2184];

export function doanBo(canon: string, so: number): string {
  if (canon === "N") return "22";
  if (canon === "GA" || canon === "GB" || canon === "ZS" || canon === "I") return "20";
  if (canon === "B" || canon === "ZW" || canon === "CC") return "21";
  if (canon !== "T") return "";
  const i = HET_BO.findIndex((het) => so <= het);
  return i < 0 ? "21" : String(i + 1).padStart(2, "0");
}

const KHOI: Record<string, string> = { p: "p", head: "h", byline: "b", l: "v", "cb:jhead": "j", item: "p", row: "p", "cb:docNumber": "b" };
const BO_QUA = new Set(["cb:mulu", "rdg", "back", "teiHeader", "figure"]);

export function docXmlCbeta(
  xml: string,
  tenTep: string,
  parseXml?: (s: string) => Document
): TepKinh {
  const doc = parseXml ? parseXml(xml) : new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("Tệp XML bị lỗi, không đọc được.");
  const goc = doc.documentElement;
  const ma = goc.getAttribute("xml:id") || "";
  const m = ma.match(/^([A-Z]+?)(\d+)n([A-Za-z]?\d+[A-Za-z]?)$/);
  const body = doc.getElementsByTagName("body")[0];
  if (!m || !body) throw new Error("Không phải tệp kinh XML của CBETA.");
  const [, canon, tap, so] = m;
  if (GROUP_B_BLOCKED_CODES.has(canon)) throw new Error(`Tạng ${canon} không được CBETA cho phép đăng lại.`);

  const the = (name: string) => Array.from(doc.getElementsByTagName(name));
  const han = the("title").find((t) => t.getAttribute("level") === "m")?.textContent?.trim() || ma;

  const hiem = new Map<string, string>();
  for (const c of the("char")) {
    let unicodeChar = "";
    let normalChar = "";
    for (const mp of Array.from(c.getElementsByTagName("mapping"))) {
      const u = mp.textContent?.match(/U\+([0-9A-Fa-f]{4,6})/);
      const loai = mp.getAttribute("type") || "";
      if (u) {
        const cp = parseInt(u[1], 16);
        if (loai === "unicode") unicodeChar = String.fromCodePoint(cp);
        else if (loai === "normal_unicode") normalChar = String.fromCodePoint(cp);
      }
    }
    let normalizedProp = "";
    let composition = "";
    for (const prop of Array.from(c.getElementsByTagName("charProp"))) {
      const ln = prop.getElementsByTagName("localName")[0]?.textContent?.trim().toLowerCase() || "";
      const val = prop.getElementsByTagName("value")[0]?.textContent?.trim() || "";
      if (!val) continue;
      if (ln === "normalized form" || ln === "normal") normalizedProp = val;
      else if (val.startsWith("[")) composition = val;
    }
    if (!composition) {
      composition =
        Array.from(c.getElementsByTagName("value"))
          .map((v) => v.textContent?.trim() || "")
          .find((v) => v.startsWith("[")) || "";
    }
    const mappedComp = composition ? replaceCbetaIds(composition) : "";
    const chu =
      unicodeChar ||
      normalChar ||
      normalizedProp ||
      (mappedComp && mappedComp !== composition ? mappedComp : "") ||
      "〓";
    hiem.set(c.getAttribute("xml:id") || "", chu);
  }

  const quyen = new Map<number, Doan[]>();
  const dauQuyen = Array.from(body.getElementsByTagName("milestone")).find((el) => el.getAttribute("unit") === "juan");
  let soQuyen = Number(dauQuyen?.getAttribute("n")) || 1;
  let dong = "";
  let khoi: Doan | null = null;

  const moKhoi = (k: string) => {
    khoi = { k, s: [[dong, ""]] };
    const ds = quyen.get(soQuyen) || [];
    ds.push(khoi);
    quyen.set(soQuyen, ds);
  };
  const them = (chu: string) => {
    const sach = chu.replace(/[\r\n\t]+/g, "");
    if (!sach) return;
    if (!khoi) {
      if (!sach.trim()) return;
      moKhoi("p");
    }
    khoi!.s[khoi!.s.length - 1][1] += sach;
  };

  const di = (node: Node) => {
    if (node.nodeType === 3 || node.nodeType === 4) return them(node.nodeValue || "");
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const ten = el.tagName;
    if (BO_QUA.has(ten)) return;
    if (ten === "lb") {
      const ed = el.getAttribute("ed");
      if (ed && !ed.startsWith(canon)) return;
      dong = el.getAttribute("n") || dong;
      const k = khoi as Doan | null;
      if (k) {
        if (k.s[k.s.length - 1][1]) k.s.push([dong, ""]);
        else k.s[k.s.length - 1][0] = dong;
      }
      return;
    }
    if (ten === "milestone") {
      if (el.getAttribute("unit") === "juan") {
        soQuyen = Number(el.getAttribute("n")) || soQuyen;
        khoi = null;
      }
      return;
    }
    if (ten === "g") {
      const ref = (el.getAttribute("ref") || "").replace("#", "");
      return them(hiem.get(ref) || el.textContent || "〓");
    }
    if (ten === "space") return them("　".repeat(Number(el.getAttribute("quantity")) || 0));
    if (ten === "caesura") return them("　");
    if (ten === "note") {
      if (el.getAttribute("place") !== "inline") return;
      them("（");
      el.childNodes.forEach(di);
      return them("）");
    }
    const loai = KHOI[ten];
    if (loai) {
      moKhoi(loai);
      el.childNodes.forEach(di);
      // Chữ nằm sau khối này sẽ mở đoạn mới
      khoi = null;
      return;
    }
    el.childNodes.forEach(di);
  };
  body.childNodes.forEach(di);

  const ds = Array.from(quyen.entries())
    .map(([n, doan]) => ({ n, doan: doan.filter((d) => d.s.some(([, c]) => c.trim())) }))
    .filter((q) => q.doan.length);
  if (!ds.length) throw new Error("Tệp không có nội dung kinh.");

  return {
    tep: tenTep,
    id: canon + (/^\d+/.test(so) ? so.replace(/^\d+/, (d) => d.padStart(4, "0")) : so),
    canon,
    vol: canon + tap,
    han,
    tacGia: the("author")[0]?.textContent?.trim() || "",
    ngay: the("date")[0]?.textContent?.trim().slice(0, 10) || "",
    bo: doanBo(canon, parseInt(so.replace(/^\D+/, ""), 10)),
    quyen: ds,
  };
}
