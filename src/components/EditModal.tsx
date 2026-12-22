"use client";

import React, { useEffect, useState } from "react";

export interface EditField {
  key: string;
  label: string;
  value: string;
  rows?: number;
}

/** Hộp sửa dùng chung; chỉ gửi đi những ô Thầy đã thay đổi. */
export function EditModal({
  title,
  fields,
  onSave,
  onClose,
}: {
  title: string;
  fields: EditField[];
  onSave: (changed: Record<string, string>) => Promise<boolean>;
  onClose: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.value]))
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const changed = Object.fromEntries(
      fields.filter((f) => values[f.key] !== f.value).map((f) => [f.key, values[f.key]])
    );
    if (!Object.keys(changed).length) return onClose();
    setBusy(true);
    const ok = await onSave(changed);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-xl bg-white border border-[#E0A94A] p-5 space-y-3 text-xs">
        <div className="text-sm font-extrabold text-[#F2BE5C]">{title}</div>
        {fields.map((f) => (
          <label key={f.key} className="block space-y-1">
            <span className="font-bold text-[#CFB48E]">{f.label}</span>
            {f.rows ? (
              <textarea rows={f.rows} value={values[f.key]} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="w-full px-2.5 py-1.5 rounded border border-[#5F3D23]" />
            ) : (
              <input value={values[f.key]} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className="w-full px-2.5 py-1.5 rounded border border-[#5F3D23]" />
            )}
          </label>
        ))}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#5F3D23] font-semibold cursor-pointer">
            Huỷ
          </button>
          <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-[#8E1B22] text-white font-bold cursor-pointer disabled:opacity-60">
            {busy ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </div>
  );
}
