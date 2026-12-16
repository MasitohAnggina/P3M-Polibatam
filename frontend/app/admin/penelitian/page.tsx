"use client";

import type { ChangeEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Poppins } from "next/font/google";
import {
  AlertTriangle, ChevronDown, ChevronLeft, ChevronRight, Download, Eye, FileSpreadsheet,
  FileText, ImagePlus, Images, Loader2, Search, Trash2, Upload, Video, X,
} from "lucide-react";

import ImportExcelModal from "./ImportExcelModal";

/* =========================================================
   ADMIN: DATA PENELITIAN (src/app/admin/penelitian/page.tsx)

   - Data hanya masuk lewat impor Excel. Impor ulang memperbarui
     baris yang sama.
   - Admin bisa impor, ekspor, lihat detail, atur media, dan hapus.
   - Media (poster & video) terpisah dari Excel, jadi tidak tertimpa.

   API (Laravel, Sanctum):
   GET    /api/admin/penelitian
   POST   /api/admin/penelitian/{id}/media   (poster[], hapus_poster[], video_url)
   DELETE /api/admin/penelitian/{id}
   GET    /api/admin/penelitian/export
   Endpoint impor dipakai oleh ImportExcelModal.
========================================================= */

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

/* ================= KONSTANTA ================= */

/* Harus sama persis dengan app/penelitian/page.tsx dan PenelitianController.php */
const FOCUS_AREAS = [
  "Ketahanan Pangan dan Pertanian",
  "Transisi Energi, Material, dan Manufaktur",
  "Kesehatan dan Kemandirian Obat Nasional",
  "Rekayasa dan Teknologi Digital (AI, IoT, Semikonduktor)",
  "Pertahanan dan Keamanan",
  "Kemaritiman",
  "Industri dan Hilirisasi",
  "Kemandirian Sosial dan Budaya",
];

type GroupId = "Internal" | "Eksternal";

/* Dipakai untuk filter Program dan menebak kelompok kalau data kosong */
const PROGRAM_GROUPS: { id: GroupId; label: string; programs: string[] }[] = [
  {
    id: "Internal",
    label: "Program Internal",
    programs: [
      "Penelitian Terapan",
      "Penelitian Kerjasama",
      "Penelitian Penunjukan Langsung/Penugasan",
      "Penelitian Penugasan Polibatam",
      "Penelitian PBL",
      "Penelitian Dosen Muda",
      "Penelitian Dosen Madya",
    ],
  },
  {
    id: "Eksternal",
    label: "Program Eksternal",
    programs: [
      "Penelitian Dasar Unggulan Perguruan Tinggi",
      "Penelitian Produk Vokasi Unggulan Perguruan Tinggi",
      "Penelitian Dosen Pemula",
      "Penelitian Terapan Jalur Hilirisasi",
      "Penelitian BIMA",
      "Penelitian Hilirisasi Riset Prioritas (HILIRISET)",
      "Penelitian HILIRISET",
      "Hilirisasi Riset Strategis LPDP",
      "Penelitian BRIN",
      "Penelitian KONEKSI",
      "Penelitian BPDPKS",
      "Penelitian Bestari-Saintek",
      "Penelitian Pemerintah Daerah",
      "Penelitian CSR",
      "Penelitian Hibah Lainnya",
    ],
  },
];

const ALL_PROGRAMS = "Semua Program";
const ALL_YEARS = "Semua Tahun";
const ALL_FIELDS = "Semua Bidang";
const UNMATCHED_FIELDS = "Bidang belum sesuai";
const PAGE_SIZE = 10;
const POSTER_MAX = 12; // sama dengan POSTER_MAKS di controller

/* Dari tahun depan mundur sampai 2010 (awal arsip publikasi) */
const FIRST_YEAR = 2010;
const thisYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: thisYear + 2 - FIRST_YEAR }, (_, i) =>
  String(thisYear + 1 - i)
);
const KNOWN_PROGRAMS = PROGRAM_GROUPS.flatMap((g) => g.programs);
const FIELD_FILTER_OPTIONS = [ALL_FIELDS, ...FOCUS_AREAS, UNMATCHED_FIELDS];

/* ================= TIPE ================= */

type Poster = { path: string; url: string };
type NewPoster = { file: File; url: string };
type ModalType = "view" | "media" | "delete" | null;

/* Bentuk data dari API Laravel */
type ApiResearch = {
  id: number;
  judul: string;
  judul_pbl: string | null;
  ketua: string;
  bidang: string | null;
  kelompok: string | null;
  program: string | null;
  tahun: string | number | null;
  abstrak: string | null;
  anggota: string[] | null;
  kata_kunci: string[] | null;
  gambar: string | null;
  poster: Poster[] | null;
  video_url: string | null;
  jumlah_dosen: number | null;
  jumlah_mahasiswa: number | null;
  coe: string | null;
  dana: number | null;
  prodi: string | null;
  mitra: string | null;
  kkt: string | null;
  sdgs: string | null;
  lokasi: string | null;
  jumlah_ki: number | null;
  jenis_ki: string | null;
};

type Research = ReturnType<typeof fromApi>;

/* ================= API ================= */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const BASE_URL = API_URL.replace(/\/api\/?$/, "");
const ENDPOINT = `${API_URL}/admin/penelitian`;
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

/* ================= HELPER ================= */

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error ? err.message : fallback;

const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

/* Nama bidang resmi kalau cocok, selain itu "" */
const canonicalFocus = (value: string) =>
  FOCUS_AREAS.find((area) => normalize(area) === normalize(value)) ?? "";

const groupOfProgram = (program: string) =>
  PROGRAM_GROUPS.find((g) => g.programs.includes(program))?.id ?? "";

const formatRupiah = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;

/* Jaga-jaga kalau API mengirim path relatif */
function imageUrl(path: string | null) {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${BASE_URL}/storage/${path.replace(/^\/?(storage\/)?/, "")}`;
}

function fromApi(item: ApiResearch) {
  const program = item.program ?? "";
  const posters = item.poster ?? [];

  return {
    id: item.id,
    title: item.judul,
    leader: item.ketua,
    field: item.bidang ?? "",
    group: item.kelompok ?? groupOfProgram(program),
    program,
    year: item.tahun ? String(item.tahun) : "",
    abstract: item.abstrak ?? "",
    members: item.anggota ?? [],
    keywords: item.kata_kunci ?? [],
    image: posters[0]?.url || imageUrl(item.gambar),
    posters,
    videoUrl: item.video_url ?? "",
    judulPbl: item.judul_pbl ?? "",
    jumlahDosen: item.jumlah_dosen ?? null,
    jumlahMahasiswa: item.jumlah_mahasiswa ?? null,
    coe: item.coe ?? "",
    dana: item.dana ?? null,
    prodi: item.prodi ?? "",
    mitra: item.mitra ?? "",
    kkt: item.kkt ?? "",
    sdgs: item.sdgs ?? "",
    lokasi: item.lokasi ?? "",
    jumlahKi: item.jumlah_ki ?? null,
    jenisKi: item.jenis_ki ?? "",
  };
}

function matchesProgram(research: Research, selected: string) {
  if (selected === ALL_PROGRAMS) return true;
  const group = PROGRAM_GROUPS.find((g) => g.label === selected);
  return group ? research.group === group.id : research.program === selected;
}

function matchesField(research: Research, selected: string) {
  if (selected === ALL_FIELDS) return true;
  if (selected === UNMATCHED_FIELDS) return !canonicalFocus(research.field);
  return canonicalFocus(research.field) === selected;
}

/* Link YouTube/Drive jadi alamat embed, selain itu null.
   Fungsi yang sama dipakai di halaman publik. */
function toEmbedUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "");
    let id: string | null = null;

    if (host === "youtu.be") {
      id = u.pathname.slice(1);
    } else if (host.endsWith("youtube.com")) {
      id =
        u.pathname === "/watch"
          ? u.searchParams.get("v")
          : (u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1] ?? null);
    }

    if (id && /^[\w-]{6,}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;

    if (host === "drive.google.com") {
      const fileId = u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] ?? u.searchParams.get("id");
      if (fileId) return `https://drive.google.com/file/d/${fileId}/preview`;
    }
  } catch {
    /* bukan URL valid */
  }

  return null;
}

function useEscape(enabled: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, onEscape]);
}

/* ================= STYLE ================= */

const btnBase =
  "inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40";
const btnPrimary = `${btnBase} gap-2 bg-[#2E7D32] text-white hover:bg-[#1B5E20]`;
const btnGhost = `${btnBase} gap-2 border border-[#DCE4DE] bg-white text-[#5B675F] hover:bg-[#F4F7F4]`;
const btnDanger = `${btnBase} bg-[#DC2626] text-white hover:bg-[#B91C1C]`;

const pageBtn =
  "flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE4DE] text-[#2E7D32] transition hover:bg-[#F1F8F2] disabled:pointer-events-none disabled:opacity-40";
const thClass =
  "border-b border-dashed border-[#DCE4DE] px-3 py-4 text-[12px] font-medium text-[#7A867F]";
const cellClass = "px-3 py-3.5 align-middle transition-colors bg-white group-hover:bg-[#F2F8F2]";

/* ================= HALAMAN ================= */

export default function AdminPenelitianPage() {
  const [researches, setResearches] = useState<Research[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [reloadKey, setReloadKey] = useState(0); // naik 1 = muat ulang data
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(ALL_YEARS);
  const [programFilter, setProgramFilter] = useState(ALL_PROGRAMS);
  const [fieldFilter, setFieldFilter] = useState(ALL_FIELDS);
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState<ModalType>(null);
  const [selected, setSelected] = useState<Research | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const json = await (await request(ENDPOINT, { cache: "no-store" })).json();
        if (!cancelled) {
          setResearches(((json.data ?? []) as ApiResearch[]).map(fromApi));
          setPageError("");
        }
      } catch (err) {
        if (!cancelled) setPageError(errorMessage(err, "Gagal memuat data penelitian."));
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

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return researches.filter(
      (item) =>
        (!keyword ||
          [item.title, item.leader, item.field, item.program].some((v) =>
            v.toLowerCase().includes(keyword)
          )) &&
        (yearFilter === ALL_YEARS || item.year === yearFilter) &&
        matchesProgram(item, programFilter) &&
        matchesField(item, fieldFilter)
    );
  }, [researches, search, yearFilter, programFilter, fieldFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const yearOptions = useMemo(() => {
    const fromData = researches.map((r) => r.year).filter(Boolean);
    const years = Array.from(new Set([...YEAR_OPTIONS, ...fromData]));
    return [ALL_YEARS, ...years.sort((a, b) => Number(b) - Number(a))];
  }, [researches]);

  const programOptions = useMemo(() => {
    const fromData = researches.map((r) => r.program).filter(Boolean);
    const programs = Array.from(new Set([...KNOWN_PROGRAMS, ...fromData]));
    return [ALL_PROGRAMS, ...PROGRAM_GROUPS.map((g) => g.label), ...programs];
  }, [researches]);

  const countGroup = (group: GroupId) => researches.filter((r) => r.group === group).length;
  const unmatchedCount = researches.filter((r) => !canonicalFocus(r.field)).length;

  /* Ubah filter lalu kembali ke halaman 1 */
  const applyFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  /* ---------- Aksi ---------- */

  const openModal = (type: ModalType, research: Research) => {
    setSelected(research);
    setDeleteError("");
    setModal(type);
  };

  const closeModal = () => {
    setModal(null);
    setSelected(null);
    setDeleteError("");
  };

  // modal Media mengurus Escape-nya sendiri
  useEscape(modal === "view" || modal === "delete", () => {
    if (!deleting) closeModal();
  });

  const handleMediaSaved = (saved: Research) => {
    setResearches((current) => current.map((item) => (item.id === saved.id ? saved : item)));
    closeModal();
  };

  const handleDelete = async () => {
    if (!selected || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await request(`${ENDPOINT}/${selected.id}`, { method: "DELETE" });
      setResearches((current) => current.filter((item) => item.id !== selected.id));
      closeModal();
    } catch (err) {
      setDeleteError(errorMessage(err, "Gagal menghapus data penelitian."));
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

      if (filtered.length !== researches.length) {
        const body = new FormData();
        body.append("ids", filtered.map((item) => item.id).join(","));
        init = { method: "POST", body };
      }

      const res = await request(`${ENDPOINT}/export`, init);
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");

      link.href = url;
      link.download = `data-penelitian-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setPageError(errorMessage(err, "Gagal mengunduh data penelitian."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className={`${poppins.className} min-h-[calc(100vh-78px)] overflow-x-hidden bg-[linear-gradient(135deg,#F3F7F3_0%,#EDF5EE_50%,#E2F0E4_100%)] px-3 py-4 text-[#26352D] sm:px-5 sm:py-6 md:px-8 md:py-8`}
    >
      <div className="mx-auto w-full max-w-[1320px]">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-[0_2px_10px_rgba(38,53,45,0.06)]">
                <FileText size={18} strokeWidth={1.8} className="text-[#2E7D32]" />
              </div>
              <h1 className="text-[26px] font-medium tracking-[-0.02em] sm:text-[32px]">
                Data Penelitian
              </h1>
            </div>
            <p className="mt-2 text-[13px] leading-6 text-[#7A867F] sm:ml-[52px]">
              Data penelitian diisi lewat impor Excel dan langsung tampil di halaman pengguna.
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
                : filtered.length !== researches.length
                  ? `Ekspor Excel (${filtered.length})`
                  : "Ekspor Excel"}
            </button>
            <button type="button" onClick={() => setImportOpen(true)} className={`${btnPrimary} w-full sm:w-auto`}>
              <FileSpreadsheet size={16} strokeWidth={1.8} />
              Impor Excel
            </button>
          </div>
        </div>

        {pageError && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-[#F3C9C9] bg-[#FFF1F1] px-4 py-3 text-[13px] text-[#B91C1C]"
          >
            {pageError}
          </div>
        )}

        {!loading && unmatchedCount > 0 && (
          <div
            role="status"
            className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#F1D9A8] bg-[#FFF8E8] px-4 py-3 text-[13px] leading-5 text-[#8A5A00] sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex items-start gap-2.5">
              <AlertTriangle size={17} strokeWidth={1.9} className="mt-0.5 shrink-0" />
              <span>
                <strong className="font-semibold">{unmatchedCount} penelitian</strong> belum memiliki
                bidang fokus yang sesuai, sehingga tidak tampil di box bidang pada halaman publik.
                Perbaiki kolom Bidang Fokus di file Excel (pilih salah satu dari 8 bidang), lalu
                impor ulang.
              </span>
            </span>
            <button
              type="button"
              onClick={() => applyFilter(setFieldFilter)(UNMATCHED_FIELDS)}
              className="self-start rounded-full border border-[#E3C27F] bg-white px-4 py-1.5 text-[12px] font-medium text-[#8A5A00] transition hover:bg-[#FFFBF1] sm:self-auto"
            >
              Tampilkan data ini
            </button>
          </div>
        )}

        <div className="mb-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <SummaryPill label="Total" value={researches.length} className="bg-[#2E7D32] text-white" />
          <SummaryPill label="Program Internal" value={countGroup("Internal")} className="bg-[#A5D6A7] text-[#1B5E20]" />
          <SummaryPill label="Program Eksternal" value={countGroup("Eksternal")} className="bg-[#DDEBDD] text-[#1F5A23]" />
        </div>

        <div className="w-full rounded-[28px] bg-white/70 p-3 shadow-[0_8px_30px_rgba(38,53,45,0.06)] backdrop-blur sm:p-4 md:p-5">
          <div className="mb-4 flex flex-col gap-2.5 xl:flex-row xl:items-center">
            <div className="relative min-w-0 flex-1">
              <Search size={16} strokeWidth={1.8} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8B9690]" />
              <input
                type="text"
                value={search}
                onChange={(e) => applyFilter(setSearch)(e.target.value)}
                placeholder="Cari judul, ketua, bidang, atau program..."
                className="h-11 w-full rounded-full border border-transparent bg-white pl-11 pr-4 text-[13px] text-[#3D4942] shadow-[0_1px_4px_rgba(38,53,45,0.05)] outline-none transition placeholder:text-[#A3ADA7] focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10"
              />
            </div>
            <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 xl:w-[700px]">
              <FilterSelect value={fieldFilter} onChange={applyFilter(setFieldFilter)} options={FIELD_FILTER_OPTIONS} />
              <FilterSelect value={programFilter} onChange={applyFilter(setProgramFilter)} options={programOptions} />
              <FilterSelect value={yearFilter} onChange={applyFilter(setYearFilter)} options={yearOptions} />
            </div>
          </div>

          <div className="w-full overflow-hidden rounded-[22px] bg-white">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[1020px] border-separate border-spacing-y-1 px-2 text-left">
                <thead>
                  <tr>
                    <th className={`${thClass} py-4 pl-5 pr-3`}>Judul Penelitian</th>
                    <th className={`${thClass} w-[180px] text-center`}>Ketua Pengusul</th>
                    <th className={`${thClass} w-[220px] text-center`}>Bidang Fokus</th>
                    <th className={`${thClass} w-[210px] text-center`}>Program</th>
                    <th className={`${thClass} w-[80px] text-center`}>Tahun</th>
                    <th className={`${thClass} w-[140px] text-center`}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((research) => (
                    <ResearchRow
                      key={research.id}
                      research={research}
                      onAction={(type) => openModal(type, research)}
                    />
                  ))}
                  {filtered.length === 0 && (
                    <EmptyState loading={loading} hasData={researches.length > 0} />
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#EEF2EF] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-[#7A857D]">
                Menampilkan <span className="font-medium text-[#46544B]">{pageItems.length}</span> dari{" "}
                {filtered.length} data penelitian
                {filtered.length !== researches.length && ` (total ${researches.length})`}
              </p>

              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1} aria-label="Halaman sebelumnya" className={pageBtn}>
                    <ChevronLeft size={15} strokeWidth={2} />
                  </button>
                  <span className="text-[12px] text-[#7A857D]">
                    Halaman {currentPage} dari {totalPages}
                  </span>
                  <button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage === totalPages} aria-label="Halaman berikutnya" className={pageBtn}>
                    <ChevronRight size={15} strokeWidth={2} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {importOpen && (
        <ImportExcelModal
          endpoint={ENDPOINT}
          getHeaders={authHeaders}
          onImported={() => setReloadKey((key) => key + 1)}
          onClose={() => setImportOpen(false)}
        />
      )}

      {modal === "view" && selected && <DetailModal research={selected} onClose={closeModal} />}

      {modal === "media" && selected && (
        <MediaModal key={selected.id} research={selected} onClose={closeModal} onSaved={handleMediaSaved} />
      )}

      {modal === "delete" && selected && (
        <DeleteModal
          title={selected.title}
          loading={deleting}
          error={deleteError}
          onCancel={closeModal}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

/* ================= TABEL ================= */

function ResearchRow({
  research,
  onAction,
}: {
  research: Research;
  onAction: (type: ModalType) => void;
}) {
  const { title, image, leader, field, program, group, year } = research;
  const focus = canonicalFocus(field);
  const dash = <span className="text-[13px] text-[#A3ADA7]">-</span>;

  return (
    <tr className="group">
      <td className={`${cellClass} rounded-l-2xl !pl-5`}>
        <div className="flex items-center gap-4">
          {image && <Thumb src={image} className="h-[45px] w-[80px]" iconSize={18} />}
          <p className="line-clamp-2 max-w-[400px] text-[13px] font-medium leading-[20px] text-[#26352C]">
            {title}
          </p>
        </div>
      </td>
      <td className={`${cellClass} text-center text-[13px] text-[#34423A]`}>{leader}</td>
      <td className={`${cellClass} text-center`}>
        {!field ? (
          dash
        ) : focus ? (
          <span className="line-clamp-2 text-[12.5px] leading-[18px] text-[#5D6861]">{focus}</span>
        ) : (
          <>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4E5] px-2.5 py-1 text-[11px] font-medium text-[#B45309]">
              <AlertTriangle size={11} strokeWidth={2} />
              Perlu diperbaiki di Excel
            </span>
            <p className="mt-1 line-clamp-1 text-[11px] text-[#8A948E]">{field}</p>
          </>
        )}
      </td>
      <td className={`${cellClass} text-center`}>
        {program ? (
          <>
            <span className="inline-flex max-w-[190px] items-center gap-1.5 rounded-full bg-[#E3F1E4] px-3 py-1.5 text-[11px] font-medium leading-[15px] text-[#2E7D32]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E7D32]" />
              <span className="truncate">{program}</span>
            </span>
            {group && <p className="mt-1 text-[11px] text-[#8A948E]">{group}</p>}
          </>
        ) : (
          dash
        )}
      </td>
      <td className={`${cellClass} text-center text-[13px] text-[#46544B]`}>{year || "-"}</td>
      <td className={`${cellClass} rounded-r-2xl`}>
        <div className="flex items-center justify-center gap-1">
          <IconButton label="Lihat" onClick={() => onAction("view")}>
            <Eye size={16} strokeWidth={1.8} />
          </IconButton>
          <IconButton label="Media (poster & video)" onClick={() => onAction("media")}>
            <Images size={16} strokeWidth={1.8} />
          </IconButton>
          <IconButton label="Hapus" danger onClick={() => onAction("delete")}>
            <Trash2 size={16} strokeWidth={1.8} />
          </IconButton>
        </div>
      </td>
    </tr>
  );
}

function EmptyState({ loading, hasData }: { loading: boolean; hasData: boolean }) {
  const title = loading
    ? "Memuat data..."
    : hasData
      ? "Data penelitian tidak ditemukan"
      : "Belum ada data penelitian";

  return (
    <tr>
      <td colSpan={6} className="px-5 py-16 text-center">
        <div className="flex flex-col items-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F2] text-[#7A857D]">
            <Search size={20} strokeWidth={1.8} />
          </div>
          <p className="text-[14px] font-medium text-[#526057]">{title}</p>
          {!loading && (
            <p className="mt-1 text-[12px] text-[#8A948E]">
              {hasData
                ? "Coba ubah kata kunci atau filter pencarian."
                : "Klik Impor Excel untuk menambahkan data."}
            </p>
          )}
        </div>
      </td>
    </tr>
  );
}

/* ================= MODAL DETAIL ================= */

function DetailModal({ research: r, onClose }: { research: Research; onClose: () => void }) {
  const focus =
    canonicalFocus(r.field) ||
    (r.field
      ? `${r.field} (belum sesuai, tidak tampil di box halaman publik)`
      : "Belum dicantumkan (tidak tampil di box halaman publik)");

  const intellectualProperty = r.jenisKi
    ? `${r.jenisKi}${r.jumlahKi ? ` (${r.jumlahKi})` : ""}`
    : r.jumlahKi != null
      ? `${r.jumlahKi} KI`
      : "";

  /* kolom Excel, hanya tampil kalau terisi: [label, nilai, lebar penuh] */
  const optionalItems: [string, string, boolean?][] = [
    ["Judul PBL", r.judulPbl, true],
    ["Program Studi", r.prodi],
    ["Mitra", r.mitra],
    ["Jumlah Dana", r.dana != null ? formatRupiah(r.dana) : ""],
    ["Dosen Terlibat", r.jumlahDosen != null ? `${r.jumlahDosen} orang` : ""],
    ["Mahasiswa Terlibat", r.jumlahMahasiswa != null ? `${r.jumlahMahasiswa} orang` : ""],
    ["CoE", r.coe],
    ["KKT", r.kkt],
    ["SDGs", r.sdgs],
    ["Lokasi Kegiatan", r.lokasi],
    ["Kekayaan Intelektual", intellectualProperty],
  ];

  return (
    <ModalShell onClose={onClose} maxWidth="max-w-[660px]">
      <div className="flex max-h-[92vh] flex-col">
        <ModalHeader title="Detail Penelitian" subtitle="Informasi lengkap penelitian." onClose={onClose} />

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {r.posters.length === 0 && r.image && (
            <Thumb src={r.image} className="mb-5 aspect-video w-full rounded-2xl" iconSize={30} />
          )}
          {r.posters.length > 0 && (
            <div className="mb-5 grid grid-cols-3 gap-2">
              {r.posters.map((poster) => (
                <Thumb key={poster.path} src={poster.url} className="aspect-[3/4] w-full" iconSize={20} />
              ))}
            </div>
          )}

          <h3 className="text-[17px] font-semibold leading-[1.45] text-[#26352D] sm:text-[19px]">
            {r.title}
          </h3>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailItem label="Ketua Pengusul" value={r.leader} />
            <DetailItem label="Tahun" value={r.year || "-"} />
            <DetailItem label="Bidang Fokus Riset" value={focus} full />
            <DetailItem label="Program" value={r.program || "-"} />
            <DetailItem label="Kelompok" value={r.group ? `Program ${r.group}` : "-"} />
            {optionalItems
              .filter(([, value]) => value)
              .map(([label, value, full]) => (
                <DetailItem key={label} label={label} value={value} full={full} />
              ))}
          </div>

          {r.videoUrl && (
            <DetailSection title="Video">
              <a
                href={r.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block break-all text-[13px] leading-6 text-[#2E7D32] underline-offset-2 hover:underline"
              >
                {r.videoUrl}
              </a>
            </DetailSection>
          )}

          {r.abstract && (
            <DetailSection title="Ringkasan">
              <p className="mt-2 whitespace-pre-line text-[13px] leading-7 text-[#6E7A73]">{r.abstract}</p>
            </DetailSection>
          )}

          {r.members.length > 0 && (
            <DetailSection title="Anggota Peneliti">
              <ul className="mt-2 list-inside list-disc space-y-1 text-[13px] leading-6 text-[#6E7A73]">
                {r.members.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </DetailSection>
          )}

          {r.keywords.length > 0 && (
            <DetailSection title="Kata Kunci">
              <div className="mt-2 flex flex-wrap gap-2">
                {r.keywords.map((word) => (
                  <span
                    key={word}
                    className="rounded-full bg-[#E3F1E4] px-2.5 py-1 text-[11.5px] font-medium text-[#2E7D32]"
                  >
                    {word}
                  </span>
                ))}
              </div>
            </DetailSection>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5">
      <p className="text-[12px] font-medium text-[#536059]">{title}</p>
      {children}
    </div>
  );
}

function DetailItem({ label, value, full = false }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={`rounded-2xl bg-[#F6F9F6] px-4 py-3 ${full ? "sm:col-span-2" : ""}`}>
      <p className="text-[11px] text-[#89948D]">{label}</p>
      <p className="mt-1 break-words text-[13px] font-medium leading-5 text-[#3B4A41]">{value}</p>
    </div>
  );
}

/* ================= MODAL MEDIA ================= */

function MediaModal({
  research,
  onClose,
  onSaved,
}: {
  research: Research;
  onClose: () => void;
  onSaved: (saved: Research) => void;
}) {
  const [kept, setKept] = useState(research.posters);
  const [removed, setRemoved] = useState<string[]>([]);
  const [added, setAdded] = useState<NewPoster[]>([]);
  const [video, setVideo] = useState(research.videoUrl);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fileError, setFileError] = useState("");

  const total = kept.length + added.length;
  const isFull = total >= POSTER_MAX;
  const videoUrl = video.trim();
  const videoValid = !videoUrl || /^https?:\/\//i.test(videoUrl);
  const safeClose = saving ? () => {} : onClose;

  /* bebaskan blob saat modal ditutup */
  const addedRef = useRef<NewPoster[]>([]);
  addedRef.current = added;
  useEffect(() => () => addedRef.current.forEach((item) => URL.revokeObjectURL(item.url)), []);

  useEscape(true, safeClose);

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // agar file yang sama bisa dipilih ulang
    if (files.length === 0) return;

    const images = files.filter((file) => file.type.startsWith("image/"));
    const accepted = images.slice(0, Math.max(0, POSTER_MAX - total));

    const problems: string[] = [];
    if (images.length < files.length) problems.push("File yang bukan gambar dilewati.");
    if (images.length > accepted.length)
      problems.push(`Maksimal ${POSTER_MAX} poster per penelitian.`);

    setFileError(problems.join(" "));
    setAdded((current) => [
      ...current,
      ...accepted.map((file) => ({ file, url: URL.createObjectURL(file) })),
    ]);
  };

  const removeKept = (poster: Poster) => {
    setKept((current) => current.filter((item) => item.path !== poster.path));
    setRemoved((current) => [...current, poster.path]);
    setFileError("");
  };

  const removeAdded = (target: NewPoster) => {
    URL.revokeObjectURL(target.url);
    setAdded((current) => current.filter((item) => item !== target));
    setFileError("");
  };

  const handleSave = async () => {
    if (saving || !videoValid) return;

    const body = new FormData();
    added.forEach((item) => body.append("poster[]", item.file));
    removed.forEach((path) => body.append("hapus_poster[]", path));
    body.append("video_url", videoUrl);

    setSaving(true);
    setError("");

    try {
      const res = await request(`${ENDPOINT}/${research.id}/media`, { method: "POST", body });
      onSaved(fromApi((await res.json()).data as ApiResearch));
    } catch (err) {
      setError(errorMessage(err, "Gagal menyimpan media."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell onClose={safeClose} maxWidth="max-w-[720px]">
      <div className="flex max-h-[92vh] flex-col">
        <ModalHeader title="Poster dan Video" subtitle={research.title} onClose={safeClose} />

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
            <label className="text-[12px] font-medium text-[#536059]">
              Poster / gambar hasil penelitian
            </label>
            <span className="text-[11px] text-[#9AA49F]">
              {total} dari {POSTER_MAX} gambar, maksimal 10 MB per gambar
            </span>
          </div>

          <div className="rounded-2xl border border-dashed border-[#C9D7CB] bg-[#FAFCFA] p-3">
            {total > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {kept.map((poster) => (
                  <PosterTile key={poster.path} src={poster.url} onRemove={() => removeKept(poster)} />
                ))}
                {added.map((item) => (
                  <PosterTile key={item.url} src={item.url} fresh onRemove={() => removeAdded(item)} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-[#9AA49F]">
                <ImagePlus size={24} strokeWidth={1.5} />
                <span className="mt-1.5 text-[12px]">Belum ada poster</span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C8D6CA] bg-white px-4 text-[12px] font-medium text-[#2E7D32] transition ${
                  isFull || saving ? "pointer-events-none opacity-40" : "cursor-pointer hover:bg-[#F1F8F2]"
                }`}
              >
                <Upload size={14} strokeWidth={1.8} />
                Tambah Poster
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFiles}
                  disabled={isFull || saving}
                  className="hidden"
                />
              </label>
              <span className="text-[11px] text-[#929C96]">
                Bisa pilih beberapa gambar sekaligus. Perubahan baru tersimpan setelah klik Simpan.
              </span>
            </div>

            {fileError && (
              <p role="alert" className="mt-2 text-[12px] font-medium text-[#B45309]">
                {fileError}
              </p>
            )}
          </div>

          <div className="mt-5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
              <label htmlFor="video-url" className="flex items-center gap-1.5 text-[12px] font-medium text-[#536059]">
                <Video size={14} strokeWidth={1.9} />
                Link video
              </label>
              <span className="text-[11px] text-[#9AA49F]">Opsional, kosongkan untuk menghapus video</span>
            </div>
            <input
              id="video-url"
              type="url"
              value={video}
              onChange={(e) => setVideo(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              autoComplete="off"
              className="h-10 w-full rounded-xl border border-[#DCE4DE] bg-white px-3.5 text-[13px] text-[#2B3830] outline-none transition placeholder:text-[#A3ADA7] focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10"
            />
            <VideoHint url={videoUrl} valid={videoValid} />
          </div>

          {error && <ErrorText className="mt-4">{error}</ErrorText>}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EEF2EF] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" onClick={onClose} disabled={saving} className={`${btnGhost} w-full sm:w-auto`}>
            Batal
          </button>
          <button type="button" onClick={handleSave} disabled={saving || !videoValid} className={`${btnPrimary} w-full sm:w-auto`}>
            {saving ? "Menyimpan..." : "Simpan Media"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function VideoHint({ url, valid }: { url: string; valid: boolean }) {
  const base = "mt-1.5 text-[11.5px] leading-5";

  if (!valid) {
    return <p className={`${base} font-medium text-[#B91C1C]`}>Link harus diawali http:// atau https://.</p>;
  }

  if (!url) {
    return <p className={`${base} text-[#8A948E]`}>Mendukung link YouTube dan Google Drive.</p>;
  }

  if (toEmbedUrl(url)) {
    return (
      <p className={`${base} text-[#2E7D32]`}>
        Link dikenali, video akan diputar langsung di halaman detail.
        {url.includes("drive.google.com") &&
          ' Pastikan file Drive dibagikan sebagai "Siapa saja yang memiliki link".'}
      </p>
    );
  }

  return (
    <p className={`${base} text-[#B45309]`}>
      Link ini tidak bisa diputar langsung di halaman, jadi akan tampil sebagai tombol &ldquo;Buka
      video&rdquo;. Pakai link YouTube atau Google Drive supaya video diputar di halaman.
    </p>
  );
}

function PosterTile({ src, fresh = false, onRemove }: { src: string; fresh?: boolean; onRemove: () => void }) {
  return (
    <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-[#EEF3EF]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Poster penelitian" className="h-full w-full object-cover" />
      {fresh && (
        <span className="absolute left-1.5 top-1.5 rounded-full bg-[#2E7D32] px-2 py-0.5 text-[10px] font-medium text-white">
          Baru
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label="Hapus poster"
        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#D34B4B] shadow transition hover:bg-white"
      >
        <Trash2 size={14} strokeWidth={1.9} />
      </button>
    </div>
  );
}

/* ================= MODAL HAPUS ================= */

function DeleteModal({
  title,
  loading,
  error,
  onCancel,
  onConfirm,
}: {
  title: string;
  loading: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <ModalShell onClose={loading ? () => {} : onCancel} maxWidth="max-w-[420px]">
      <div className="px-6 py-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1F1]">
          <Trash2 size={21} strokeWidth={2} className="text-[#DC2626]" />
        </div>
        <h3 className="mt-5 text-[17px] font-semibold text-[#33423A]">Hapus Penelitian?</h3>
        <p className="mx-auto mt-2 max-w-[340px] break-words text-[13px] leading-[22px] text-[#718096]">
          Data penelitian <span className="font-medium text-[#475569]">{title}</span> akan dihapus
          secara permanen dan tidak dapat dipulihkan. Kalau baris yang sama masih ada di file Excel,
          data ini akan muncul lagi saat file diimpor ulang.
        </p>
        {error && <ErrorText className="mx-auto mt-3 max-w-[340px]">{error}</ErrorText>}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-[#EEF2EF] px-6 py-4 sm:flex-row sm:justify-center">
        <button type="button" onClick={onCancel} disabled={loading} className={`${btnGhost} w-full sm:w-auto`}>
          Batal
        </button>
        <button type="button" onClick={onConfirm} disabled={loading} className={`${btnDanger} w-full sm:w-auto`}>
          {loading ? "Menghapus..." : "Hapus"}
        </button>
      </div>
    </ModalShell>
  );
}

/* ================= KOMPONEN KECIL ================= */

function Thumb({ src, className = "", iconSize }: { src: string; className?: string; iconSize: number }) {
  return (
    <div className={`shrink-0 overflow-hidden rounded-xl bg-[#EEF3EF] ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[#9AA49F]">
          <ImagePlus size={iconSize} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}

function SummaryPill({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 pl-1 text-[12px] text-[#7A867F]">{label}</p>
      <div className={`flex h-10 items-center rounded-full px-4 text-[13px] font-medium ${className}`}>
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

function ModalHeader({ title, subtitle, onClose }: { title: string; subtitle: string; onClose: () => void }) {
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

function ErrorText({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p
      role="alert"
      className={`rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[12px] font-medium leading-5 text-[#B91C1C] ${className}`}
    >
      {children}
    </p>
  );
}