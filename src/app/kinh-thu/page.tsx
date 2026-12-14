import type { Metadata } from "next";
import localTamKinh from "./tam-kinh.json";
import localDn1 from "./dn1.json";
import { r2Json } from "@/lib/r2";

// Đọc lại từ kho R2 ở mỗi lượt xem; bản kèm mã nguồn chỉ dùng khi kho không đọc được.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Kinh văn gốc (bản thử) · Tuệ Minh" };

const note = "mt-3 rounded-lg border border-[#E5D8C8] bg-white p-4 text-xs leading-relaxed text-[#5E2411]";
const link = "underline text-[#8E1B22]";

export default async function KinhThuPage() {
  const [remoteTamKinh, remoteDn1] = await Promise.all([
    r2Json<typeof localTamKinh>("tam-kinh.json"),
    r2Json<typeof localDn1>("dn1.json"),
  ]);
  const tamKinh = remoteTamKinh ?? localTamKinh;
  const dn1 = remoteDn1 ?? localDn1;
  const source = remoteTamKinh && remoteDn1 ? "r2" : "code";

  return (
    <main data-source={source} className="mx-auto max-w-3xl px-4 py-8 text-[#361106]">
      <a href="/" className={link}>← Trang chủ</a>
      <h1 className="mt-4 text-2xl font-extrabold text-[#8E1B22]">Kinh văn gốc Hán và Pāli (bản thử)</h1>
      <p className="mt-2 text-sm">Đăng nguyên văn trước. Bản dịch Hán–Việt và Pāli–Việt sẽ bổ sung sau.</p>
      <nav className="mt-3 flex gap-4 text-sm">
        <a href="#tam-kinh" className={link}>般若波羅蜜多心經 (Tâm Kinh)</a>
        <a href="#dn1" className={link}>Brahmajālasutta (Kinh Phạm Võng)</a>
      </nav>

      <section id="tam-kinh" lang="zh-Hant" className="mt-10">
        {tamKinh.blocks.map((b, i) =>
          b.type === "head" ? (
            <h2 key={i} className="mt-6 text-center text-xl font-bold text-[#8E1B22]">{b.text}</h2>
          ) : (
            <p key={i} className={b.type === "byline" ? "mt-2 text-right" : "mt-3 text-lg leading-loose"}>{b.text}</p>
          )
        )}
        <div lang="vi" className={note}>
          Nguồn: <a className={link} href="https://cbetaonline.dila.edu.tw/zh/T0251">CBETA, Đại Chính Tạng T08, số 251</a>,
          tệp XML ngày {tamKinh.date}. Trang này lược các chú thích hiệu đính.
          <br />
          財團法人佛教電子佛典基金會 (CBETA)。非營利性使用。授權：
          <a className={link} href="https://creativecommons.org/licenses/by-nc-sa/3.0/tw/">CC 姓名標示-非商業性-相同方式分享 3.0 台灣</a>
          。<a className={link} href="https://www.cbeta.org/copyright.php">版權宣告全文</a>。
          <br />
          Không bán, chỉ dùng phi lợi nhuận.
        </div>
      </section>

      <section id="dn1" lang="pi" className="mt-12">
        {dn1.map((p) => (
          <p key={p.id} id={p.id} className={p.id.startsWith("dn1:0.") ? "text-center font-bold text-[#8E1B22]" : "mt-3 leading-relaxed"}>
            {p.text}
          </p>
        ))}
        <div lang="vi" className={note}>
          Nguồn: <a className={link} href="https://suttacentral.net/dn1/pli/ms">SuttaCentral, Dīgha Nikāya 1</a>, bản Mahāsaṅgīti,
          phát hành theo <a className={link} href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>.
          Người chép kinh đề nghị sử dụng đúng tinh thần Phật giáo và không dùng cho công nghệ AI.
        </div>
      </section>
    </main>
  );
}
