import React from "react";
import Link from "next/link";
import { TrangKho } from "@/components/TrangKho";

export default function NotFound() {
  return (
    <TrangKho tieuDe="Không tìm thấy trang">
      <div className="max-w-xl mx-auto my-8 p-6 sm:p-8 rounded-xl bg-white border border-[#5F3D23] text-center space-y-4 shadow-xs">
        <div className="text-4xl font-mono font-extrabold text-[#8E1B22]">404</div>
        <h1 className="text-lg sm:text-xl font-extrabold sutra-serif text-[#23150B]">
          Không tìm thấy trang hoặc bộ kinh quý vị yêu cầu
        </h1>
        <p className="text-sm text-[#5C4028] leading-relaxed">
          Đường dẫn có thể đã thay đổi hoặc mã kinh không tồn tại. Quý vị có thể quay về trang chủ hoặc tìm lại trong Đại Tạng Kinh.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-lg bg-[#8E1B22] hover:bg-[#70141A] text-white font-bold text-sm"
          >
            Về trang chủ
          </Link>
          <Link
            href="/dai-tang"
            className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-lg border border-[#5F3D23] bg-[#FAF4E8] text-[#8E1B22] font-bold text-sm hover:border-[#E0A94A]"
          >
            Mở Đại Tạng chữ Hán
          </Link>
        </div>
      </div>
    </TrangKho>
  );
}
