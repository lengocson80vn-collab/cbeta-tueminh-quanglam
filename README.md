# CBETA Tuệ Minh — Đại Tạng Kinh Việt Nam (`https://quanglam.net`)

Hệ thống Web Full-Stack (Next.js 15 · TypeScript · Tailwind CSS · REST API · CSDL bền vững) dành cho **Trung tâm Biên phiên dịch Phật giáo Tuệ Minh**, cấu hình sẵn cho tên miền chính thức **`https://quanglam.net`**.

## Hướng dẫn Trỏ Tên Miền `quanglam.net` & Đưa Lên Chạy Thật

### Cách 1 (Nhanh & Miễn phí — Khuyên dùng nếu chưa thuê VPS): Vercel + GitHub
1. Đẩy thư mục dự án này lên kho GitHub (có thể kết nối plugin GitHub ngay trong khung chat để tự động tạo kho & push).
2. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn kho `cbeta-tueminh` → bấm **Deploy** (đã cấu hình sẵn `vercel.json` đặt máy chủ Singapore `sin1` cực nhanh cho Việt Nam).
3. Trong Vercel → **Settings → Domains** → nhập `quanglam.net` và `www.quanglam.net`.
4. Vào trang quản trị DNS nơi Thầy mua tên miền `quanglam.net` (Mắt Bão / P.A Việt Nam / Tenten / Cloudflare / Namecheap...) và thêm đúng 2 bản ghi:
   - Loại `A` | Tên `@` | Giá trị: `76.76.21.21`
   - Loại `CNAME` | Tên `www` | Giá trị: `cname.vercel-dns.com`
5. Sau 5–15 phút, `https://quanglam.net` tự động có chứng chỉ bảo mật ổ khóa xanh HTTPS miễn phí.

### Cách 2 (Chủ động 100% kho kinh lớn & lưu file âm thanh/dữ liệu lâu dài): VPS Ubuntu + Docker + Caddy Auto-SSL
1. Trên máy chủ VPS (Ubuntu 22.04/24.04 đã cài Docker), tải mã nguồn này lên thư mục `/opt/cbeta-tueminh`.
2. Tại trang quản trị DNS của `quanglam.net`, trỏ 2 bản ghi `A` về **IP tĩnh của VPS**:
   - Loại `A` | Tên `@` | Giá trị: `<IP_VPS_CỦA_THẦY>`
   - Loại `A` | Tên `www` | Giá trị: `<IP_VPS_CỦA_THẦY>`
3. Chạy duy nhất 1 lệnh trên VPS:
   ```bash
   ./deploy-quanglam.sh
   ```
   Hệ thống tự chạy Next.js (`cbeta-tueminh`) cùng **Caddy Reverse Proxy** ([Caddyfile](./Caddyfile)), tự cấp chứng chỉ HTTPS Let's Encrypt cho `https://quanglam.net` và tự chuyển hướng `www.quanglam.net` → `https://quanglam.net`.
