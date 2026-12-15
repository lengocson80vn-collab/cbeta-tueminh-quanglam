"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CANONS_GROUP_A, CATEGORIES_22 } from "@/lib/constants";
import { stripDiacritics } from "@/lib/indic";
import { docXmlCbeta } from "@/lib/cbeta-xml";
import type { MucKinh } from "@/lib/daitang";

async function goi(method: string, body: unknown, nen = false, url = "/api/dai-tang") {
  const json = JSON.stringify(body);
  const res = await fetch(url, {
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
  const [tienSync, setTienSync] = useState("");
  const [loi, setLoi] = useState<string[]>([]);
  const [dangNhap, setDangNhap] = useState(false);
  const [dangSync, setDangSync] = useState(false);
  const [nhapLai, setNhapLai] = useState(false);
  const [q, setQ] = useState("");
  const [canon, setCanon] = useState("all");
  const [bo, setBo] = useState("all");
  const [chon, setChon] = useState<Set<string>>(new Set());
  const [boMoi, setBoMoi] = useState("");
  const dung = useRef(false);
  const dungSync = useRef(false);

  const tai = async () => setMuc((await (await fetch("/api/dai-tang", { cache: "no-store" })).json()).muc);
  useEffect(() => {
    tai();
  }, []);

  const thongKeTang = useMemo(() => {
    const map = new Map<string, { tong: number; trongKho: number }>();
    for (const m of muc) {
      const cur = map.get(m.canon) || { tong: 0, trongKho: 0 };
      cur.tong++;
      if (m.trongKho !== false) cur.trongKho++;
      map.set(m.canon, cur);
    }
    return CANONS_GROUP_A.filter((c) => c.enabled).map((c) => ({
      ...c,
      tong: map.get(c.code)?.tong || 0,
      trongKho: map.get(c.code)?.trongKho || 0,
    }));
  }, [muc]);

  const tongTrongKho = useMemo(() => muc.filter((m) => m.trongKho !== false).length, [muc]);
  const chuaXepR2 = useMemo(() => muc.filter((m) => m.trongKho !== false && !m.bo).length, [muc]);

  const dongBoTang = async (maTang: string) => {
    setDangSync(true);
    setLoi([]);
    dungSync.current = false;
    let daDongBo = 0;
    try {
      while (!dungSync.current) {
        setTienSync(`Đang đồng bộ ${maTang || "toàn bộ các tạng còn thiếu"} vào R2 (đã xong ${daDongBo} bộ)...`);
        const res = await goi("POST", { action: "sync", canon: maTang, batchSize: 15 }, false, "/api/dai-tang/sync");
        daDongBo += (res.synced || []).length;
        if (Array.isArray(res.errors) && res.errors.length) {
          setLoi((l) => [...l, ...res.errors]);
        }
        if (!res.remaining || !(res.synced || []).length) {
          setTienSync(`Hoàn tất đồng bộ ${maTang || "các tạng"}: đã lưu thêm ${daDongBo} bộ vào kho R2.`);
          break;
        }
        setTienSync(`Đang đồng bộ ${maTang || "toàn bộ"}: đã lưu ${daDongBo} bộ, còn ${res.remaining} bộ...`);
      }
      if (dungSync.current) setTienSync(`Đã tạm dừng đồng bộ (đã lưu ${daDongBo} bộ).`);
      await tai();
    } catch (e) {
      setLoi((l) => [...l, e instanceof Error ? e.message : String(e)]);
      setTienSync("Đồng bộ gặp lỗi.");
    } finally {
      setDangSync(false);
    }
  };

  const xepBoTuDong = async () => {
    try {
      const res = await goi("POST", { action: "fix_bo" }, false, "/api/dai-tang/sync");
      setTienSync(`Đã xếp bộ tự động cho ${res.fixed ?? 0} bộ kinh trong kho R2.`);
      await tai();
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    }
  };

  const nhap = async (files: FileList | null) => {
    const ds = Array.from(files || []).filter((f) => f.name.toLowerCase().endsWith(".xml"));
    if (!ds.length) return setTien("Không thấy tệp .xml nào.");
    setDangNhap(true);
    setLoi([]);
    dung.current = false;
    const daCo = new Set(muc.filter((m) => m.trongKho !== false).flatMap((m) => m.tep));
    let cho: MucKinh[] = [];
    let xong = 0;
    let boQua = 0;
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
          cho.push({
            id: k.id,
            canon: k.canon,
            vol: k.vol,
            han: k.han,
            vn: "",
            tacGia: k.tacGia,
            bo: k.bo,
            juans: k.quyen.map((x) => x.n),
            tep: [k.tep],
            ngay: k.ngay,
          });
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
      (m) =>
        (canon === "all" || m.canon === canon) &&
        (bo === "all" || m.bo === bo) &&
        (!k || stripDiacritics(`${m.id} ${m.canon} ${m.han} ${m.vn} ${m.tacGia}`).includes(k))
    );
  }, [muc, q, canon, bo]);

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
      <section className="p-4 rounded-xl border border-[#E0A94A]/50 bg-[#2A170D] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-sm text-[#F2BE5C]">
            0. Đồng bộ tự động 22 Tạng CBETA Nhóm A ({tongTrongKho}/{muc.length} bộ đã lưu trong R2)
          </h2>
          <div className="flex flex-wrap gap-2">
            {chuaXepR2 > 0 && (
              <button
                type="button"
                disabled={dangSync}
                onClick={xepBoTuDong}
                className="px-3 py-1.5 rounded border border-[#E0A94A] text-[#FFE7A8] font-bold cursor-pointer disabled:opacity-40"
              >
                Xếp bộ tự động ({chuaXepR2} bộ chưa xếp)
              </button>
            )}
            <button
              type="button"
              disabled={dangSync || tongTrongKho >= muc.length}
              onClick={() => dongBoTang("")}
              className="px-3 py-1.5 rounded bg-[#8E1B22] text-white font-bold cursor-pointer disabled:opacity-40"
            >
              Đồng bộ toàn bộ phần còn thiếu vào R2
            </button>
            {dangSync && (
              <button
                type="button"
                onClick={() => (dungSync.current = true)}
                className="px-3 py-1.5 rounded border border-red-400 text-red-300 font-bold cursor-pointer"
              >
                Dừng đồng bộ
              </button>
            )}
          </div>
        </div>
        <p className="text-[#CFB48E]">
          Tất cả {muc.length} bộ kinh Nhóm A (22 tạng) đều đã mở đọc trực tuyến trên trang. Bấm từng Tạng dưới đây để chép vĩnh viễn vào kho R2 của quý Thầy.
        </p>
        {tienSync && <p className="font-bold text-[#FFE7A8]">{tienSync}</p>}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {thongKeTang.map((c) => {
            const du = c.tong > 0 && c.trongKho >= c.tong;
            return (
              <div key={c.code} className="p-2.5 rounded border border-[#5F3D23] bg-[#1F120A] flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#F2BE5C]">{c.code}</span>
                  <span className="font-mono text-[11px] text-[#CFB48E]">
                    {c.trongKho}/{c.tong} {du ? "✔" : ""}
                  </span>
                </div>
                <div className="truncate font-semibold">{c.name}</div>
                {!du && c.tong > 0 && (
                  <button
                    type="button"
                    disabled={dangSync}
                    onClick={() => dongBoTang(c.code)}
                    className="mt-1 px-2 py-1 rounded bg-[#4A1A0C] hover:bg-[#8E1B22] border border-[#E0A94A]/40 text-[#FFE7A8] font-bold cursor-pointer disabled:opacity-40"
                  >
                    Đồng bộ {c.code} ({c.tong - c.trongKho})
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="p-4 rounded-xl border border-[#E0A94A]/40 bg-[#2A170D] space-y-2">
        <h2 className="font-bold text-sm text-[#F2BE5C]">1. Đưa kinh lên từ thư mục XML trên máy</h2>
        <p>Chọn các tệp XML của CBETA, hoặc chọn cả thư mục (ví dụ thư mục X, J, N, ZW, B...). Máy tự đọc tên kinh, dịch giả, số quyển, mã dòng và tự xếp bộ.</p>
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
          Nhập lại cả những tệp đã có trong R2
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
        <h2 className="font-bold text-sm text-[#F2BE5C]">2. Sắp xếp ({muc.length} bộ kinh · {tongTrongKho} bộ trong R2)</h2>
        <div className="flex flex-wrap gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lọc theo tên, mã, dịch giả..." className="flex-1 min-w-52 px-3 py-1.5 rounded border border-[#5F3D23]" />
          <select value={canon} onChange={(e) => setCanon(e.target.value)} className="px-2 py-1.5 rounded border border-[#5F3D23]">
            <option value="all">Tất cả 22 Tạng</option>
            {thongKeTang.map((c) => (
              <option key={c.code} value={c.code}>{c.code} · {c.name} ({c.tong})</option>
            ))}
          </select>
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
            <span className="text-[#CFB48E]">
              {m.juans.length} quyển · {CATEGORIES_22.find((c) => c.id === m.bo)?.name || "Chưa xếp bộ"}
              {m.trongKho === false ? " · (CBETA GitHub)" : " · (R2)"}
            </span>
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
