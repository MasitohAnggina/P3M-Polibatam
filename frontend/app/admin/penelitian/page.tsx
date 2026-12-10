"use client";

import type { ChangeEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Poppins } from "next/font/google";

import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Images,
  Loader2,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";

import ImportExcelModal from "./ImportExcelModal";

/* =========================================================
   ADMIN: DATA PENELITIAN
   Letakkan di src/app/admin/penelitian/page.tsx
   (ImportExcelModal.tsx ada di folder yang sama)

   DATA PENELITIAN HANYA MASUK LEWAT IMPOR EXCEL.
   Tidak ada lagi form "Tambah Penelitian" maupun "Edit".
   Yang bisa dilakukan admin di halaman ini:
   - Impor Excel (tambah / perbarui data lewat file)
   - Ekspor Excel (unduh data yang ada sekarang, formatnya sama
     dengan template impor, jadi bisa diperbaiki lalu diimpor ulang)
   - Lihat detail satu penelitian
   - Media: upload poster / gambar hasil penelitian (banyak) dan
     tempel link video (YouTube / Google Drive) per penelitian.
     Media disimpan terpisah dari kolom Excel, jadi impor ulang
     tidak menimpa poster dan video.
   - Hapus satu penelitian
   Mengubah isi data = ubah file Excel lalu upload ulang
   (baris yang sama diperbarui, bukan dobel).

   Kolom Excel: tahun, jenis hibah, skema, nama peneliti, judul,
   judul PBL, jumlah dosen/mahasiswa, CoE, dana, bidang fokus,
   prodi, mitra, KKT, SDGs, lokasi, jumlah KI, jenis KI.

   BIDANG FOKUS dipilih dari 8 prioritas riset (dropdown di template
   Excel). Halaman publik mengelompokkan penelitian ke 8 box
   berdasarkan bidang ini, jadi penelitian yang bidangnya kosong
   atau tidak sesuai tidak akan tampil di box halaman publik.
   Daftar 8 bidang harus sama persis dengan:
   - focusAreas di app/penelitian/page.tsx
   - BIDANG di PenelitianController.php

   KATEGORI mengikuti menu Publikasi di p2m.polibatam.ac.id:
   - Program Internal  = "Penguatan Budaya Riset Dosen Politeknik
                          Negeri Batam" (dan skema lama Dosen Muda/Madya)
   - Program Eksternal = Kemendikbud/Kemdiktisaintek (Simlitabmas,
                          BIMA) dan hibah luar lainnya

   KONTRAK API (Laravel, Sanctum):
   GET    /api/admin/penelitian                 -> { data: ApiResearch[] }
   POST   /api/admin/penelitian/{id}/media      -> { data: ApiResearch }  (multipart)
          field: poster[] (file baru), hapus_poster[] (path lama), video_url
   DELETE /api/admin/penelitian/{id}            -> { message }
   GET    /api/admin/penelitian/export          -> file .xlsx (semua data)
   GET    /api/admin/penelitian/import/template -> file .xlsx
   POST   /api/admin/penelitian/import/preview  -> { data: Preview }  (multipart, field "file")
   POST   /api/admin/penelitian/import/commit   -> { data: Result }   (multipart, field "file")
   Publik: GET /api/penelitian                  -> { data: ApiResearch[] }
========================================================= */

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

/* =========================================================
   API + TOKEN
========================================================= */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const BASE_URL = API_URL.replace(/\/api\/?$/, "");
const ENDPOINT = `${API_URL}/admin/penelitian`;

/* Halaman login menyimpan token di key "p3m_token":
   localStorage kalau "Ingat saya" dicentang, kalau tidak sessionStorage. */
const TOKEN_KEYS = ["p3m_token", "token", "auth_token", "access_token"];

function getToken(): string | null {
  if (typeof window === "undefined") return null;

  for (const store of [localStorage, sessionStorage]) {
    for (const key of TOKEN_KEYS) {
      const raw = store.getItem(key);
      if (!raw) continue;

      const value = raw.replace(/^"+|"+$/g, "").trim();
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

    if (json?.errors) {
      const first = Object.values(json.errors)[0] as string[] | undefined;
      if (first?.[0]) return first[0];
    }

    if (json?.message) return json.message;
  } catch {
    /* response bukan JSON */
  }

  return `Terjadi kesalahan (kode ${res.status}).`;
}

/* Jaga-jaga kalau API mengirim path relatif, bukan URL lengkap
   (data lama masih bisa punya gambar) */
function imageUrl(path: string | null): string {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${BASE_URL}/storage/${path.replace(/^\/?(storage\/)?/, "")}`;
}

/* =========================================================
   BIDANG FOKUS RISET (8 prioritas)
   Harus sama persis dengan halaman publik dan controller.
========================================================= */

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

const normalize = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

/* nama bidang resmi kalau cocok (huruf besar/kecil diabaikan), selain itu "" */
function canonicalFocus(value: string): string {
  const key = normalize(value);
  return FOCUS_AREAS.find((area) => normalize(area) === key) ?? "";
}

const isFocusArea = (value: string) => canonicalFocus(value) !== "";

/* =========================================================
   PROGRAM (skema penelitian)
   Daftar ini dipakai untuk filter Program dan untuk menebak
   kelompok (Internal/Eksternal) kalau data tidak membawanya.
   Program dari Excel yang belum ada di daftar tetap muncul di
   filter karena diambil dari data.
========================================================= */

type GroupId = "Internal" | "Eksternal";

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
      /* skema lama (arsip 2014-2020) */
      "Penelitian Dosen Muda",
      "Penelitian Dosen Madya",
    ],
  },
  {
    id: "Eksternal",
    label: "Program Eksternal",
    programs: [
      /* Kemendikbud lewat Simlitabmas (arsip 2022) */
      "Penelitian Dasar Unggulan Perguruan Tinggi",
      "Penelitian Produk Vokasi Unggulan Perguruan Tinggi",
      "Penelitian Dosen Pemula",
      /* Kemendikbud lewat BIMA (2023 dst.) */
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

function groupOfProgram(program: string): GroupId | "" {
  return PROGRAM_GROUPS.find((g) => g.programs.includes(program))?.id ?? "";
}

/* =========================================================
   TYPE
========================================================= */

type Poster = { path: string; url: string };

type Research = {
  id: number;
  title: string;
  leader: string;
  field: string;
  group: string;
  program: string;
  year: string;
  abstract: string;
  members: string[];
  keywords: string[];
  /* gambar utama untuk thumbnail: poster pertama, atau gambar lama */
  image: string;
  posters: Poster[];
  videoUrl: string;
  judulPbl: string;
  jumlahDosen: number | null;
  jumlahMahasiswa: number | null;
  coe: string;
  dana: number | null;
  prodi: string;
  mitra: string;
  kkt: string;
  sdgs: string;
  lokasi: string;
  jumlahKi: number | null;
  jenisKi: string;
};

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

function fromApi(item: ApiResearch): Research {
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

type ModalType = "view" | "media" | "delete" | null;

/* =========================================================
   KONSTANTA
========================================================= */

const ALL_PROGRAMS = "Semua Program";
const ALL_YEARS = "Semua Tahun";
const ALL_FIELDS = "Semua Bidang";
const UNMATCHED_FIELDS = "Bidang belum sesuai";
const PAGE_SIZE = 10;

/* Tahun: dari tahun depan mundur sampai 2010, karena arsip
   Publikasi di p2m.polibatam.ac.id dimulai dari tahun 2010. */
const FIRST_YEAR = 2010;
const thisYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from(
  { length: thisYear + 1 - FIRST_YEAR + 1 },
  (_, i) => String(thisYear + 1 - i)
);

const KNOWN_PROGRAMS = PROGRAM_GROUPS.flatMap((g) => g.programs);

const FIELD_FILTER_OPTIONS = [ALL_FIELDS, ...FOCUS_AREAS, UNMATCHED_FIELDS];

function matchesProgram(research: Research, selected: string) {
  if (selected === ALL_PROGRAMS) return true;

  const group = PROGRAM_GROUPS.find((g) => g.label === selected);
  if (group) return research.group === group.id;

  return research.program === selected;
}

function matchesField(research: Research, selected: string) {
  if (selected === ALL_FIELDS) return true;
  if (selected === UNMATCHED_FIELDS) return !isFocusArea(research.field);
  return canonicalFocus(research.field) === selected;
}

/* =========================================================
   SHARED STYLES
========================================================= */

const btnPrimary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#2E7D32] px-5 text-[13px] font-medium text-white transition hover:bg-[#1B5E20] disabled:cursor-not-allowed disabled:opacity-40";

const btnGhost =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#DCE4DE] bg-white px-5 text-[13px] font-medium text-[#5B675F] transition hover:bg-[#F4F7F4] disabled:cursor-not-allowed disabled:opacity-40";

const btnDanger =
  "inline-flex h-10 items-center justify-center rounded-full bg-[#DC2626] px-5 text-[13px] font-medium text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40";

const thClass =
  "border-b border-dashed border-[#DCE4DE] px-3 py-4 text-[12px] font-medium text-[#7A867F]";

/* =========================================================
   FUNGSI BANTU
========================================================= */

const formatRupiah = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;

/* Jumlah poster maksimal per penelitian (sama dengan POSTER_MAKS di controller) */
const POSTER_MAX = 12;

/* Link YouTube / Google Drive diubah ke alamat embed. Selain itu null
   (tetap bisa disimpan, di halaman publik tampil sebagai tombol "Buka video").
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

    if (id && /^[\w-]{6,}$/.test(id)) {
      return `https://www.youtube-nocookie.com/embed/${id}`;
    }

    if (host === "drive.google.com") {
      const fileId =
        u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] ?? u.searchParams.get("id");
      if (fileId) return `https://drive.google.com/file/d/${fileId}/preview`;
    }
  } catch {
    /* bukan URL valid */
  }

  return null;
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function AdminPenelitianPage() {
  const [researches, setResearches] = useState<Research[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  /* naik 1 = muat ulang data dari API (dipakai setelah impor Excel) */
  const [reloadKey, setReloadKey] = useState(0);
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

  /* =========================================================
     AMBIL DATA DARI API
  ========================================================= */

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(ENDPOINT, {
          headers: authHeaders(),
          cache: "no-store",
        });

        if (!res.ok) throw new Error(await readError(res));

        const json = await res.json();

        if (!cancelled) {
          setResearches(((json.data ?? []) as ApiResearch[]).map(fromApi));
          setPageError("");
        }
      } catch (err) {
        if (!cancelled) {
          setPageError(
            err instanceof Error ? err.message : "Gagal memuat data penelitian."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  /* =========================================================
     FILTER + PAGINASI
  ========================================================= */

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return researches.filter((item) => {
      const matchSearch =
        !keyword ||
        item.title.toLowerCase().includes(keyword) ||
        item.leader.toLowerCase().includes(keyword) ||
        item.field.toLowerCase().includes(keyword) ||
        item.program.toLowerCase().includes(keyword);

      const matchYear = yearFilter === ALL_YEARS || item.year === yearFilter;

      return (
        matchSearch &&
        matchYear &&
        matchesProgram(item, programFilter) &&
        matchesField(item, fieldFilter)
      );
    });
  }, [researches, search, yearFilter, programFilter, fieldFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  /* filter tahun: tahun standar + tahun yang ada di data */
  const yearFilterOptions = useMemo(() => {
    const fromData = researches.map((r) => r.year).filter(Boolean);
    const all = Array.from(new Set([...YEAR_OPTIONS, ...fromData])).sort(
      (a, b) => Number(b) - Number(a)
    );
    return [ALL_YEARS, ...all];
  }, [researches]);

  /* filter program: kelompok + daftar baku + program yang ada di data (dari Excel) */
  const programFilterOptions = useMemo(() => {
    const fromData = researches.map((r) => r.program).filter(Boolean);
    const programs = Array.from(new Set([...KNOWN_PROGRAMS, ...fromData]));
    return [ALL_PROGRAMS, ...PROGRAM_GROUPS.map((g) => g.label), ...programs];
  }, [researches]);

  /* =========================================================
     SUMMARY (ringkasan di atas tabel)
  ========================================================= */

  const summary = useMemo(() => {
    const total = researches.length;
    const internal = researches.filter((r) => r.group === "Internal").length;
    const eksternal = researches.filter((r) => r.group === "Eksternal").length;
    return { total, internal, eksternal };
  }, [researches]);

  /* penelitian yang bidangnya kosong / tidak termasuk 8 bidang
     tidak akan tampil di box halaman publik */
  const unmatchedCount = useMemo(
    () => researches.filter((r) => !isFocusArea(r.field)).length,
    [researches]
  );

  /* =========================================================
     MODAL (lihat + hapus)
  ========================================================= */

  const closeModal = () => {
    setModal(null);
    setSelected(null);
    setDeleteError("");
  };

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    /* modal Media mengurus Escape-nya sendiri */
    if (!modal || modal === "media") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !deleting) closeModal();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal, deleting]);

  const openViewModal = (research: Research) => {
    setSelected(research);
    setModal("view");
  };

  const openMediaModal = (research: Research) => {
    setSelected(research);
    setModal("media");
  };

  const handleMediaSaved = (saved: Research) => {
    setResearches((current) =>
      current.map((item) => (item.id === saved.id ? saved : item))
    );
    closeModal();
  };

  const openDeleteModal = (research: Research) => {
    setSelected(research);
    setDeleteError("");
    setModal("delete");
  };

  /* =========================================================
     DELETE (DELETE ke API)
  ========================================================= */

  const handleDelete = async () => {
    if (!selected || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      const res = await fetch(`${ENDPOINT}/${selected.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });

      if (!res.ok) throw new Error(await readError(res));

      setResearches((current) => current.filter((item) => item.id !== selected.id));

      closeModal();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Gagal menghapus data penelitian."
      );
    } finally {
      setDeleting(false);
    }
  };

  /* =========================================================
     EXPORT EXCEL (GET ke API, hasilnya file .xlsx)
     Pakai fetch + blob karena endpoint butuh token Bearer,
     jadi tidak bisa lewat link biasa.
  ========================================================= */

  const handleExport = async () => {
    if (exporting) return;

    setExporting(true);
    setPageError("");

    try {
      const res = await fetch(`${ENDPOINT}/export`, {
        headers: authHeaders(),
      });

      if (!res.ok) throw new Error(await readError(res));

      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");

      link.href = url;
      link.download = `data-penelitian-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : "Gagal mengunduh data penelitian."
      );
    } finally {
      setExporting(false);
    }
  };

  /* =========================================================
     RETURN
  ========================================================= */

  return (
    <div
      className={`${poppins.className} min-h-[calc(100vh-78px)] overflow-x-hidden bg-[linear-gradient(135deg,#F3F7F3_0%,#EDF5EE_50%,#E2F0E4_100%)] px-3 py-4 text-[#26352D] sm:px-5 sm:py-6 md:px-8 md:py-8`}
    >
      <div className="mx-auto w-full max-w-[1320px]">
        {/* =====================================================
            PAGE HEADER
        ===================================================== */}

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
              Data penelitian diisi lewat impor Excel dan langsung tampil di
              halaman pengguna.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting || loading || researches.length === 0}
              className={`${btnGhost} w-full sm:w-auto`}
            >
              {exporting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Download size={16} strokeWidth={1.8} />
              )}
              {exporting ? "Mengunduh..." : "Ekspor Excel"}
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
            className="mb-4 rounded-2xl border border-[#F3C9C9] bg-[#FFF1F1] px-4 py-3 text-[13px] text-[#B91C1C]"
          >
            {pageError}
          </div>
        )}

        {/* INFO: bidang fokus kosong / belum sesuai (tidak tampil di box halaman publik) */}

        {!loading && unmatchedCount > 0 && (
          <div
            role="status"
            className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#F1D9A8] bg-[#FFF8E8] px-4 py-3 text-[13px] leading-5 text-[#8A5A00] sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex items-start gap-2.5">
              <AlertTriangle
                size={17}
                strokeWidth={1.9}
                className="mt-0.5 shrink-0"
              />
              <span>
                <strong className="font-semibold">{unmatchedCount} penelitian</strong>{" "}
                belum memiliki bidang fokus yang sesuai, sehingga tidak tampil di
                box bidang pada halaman publik. Perbaiki kolom Bidang Fokus di
                file Excel (pilih salah satu dari 8 bidang), lalu impor ulang.
              </span>
            </span>

            <button
              type="button"
              onClick={() => {
                setFieldFilter(UNMATCHED_FIELDS);
                setPage(1);
              }}
              className="self-start rounded-full border border-[#E3C27F] bg-white px-4 py-1.5 text-[12px] font-medium text-[#8A5A00] transition hover:bg-[#FFFBF1] sm:self-auto"
            >
              Tampilkan data ini
            </button>
          </div>
        )}

        {/* =====================================================
            SUMMARY PILLS
        ===================================================== */}

        <div className="mb-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <SummaryPill
            label="Total"
            value={summary.total}
            className="bg-[#2E7D32] text-white"
          />
          <SummaryPill
            label="Program Internal"
            value={summary.internal}
            className="bg-[#A5D6A7] text-[#1B5E20]"
          />
          <SummaryPill
            label="Program Eksternal"
            value={summary.eksternal}
            className="bg-[#DDEBDD] text-[#1F5A23]"
          />
        </div>

        {/* =====================================================
            MAIN CARD
        ===================================================== */}

        <div className="w-full rounded-[28px] bg-white/70 p-3 shadow-[0_8px_30px_rgba(38,53,45,0.06)] backdrop-blur sm:p-4 md:p-5">
          {/* FILTER BAR */}

          <div className="mb-4 flex flex-col gap-2.5 xl:flex-row xl:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                size={16}
                strokeWidth={1.8}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8B9690]"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari judul, ketua, bidang, atau program..."
                className="h-11 w-full rounded-full border border-transparent bg-white pl-11 pr-4 text-[13px] text-[#3D4942] shadow-[0_1px_4px_rgba(38,53,45,0.05)] outline-none transition placeholder:text-[#A3ADA7] focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10"
              />
            </div>

            <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 xl:w-[700px]">
              <FilterSelect
                value={fieldFilter}
                onChange={(v) => {
                  setFieldFilter(v);
                  setPage(1);
                }}
                options={FIELD_FILTER_OPTIONS}
              />
              <FilterSelect
                value={programFilter}
                onChange={(v) => {
                  setProgramFilter(v);
                  setPage(1);
                }}
                options={programFilterOptions}
              />
              <FilterSelect
                value={yearFilter}
                onChange={(v) => {
                  setYearFilter(v);
                  setPage(1);
                }}
                options={yearFilterOptions}
              />
            </div>
          </div>

          {/* TABLE */}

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
                  {pageItems.map((research) => {
                    const cell = "bg-white group-hover:bg-[#F2F8F2]";
                    const fieldOk = isFocusArea(research.field);

                    return (
                      <tr key={research.id} className="group">
                        <td className={`rounded-l-2xl py-3.5 pl-5 pr-3 align-middle transition-colors ${cell}`}>
                          <div className="flex items-center gap-4">
                            {research.image && (
                              <Thumb src={research.image} className="h-[45px] w-[80px]" iconSize={18} />
                            )}

                            <p className="line-clamp-2 max-w-[400px] text-[13px] font-medium leading-[20px] text-[#26352C]">
                              {research.title}
                            </p>
                          </div>
                        </td>

                        <td className={`px-3 py-3.5 text-center align-middle text-[13px] text-[#34423A] transition-colors ${cell}`}>
                          {research.leader}
                        </td>

                        <td className={`px-3 py-3.5 text-center align-middle transition-colors ${cell}`}>
                          {!research.field ? (
                            <span className="text-[13px] text-[#A3ADA7]">-</span>
                          ) : fieldOk ? (
                            <span className="line-clamp-2 text-[12.5px] leading-[18px] text-[#5D6861]">
                              {canonicalFocus(research.field)}
                            </span>
                          ) : (
                            <>
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4E5] px-2.5 py-1 text-[11px] font-medium text-[#B45309]">
                                <AlertTriangle size={11} strokeWidth={2} />
                                Perlu diperbaiki di Excel
                              </span>

                              <p className="mt-1 line-clamp-1 text-[11px] text-[#8A948E]">
                                {research.field}
                              </p>
                            </>
                          )}
                        </td>

                        <td className={`px-3 py-3.5 text-center align-middle transition-colors ${cell}`}>
                          {research.program ? (
                            <>
                              <span className="inline-flex max-w-[190px] items-center gap-1.5 rounded-full bg-[#E3F1E4] px-3 py-1.5 text-[11px] font-medium leading-[15px] text-[#2E7D32]">
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E7D32]" />
                                <span className="truncate">{research.program}</span>
                              </span>
                              {research.group && (
                                <p className="mt-1 text-[11px] text-[#8A948E]">
                                  {research.group}
                                </p>
                              )}
                            </>
                          ) : (
                            <span className="text-[13px] text-[#A3ADA7]">-</span>
                          )}
                        </td>

                        <td className={`px-3 py-3.5 text-center align-middle text-[13px] text-[#46544B] transition-colors ${cell}`}>
                          {research.year || "-"}
                        </td>

                        <td className={`rounded-r-2xl px-3 py-3.5 align-middle transition-colors ${cell}`}>
                          <div className="flex items-center justify-center gap-1">
                            <IconButton label="Lihat" onClick={() => openViewModal(research)}>
                              <Eye size={16} strokeWidth={1.8} />
                            </IconButton>

                            <IconButton label="Media (poster & video)" onClick={() => openMediaModal(research)}>
                              <Images size={16} strokeWidth={1.8} />
                            </IconButton>

                            <IconButton label="Hapus" danger onClick={() => openDeleteModal(research)}>
                              <Trash2 size={16} strokeWidth={1.8} />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {/* EMPTY STATE */}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-16 text-center">
                        <div className="flex flex-col items-center">
                          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F2] text-[#7A857D]">
                            <Search size={20} strokeWidth={1.8} />
                          </div>

                          <p className="text-[14px] font-medium text-[#526057]">
                            {loading
                              ? "Memuat data..."
                              : researches.length === 0
                                ? "Belum ada data penelitian"
                                : "Data penelitian tidak ditemukan"}
                          </p>

                          {!loading && (
                            <p className="mt-1 text-[12px] text-[#8A948E]">
                              {researches.length === 0
                                ? "Klik Impor Excel untuk menambahkan data."
                                : "Coba ubah kata kunci atau filter pencarian."}
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* FOOTER + PAGINASI */}

            <div className="flex flex-col gap-3 border-t border-[#EEF2EF] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-[#7A857D]">
                Menampilkan{" "}
                <span className="font-medium text-[#46544B]">{pageItems.length}</span>{" "}
                dari {filtered.length} data penelitian
                {filtered.length !== researches.length && ` (total ${researches.length})`}
              </p>

              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    aria-label="Halaman sebelumnya"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE4DE] text-[#2E7D32] transition hover:bg-[#F1F8F2] disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ChevronLeft size={15} strokeWidth={2} />
                  </button>

                  <span className="text-[12px] text-[#7A857D]">
                    Halaman {currentPage} dari {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    aria-label="Halaman berikutnya"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE4DE] text-[#2E7D32] transition hover:bg-[#F1F8F2] disabled:pointer-events-none disabled:opacity-40"
                  >
                    <ChevronRight size={15} strokeWidth={2} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================
          IMPOR EXCEL
      ===================================================== */}

      {importOpen && (
        <ImportExcelModal
          endpoint={ENDPOINT}
          getHeaders={authHeaders}
          onImported={() => setReloadKey((key) => key + 1)}
          onClose={() => setImportOpen(false)}
        />
      )}

      {/* =====================================================
          VIEW MODAL
      ===================================================== */}

      {modal === "view" && selected && (
        <ModalShell onClose={closeModal} maxWidth="max-w-[660px]">
          <div className="flex max-h-[92vh] flex-col">
            <ModalHeader
              title="Detail Penelitian"
              subtitle="Informasi lengkap penelitian."
              onClose={closeModal}
            />

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {selected.posters.length === 0 && selected.image && (
                <Thumb
                  src={selected.image}
                  className="mb-5 aspect-video w-full rounded-2xl"
                  iconSize={30}
                />
              )}

              {selected.posters.length > 0 && (
                <div className="mb-5 grid grid-cols-3 gap-2">
                  {selected.posters.map((poster) => (
                    <Thumb
                      key={poster.path}
                      src={poster.url}
                      className="aspect-[3/4] w-full"
                      iconSize={20}
                    />
                  ))}
                </div>
              )}

              <h3 className="text-[17px] font-semibold leading-[1.45] text-[#26352D] sm:text-[19px]">
                {selected.title}
              </h3>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <DetailItem label="Ketua Pengusul" value={selected.leader} />
                <DetailItem label="Tahun" value={selected.year || "-"} />
                <DetailItem
                  label="Bidang Fokus Riset"
                  value={
                    isFocusArea(selected.field)
                      ? canonicalFocus(selected.field)
                      : selected.field
                        ? `${selected.field} (belum sesuai, tidak tampil di box halaman publik)`
                        : "Belum dicantumkan (tidak tampil di box halaman publik)"
                  }
                  full
                />
                <DetailItem label="Program" value={selected.program || "-"} />
                <DetailItem
                  label="Kelompok"
                  value={selected.group ? `Program ${selected.group}` : "-"}
                />

                {/* kolom dari Excel (hanya tampil kalau terisi) */}

                {selected.judulPbl && (
                  <DetailItem label="Judul PBL" value={selected.judulPbl} full />
                )}
                {selected.prodi && <DetailItem label="Program Studi" value={selected.prodi} />}
                {selected.mitra && <DetailItem label="Mitra" value={selected.mitra} />}
                {selected.dana != null && (
                  <DetailItem label="Jumlah Dana" value={formatRupiah(selected.dana)} />
                )}
                {selected.jumlahDosen != null && (
                  <DetailItem label="Dosen Terlibat" value={`${selected.jumlahDosen} orang`} />
                )}
                {selected.jumlahMahasiswa != null && (
                  <DetailItem
                    label="Mahasiswa Terlibat"
                    value={`${selected.jumlahMahasiswa} orang`}
                  />
                )}
                {selected.coe && <DetailItem label="CoE" value={selected.coe} />}
                {selected.kkt && <DetailItem label="KKT" value={selected.kkt} />}
                {selected.sdgs && <DetailItem label="SDGs" value={selected.sdgs} />}
                {selected.lokasi && (
                  <DetailItem label="Lokasi Kegiatan" value={selected.lokasi} />
                )}
                {(selected.jenisKi || selected.jumlahKi != null) && (
                  <DetailItem
                    label="Kekayaan Intelektual"
                    value={
                      selected.jenisKi
                        ? `${selected.jenisKi}${selected.jumlahKi ? ` (${selected.jumlahKi})` : ""}`
                        : `${selected.jumlahKi} KI`
                    }
                  />
                )}
              </div>

              {/* data lama (dulu diisi lewat form manual) tetap ditampilkan kalau ada */}

              {selected.videoUrl && (
                <div className="mt-5">
                  <p className="text-[12px] font-medium text-[#536059]">Video</p>

                  <a
                    href={selected.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 block break-all text-[13px] leading-6 text-[#2E7D32] underline-offset-2 hover:underline"
                  >
                    {selected.videoUrl}
                  </a>
                </div>
              )}

              {selected.abstract && (
                <div className="mt-5">
                  <p className="text-[12px] font-medium text-[#536059]">Ringkasan</p>

                  <p className="mt-2 whitespace-pre-line text-[13px] leading-7 text-[#6E7A73]">
                    {selected.abstract}
                  </p>
                </div>
              )}

              {selected.members.length > 0 && (
                <div className="mt-5">
                  <p className="text-[12px] font-medium text-[#536059]">
                    Anggota Peneliti
                  </p>

                  <ul className="mt-2 list-inside list-disc space-y-1 text-[13px] leading-6 text-[#6E7A73]">
                    {selected.members.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.keywords.length > 0 && (
                <div className="mt-5">
                  <p className="text-[12px] font-medium text-[#536059]">Kata Kunci</p>

                  <div className="mt-2 flex flex-wrap gap-2">
                    {selected.keywords.map((word) => (
                      <span
                        key={word}
                        className="rounded-full bg-[#E3F1E4] px-2.5 py-1 text-[11.5px] font-medium text-[#2E7D32]"
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </ModalShell>
      )}

      {/* =====================================================
          MEDIA MODAL (poster + video)
      ===================================================== */}

      {modal === "media" && selected && (
        <MediaModal
          key={selected.id}
          research={selected}
          onClose={closeModal}
          onSaved={handleMediaSaved}
        />
      )}

      {/* =====================================================
          DELETE MODAL
      ===================================================== */}

      {modal === "delete" && selected && (
        <ConfirmDelete
          title="Hapus Penelitian?"
          onCancel={closeModal}
          onConfirm={handleDelete}
          loading={deleting}
          error={deleteError}
        >
          Data penelitian{" "}
          <span className="font-medium text-[#475569]">{selected.title}</span>{" "}
          akan dihapus secara permanen dan tidak dapat dipulihkan. Kalau baris
          yang sama masih ada di file Excel, data ini akan muncul lagi saat file
          diimpor ulang.
        </ConfirmDelete>
      )}
    </div>
  );
}

/* =========================================================
   GAMBAR KECIL (16:9) dengan cadangan kalau belum ada gambar
========================================================= */

function Thumb({
  src,
  className = "",
  iconSize,
}: {
  src: string;
  className?: string;
  iconSize: number;
}) {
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

/* =========================================================
   MODAL MEDIA: poster / gambar hasil penelitian + link video
   Hanya mengubah poster dan video; kolom Excel tidak disentuh.
========================================================= */

type NewPoster = { file: File; url: string };

function MediaModal({
  research,
  onClose,
  onSaved,
}: {
  research: Research;
  onClose: () => void;
  onSaved: (saved: Research) => void;
}) {
  const [kept, setKept] = useState<Poster[]>(research.posters);
  const [removed, setRemoved] = useState<string[]>([]);
  const [added, setAdded] = useState<NewPoster[]>([]);
  const [video, setVideo] = useState(research.videoUrl);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fileError, setFileError] = useState("");

  const total = kept.length + added.length;
  const videoTrimmed = video.trim();
  const videoValid = videoTrimmed === "" || /^https?:\/\//i.test(videoTrimmed);
  const embeddable = videoTrimmed !== "" && toEmbedUrl(videoTrimmed) !== null;

  /* bebaskan blob saat modal ditutup */
  const addedRef = useRef<NewPoster[]>([]);
  addedRef.current = added;

  useEffect(() => {
    return () => addedRef.current.forEach((item) => URL.revokeObjectURL(item.url));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, onClose]);

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const files = Array.from(input.files ?? []);

    // reset supaya file yang sama bisa dipilih ulang
    input.value = "";

    if (files.length === 0) return;

    const images = files.filter((file) => file.type.startsWith("image/"));
    const room = POSTER_MAX - total;
    const accepted = images.slice(0, Math.max(0, room));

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
    body.append("video_url", videoTrimmed);

    setSaving(true);
    setError("");

    try {
      const res = await fetch(`${ENDPOINT}/${research.id}/media`, {
        method: "POST",
        headers: authHeaders(), // jangan set Content-Type, browser mengaturnya untuk FormData
        body,
      });

      if (!res.ok) throw new Error(await readError(res));

      onSaved(fromApi((await res.json()).data as ApiResearch));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan media.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell onClose={saving ? () => {} : onClose} maxWidth="max-w-[720px]">
      <div className="flex max-h-[92vh] flex-col">
        <ModalHeader
          title="Poster dan Video"
          subtitle={research.title}
          onClose={saving ? () => {} : onClose}
        />

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* POSTER */}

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
                  <PosterTile
                    key={poster.path}
                    src={poster.url}
                    onRemove={() => removeKept(poster)}
                  />
                ))}

                {added.map((item) => (
                  <PosterTile
                    key={item.url}
                    src={item.url}
                    fresh
                    onRemove={() => removeAdded(item)}
                  />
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
                  total >= POSTER_MAX || saving
                    ? "pointer-events-none opacity-40"
                    : "cursor-pointer hover:bg-[#F1F8F2]"
                }`}
              >
                <Upload size={14} strokeWidth={1.8} />
                Tambah Poster
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFiles}
                  disabled={total >= POSTER_MAX || saving}
                  className="hidden"
                />
              </label>

              <span className="text-[11px] text-[#929C96]">
                Bisa pilih beberapa gambar sekaligus. Perubahan baru tersimpan
                setelah klik Simpan.
              </span>
            </div>

            {fileError && (
              <p role="alert" className="mt-2 text-[12px] font-medium text-[#B45309]">
                {fileError}
              </p>
            )}
          </div>

          {/* VIDEO */}

          <div className="mt-5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
              <label
                htmlFor="video-url"
                className="flex items-center gap-1.5 text-[12px] font-medium text-[#536059]"
              >
                <Video size={14} strokeWidth={1.9} />
                Link video
              </label>

              <span className="text-[11px] text-[#9AA49F]">
                Opsional, kosongkan untuk menghapus video
              </span>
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

            {!videoValid ? (
              <p className="mt-1.5 text-[11.5px] font-medium leading-5 text-[#B91C1C]">
                Link harus diawali http:// atau https://.
              </p>
            ) : embeddable ? (
              <p className="mt-1.5 text-[11.5px] leading-5 text-[#2E7D32]">
                Link dikenali, video akan diputar langsung di halaman detail.
                {videoTrimmed.includes("drive.google.com") &&
                  " Pastikan file Drive dibagikan sebagai \"Siapa saja yang memiliki link\"."}
              </p>
            ) : videoTrimmed ? (
              <p className="mt-1.5 text-[11.5px] leading-5 text-[#B45309]">
                Link ini tidak bisa diputar langsung di halaman, jadi akan tampil
                sebagai tombol &ldquo;Buka video&rdquo;. Pakai link YouTube atau
                Google Drive supaya video diputar di halaman.
              </p>
            ) : (
              <p className="mt-1.5 text-[11.5px] leading-5 text-[#8A948E]">
                Mendukung link YouTube dan Google Drive.
              </p>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[12px] font-medium leading-5 text-[#B91C1C]"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EEF2EF] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className={`${btnGhost} w-full sm:w-auto`}
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !videoValid}
            className={`${btnPrimary} w-full sm:w-auto`}
          >
            {saving ? "Menyimpan..." : "Simpan Media"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function PosterTile({
  src,
  fresh = false,
  onRemove,
}: {
  src: string;
  fresh?: boolean;
  onRemove: () => void;
}) {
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

/* =========================================================
   SUMMARY PILL
   Lebar ditentukan oleh grid induk (3 kolom sama lebar),
   jadi ukurannya tetap sama walaupun angkanya 0.
========================================================= */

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
      <p className="mb-1.5 pl-1 text-[12px] text-[#7A867F]">{label}</p>

      <div
        className={`flex h-10 items-center rounded-full px-4 text-[13px] font-medium ${className}`}
      >
        {value}
      </div>
    </div>
  );
}

/* =========================================================
   FILTER SELECT
========================================================= */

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

/* =========================================================
   ICON BUTTON
========================================================= */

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

/* =========================================================
   MODAL SHELL
========================================================= */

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
        <h2 className="text-[16px] font-semibold text-[#26352D] sm:text-[18px]">
          {title}
        </h2>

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

/* =========================================================
   CONFIRM DELETE
========================================================= */

function ConfirmDelete({
  title,
  children,
  onCancel,
  onConfirm,
  loading,
  error,
}: {
  title: string;
  children: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  loading: boolean;
  error: string;
}) {
  return (
    <ModalShell onClose={loading ? () => {} : onCancel} maxWidth="max-w-[420px]">
      <div className="px-6 py-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1F1]">
          <Trash2 size={21} strokeWidth={2} className="text-[#DC2626]" />
        </div>

        <h3 className="mt-5 text-[17px] font-semibold text-[#33423A]">{title}</h3>

        <p className="mx-auto mt-2 max-w-[340px] break-words text-[13px] leading-[22px] text-[#718096]">
          {children}
        </p>

        {error && (
          <p
            role="alert"
            className="mx-auto mt-3 max-w-[340px] rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[12px] font-medium leading-5 text-[#B91C1C]"
          >
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-[#EEF2EF] px-6 py-4 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className={`${btnGhost} w-full sm:w-auto`}
        >
          Batal
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`${btnDanger} w-full sm:w-auto`}
        >
          {loading ? "Menghapus..." : "Hapus"}
        </button>
      </div>
    </ModalShell>
  );
}

/* =========================================================
   DETAIL ITEM
========================================================= */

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
    <div
      className={`rounded-2xl bg-[#F6F9F6] px-4 py-3 ${full ? "sm:col-span-2" : ""}`}
    >
      <p className="text-[11px] text-[#89948D]">{label}</p>

      <p className="mt-1 break-words text-[13px] font-medium leading-5 text-[#3B4A41]">
        {value}
      </p>
    </div>
  );
}