"use client";

import { useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

type Props = {
  value?: string | null;
  onChange: (dataUrl: string | null) => void;
  optional?: boolean;
};

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_SIZE = 5 * 1024 * 1024;

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("READ_ERROR"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("READ_ERROR"));
      img.onload = () => {
        const max = 480;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("READ_ERROR"));
        ctx.drawImage(img, 0, 0, w, h);
        let out = canvas.toDataURL("image/jpeg", 0.82);
        if (out.length > 1_400_000) out = canvas.toDataURL("image/jpeg", 0.6);
        resolve(out);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PhotoPicker({ value, onChange, optional = true }: Props) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onPick(file: File | undefined | null) {
    if (!file) return;
    setError(null);
    if (!ALLOWED.includes(file.type)) {
      setError(t("invalidFile"));
      return;
    }
    if (file.size > MAX_SIZE) {
      setError(t("invalidFile"));
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await compressImage(file);
      onChange(dataUrl);
    } catch {
      setError(t("invalidFile"));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <label className="label">
        {t("photo")}{" "}
        {optional && <span className="text-[#7a8a85] font-normal">({t("optional")})</span>}
      </label>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="w-full flex items-center gap-4 p-3 rounded-xl border-2 border-dashed border-[#c7ddd4] bg-[#f7fbf9] hover:border-[#1f5f4a] hover:bg-[#eef7f3] transition text-start cursor-pointer"
      >
        <div className="h-16 w-16 shrink-0 rounded-full overflow-hidden border border-[#c7ddd4] bg-[#e8f3ee] flex items-center justify-center">
          {value ? (
            <img src={value} alt={t("photo")} className="h-full w-full object-cover" />
          ) : (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1f5f4a" strokeWidth="1.6">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20a8 8 0 0 1 16 0" />
            </svg>
          )}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-[#1f5f4a] text-sm">
            {busy ? "…" : t("uploadPhoto")}
          </div>
          <div className="text-xs text-[#6a7d76] mt-0.5">{t("clickPhoto")}</div>
        </div>
        <svg className="ms-auto shrink-0 text-[#1f5f4a]" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <path d="M17 8l-5-5-5 5" />
          <path d="M12 3v12" />
        </svg>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0])}
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
