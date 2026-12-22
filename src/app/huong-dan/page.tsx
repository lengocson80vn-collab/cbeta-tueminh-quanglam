import type { Metadata } from "next";
import React from "react";
import { TrangKho } from "@/components/TrangKho";

export const metadata: Metadata = {
  title: "Giới thiệu & Hướng dẫn Tra cứu · Tuệ Minh (quanglam.net)",
  description:
    "Cẩm nang hướng dẫn chi tiết cách sử dụng và tra cứu Đại Tạng Kinh 5 ngôn ngữ (Việt, Trung, Pāli, Phạn, Anh) trên quanglam.net.",
  alternates: { canonical: "/huong-dan" },
};

const card = "rounded-xl border border-[#5F3D23] bg-white p-5 space-y-3 shadow-xs";
const h2Cls = "text-base sm:text-lg font-extrabold text-[#F2BE5C] pb-2 border-b border-[#5F3D23]";
const h3Cls = "text-sm font-bold text-[#F2BE5C] pt-1";
const tblCell = "border border-[#5F3D23] px-3 py-2 align-top";

export default function HuongDanPage() {
  return (
    <TrangKho tieuDe="Giới thiệu & Hướng dẫn Sử dụng · Tra cứu quanglam.net">
      {/* Lời mở đầu & Mục lục nhảy nhanh */}
      <section className={card}>
        <div className="space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#8E1B22] text-[#FFE7A8] text-[11px] font-bold uppercase tracking-wide">
            Cẩm nang cho mọi độc giả
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold sutra-serif text-[#F2BE5C]">
            Hướng dẫn Sử dụng &amp; Tra cứu Toàn diện Trang quanglam.net
          </h1>
          <p className="text-sm leading-relaxed text-[#F3E6CC]">
            Tài liệu này được soạn theo lối đơn giản, rõ ràng dành cho <strong>cả người chưa từng dùng CBETA bao giờ</strong>. Chỉ cần đọc 5 phút và bấm thử các ví dụ mẫu dưới đây, quý vị có thể đọc kinh và tra cứu thành thạo cả <strong>5 ngôn ngữ (Tiếng Việt · Tiếng Trung Phồn/Giản · Pāli · Phạn IAST/Devanāgarī · Tiếng Anh)</strong> ngay trên <strong>quanglam.net</strong>.
          </p>
        </div>

        <div className="p-3.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-2">
          <div className="font-bold text-[#F2BE5C] uppercase text-xs">Mục lục nhanh (bấm để nhảy tới):</div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            {[
              ["#gioi-thieu", "1. Giới thiệu 4 kho dữ liệu"],
              ["#ban-do", "2. Bản đồ các nút Menu"],
              ["#chon-kinh", "3. 6 cách Chọn & Mở kinh"],
              ["#tra-cuu-co-ban", "4. Tra cứu cơ bản 5 ngữ"],
              ["#9-tab", "5. Hiểu 9 Tab kết quả"],
              ["#nang-cao", "6. Công cụ tìm nâng cao chuẩn CBETA"],
              ["#doc-kinh", "7. Mẹo Đọc kinh & Bôi đen tra từ điển"],
              ["#tra-nhanh", "8. Bảng tra nhanh & Câu hỏi thường gặp"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#5F3D23] hover:border-[#8E1B22] text-[#F2BE5C]"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 1. Giới thiệu */}
      <section id="gioi-thieu" className={card}>
        <h2 className={h2Cls}>1. Giới thiệu tổng quan về trang quanglam.net</h2>
        <p className="text-sm leading-relaxed">
          <strong>quanglam.net</strong> là thư viện Phật học điện tử phi lợi nhuận do <strong>Trung tâm Biên phiên dịch Phật giáo Tuệ Minh</strong> xây dựng, tích hợp trọn bộ Đại Tạng Kinh CBETA, Kinh tạng Pāli và Nikāya, Đại Từ Điển 5 ngữ và Thư viện Sách Phật học. Tất cả đều <strong>đọc và tra cứu trực tiếp ngay trên một trang web duy nhất</strong>:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="p-3.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
            <strong className="text-[#F2BE5C]">① Đại Tạng Kinh chữ Hán (26 Tạng · 4.921 bộ)</strong>
            <p className="text-xs leading-relaxed">
              Gồm đủ 22 Tạng Nhóm A (Đại Chính Tạng <code>T</code>, Vạn Tân Toản Tục Tạng <code>X</code>, Gia Hưng <code>J</code>, Nam Truyền Hán dịch <code>N</code>, Bổ Biên <code>B</code>...) và 4 Tạng Nhóm B (Ấn Thuận <code>Y</code>, Diễn Bồi <code>YP</code>, Thái Hư <code>TX</code>, Lữ Trừng <code>LC</code>).
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
            <strong className="text-[#F2BE5C]">② Kinh Pāli và Anh song ngữ (Nikāya)</strong>
            <p className="text-xs leading-relaxed">
              Tra cứu toàn văn kinh tạng Nam truyền (Trường bộ, Trung bộ, Tương ưng, Tăng chi, Tiểu bộ) và đọc đối chiếu từng câu <strong>Pāli gốc và tiếng Anh</strong> (kèm chuyển tự <strong>Devanāgarī</strong>) ngay tại chỗ.
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
            <strong className="text-[#F2BE5C]">③ Đại Từ Điển Phật học 5 ngôn ngữ</strong>
            <p className="text-xs leading-relaxed">
              Đối chiếu thuật ngữ Việt, Hán (Phồn/Giản), Pāli, Phạn (IAST &amp; Devanāgarī), Anh, kèm từ nguyên, phát âm giọng đọc và liên kết về đúng đoạn kinh gốc.
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
            <strong className="text-[#F2BE5C]">④ Kho Kinh Việt dịch, Sách &amp; Trích dẫn Học giả</strong>
            <p className="text-xs leading-relaxed">
              Đọc kinh Việt dịch đối chiếu nhiều cột, nghe sách nói 5 ngôn ngữ, đọc sách Phật học Online và tạo trích dẫn chuẩn <strong>CBETA, APA, Chicago, BibTeX</strong> tự động.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Bản đồ Menu */}
      <section id="ban-do" className={card}>
        <h2 className={h2Cls}>2. Bản đồ nhanh các nút trên thanh Menu</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#432817] text-left">
                <th className={tblCell}>Nút trên thanh Menu</th>
                <th className={tblCell}>Công dụng chính</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={`${tblCell} font-bold text-[#F2BE5C]`}>Trang chủ</td>
                <td className={tblCell}>Ô tìm kiếm nhanh 5 ngữ ở đầu trang, kinh điển nổi bật và danh sách đủ 26 Tạng CBETA.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold text-[#F2BE5C]`}>Chọn Kinh</td>
                <td className={tblCell}>Mở ngăn kéo chọn kinh theo 6 cách chuẩn CBETA (Bộ loại, Tạng, Tên kinh, Goto mã dòng, Tác giả, Triều đại).</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold text-[#F2BE5C]`}>Đọc Kinh</td>
                <td className={tblCell}>Đọc các bộ kinh đã có bản dịch tiếng Việt đối chiếu nhiều cột và nghe sách nói.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold text-[#F2BE5C]`}>Tìm kiếm</td>
                <td className={tblCell}><strong>Khu tra cứu mạnh nhất:</strong> tìm toàn văn 5 ngôn ngữ trên CBETA, Kinh Pāli và Nikāya, Kho Việt, Từ điển 5 ngữ và Sách.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold text-[#F2BE5C]`}>Đại Từ Điển</td>
                <td className={tblCell}>Tra Đại Từ Điển Phật học 5 ngữ, nghe phát âm Pāli/Phạn và chuyển tự Devanāgarī.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold text-[#F2BE5C]`}>Thư viện Phật học</td>
                <td className={tblCell}>Đọc sách Phật học Online và dán đoạn văn bất kỳ vào công cụ <strong>Truy xuất Trích dẫn</strong> để tìm xuất xứ.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold text-[#F2BE5C]`}>Đại Tạng chữ Hán (/dai-tang)</td>
                <td className={tblCell}>Xem trọn bộ mục lục 26 Tạng (4.921 bộ kinh), lọc theo từng Tạng hoặc 22 Bộ loại để mở đọc ngay.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. 6 cách chọn kinh */}
      <section id="chon-kinh" className={card}>
        <h2 className={h2Cls}>3. 6 cách Chọn và Mở một bộ kinh (chuẩn CBETA)</h2>
        <p className="text-sm">
          Bấm nút <strong>Chọn Kinh</strong> trên thanh menu (hoặc vào thẳng{" "}
          <a href="/dai-tang" className="underline font-bold text-[#F2BE5C]">Đại Tạng chữ Hán ▸</a>), quý vị có 6 cách mở kinh rất trực quan:
        </p>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm leading-relaxed">
          <li><strong>Theo 22 Bộ loại:</strong> Chọn theo hệ tư tưởng như <em>Bộ A-hàm</em>, <em>Bộ Bát-nhã</em>, <em>Bộ Pháp Hoa</em>, <em>Bộ Hoa Nghiêm</em>, <em>Bộ Mật Giáo</em>, <em>Bộ Luật</em>, <em>Nam Truyền Pāli</em>...</li>
          <li><strong>Theo 26 Tạng CBETA:</strong> Chọn thẳng mã tạng như <code>T</code> (Đại Chính), <code>X</code> (Vạn Tân Toản Tục Tạng), <code>N</code> (Nam Truyền), <code>Y</code> (Ấn Thuận), <code>YP</code> (Diễn Bồi), <code>TX</code> (Thái Hư), <code>LC</code> (Lữ Trừng)...</li>
          <li><strong>Theo Tên kinh hoặc Mã kinh:</strong> Gõ tiếng Việt (<em>Kim Cang</em>), Hán Phồn/Giản (<em>金剛經</em> / <em>金刚经</em>) hoặc mã số (<em>T0235</em>, <em>T0251</em>, <em>Y0001</em>).</li>
          <li><strong>Nhảy thẳng theo Trích dẫn (Goto):</strong> Dán mã trích dẫn như <code>CBETA, T08, no. 235, p. 749c20</code> để mở đúng trang, đúng dòng kinh.</li>
          <li><strong>Theo Tác giả / Dịch giả:</strong> Lọc các bộ kinh của một dịch giả (Huyền Trang, Cưu-ma-la-thập, Thích Ấn Thuận...).</li>
          <li><strong>Theo Triều đại:</strong> Lọc theo giai đoạn lịch sử (Đông Hán, Hậu Tần (Diêu Tần), Nhà Đường, Nhà Tống...).</li>
        </ol>
      </section>

      {/* 4. Tra cứu cơ bản 5 ngôn ngữ */}
      <section id="tra-cuu-co-ban" className={card}>
        <h2 className={h2Cls}>4. Hướng dẫn Tra cứu cơ bản bằng cả 5 ngôn ngữ</h2>
        <p className="text-sm leading-relaxed">
          Quý vị chỉ cần gõ từ khóa vào ô <strong>Tìm kiếm</strong> (bằng bất kì ngôn ngữ nào dưới đây), <strong>không cần biết gõ dấu Pāli/Phạn hay chữ Hán Phồn thể</strong>, hệ thống tự động xử lý hết:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#432817] text-left">
                <th className={tblCell}>Ngôn ngữ</th>
                <th className={tblCell}>Ví dụ gõ thử</th>
                <th className={tblCell}>Hệ thống tự làm gì giúp bạn?</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={`${tblCell} font-bold`}>Tiếng Việt</td>
                <td className={tblCell}><code>Tứ Thánh đế</code>, <code>tánh không</code>, <code>ưng vô sở trụ</code></td>
                <td className={tblCell}>Tìm kho Việt <strong>và tự ánh xạ</strong> sang Hán (<code>四聖諦</code>, <code>空性</code>), Pāli, Anh để tìm song song trên CBETA &amp; Nikāya.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold`}>Tiếng Trung (Phồn thể)</td>
                <td className={tblCell}><span className="han-text">五蘊皆空</span>, <span className="han-text">如是我聞</span>, <span className="han-text">般若</span></td>
                <td className={tblCell}>Tìm trực tiếp trên toàn bộ 26 Tạng CBETA và ánh xạ sang Pāli/Anh.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold`}>Tiếng Trung (Giản thể)</td>
                <td className={tblCell}><span className="han-text">般若波罗蜜多</span>, <span className="han-text">观世音</span>, <span className="han-text">金刚经</span></td>
                <td className={tblCell}><strong>Tự động chuyển sang Phồn thể</strong> chuẩn CBETA nên gõ Giản thể vẫn ra đủ kết quả.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold`}>Tiếng Pāli</td>
                <td className={tblCell}><code>Paññā</code> hoặc <code>panna</code>, <code>satipatthana</code>, <code>nibbana</code></td>
                <td className={tblCell}>Không cần gõ dấu vẫn khớp chính xác kinh Pāli, từ điển NCPED và ánh xạ sang CBETA.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold`}>Tiếng Phạn (Sanskrit)</td>
                <td className={tblCell}><code>Śūnyatā</code>, <code>sunyata</code>, hoặc <code>प्रज्ञा</code></td>
                <td className={tblCell}>Hỗ trợ cả chữ Latin IAST, không dấu lẫn chữ <strong>Devanāgarī</strong>.</td>
              </tr>
              <tr>
                <td className={`${tblCell} font-bold`}>Tiếng Anh</td>
                <td className={tblCell}><code>Emptiness</code>, <code>Four Noble Truths</code>, <code>Mindfulness</code></td>
                <td className={tblCell}>Tìm toàn văn kinh Nikāya tiếng Anh <strong>và</strong> tự ánh xạ sang chữ Hán để tra song song CBETA.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <a href="/tra-cuu-cbeta?q=%E5%A6%82%E6%98%AF%E6%88%91%E8%81%9E" className="px-3 py-1.5 rounded-lg bg-[#8E1B22] text-white font-bold text-xs">
            Thử tra CBETA: 如是我聞 ▸
          </a>
          <a href="/dai-tang/T0251?quyen=1&q=%E8%88%AC%E8%8B%A5" className="px-3 py-1.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] text-[#F2BE5C] font-bold text-xs">
            Thử đọc Tâm Kinh có tô sáng “般若” ▸
          </a>
          <a href="/kinh-pali/an3.61?q=four+noble+truths" className="px-3 py-1.5 rounded-lg bg-[#2A170D] border border-[#5F3D23] text-[#F2BE5C] font-bold text-xs">
            Thử đọc Kinh Pāli và Anh song ngữ ▸
          </a>
        </div>
      </section>

      {/* 5. 9 Tab kết quả */}
      <section id="9-tab" className={card}>
        <h2 className={h2Cls}>5. Hiểu 9 Tab kết quả trong trang Tìm kiếm</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            ["Toàn tạng CBETA", "Toàn văn 26 Tạng chữ Hán có tô sáng ngữ cảnh (KWIC), số lần xuất hiện, tác giả và niên đại. Bấm vào là mở đọc thẳng trên trang."],
            ["Kinh Pāli · Nikāya", "Toàn văn kinh Nam truyền (chuyển nhanh English / Pāli gốc / Việt HT. Minh Châu) kèm Từ điển Pāli NCPED. Bấm “Đọc song ngữ tại đây” để đọc ngay trên quanglam.net."],
            ["Kho Việt", "Kết quả từ các bộ kinh đã có bản dịch tiếng Việt đối chiếu nhiều cột trên trang."],
            ["Hiệu chú CBETA", "Tìm trong phần cước chú, khảo dị và giáp chú của toàn tạng CBETA."],
            ["Câu tương đồng", "Nhập câu chữ Hán dài hơn 8 chữ (VD: 觀自在菩薩行深般若波羅蜜多時) để tìm các đoạn kinh gần giống nhau trên toàn Đại Tạng."],
            ["Tên kinh · 26 Tạng", "Tra cứu nhanh trong toàn bộ mục lục 4.921 bộ kinh (cả Nhóm A và Nhóm B)."],
            ["Từ điển 5 ngữ", "Hiện định nghĩa đối chiếu Việt, Hán, Pāli, Phạn (Devanāgarī) và Anh từ Đại Từ Điển Tuệ Minh."],
            ["Sách", "Tìm trong toàn văn các đầu sách của Thư viện Phật học Online."],
            ["Hiệu chú Việt", "Tìm trong phần chú thích của các bản dịch tiếng Việt trên trang."],
          ].map(([title, desc]) => (
            <div key={title} className="p-3 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-1">
              <strong className="text-[#F2BE5C]">{title}</strong>
              <p className="leading-relaxed text-[#F3E6CC]">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Công cụ tìm kiếm nâng cao chuẩn CBETA */}
      <section id="nang-cao" className={card}>
        <h2 className={h2Cls}>6. Làm chủ 6 công cụ tìm kiếm nâng cao chuẩn CBETA</h2>
        <div className="space-y-3 text-sm leading-relaxed">
          <div>
            <h3 className={h3Cls}>① Tìm Nâng cao (AND / OR / NOT / EXCLUDE)</h3>
            <p>
              Chọn nút <strong>Nâng cao (AND / OR / NOT)</strong>: dùng <code>AND</code> khi cần có <em>cả hai từ</em>; dùng <code>OR</code> khi cần <em>một trong hai từ</em>; dùng <code>NOT</code> hoặc <code>EXCLUDE</code> để <em>loại bỏ</em> các đoạn chứa từ không mong muốn.
            </p>
          </div>
          <div>
            <h3 className={h3Cls}>② Tìm Gần nhau (NEAR)</h3>
            <p>
              Chọn nút <strong>Tìm gần nhau (NEAR)</strong> khi nhớ 2 từ đứng gần nhau nhưng quên chữ ở giữa. Ví dụ: Ô 1 gõ <code>色</code>, khoảng cách <code>10</code>, Ô 2 gõ <code>空</code> → tìm mọi chỗ <code>色</code> và <code>空</code> cách nhau tối đa 10 chữ.
            </p>
          </div>
          <div>
            <h3 className={h3Cls}>③ Khoanh vùng Phạm vi trước khi tìm</h3>
            <p>
              Ở mục <strong>Phạm vi</strong>: chọn riêng 1 trong 26 Tạng (VD chỉ tìm trong <code>T · Đại Chính Tạng</code> hay <code>Y · Ấn Thuận</code>), hoặc nhập thẳng mã kinh vào ô <strong>Mã kinh</strong> (VD <code>T0251, T0235</code>). Bấm <strong>✕ Xóa phạm vi</strong> để quay lại tìm toàn bộ.
            </p>
          </div>
          <div>
            <h3 className={h3Cls}>④ Lọc thống kê Facet 5 chiều bên trái</h3>
            <p>
              Ở cột <strong>Thống kê Facet CBETA</strong> bên trái, quý vị thấy ngay số lần xuất hiện theo <strong>Tạng kinh, Bộ loại, Bộ kinh, Tác giả/Dịch giả và Triều đại</strong>. Tích chọn nhiều ô rồi bấm nút đỏ <strong>Áp dụng lọc</strong> để thu hẹp kết quả cực nhanh.
            </p>
          </div>
          <div>
            <h3 className={h3Cls}>⑤ Cài đặt tìm kiếm, Dị thể tự &amp; Từ đồng nghĩa CBETA</h3>
            <p>
              Bấm nút <strong>Cài đặt tìm kiếm</strong> để kéo thanh chỉnh độ dài ngữ cảnh trích đoạn (<strong>10–100 chữ</strong>), bật gợi ý <strong>Dị thể tự (異體字)</strong> (VD <code>般𠰥</code>) và <strong>Từ đồng nghĩa CBETA (近義詞)</strong> (VD <code>智慧</code>, <code>波若</code>). Bấm trực tiếp vào từng từ gợi ý để tìm ngay.
            </p>
          </div>
          <div>
            <h3 className={h3Cls}>⑥ Sắp xếp &amp; Xuất file CSV (Excel)</h3>
            <p>
              Dùng ô <strong>Sắp xếp</strong> để xếp theo số lần xuất hiện nhiều nhất, mã kinh hoặc niên đại; bấm <strong>Xuất CSV</strong> để tải toàn bộ bảng kết quả (có đủ mã dòng và đường dẫn) mở thẳng bằng Excel không bị lỗi phông.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Đọc kinh thông minh */}
      <section id="doc-kinh" className={card}>
        <h2 className={h2Cls}>7. Mẹo Đọc kinh thông minh &amp; Bôi đen tra từ điển tức thì</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="p-4 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-2">
            <strong className="text-[#F2BE5C]">Khi đọc Đại Tạng chữ Hán (/dai-tang/...)</strong>
            <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
              <li>Từ khóa tìm kiếm được <strong>tự động tô sáng</strong> khắp quyển kinh; bấm <strong>◂ / ▸</strong> để nhảy lần lượt từng chỗ.</li>
              <li>Gõ từ vào ô trên đầu bài rồi bấm <strong>Tìm trong kinh này (本經)</strong> để tìm xuyên suốt mọi quyển của bộ kinh đang đọc.</li>
              <li><strong>Bôi đen bất kỳ cụm chữ Hán nào</strong> bằng chuột → khung <strong>Từ điển 5 ngữ</strong> bên phải tự mở ra giải nghĩa ngay (kèm nút mở Từ điển Đinh Phúc Bảo &amp; DDB).</li>
            </ul>
          </div>
          <div className="p-4 rounded-lg bg-[#2A170D] border border-[#5F3D23] space-y-2">
            <strong className="text-[#F2BE5C]">Khi đọc Kinh Pāli và Anh song ngữ (/kinh-pali/...)</strong>
            <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
              <li>Chuyển nhanh 3 chế độ: <strong>Song ngữ Pāli và Anh</strong>, <strong>Chỉ Pāli gốc</strong> hoặc <strong>Chỉ tiếng Anh</strong>.</li>
              <li>Tích ô <strong>Kèm Devanāgarī</strong> để hiện chữ Devanāgarī ngay dưới mỗi câu Pāli.</li>
              <li><strong>Bôi đen bất kỳ từ Pāli hoặc tiếng Anh nào</strong> → khung bên phải tự tra <strong>Đại Từ Điển 5 ngữ Tuệ Minh</strong> và hiện nút <strong>Đối chiếu trên Toàn tạng CBETA ▸</strong>.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 8. Bảng tra nhanh & FAQ */}
      <section id="tra-nhanh" className={card}>
        <h2 className={h2Cls}>8. Bảng tra nhanh &amp; Câu hỏi thường gặp (FAQ)</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#432817] text-left">
                <th className={tblCell}>Bạn muốn làm gì?</th>
                <th className={tblCell}>Cách làm nhanh nhất</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={tblCell}>Tra một thuật ngữ trên cả CBETA chữ Hán lẫn Kinh Pāli và Anh</td>
                <td className={tblCell}>Gõ vào ô <strong>Tìm kiếm</strong> → xem tab <strong>Toàn tạng CBETA</strong> và tab <strong>Kinh Pāli · Nikāya</strong></td>
              </tr>
              <tr>
                <td className={tblCell}>Đọc tác phẩm của HT. Ấn Thuận (Y), Diễn Bồi (YP), Thái Hư (TX), Lữ Trừng (LC)</td>
                <td className={tblCell}>Vào <a href="/dai-tang" className="underline font-bold text-[#F2BE5C]">Đại Tạng chữ Hán</a> → bấm nút <code>Y</code>, <code>YP</code>, <code>TX</code> hoặc <code>LC</code> → bấm mở đọc trực tiếp</td>
              </tr>
              <tr>
                <td className={tblCell}>Tra nghĩa một từ Hán / Pāli / Anh ngay lúc đang đọc kinh</td>
                <td className={tblCell}>Dùng chuột <strong>bôi đen</strong> từ đó → xem ngay khung <strong>Từ điển 5 ngữ</strong> bên phải</td>
              </tr>
              <tr>
                <td className={tblCell}>Tìm nguồn gốc một đoạn trích dẫn và tạo trích dẫn APA / CBETA</td>
                <td className={tblCell}>Vào mục <strong>Thư viện Phật học</strong> → dán đoạn văn vào công cụ <strong>Truy xuất Trích dẫn</strong></td>
              </tr>
              <tr>
                <td className={tblCell}>Lưu danh sách kết quả tìm kiếm ra file Excel</td>
                <td className={tblCell}>Bấm nút <strong>Xuất CSV</strong> ở góc phải thanh kết quả</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="pt-2 space-y-2 text-xs sm:text-sm">
          <h3 className={h3Cls}>Câu hỏi thường gặp:</h3>
          <p><strong>• Không biết gõ dấu tiếng Pāli/Phạn (ā, ī, ū, ṭ, ḍ, ñ, ś, ṣ) có tìm được không?</strong><br />
            Được hoàn toàn. Chỉ cần gõ chữ không dấu bình thường (VD <code>panna</code>, <code>sunyata</code>, <code>satipatthana</code>), hệ thống tự khớp cả bản có dấu đầy đủ.</p>
          <p><strong>• Chỉ biết gõ chữ Hán Giản thể có tra được Đại Tạng Phồn thể không?</strong><br />
            Được. Hệ thống tự động quy đổi Giản thể sang Phồn thể chuẩn CBETA trước khi tìm.</p>
          <p><strong>• Có cần đăng ký tài khoản để đọc kinh và tra cứu không?</strong><br />
            Không cần. Toàn bộ 26 Tạng CBETA (4.921 bộ), Kinh Pāli và Nikāya, Đại Từ Điển 5 ngữ và Thư viện đều mở miễn phí cho mọi độc giả.</p>
        </div>
      </section>
    </TrangKho>
  );
}
