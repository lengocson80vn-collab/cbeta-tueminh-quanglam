import { NextResponse } from "next/server";
import { CATALOG_MAP } from "@/lib/cbeta-server";

interface CbetaGotoResult {
  vol?: string;
  lb?: string;
  work?: string;
  file?: string;
  juan?: number;
  linehead?: string;
  title?: string;
}

function padNum(n: string, len: number) {
  return n.replace(/^\d+/, (d) => d.padStart(len, "0"));
}

function padWork(canon: string, rawNum: string): string {
  const num = rawNum.trim();
  const c = canon.toUpperCase();
  // Tạng 2 chữ cái hay có số 3 chữ số (JA042, ZW001) hoặc 4 chữ số (LC0001, TX0001, YP0001)
  const cand4 = c + (/^\d/.test(num) ? padNum(num, 4) : num);
  if (CATALOG_MAP.has(cand4)) return cand4;
  const cand3 = c + (/^\d/.test(num) ? padNum(num, 3) : num);
  if (CATALOG_MAP.has(cand3)) return cand3;
  const direct = c + num;
  if (CATALOG_MAP.has(direct)) return direct;
  return cand4;
}

function normalizeLb(raw: string): string {
  const m = raw.trim().match(/^([a-z])?(\d{1,4})([a-c])(\d{1,2})$/i);
  if (!m) return "";
  const prefix = m[1] ? m[1].toLowerCase() : "";
  const page = m[2].padStart(prefix ? 3 : 4, "0");
  const col = m[3].toLowerCase();
  const line = m[4].padStart(2, "0");
  return `${prefix}${page}${col}${line}`;
}

async function queryCbetaGoto(linehead: string): Promise<CbetaGotoResult | null> {
  try {
    const headers: Record<string, string> = {};
    if (process.env.NEXT_PUBLIC_SITE_URL) headers.Referer = process.env.NEXT_PUBLIC_SITE_URL;
    if (process.env.CBETA_API_KEY?.trim()) headers.Authorization = `Bearer ${process.env.CBETA_API_KEY.trim()}`;
    const res = await fetch(
      `https://cbdata.dila.edu.tw/stable/juans/goto?linehead=${encodeURIComponent(linehead)}`,
      { headers, next: { revalidate: 86400 }, signal: AbortSignal.timeout(10000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: CbetaGotoResult[] };
    return data.results?.[0] || null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const raw = (new URL(req.url).searchParams.get("q") || "").trim();
  if (!raw) {
    return NextResponse.json({ ok: false, error: "Vui lòng nhập mã kinh hoặc trích dẫn CBETA." }, { status: 400 });
  }

  let canon = "";
  let volDigits = "";
  let workNum = "";
  let juanRequested: number | null = null;
  let lb = "";

  // Kiểu 1: Trích dẫn chuẩn CBETA: "CBETA, T02, no. 99, p. 66c25" hoặc "T08, no. 235, p. 749c20"
  const mCite = raw.match(
    /(?:CBETA[^A-Z]*)?([A-Z]{1,2})(\d{1,3})\s*,\s*(?:no\.?|số)\s*([A-Za-z]?\d+[A-Za-z]?)(?:[^a-z0-9]*(?:p\.?|tr\.?)\s*([a-z]?\d{1,4}[a-c]\d{1,2}))?/i
  );
  // Kiểu 2: Linehead chuẩn CBETA: "T02n0099_p0066c25" hoặc "T08n0235"
  const mLinehead = !mCite
    ? raw.match(/^([A-Z]{1,2})(\d{1,3})n([A-Za-z]?\d+[A-Za-z]?)(?:_p([a-z]?\d{1,4}[a-c]\d{1,2}))?$/i)
    : null;
  // Kiểu 3: Mã kinh + quyển / dòng: "T0099 q10", "T0099 quyển 10", "T0235 p. 749c20", "T0235"
  const mWork =
    !mCite && !mLinehead
      ? raw.match(
          /^([A-Z]{1,2})([A-Za-z]?\d{2,4}[A-Za-z]?)(?:\s*(?:q\.?|quyen|quyển|j\.?)\s*(\d+))?(?:\s*(?:p\.?|tr\.?|#)\s*([a-z]?\d{1,4}[a-c]\d{1,2}))?$/i
        )
      : null;

  if (mCite) {
    canon = mCite[1].toUpperCase();
    volDigits = mCite[2];
    workNum = mCite[3];
    if (mCite[4]) lb = normalizeLb(mCite[4]);
  } else if (mLinehead) {
    canon = mLinehead[1].toUpperCase();
    volDigits = mLinehead[2];
    workNum = mLinehead[3];
    if (mLinehead[4]) lb = normalizeLb(mLinehead[4]);
  } else if (mWork) {
    canon = mWork[1].toUpperCase();
    workNum = mWork[2];
    if (mWork[3]) juanRequested = Number(mWork[3]);
    if (mWork[4]) lb = normalizeLb(mWork[4]);
  } else {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Mã không hợp lệ. Vui lòng nhập theo một trong 3 kiểu: “CBETA, T02, no. 99, p. 66c25”, “T02n0099_p0066c25” hoặc “T0099 q10”.",
      },
      { status: 400 }
    );
  }

  const workId = padWork(canon, workNum);
  const cat = CATALOG_MAP.get(workId);
  if (!cat) {
    return NextResponse.json(
      { ok: false, error: `Không tìm thấy mã kinh “${workId}” trong mục lục 26 Tạng CBETA.` },
      { status: 404 }
    );
  }

  let juan = juanRequested && cat.juans.includes(juanRequested) ? juanRequested : cat.juans[0] || 1;
  let resolvedLb = lb;

  // Nếu có mã dòng (lb), hỏi CBData /juans/goto để xác định chính xác số quyển (A11)
  if (lb) {
    const volStr = volDigits ? `${canon}${volDigits.padStart(2, "0")}` : cat.vol;
    const fileWork = /^\d/.test(workNum) ? padNum(workNum, 4) : workNum;
    const linehead = `${volStr}n${fileWork}_p${lb}`;
    const remote = await queryCbetaGoto(linehead);
    if (remote?.juan) {
      juan = remote.juan;
      if (remote.lb) resolvedLb = remote.lb;
    }
  }

  const href = `/dai-tang/${encodeURIComponent(cat.id)}?quyen=${juan}${resolvedLb ? `#${resolvedLb}` : ""}`;
  return NextResponse.json({
    ok: true,
    work: cat.id,
    title: cat.vn || cat.han,
    juan,
    lb: resolvedLb,
    href,
  });
}
