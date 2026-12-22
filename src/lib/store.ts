import { createSeedDatabase, readDb, writeDb } from "@/lib/db";
import { normalizeDatabase } from "@/lib/db-normalize";
import { r2ReadKeys, r2Request, r2WriteKeys } from "@/lib/r2";
import type { TueMinhDatabase } from "@/types/tueminh";

/** Toàn bộ dữ liệu quản trị nằm trong một tệp ở kho R2 riêng tư. */
const KEY = "quan-tri/du-lieu.json";

export interface Store {
  db: TueMinhDatabase;
  /** Ghi lại; báo lỗi nếu người khác vừa sửa cùng lúc, để không đè mất dữ liệu của nhau. */
  save: () => Promise<void>;
}

const isVercelPreview = () => process.env.VERCEL_ENV === "preview";

async function readOnlyFromProductionSite(): Promise<Partial<TueMinhDatabase> | null> {
  try {
    const res = await fetch("https://quanglam.net/api/bootstrap", {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { db?: Partial<TueMinhDatabase> };
    return data?.db && typeof data.db === "object" ? data.db : null;
  } catch {
    return null;
  }
}

/** Mở dữ liệu để sửa. Đọc kho lỗi thì ném lỗi, tuyệt đối không ghi đè bằng dữ liệu mẫu. */
export async function openDb(): Promise<Store> {
  const preview = isVercelPreview();
  const writeKeys = preview ? null : r2WriteKeys();
  const readKeys = writeKeys || r2ReadKeys() || r2WriteKeys();

  if (!readKeys) {
    // M1: Trên bản xem thử (Vercel Preview) không có khóa R2, đọc chỉ-đọc dữ liệu công khai từ trang thật
    if (preview) {
      const live = await readOnlyFromProductionSite();
      const db = normalizeDatabase(live ? { ...createSeedDatabase(), ...live } : readDb());
      return {
        db,
        save: async () => {
          throw new Error("Bản xem thử chỉ cho phép đọc, không ghi đè dữ liệu của trang thật.");
        },
      };
    }
    const db = normalizeDatabase(readDb());
    return {
      db,
      save: async () => {
        if (process.env.VERCEL) {
          throw new Error("Chưa cài khóa ghi R2 (R2_WRITE_ACCESS_KEY_ID / R2_WRITE_SECRET_ACCESS_KEY) trên Vercel nên không thể lưu dữ liệu lâu dài.");
        }
        writeDb(db);
      },
    };
  }

  const res = await r2Request(readKeys, "GET", KEY);
  if (!res.ok && res.status !== 404) {
    if (preview) {
      const live = await readOnlyFromProductionSite();
      if (live) {
        return {
          db: normalizeDatabase({ ...createSeedDatabase(), ...live }),
          save: async () => {
            throw new Error("Bản xem thử chỉ cho phép đọc, không ghi đè dữ liệu của trang thật.");
          },
        };
      }
    }
    throw new Error(`Không đọc được kho dữ liệu (mã ${res.status}).`);
  }
  const etag = res.ok ? res.headers.get("etag")?.replace(/^W\//, "") : null;
  const stored = res.ok ? ((await res.json()) as Partial<TueMinhDatabase>) : {};
  const db: TueMinhDatabase = normalizeDatabase({ ...createSeedDatabase(), ...stored });

  return {
    db,
    save: async () => {
      if (preview || !writeKeys) {
        throw new Error("Bản xem thử chỉ cho phép đọc, không ghi đè dữ liệu của trang thật.");
      }
      const condition: Record<string, string> = etag ? { "if-match": etag } : { "if-none-match": "*" };
      const put = await r2Request(writeKeys, "PUT", KEY, JSON.stringify(db), {
        ...condition,
        "content-type": "application/json",
      });
      if (put.status === 412) {
        throw new Error("Dữ liệu vừa được người khác sửa. Vui lòng bấm lưu lại.");
      }
      if (!put.ok) throw new Error(`Chưa lưu được vào kho dữ liệu (mã ${put.status}).`);
    },
  };
}

/** Đọc để hiển thị: kho lỗi thì dùng tạm dữ liệu mặc định để trang vẫn mở được. */
export async function loadDb(): Promise<TueMinhDatabase> {
  try {
    return (await openDb()).db;
  } catch (e) {
    console.error(e);
    if (isVercelPreview()) {
      const live = await readOnlyFromProductionSite();
      if (live) return normalizeDatabase({ ...createSeedDatabase(), ...live });
    }
    return normalizeDatabase(readDb());
  }
}
