import { createHash, createHmac } from "crypto";

const ACCOUNT = "c9b2404a33f0ba354de69f471003817b";
const BUCKET = "tueminh-kinh-van";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const mac = (k: string | Buffer, s: string) => createHmac("sha256", k).update(s).digest();

type Keys = { id: string; secret: string };

const envKeys = (idName: string, secretName: string): Keys | null => {
  const id = process.env[idName]?.trim();
  const secret = process.env[secretName]?.trim();
  return id && secret ? { id, secret } : null;
};

/** Khoá đọc R2 (chỉ đọc). */
export const r2ReadKeys = () => envKeys("R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY");

/** Khoá ghi (quyền Object Read & Write); chưa đặt thì dữ liệu quản trị chỉ lưu tạm. */
export const r2WriteKeys = () => envKeys("R2_WRITE_ACCESS_KEY_ID", "R2_WRITE_SECRET_ACCESS_KEY");

/** Gửi một yêu cầu GET/PUT tới kho R2 (ký AWS SigV4). */
export function r2Request(
  keys: Keys,
  method: "GET" | "PUT",
  key: string,
  body = "",
  extra: Record<string, string> = {}
): Promise<Response> {
  const host = `${ACCOUNT}.r2.cloudflarestorage.com`;
  const path = `/${BUCKET}/${key.split("/").map(encodeURIComponent).join("/")}`;
  const date = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const day = date.slice(0, 8);
  const payload = sha(body);
  const signed = "host;x-amz-content-sha256;x-amz-date";
  const canonical = `${method}\n${path}\n\nhost:${host}\nx-amz-content-sha256:${payload}\nx-amz-date:${date}\n\n${signed}\n${payload}`;
  const scope = `${day}/auto/s3/aws4_request`;
  const toSign = `AWS4-HMAC-SHA256\n${date}\n${scope}\n${sha(canonical)}`;
  const signingKey = mac(mac(mac(mac(`AWS4${keys.secret}`, day), "auto"), "s3"), "aws4_request");
  const signature = createHmac("sha256", signingKey).update(toSign).digest("hex");

  return fetch(`https://${host}${path}`, {
    method,
    body: method === "PUT" ? body : undefined,
    headers: {
      ...extra,
      "accept-encoding": "identity",
      "x-amz-content-sha256": payload,
      "x-amz-date": date,
      Authorization: `AWS4-HMAC-SHA256 Credential=${keys.id}/${scope}, SignedHeaders=${signed}, Signature=${signature}`,
    },
    cache: "no-store",
  });
}

/** Đọc một tệp JSON trong kho R2 (ưu tiên khóa đọc, tự dự phòng sang khóa ghi nếu cần). */
export async function r2Json<T>(key: string): Promise<T | null> {
  const keys = envKeys("R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY") || r2WriteKeys();
  if (!keys) return null;
  try {
    const res = await r2Request(keys, "GET", key);
    if (!res.ok) {
      console.error(`R2 ${key}: HTTP ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (e) {
    console.error(`R2 ${key}:`, e);
    return null;
  }
}
