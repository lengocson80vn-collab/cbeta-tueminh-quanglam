"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES_22 } from "@/lib/constants";
import { stripDiacritics } from "@/lib/indic";
import { docXmlCbeta } from "@/lib/cbeta-xml";
import type { MucKinh } from "@/lib/daitang";

async function goi(method: string, body: unknown, nen = false) {
  const json = JSON.stringify(body);
  const res = await fetch("/api/dai-tang", {
    method,
    headers: { "Content-Type": nen ? "application/gzip" : "application/json" },
    body: nen ? await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).blob() : json,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Máy chủ báo lỗi ${res.status}.`);
  return data;
}

export function DaiTangAdmin() {
  const [muc, setMuc] = useState<MucKinh[]>([]);
  const [tien, setTien] = useState("");
  const [loi, setLoi] = useState<string[]>([]);
  const [dangNhap, setDangNhap] = useState(false);
  const [nhapLai, setNhapLai] = useState(false);
  const [q, setQ] = useState("");
  const [bo, setBo] = useState("all");
  const [chon, setChon] = useState<Set<string>>(new Set());
  const [boMoi, setBoMoi] = useState("");
  const dung = useRef(false);

  const tai = async () => setMuc((await (await fetch("/api/dai-tang", { cache: "no-store" })).json()).muc);
  useEffect(() => {
    tai();
  }, []);

  const nhap = async (files: FileList | null) => {
    const ds = Array.from(files || []).filter((f) => f.name.toLowerCase().endsWith(".xml"));
    if (!ds.length) return setTien("Không thấy tệp .xml nào.");
    setDangNhap(true);
    setLoi([]);
    dung.current = false;
    const daCo = new Set(muc.flatMap((m) => m.tep));
    let cho: MucKinh[] = [];
    let xong = 0;
    let boQua = 0;
    // Các tệp chạy song song, mục lục thì ghi lần lượt
    let hang: Promise<unknown> = Promise.resolve();
    const ghiMucLuc = () => {
      const lo = cho;
      cho = [];
      if (lo.length) {
        hang = hang.then(() => goi("POST", { muc: lo })).catch((e) =>
          setLoi((l) => [...l, `Mục lục: ${e instanceof Error ? e.message : e}. Hãy chọn lại các tệp để nhập lại.`])
        );
      }
      return hang;
    };
    let tiep = 0;
    let daXong = 0;
    const motLuong = async () => {
      while (tiep < ds.length && !dung.current) {
        const f = ds[tiep++];
        const ten = f.name.replace(/\.xml$/i, "");
        if (!nhapLai && daCo.has(ten)) {
          boQua++;
          daXong++;
          continue;
        }
        try {
          const k = docXmlCbeta(await f.text(), ten);
          // Gom nhiều quyển vào một lần gửi, mỗi lần dưới giới hạn của máy chủ
          let lo: typeof k.quyen = [];
          let co = 0;
          for (const x of k.quyen) {
            const nang = new Blob([JSON.stringify(x)]).size;
            if (lo.length && co + nang > 3_000_000) {
              await goi("POST", { id: k.id, cac: lo }, true);
              lo = [];
              co = 0;
            }
            lo.push(x);
            co += nang;
          }
          if (lo.length) await goi("POST", { id: k.id, cac: lo }, true);
          cho.push({ id: k.id, canon: k.canon, vol: k.vol, han: k.han, vn: "", tacGia: k.tacGia, bo: k.bo, juans: k.quyen.map((x) => x.n), tep: [k.tep], ngay: k.ngay });
          xong++;
          if (cho.length >= 20) await ghiMucLuc();
        } catch (e) {
          setLoi((l) => [...l, `${f.name}: ${e instanceof Error ? e.message : e}`]);
        }
        setTien(`Đang nhập ${++daXong}/${ds.length}: ${ten}`);
      }
    };
    setTien(`Đang nhập 0/${ds.length}`);
    await Promise.all([motLuong(), motLuong(), motLuong(), motLuong()]);
    await ghiMucLuc();
    await tai();
    setTien(`${dung.current ? "Đã dừng" : "Xong"}: nhập ${xong} tệp, bỏ qua ${boQua} tệp đã có.`);
    setDangNhap(false);
  };

  const loc = useMemo(() => {
    const k = stripDiacritics(q.trim());
    return muc.filter(
      (m) => (bo === "all" || m.bo === bo) && (!k || stripDiacritics(`${m.id} ${m.han} ${m.vn} ${m.tacGia}`).includes(k))
    );
  }, [muc, q, bo]);

  const lam = async (viec: () => Promise<unknown>) => {
    try {
      await viec();
      await tai();
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    }
  };

  const cacBo = CATEGORIES_22.map((c) => (
    <option key={c.id} value={c.id}>{c.name}</option>
  ));

  return (
    <div className="space-y-4">
      <section className="p-4 rounded-xl border border-[#E0A94A]/40 bg-[#2A170D] space-y-2">
        <h2 className="font-bold text-sm text-[#F2BE5C]">1. Đưa kinh lên hàng loạt</h2>
        <p>Chọn các tệp XML của CBETA, hoặc chọn cả thư mục (ví dụ thư mục T gồm toàn bộ Đại Chính Tạng). Máy tự đọc tên kinh, dịch giả, số quyển, mã dòng và tự xếp bộ cho Đại Chính Tạng.</p>
        <div className="flex flex-wrap gap-4">
          <label className="space-y-1">
            <span className="block font-bold">Chọn nhiều tệp</span>
            <input type="file" multiple accept=".xml" disabled={dangNhap} onChange={(e) => nhap(e.target.files)} />
          </label>
          <label className="space-y-1">
            <span className="block font-bold">Chọn cả thư mục</span>
            <input type="file" disabled={dangNhap} onChange={(e) => nhap(e.target.files)} {...({ webkitdirectory: "" } as object)} />
          </label>
        </div>
        <label className="flex gap-2 items-center">
          <input type="checkbox" checked={nhapLai} onChange={(e) => setNhapLai(e.target.checked)} />
          Nhập lại cả những tệp đã có
        </label>
        {tien && <p className="font-bold">{tien}</p>}
        {dangNhap && (
          <>
            <p className="text-[#CFB48E]">Giữ trang này mở cho đến khi xong. Nếu bị ngắt, chọn lại thư mục, máy sẽ bỏ qua phần đã nhập.</p>
            <button type="button" onClick={() => (dung.current = true)} className="px-3 py-1 rounded border border-red-400 text-red-300 cursor-pointer">Dừng</button>
          </>
        )}
        {loi.length > 0 && (
          <ul className="text-red-300 max-h-40 overflow-y-auto">
            {loi.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-sm text-[#F2BE5C]">2. Sắp xếp ({muc.length} bộ kinh trong kho)</h2>
        <div className="flex flex-wrap gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lọc theo tên, mã, dịch giả..." className="flex-1 min-w-52 px-3 py-1.5 rounded border border-[#5F3D23]" />
          <select value={bo} onChange={(e) => setBo(e.target.value)} className="px-2 py-1.5 rounded border border-[#5F3D23]">
            <option value="all">Tất cả bộ</option>
            <option value="">Chưa xếp bộ</option>
            {cacBo}
          </select>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <button type="button" onClick={() => setChon(new Set(loc.map((m) => m.id)))} className="px-3 py-1 rounded border border-[#5F3D23] cursor-pointer">Chọn tất cả {loc.length}</button>
          <button type="button" onClick={() => setChon(new Set())} className="px-3 py-1 rounded border border-[#5F3D23] cursor-pointer">Bỏ chọn</button>
          <span>Đã chọn {chon.size}</span>
          <select value={boMoi} onChange={(e) => setBoMoi(e.target.value)} className="px-2 py-1 rounded border border-[#5F3D23]">
            <option value="">Chưa xếp bộ</option>
            {cacBo}
          </select>
          <button type="button" disabled={!chon.size} onClick={() => lam(() => goi("PATCH", { ids: [...chon], bo: boMoi }))} className="px-3 py-1 rounded bg-[#8E1B22] text-white font-bold cursor-pointer disabled:opacity-40">Chuyển vào bộ này</button>
          <button type="button" disabled={!chon.size} onClick={() => window.confirm(`Gỡ ${chon.size} bộ kinh khỏi mục lục?`) && lam(async () => { await goi("DELETE", { ids: [...chon] }); setChon(new Set()); })} className="px-3 py-1 rounded border border-red-400 text-red-300 cursor-pointer disabled:opacity-40">Gỡ khỏi mục lục</button>
        </div>
        {loc.slice(0, 300).map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-2 p-2 rounded border border-[#5F3D23]">
            <input
              type="checkbox"
              aria-label={`Chọn ${m.id}`}
              checked={chon.has(m.id)}
              onChange={() => setChon((c) => { const n = new Set(c); if (!n.delete(m.id)) n.add(m.id); return n; })}
            />
            <a href={`/dai-tang/${m.id}`} target="_blank" className="font-mono font-bold text-[#F2BE5C]">{m.id}</a>
            <span className="han-text">{m.han}</span>
            <span className="text-[#CFB48E]">{m.juans.length} quyển · {CATEGORIES_22.find((c) => c.id === m.bo)?.name || "Chưa xếp bộ"}</span>
            <input
              key={m.vn}
              defaultValue={m.vn}
              placeholder="Tên tiếng Việt (gõ rồi bấm Enter)"
              onKeyDown={(e) => e.key === "Enter" && lam(() => goi("PATCH", { ids: [m.id], vn: e.currentTarget.value }))}
              className="ml-auto w-72 px-2 py-1 rounded border border-[#5F3D23]"
            />
          </div>
        ))}
        {loc.length > 300 && <p className="text-[#CFB48E]">Đang hiện 300 dòng đầu; lọc để thu hẹp. “Chọn tất cả” chọn đủ {loc.length}.</p>}
      </section>
    </div>
  );
}
