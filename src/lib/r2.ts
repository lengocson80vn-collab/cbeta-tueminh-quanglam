import { createHash, createHmac } from "crypto";

const ACCOUNT = "c9b2404a33f0ba354de69f471003817b";
const BUCKET = "tueminh-kinh-van";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const mac = (k: string | Buffer, s: string) => createHmac("sha256", k).update(s).digest();

/** Đọc một tệp JSON trong kho R2 (ký AWS SigV4). Trả null khi chưa có khoá hoặc đọc lỗi. */
export async function r2Json<T>(key: string): Promise<T | null> {
  const id = process.env.R2_ACCESS_KEY_ID?.trim();
  const secret = process.env.R2_SECRET_ACCESS_KEY?.trim();
  if (!id || !secret) return null;

  const host = `${ACCOUNT}.r2.cloudflarestorage.com`;
  const path = `/${BUCKET}/${key.split("/").map(encodeURIComponent).join("/")}`;
  const date = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const day = date.slice(0, 8);
  const empty = sha("");
  const signed = "host;x-amz-content-sha256;x-amz-date";
  const canonical = `GET\n${path}\n\nhost:${host}\nx-amz-content-sha256:${empty}\nx-amz-date:${date}\n\n${signed}\n${empty}`;
  const scope = `${day}/auto/s3/aws4_request`;
  const toSign = `AWS4-HMAC-SHA256\n${date}\n${scope}\n${sha(canonical)}`;
  const signingKey = mac(mac(mac(mac(`AWS4${secret}`, day), "auto"), "s3"), "aws4_request");
  const signature = createHmac("sha256", signingKey).update(toSign).digest("hex");

  try {
    const res = await fetch(`https://${host}${path}`, {
      headers: {
        "x-amz-content-sha256": empty,
        "x-amz-date": date,
        Authorization: `AWS4-HMAC-SHA256 Credential=${id}/${scope}, SignedHeaders=${signed}, Signature=${signature}`,
      },
      cache: "no-store",
    });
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
