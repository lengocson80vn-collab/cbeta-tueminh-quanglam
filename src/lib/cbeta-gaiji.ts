import idsMapRaw from "@/data/cbeta-ids-map.json";
import type { Doan } from "@/lib/daitang";

const IDS_MAP = idsMapRaw as Record<string, string>;

/**
 * C3: Thay thế mọi mã ghép chữ hiếm CBETA (như [网*圭], [月*庸], [(王*巨)/木])
 * bằng đúng chữ Unicode mở rộng (hiển thị bằng phông Plangothic) hoặc chữ thông dụng
 * theo bảng CBETA Gaiji chính thức (cbeta-org/cbeta_gaiji). Không để lộ mã ghép.
 */
const IDS_REGEX = /\[[^\][\r\n]{2,32}\]/g;
const IDS_OPERATOR_RE = /[*\/@?+\-]/;
const KOU_PHONETIC_RE = /^\[口\*([\u3400-\u9FFF\uF900-\uFAFF])\]$/;

export function replaceCbetaIds(text: string): string {
  if (!text || !text.includes("[")) return text;
  return text.replace(IDS_REGEX, (token) => {
    const mapped = IDS_MAP[token];
    if (mapped) return mapped;
    // Chỉ xử lý chuỗi ghép chữ Hán (chứa toán tử IDS như * / @ ? + - và ít nhất 1 chữ Hán)
    if (!IDS_OPERATOR_RE.test(token) || !/[\u3400-\u9FFF\u2E80-\u2EFF]/.test(token)) {
      return token;
    }
    const kou = token.match(KOU_PHONETIC_RE);
    if (kou) return kou[1];
    return "〓";
  });
}

export function sanitizeDoanGaiji(doan: Doan[]): Doan[] {
  return doan.map((d) => ({
    ...d,
    s: d.s.map(([lb, txt]) => [lb, replaceCbetaIds(txt)] as [string, string]),
  }));
}
