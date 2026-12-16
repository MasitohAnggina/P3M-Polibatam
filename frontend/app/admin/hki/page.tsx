"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { Poppins } from "next/font/google";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copyright,
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";

import ImportExcelModal from "./ImportExcelModal";

/* =========================================================
   ADMIN: DATA HKI (src/app/admin/hki/page.tsx)

   - Data hanya masuk lewat impor Excel. Impor ulang memperbarui
     baris dengan No. Permohonan yang sama. Baris tanpa No. Permohonan
     dikenali lewat kombinasi jenis + tahun + judul.
   - Admin bisa impor, ekspor, lihat detail, dan hapus.
   - Ekspor mengikuti pencarian dan filter yang sedang aktif.

   API (Laravel, Sanctum):
   GET    /api/admin/hki
   GET    /api/admin/hki/export   (semua data)
   POST   /api/admin/hki/export   (ids = data yang sedang difilter)
   DELETE /api/admin/hki/{id}
   Endpoint impor dipakai oleh ImportExcelModal.
========================================================= */

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

/* ================= API ================= */

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const ENDPOINT = `${API}/admin/hki`;
const TOKEN_KEYS = ["p3m_token", "token", "auth_token", "access_token"];

function getToken(): string | null {
  if (typeof window === "undefined") return null;

  for (const store of [localStorage, sessionStorage]) {
    for (const key of TOKEN_KEYS) {
      const value = store.getItem(key)?.replace(/^"+|"+$/g, "").trim();
      if (value && value !== "undefined" && value !== "null") return value;
    }
  }

  return null;
}

function authHeaders(): Record<string, string> {
  const token = getToken();

  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function readError(res: Response): Promise<string> {
  if (res.status === 401) {
    return getToken()
      ? "Sesi login habis atau token tidak valid. Silakan login ulang."
      : "Token login tidak ditemukan di browser. Silakan login ulang.";
  }

  try {
    const json = await res.json();
    const first = json?.errors && (Object.values(json.errors)[0] as string[] | undefined);
    if (first?.[0]) return first[0];
    if (json?.message) return json.message;
  } catch {
    /* response bukan JSON */
  }

  return `Terjadi kesalahan (kode ${res.status}).`;
}

async function request(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, headers: authHeaders() });
  if (!res.ok) throw new Error(await readError(res));
  return res;
}

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error ? err.message : fallback;

/* ================= TIPE & OPSI ================= */

type Hki = {
  id: number;
  jenis: string;
  kategori: string | null;
  judul: string;
  inventor: string[];
  nomor_permohonan: string | null; // UBAH: boleh null
  tahun: number | string;
  gambar: string | null;
};

type ModalType = "view" | "delete" | null;

const ALL_TYPES = "Semua Jenis";
const ALL_YEARS = "Semua Tahun";
const hkiTypes = [ALL_TYPES, "Hak Cipta", "Paten", "Paten Sederhana", "Desain Industri", "Merek"];

const PAGE_SIZE = 10;

function getPageItems(total: number, current: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = Array.from(new Set([1, total, current - 1, current, current + 1]))
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);

  const items: (number | "gap")[] = [];

  pages.forEach((n, index) => {
    if (index > 0 && n - pages[index - 1] > 1) items.push("gap");
    items.push(n);
  });

  return items;
}

/* ================= STYLE ================= */

const btnBase =
  "inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40";
const btnPrimary = `${btnBase} gap-2 bg-[#2E7D32] text-white hover:bg-[#1B5E20]`;
const btnGhost = `${btnBase} gap-2 border border-[#DCE4DE] bg-white text-[#5B675F] hover:bg-[#F4F7F4]`;
const btnDanger = `${btnBase} bg-[#DC2626] text-white hover:bg-[#B91C1C]`;

const thClass =
  "border-b border-dashed border-[#DCE4DE] px-3 py-4 text-[12px] font-medium text-[#7A867F]";

/* ================= HALAMAN ================= */

export default function AdminHkiPage() {
  const [items, setItems] = useState<Hki[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [reloadKey, setReloadKey] = useState(0); // naik 1 = muat ulang data
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState(ALL_TYPES);
  const [yearFilter, setYearFilter] = useState(ALL_YEARS);
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState<ModalType>(null);
  const [selected, setSelected] = useState<Hki | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  /* ---------- Muat data ---------- */

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const json = await (await request(ENDPOINT, { cache: "no-store" })).json();
        if (!cancelled) {
          setItems((json.data ?? []) as Hki[]);
          setPageError("");
        }
      } catch (err) {
        if (!cancelled) setPageError(errorMessage(err, "Gagal memuat data HKI."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  /* ---------- Filter & ringkasan ---------- */

  const years = useMemo(
    () => [
      ALL_YEARS,
      ...Array.from(new Set(items.map((i) => String(i.tahun)))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    ],
    [items]
  );

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return items.filter(
      (item) =>
        (!keyword ||
          item.judul.toLowerCase().includes(keyword) ||
          item.inventor.join(" ").toLowerCase().includes(keyword) ||
          (item.nomor_permohonan ?? "").toLowerCase().includes(keyword) || // UBAH: aman untuk null
          (item.kategori ?? "").toLowerCase().includes(keyword)) &&
        (typeFilter === ALL_TYPES || item.jenis === typeFilter) &&
        (yearFilter === ALL_YEARS || String(item.tahun) === yearFilter)
    );
  }, [items, search, typeFilter, yearFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleItems = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const countOf = (...jenis: string[]) => items.filter((i) => jenis.includes(i.jenis)).length;

  /* Ubah filter lalu kembali ke halaman 1 */
  const applyFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  /* ---------- Aksi ---------- */

  const openModal = (type: ModalType, item: Hki) => {
    setSelected(item);
    setDeleteError("");
    setModal(type);
  };

  const closeModal = () => {
    setModal(null);
    setSelected(null);
    setDeleteError("");
  };

  useEffect(() => {
    if (!modal) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !deleting) closeModal();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal, deleting]);

  const handleDelete = async () => {
    if (!selected || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await request(`${ENDPOINT}/${selected.id}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item.id !== selected.id));
      closeModal();
    } catch (err) {
      setDeleteError(errorMessage(err, "Gagal menghapus data HKI."));
    } finally {
      setDeleting(false);
    }
  };

  /* Pakai fetch + blob karena endpoint butuh token */
  const handleExport = async () => {
    if (exporting) return;

    setExporting(true);
    setPageError("");

    try {
      /* sedang difilter: kirim id data yang tampil. Tanpa filter: ambil semua. */
      let init: RequestInit | undefined;

      if (filtered.length !== items.length) {
        const body = new FormData();
        body.append("ids", filtered.map((item) => item.id).join(","));
        init = { method: "POST", body };
      }

      const res = await request(`${ENDPOINT}/export`, init);
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");

      link.href = url;
      link.download = `data-hki-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setPageError(errorMessage(err, "Gagal mengunduh data HKI."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className={`${poppins.className} min-h-[calc(100vh-78px)] overflow-x-hidden bg-[linear-gradient(135deg,#F3F7F3_0%,#EDF5EE_50%,#E2F0E4_100%)] px-3 py-4 text-[#26352D] sm:px-5 sm:py-6 md:px-8 md:py-8`}
    >
      <div className="mx-auto w-full max-w-[1320px]">
        {/* HEADER */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-[0_2px_10px_rgba(38,53,45,0.06)]">
                <Copyright size={18} strokeWidth={1.8} className="text-[#2E7D32]" />
              </div>
              <h1 className="text-[26px] font-medium tracking-[-0.02em] sm:text-[32px]">
                Data HKI
              </h1>
            </div>
            <p className="mt-2 text-[13px] leading-6 text-[#7A867F] sm:ml-[52px]">
              Data HKI diisi lewat impor Excel dan langsung tampil di halaman pengguna.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting || loading || filtered.length === 0}
              className={`${btnGhost} w-full sm:w-auto`}
            >
              {exporting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Download size={16} strokeWidth={1.8} />
              )}
              {exporting
                ? "Mengunduh..."
                : filtered.length !== items.length
                  ? `Ekspor Excel (${filtered.length})`
                  : "Ekspor Excel"}
            </button>

            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className={`${btnPrimary} w-full sm:w-auto`}
            >
              <FileSpreadsheet size={16} strokeWidth={1.8} />
              Impor Excel
            </button>
          </div>
        </div>

        {pageError && (
          <div
            role="alert"
            className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-[#F3C9C9] bg-[#FFF1F1] px-4 py-3 text-[13px] text-[#B91C1C]"
          >
            <span>{pageError}</span>
            <button type="button" onClick={() => setPageError("")} aria-label="Tutup">
              <X size={15} />
            </button>
          </div>
        )}

        {/* RINGKASAN */}
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <SummaryPill label="Total" value={items.length} className="bg-[#2E7D32] text-white" />
          <SummaryPill label="Hak Cipta" value={countOf("Hak Cipta")} className="bg-[#A5D6A7] text-[#1B5E20]" />
          <SummaryPill label="Paten" value={countOf("Paten", "Paten Sederhana")} className="bg-[#DDEBDD] text-[#1F5A23]" />
          <SummaryPill label="Desain Industri" value={countOf("Desain Industri")} className="border border-[#2E7D32]/30 bg-transparent text-[#2E5B32]" />
          <SummaryPill label="Merek" value={countOf("Merek")} className="border border-[#2E7D32]/30 bg-transparent text-[#2E5B32]" />
        </div>

        {/* KARTU UTAMA */}
        <div className="w-full rounded-[28px] bg-white/70 p-3 shadow-[0_8px_30px_rgba(38,53,45,0.06)] backdrop-blur sm:p-4 md:p-5">
          <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search size={16} strokeWidth={1.8} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8B9690]" />
              <input
                type="text"
                value={search}
                onChange={(e) => applyFilter(setSearch)(e.target.value)}
                placeholder="Cari judul, inventor, atau nomor permohonan..."
                className="h-11 w-full rounded-full border border-transparent bg-white pl-11 pr-4 text-[13px] text-[#3D4942] shadow-[0_1px_4px_rgba(38,53,45,0.05)] outline-none transition placeholder:text-[#A3ADA7] focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10"
              />
            </div>

            <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 lg:w-[460px]">
              <FilterSelect value={yearFilter} onChange={applyFilter(setYearFilter)} options={years} />
              <FilterSelect value={typeFilter} onChange={applyFilter(setTypeFilter)} options={hkiTypes} />
            </div>
          </div>

          <div className="w-full overflow-hidden rounded-[22px] bg-white">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[980px] border-separate border-spacing-y-1 px-2 text-left">
                <thead>
                  <tr>
                    <th className={`${thClass} py-4 pl-5 pr-3`}>Judul HKI</th>
                    <th className={`${thClass} w-[250px] text-center`}>Inventor / Pencipta</th>
                    <th className={`${thClass} w-[200px] text-center`}>Kategori</th>
                    <th className={`${thClass} w-[170px] text-center`}>Jenis HKI</th>
                    <th className={`${thClass} w-[80px] text-center`}>Tahun</th>
                    <th className={`${thClass} w-[110px] text-center`}>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleItems.map((item) => {
                    const cell = "bg-white group-hover:bg-[#F2F8F2]";

                    return (
                      <tr key={item.id} className="group">
                        <td className={`rounded-l-2xl py-3.5 pl-5 pr-3 align-middle transition-colors ${cell}`}>
                          <div className="flex items-center gap-4">
                            <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#EEF3EF] text-[#2E7D32]">
                              {item.gambar ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={item.gambar} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <Copyright size={20} strokeWidth={1.6} />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="line-clamp-2 max-w-[400px] text-[13px] font-medium leading-[20px] text-[#26352C]">
                                {item.judul}
                              </p>
                              {/* UBAH: nomor hanya tampil kalau ada */}
                              {item.nomor_permohonan && (
                                <p className="mt-0.5 text-[11px] text-[#8A948E]">
                                  {item.nomor_permohonan}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className={`px-3 py-3.5 text-center align-middle text-[13px] leading-5 text-[#34423A] transition-colors ${cell}`}>
                          <p className="mx-auto line-clamp-2 max-w-[230px]">{item.inventor.join(", ")}</p>
                        </td>

                        <td className={`px-3 py-3.5 text-center align-middle text-[13px] text-[#5D6861] transition-colors ${cell}`}>
                          {item.kategori || <span className="text-[#A0AAA4]">-</span>}
                        </td>

                        <td className={`px-3 py-3.5 text-center align-middle transition-colors ${cell}`}>
                          <span className="inline-flex max-w-[170px] items-center gap-1.5 rounded-full bg-[#E3F1E4] px-3 py-1.5 text-[11px] font-medium leading-[15px] text-[#2E7D32]">
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E7D32]" />
                            {item.jenis}
                          </span>
                        </td>

                        <td className={`px-3 py-3.5 text-center align-middle text-[13px] text-[#46544B] transition-colors ${cell}`}>
                          {item.tahun}
                        </td>

                        <td className={`rounded-r-2xl px-3 py-3.5 align-middle transition-colors ${cell}`}>
                          <div className="flex items-center justify-center gap-1">
                            <IconButton label="Lihat" onClick={() => openModal("view", item)}>
                              <Eye size={16} strokeWidth={1.8} />
                            </IconButton>
                            <IconButton label="Hapus" danger onClick={() => openModal("delete", item)}>
                              <Trash2 size={16} strokeWidth={1.8} />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-16 text-center">
                        {loading ? (
                          <p className="text-[13px] text-[#8A948E]">Memuat data HKI...</p>
                        ) : (
                          <div className="flex flex-col items-center">
                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F2] text-[#7A857D]">
                              <Search size={20} strokeWidth={1.8} />
                            </div>
                            <p className="text-[14px] font-medium text-[#526057]">
                              {items.length === 0 ? "Belum ada data HKI" : "Data HKI tidak ditemukan"}
                            </p>
                            <p className="mt-1 text-[12px] text-[#8A948E]">
                              {items.length === 0
                                ? "Klik Impor Excel untuk menambahkan data."
                                : "Coba ubah kata kunci atau filter pencarian."}
                            </p>
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* FOOTER + PAGINATION */}
            <div className="flex flex-col gap-3 border-t border-[#EEF2EF] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-[#7A857D]">
                {filtered.length > 0 ? (
                  <>
                    Menampilkan{" "}
                    <span className="font-medium text-[#46544B]">
                      {startIndex + 1}–{startIndex + visibleItems.length}
                    </span>{" "}
                    dari {filtered.length} data HKI
                    {filtered.length !== items.length && ` (total ${items.length})`}
                  </>
                ) : (
                  "Tidak ada data yang ditampilkan"
                )}
              </p>

              {totalPages > 1 && (
                <nav aria-label="Halaman daftar HKI" className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Halaman sebelumnya"
                    disabled={currentPage === 1}
                    onClick={() => setPage(currentPage - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#6F7B74] transition hover:bg-[#EEF3EF] disabled:pointer-events-none disabled:opacity-35"
                  >
                    <ChevronLeft size={16} strokeWidth={1.8} />
                  </button>

                  {getPageItems(totalPages, currentPage).map((p, index) =>
                    p === "gap" ? (
                      <span key={`gap-${index}`} className="px-1 text-[12px] text-[#A3AE9E]">
                        ...
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        aria-label={`Halaman ${p}`}
                        aria-current={p === currentPage ? "page" : undefined}
                        onClick={() => setPage(p)}
                        className={`h-8 min-w-8 rounded-full px-2 text-[12px] font-medium transition ${
                          p === currentPage ? "bg-[#2E7D32] text-white" : "text-[#5B675F] hover:bg-[#EEF3EF]"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    aria-label="Halaman berikutnya"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(currentPage + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#6F7B74] transition hover:bg-[#EEF3EF] disabled:pointer-events-none disabled:opacity-35"
                  >
                    <ChevronRight size={16} strokeWidth={1.8} />
                  </button>
                </nav>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MODAL IMPOR EXCEL */}
      {importOpen && (
        <ImportExcelModal
          endpoint={ENDPOINT}
          getHeaders={authHeaders}
          onImported={() => setReloadKey((key) => key + 1)}
          onClose={() => setImportOpen(false)}
        />
      )}

      {/* MODAL LIHAT */}
      {modal === "view" && selected && (
        <ModalShell onClose={closeModal} maxWidth="max-w-[660px]">
          <div className="flex max-h-[92vh] flex-col">
            <ModalHeader
              title="Detail HKI"
              subtitle="Informasi lengkap data kekayaan intelektual."
              onClose={closeModal}
            />

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {selected.gambar && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selected.gambar}
                  alt={selected.judul}
                  className="mb-4 aspect-[16/9] w-full rounded-2xl object-cover"
                />
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F1E4] px-3 py-1.5 text-[11px] font-medium leading-[15px] text-[#2E7D32]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E7D32]" />
                {selected.jenis}
              </span>

              <h3 className="mt-3 text-[17px] font-semibold leading-[1.45] text-[#26352D] sm:text-[19px]">
                {selected.judul}
              </h3>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <DetailItem label="Kategori" value={selected.kategori || "-"} />
                <DetailItem label="Tahun" value={String(selected.tahun)} />
                {/* UBAH: "-" kalau nomor kosong */}
                <DetailItem
                  label="Nomor Permohonan"
                  value={selected.nomor_permohonan || "-"}
                  full
                />
                <DetailItem
                  label={`Inventor / Pencipta (${selected.inventor.length})`}
                  value={selected.inventor.join(", ")}
                  full
                />
              </div>
            </div>
          </div>
        </ModalShell>
      )}

      {/* MODAL HAPUS */}
      {modal === "delete" && selected && (
        <ModalShell onClose={deleting ? () => {} : closeModal} maxWidth="max-w-[420px]">
          <div className="px-6 py-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1F1]">
              <Trash2 size={21} strokeWidth={2} className="text-[#DC2626]" />
            </div>

            <h3 className="mt-5 text-[17px] font-semibold text-[#33423A]">Hapus Data HKI?</h3>

            <p className="mx-auto mt-2 max-w-[340px] break-words text-[13px] leading-[22px] text-[#718096]">
              Data HKI <span className="font-medium text-[#475569]">{selected.judul}</span> akan
              dihapus secara permanen dan tidak dapat dipulihkan. Kalau baris yang sama masih ada di
              file Excel, data ini akan muncul lagi saat file diimpor ulang.
            </p>

            {deleteError && (
              <p
                role="alert"
                className="mx-auto mt-3 max-w-[340px] rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[12px] font-medium leading-5 text-[#B91C1C]"
              >
                {deleteError}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-[#EEF2EF] px-6 py-4 sm:flex-row sm:justify-center">
            <button type="button" onClick={closeModal} disabled={deleting} className={`${btnGhost} w-full sm:w-auto`}>
              Batal
            </button>
            <button type="button" onClick={handleDelete} disabled={deleting} className={`${btnDanger} w-full sm:w-auto`}>
              {deleting ? "Menghapus..." : "Hapus"}
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}

/* ================= KOMPONEN KECIL ================= */

function SummaryPill({
  label,
  value,
  className = "",
}: {
  label: string;
  value: number;
  className?: string;
}) {
  return (
    <div className="min-w-0">
      <p title={label} className="mb-1.5 truncate pl-1 text-[12px] text-[#7A867F]">
        {label}
      </p>
      <div className={`flex h-10 w-full items-center rounded-full px-4 text-[13px] font-medium ${className}`}>
        {value}
      </div>
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div className="relative w-full">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-full border border-transparent bg-white pl-4 pr-10 text-[12px] font-medium text-[#59655E] shadow-[0_1px_4px_rgba(38,53,45,0.05)] outline-none transition focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        strokeWidth={1.8}
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8A948E]"
      />
    </div>
  );
}

function IconButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
        danger
          ? "text-[#D34B4B] hover:bg-[#FFF1F1]"
          : "text-[#6F7B74] hover:bg-[#EEF3EF] hover:text-[#26352D]"
      }`}
    >
      {children}
    </button>
  );
}

function ModalShell({
  children,
  onClose,
  maxWidth,
}: {
  children: ReactNode;
  onClose: () => void;
  maxWidth: string;
}) {
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-[#1A251F]/35 p-3 backdrop-blur-[2px] sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`my-auto w-full ${maxWidth} overflow-hidden rounded-[24px] bg-white shadow-[0_24px_70px_rgba(0,0,0,0.18)]`}
      >
        {children}
      </div>
    </div>
  );
}

function ModalHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
}) {
  return (
    <div className="flex shrink-0 items-start justify-between border-b border-[#EEF2EF] px-5 py-4 sm:px-6 sm:py-5">
      <div className="min-w-0 pr-3">
        <h2 className="text-[16px] font-semibold text-[#26352D] sm:text-[18px]">{title}</h2>
        <p className="mt-1 text-[12px] leading-5 text-[#89948D]">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8B9690] transition hover:bg-[#F2F5F2]"
      >
        <X size={17} strokeWidth={1.8} />
      </button>
    </div>
  );
}

function DetailItem({
  label,
  value,
  full = false,
}: {
  label: string;
  value: string;
  full?: boolean;
}) {
  return (
    <div className={`rounded-2xl bg-[#F6F9F6] px-4 py-3 ${full ? "sm:col-span-2" : ""}`}>
      <p className="text-[11px] text-[#89948D]">{label}</p>
      <p className="mt-1 break-words text-[13px] font-medium leading-5 text-[#3B4A41]">{value}</p>
    </div>
  );
}