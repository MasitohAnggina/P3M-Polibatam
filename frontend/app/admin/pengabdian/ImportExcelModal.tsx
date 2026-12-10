"use client";

import type { ChangeEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
  XCircle,
} from "lucide-react";

/* =========================================================
   MODAL IMPOR EXCEL (Pengabdian)
   Letakkan di src/app/admin/pengabdian/ImportExcelModal.tsx

   Alur:
   1. Admin pilih file Excel  -> POST {endpoint}/import/preview
   2. Pratinjau tampil (baris valid, baris bermasalah, peringatan)
   3. Admin klik "Impor"      -> POST {endpoint}/import/commit
   4. onImported() dipanggil supaya tabel admin memuat ulang data

   File yang sama dikirim dua kali (preview lalu commit), jadi server
   tidak perlu menyimpan file sementara.
========================================================= */

type PreviewRow = {
  baris: string;
  tahun: number;
  kelompok: string | null;
  program: string;
  ketua: string;
  judul: string;
  bidang: string | null;
  bidang_ok: boolean;
};

type Issue = { baris: string; pesan: string[] };

type Preview = {
  total: number;
  valid: number;
  errors: Issue[];
  warnings: Issue[];
  contoh: PreviewRow[];
};

type Result = { dibuat: number; diperbarui: number; dilewati: number };

type Props = {
  /** contoh: `${API_URL}/admin/pengabdian` */
  endpoint: string;
  /** header Authorization dari halaman admin (tanpa Content-Type) */
  getHeaders: () => Record<string, string>;
  /** dipanggil setelah impor berhasil, untuk memuat ulang tabel */
  onImported: () => void;
  onClose: () => void;
};

async function readMessage(res: Response): Promise<string> {
  if (res.status === 401) return "Sesi login habis. Silakan login ulang.";

  try {
    const json = await res.json();

    if (json?.errors) {
      const first = Object.values(json.errors)[0] as string[] | undefined;
      if (first?.[0]) return first[0];
    }

    if (json?.message) return json.message;
  } catch {
    /* bukan JSON */
  }

  return `Terjadi kesalahan (kode ${res.status}).`;
}

export default function ImportExcelModal({
  endpoint,
  getHeaders,
  onImported,
  onClose,
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [showWarnings, setShowWarnings] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const busy = checking || importing;

  // Escape menutup modal (kecuali sedang memproses)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onClose]);

  const send = (path: string, selected: File) => {
    const body = new FormData();
    body.append("file", selected);

    return fetch(`${endpoint}/import/${path}`, {
      method: "POST",
      headers: getHeaders(), // jangan set Content-Type untuk FormData
      body,
    });
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    event.target.value = "";

    if (!selected) return;

    setFile(selected);
    setPreview(null);
    setResult(null);
    setError("");
    setShowWarnings(false);
    setChecking(true);

    try {
      const res = await send("preview", selected);
      if (!res.ok) throw new Error(await readMessage(res));

      setPreview((await res.json()).data as Preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membaca file.");
    } finally {
      setChecking(false);
    }
  };

  const handleImport = async () => {
    if (!file || !preview || preview.valid === 0 || importing) return;

    setImporting(true);
    setError("");

    try {
      const res = await send("commit", file);
      if (!res.ok) throw new Error(await readMessage(res));

      setResult((await res.json()).data as Result);
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengimpor data.");
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = async () => {
    setError("");

    try {
      const res = await fetch(`${endpoint}/import/template`, {
        headers: getHeaders(),
      });

      if (!res.ok) throw new Error(await readMessage(res));

      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");

      link.href = url;
      link.download = "template-pengabdian.xlsx";
      link.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh template.");
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError("");
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-[#1A251F]/35 p-3 backdrop-blur-[2px] sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="my-auto flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_24px_70px_rgba(0,0,0,0.18)]"
      >
        {/* HEADER */}

        <div className="flex shrink-0 items-start justify-between border-b border-[#EEF2EF] px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0 pr-3">
            <h2 className="text-[16px] font-semibold text-[#26352D] sm:text-[18px]">
              Impor Pengabdian dari Excel
            </h2>

            <p className="mt-1 text-[12px] leading-5 text-[#89948D]">
              Data masuk ke bidang fokus masing-masing sesuai kolom Bidang Fokus.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8B9690] transition hover:bg-[#F2F5F2] disabled:opacity-40"
          >
            <X size={17} strokeWidth={1.8} />
          </button>
        </div>

        {/* ISI */}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* HASIL AKHIR */}

          {result ? (
            <div className="flex flex-col items-center py-8 text-center">
              <CheckCircle2 size={44} strokeWidth={1.6} className="text-[#2E7D32]" />

              <h3 className="mt-4 text-[17px] font-semibold text-[#26352D]">
                Impor selesai
              </h3>

              <p className="mt-2 text-[13px] leading-6 text-[#6E7A73]">
                <strong className="text-[#2E7D32]">{result.dibuat}</strong> data baru
                ditambahkan,{" "}
                <strong className="text-[#2E7D32]">{result.diperbarui}</strong> data
                diperbarui
                {result.dilewati > 0 && (
                  <>
                    , <strong className="text-[#B91C1C]">{result.dilewati}</strong>{" "}
                    baris dilewati karena bermasalah
                  </>
                )}
                .
              </p>
            </div>
          ) : (
            <>
              {/* PILIH FILE */}

              <div className="rounded-2xl border border-dashed border-[#C9D7CB] bg-[#FAFCFA] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E3F1E4] text-[#2E7D32]">
                      <FileSpreadsheet size={22} strokeWidth={1.7} />
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[#3B4A41]">
                        {file ? file.name : "Belum ada file dipilih"}
                      </p>

                      <p className="mt-0.5 text-[11.5px] leading-5 text-[#929C96]">
                        Format .xlsx, .xls, atau .csv, maksimal 10 MB. Gunakan
                        template supaya judul kolom sesuai.
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={downloadTemplate}
                      disabled={busy}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C8D6CA] bg-white px-4 text-[12px] font-medium text-[#2E7D32] transition hover:bg-[#F1F8F2] disabled:opacity-40"
                    >
                      <Download size={14} strokeWidth={1.8} />
                      Unduh Template
                    </button>

                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      disabled={busy}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#2E7D32] px-4 text-[12px] font-medium text-white transition hover:bg-[#1B5E20] disabled:opacity-40"
                    >
                      <Upload size={14} strokeWidth={1.8} />
                      {file ? "Ganti File" : "Pilih File"}
                    </button>

                    <input
                      ref={inputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleFile}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[12px] font-medium leading-5 text-[#B91C1C]"
                >
                  {error}
                </p>
              )}

              {checking && (
                <p className="mt-6 flex items-center justify-center gap-2 text-[13px] text-[#6E7A73]">
                  <Loader2 size={16} className="animate-spin" />
                  Memeriksa isi file...
                </p>
              )}

              {/* PRATINJAU */}

              {preview && (
                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Stat label="Baris terbaca" value={preview.total} tone="gray" />
                    <Stat label="Siap diimpor" value={preview.valid} tone="green" />
                    <Stat
                      label="Bermasalah (dilewati)"
                      value={preview.errors.length}
                      tone={preview.errors.length ? "red" : "gray"}
                    />
                    <Stat
                      label="Peringatan"
                      value={preview.warnings.length}
                      tone={preview.warnings.length ? "amber" : "gray"}
                    />
                  </div>

                  {preview.errors.length > 0 && (
                    <IssueList
                      title="Baris ini tidak akan diimpor"
                      icon={<XCircle size={15} strokeWidth={2} />}
                      issues={preview.errors}
                      className="border-[#F3C9C9] bg-[#FFF1F1] text-[#B91C1C]"
                    />
                  )}

                  {preview.warnings.length > 0 && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowWarnings((v) => !v)}
                        className="text-[12px] font-medium text-[#8A5A00] underline-offset-2 hover:underline"
                      >
                        {showWarnings ? "Sembunyikan" : "Lihat"} {preview.warnings.length}{" "}
                        peringatan (tetap diimpor)
                      </button>

                      {showWarnings && (
                        <div className="mt-2">
                          <IssueList
                            title="Tetap diimpor, tapi perlu dicek"
                            icon={<AlertTriangle size={15} strokeWidth={2} />}
                            issues={preview.warnings}
                            className="border-[#F1D9A8] bg-[#FFF8E8] text-[#8A5A00]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {preview.contoh.length > 0 && (
                    <div>
                      <p className="mb-2 text-[12px] font-medium text-[#536059]">
                        Pratinjau{" "}
                        {preview.contoh.length < preview.valid
                          ? `(${preview.contoh.length} dari ${preview.valid} baris)`
                          : `(${preview.valid} baris)`}
                      </p>

                      <div className="overflow-x-auto rounded-xl border border-[#E6ECE7]">
                        <table className="w-full min-w-[640px] text-left text-[12px]">
                          <thead className="bg-[#F6F9F6] text-[#7A867F]">
                            <tr>
                              <th className="px-3 py-2 font-medium">Baris</th>
                              <th className="px-3 py-2 font-medium">Tahun</th>
                              <th className="px-3 py-2 font-medium">Judul</th>
                              <th className="px-3 py-2 font-medium">Pengabdi</th>
                              <th className="px-3 py-2 font-medium">Skema</th>
                              <th className="px-3 py-2 font-medium">Bidang Fokus</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-[#EEF2EF] text-[#3B4A41]">
                            {preview.contoh.map((row) => (
                              <tr key={row.baris}>
                                <td className="px-3 py-2 text-[#8A948E]">{row.baris}</td>
                                <td className="px-3 py-2">{row.tahun}</td>
                                <td className="max-w-[260px] px-3 py-2">
                                  <span className="line-clamp-2">{row.judul}</span>
                                </td>
                                <td className="px-3 py-2">{row.ketua}</td>
                                <td className="px-3 py-2">
                                  {row.program}
                                  {row.kelompok && (
                                    <span className="block text-[11px] text-[#8A948E]">
                                      {row.kelompok}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2">
                                  {row.bidang_ok ? (
                                    row.bidang
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[#B45309]">
                                      <AlertTriangle size={12} strokeWidth={2} />
                                      {row.bidang || "Kosong"}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* FOOTER */}

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EEF2EF] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          {result ? (
            <>
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE4DE] bg-white px-5 text-[13px] font-medium text-[#5B675F] transition hover:bg-[#F4F7F4]"
              >
                Impor File Lain
              </button>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#2E7D32] px-5 text-[13px] font-medium text-white transition hover:bg-[#1B5E20]"
              >
                Selesai
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE4DE] bg-white px-5 text-[13px] font-medium text-[#5B675F] transition hover:bg-[#F4F7F4] disabled:opacity-40"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleImport}
                disabled={!preview || preview.valid === 0 || busy}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#2E7D32] px-5 text-[13px] font-medium text-white transition hover:bg-[#1B5E20] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {importing && <Loader2 size={15} className="animate-spin" />}
                {importing
                  ? "Mengimpor..."
                  : preview
                    ? `Impor ${preview.valid} Data`
                    : "Impor"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ========================================================= */

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "gray" | "green" | "red" | "amber";
}) {
  const tones = {
    gray: "bg-[#F6F9F6] text-[#3B4A41]",
    green: "bg-[#E3F1E4] text-[#1B5E20]",
    red: "bg-[#FFF1F1] text-[#B91C1C]",
    amber: "bg-[#FFF8E8] text-[#8A5A00]",
  } as const;

  return (
    <div className={`rounded-2xl px-4 py-3 ${tones[tone]}`}>
      <p className="text-[11px] opacity-80">{label}</p>
      <p className="mt-0.5 text-[20px] font-semibold leading-none">{value}</p>
    </div>
  );
}

function IssueList({
  title,
  icon,
  issues,
  className,
}: {
  title: string;
  icon: ReactNode;
  issues: Issue[];
  className: string;
}) {
  return (
    <div className={`rounded-2xl border px-4 py-3 ${className}`}>
      <p className="flex items-center gap-2 text-[12.5px] font-semibold">
        {icon}
        {title}
      </p>

      <ul className="mt-2 max-h-[180px] space-y-1 overflow-y-auto text-[12px] leading-5">
        {issues.map((item) => (
          <li key={item.baris}>
            <span className="font-semibold">Baris {item.baris}:</span>{" "}
            {item.pesan.join(" ")}
          </li>
        ))}
      </ul>
    </div>
  );
}