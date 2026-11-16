"use client";

import type {
  ChangeEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
} from "react";
import { useEffect, useMemo, useState } from "react";
import { Poppins } from "next/font/google";

import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";

/* =========================================================
   ADMIN: DATA PENELITIAN
   Letakkan di src/app/admin/penelitian/page.tsx

   Yang dikelola admin hanya DAFTAR PENELITIAN. Bagian lain di
   halaman publik (arah penelitian, kartu program, tahapan)
   adalah konten tetap di kode, jadi tidak perlu dikelola di sini.

   YANG WAJIB DIISI HANYA:
   - Judul Penelitian
   - Ketua Pengusul
   Semua field lain (bidang fokus, kelompok, program, tahun,
   ringkasan, anggota, kata kunci, gambar) opsional, karena data
   asli di p2m.polibatam.ac.id sering hanya berisi nama pengusul
   dan judul.

   BIDANG FOKUS opsional, tapi dipilih dari 8 prioritas riset
   (dropdown). Halaman publik mengelompokkan penelitian ke 8 box
   berdasarkan bidang ini, jadi penelitian yang bidangnya kosong
   atau tidak sesuai tidak akan tampil di box halaman publik.
   Daftar 8 bidang harus sama persis dengan:
   - focusAreas di app/penelitian/page.tsx
   - BIDANG di PenelitianController.php

   KATEGORI mengikuti menu Publikasi di p2m.polibatam.ac.id
   (daftar per tahun, 2010 s.d. sekarang), supaya data lama bisa
   dimasukkan apa adanya:
   - Program Internal  = "Penguatan Budaya Riset Dosen Politeknik
                          Negeri Batam" (dan skema lama Dosen Muda/Madya)
   - Program Eksternal = Kemendikbud/Kemdiktisaintek (Simlitabmas,
                          BIMA) dan hibah luar lainnya

   KONTRAK API (Laravel, Sanctum):
   GET    /api/admin/penelitian        -> { data: ApiResearch[] }
   POST   /api/admin/penelitian        -> { data: ApiResearch }  (multipart)
   POST   /api/admin/penelitian/{id}   -> { data: ApiResearch }  (multipart + _method=PUT)
   DELETE /api/admin/penelitian/{id}   -> { message }
   Publik: GET /api/penelitian         -> { data: ApiResearch[] }

   Field multipart saat simpan:
   judul (wajib), ketua (wajib), bidang, kelompok (Internal/Eksternal),
   program, tahun, abstrak, anggota[], kata_kunci[], gambar (file
   gambar apa saja), hapus_gambar (1 = hapus gambar lama).
   Field opsional yang kosong dikirim sebagai string kosong.

   CATATAN LARAVEL: validasi di PenelitianController harus
   `required` hanya untuk judul dan ketua; bidang, kelompok,
   program, tahun, dan abstrak diubah menjadi `nullable`, dan kolom
   di database juga harus boleh NULL (migration).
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

/* Jaga-jaga kalau API mengirim path relatif, bukan URL lengkap */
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
   Program diisi dengan KETIK BEBAS (opsional). Daftar di bawah
   hanya SARAN yang muncul saat mengetik (mengikuti menu Publikasi
   p2m.polibatam.ac.id), supaya program baru dari panduan tahun
   berikutnya tidak perlu mengubah kode.

   Kelompok (Internal/Eksternal) dipilih admin sendiri (opsional).
   Kalau admin memilih salah satu saran program, kelompoknya terisi
   otomatis.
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
  image: string;
};

/* Bentuk data dari API Laravel (semua selain judul & ketua boleh kosong) */
type ApiResearch = {
  id: number;
  judul: string;
  ketua: string;
  bidang: string | null;
  kelompok: string | null;
  program: string | null;
  tahun: string | number | null;
  abstrak: string | null;
  anggota: string[] | null;
  kata_kunci: string[] | null;
  gambar: string | null;
};

function fromApi(item: ApiResearch): Research {
  const program = item.program ?? "";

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
    image: imageUrl(item.gambar),
  };
}

type ModalType = "add" | "edit" | "view" | "delete" | null;

const emptyForm: Research = {
  id: 0,
  title: "",
  leader: "",
  field: "",
  group: "",
  program: "",
  year: "",
  abstract: "",
  members: [],
  keywords: [],
  image: "",
};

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

const inputClass =
  "h-10 w-full rounded-xl border border-[#DCE4DE] bg-white px-3.5 text-[13px] text-[#2B3830] outline-none transition placeholder:text-[#A3ADA7] focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10";

const textareaClass =
  "w-full resize-none rounded-xl border border-[#DCE4DE] bg-white px-3.5 py-2.5 text-[13px] leading-6 text-[#2B3830] outline-none transition placeholder:text-[#A3ADA7] focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10";

const btnPrimary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#2E7D32] px-5 text-[13px] font-medium text-white transition hover:bg-[#1B5E20] disabled:cursor-not-allowed disabled:opacity-40";

const btnGhost =
  "inline-flex h-10 items-center justify-center rounded-full border border-[#DCE4DE] bg-white px-5 text-[13px] font-medium text-[#5B675F] transition hover:bg-[#F4F7F4] disabled:cursor-not-allowed disabled:opacity-40";

const btnDanger =
  "inline-flex h-10 items-center justify-center rounded-full bg-[#DC2626] px-5 text-[13px] font-medium text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40";

const btnSmall =
  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#C8D6CA] bg-white px-4 text-[12px] font-medium text-[#2E7D32] transition hover:bg-[#F1F8F2]";

const thClass =
  "border-b border-dashed border-[#DCE4DE] px-3 py-4 text-[12px] font-medium text-[#7A867F]";

/* =========================================================
   FUNGSI BANTU
========================================================= */

const isBlob = (url: string) => url.startsWith("blob:");

const revokeIfBlob = (url: string) => {
  if (isBlob(url)) URL.revokeObjectURL(url);
};

function buildBody(
  form: Research,
  imageFile: File | null,
  removeImage: boolean,
  isEdit: boolean
): FormData {
  const body = new FormData();

  body.append("judul", form.title.trim());
  body.append("ketua", form.leader.trim());
  body.append("bidang", canonicalFocus(form.field) || form.field.trim());
  body.append("kelompok", form.group);
  body.append("program", form.program.trim());
  body.append("tahun", form.year);
  body.append("abstrak", form.abstract.trim());

  form.members.forEach((name) => body.append("anggota[]", name));
  form.keywords.forEach((word) => body.append("kata_kunci[]", word));

  if (imageFile) body.append("gambar", imageFile);
  if (removeImage && !imageFile) body.append("hapus_gambar", "1");

  // Laravel tidak membaca multipart lewat PUT, jadi pakai POST + _method
  if (isEdit) body.append("_method", "PUT");

  return body;
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function AdminPenelitianPage() {
  const [researches, setResearches] = useState<Research[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(ALL_YEARS);
  const [programFilter, setProgramFilter] = useState(ALL_PROGRAMS);
  const [fieldFilter, setFieldFilter] = useState(ALL_FIELDS);
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState<ModalType>(null);
  const [selected, setSelected] = useState<Research | null>(null);

  const [form, setForm] = useState<Research>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageName, setImageName] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [imageError, setImageError] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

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
  }, []);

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

  /* filter program: kelompok + saran + program yang sudah ada di data
     (termasuk program yang diketik bebas oleh admin) */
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
     MODAL
  ========================================================= */

  const closeModal = () => {
    revokeIfBlob(form.image);
    setModal(null);
    setSelected(null);
    setForm(emptyForm);
    setImageFile(null);
    setImageName("");
    setRemoveImage(false);
    setImageError("");
    setSaveError("");
  };

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!modal) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) closeModal();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal, saving, form.image]);

  const openAddModal = () => {
    setSelected(null);
    setForm(emptyForm);
    setImageFile(null);
    setImageName("");
    setRemoveImage(false);
    setImageError("");
    setSaveError("");
    setModal("add");
  };

  const openEditModal = (research: Research) => {
    setSelected(research);
    setForm({
      ...research,
      /* bidang yang cocok dirapikan ke nama resmi; yang tidak cocok
         dibiarkan supaya admin melihat nilai lamanya lalu memilih ulang */
      field: canonicalFocus(research.field) || research.field,
      members: [...research.members],
      keywords: [...research.keywords],
    });
    setImageFile(null);
    setImageName("");
    setRemoveImage(false);
    setImageError("");
    setSaveError("");
    setModal("edit");
  };

  const openViewModal = (research: Research) => {
    setSelected(research);
    setModal("view");
  };

  const openDeleteModal = (research: Research) => {
    setSelected(research);
    setSaveError("");
    setModal("delete");
  };

  function updateField<K extends keyof Research>(field: K, value: Research[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  /* kalau yang diketik cocok dengan salah satu saran, kelompok ikut terisi */
  function updateProgram(value: string) {
    setForm((current) => ({
      ...current,
      program: value,
      group: groupOfProgram(value.trim()) || current.group,
    }));
  }

  /* =========================================================
     GAMBAR (semua format, ukuran, dan resolusi diterima)
  ========================================================= */

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];

    // reset supaya file yang sama bisa dipilih ulang
    input.value = "";

    if (!file) return;

    // format, ukuran, dan resolusi bebas; hanya pastikan file adalah gambar
    if (!file.type.startsWith("image/")) {
      setImageError("File yang dipilih bukan gambar.");
      return;
    }

    setImageError("");

    setForm((current) => {
      revokeIfBlob(current.image);
      return { ...current, image: URL.createObjectURL(file) };
    });
    setImageFile(file);
    setImageName(file.name);
    setRemoveImage(false);
  };

  const handleRemoveImage = () => {
    setForm((current) => {
      revokeIfBlob(current.image);
      return { ...current, image: "" };
    });
    setImageFile(null);
    setImageName("");
    setRemoveImage(true);
    setImageError("");
  };

  /* =========================================================
     SAVE (POST ke API)
     Wajib: judul dan ketua pengusul saja. Bidang fokus boleh
     kosong, tapi kalau diisi harus salah satu dari 8 bidang
     (nilai lama yang tidak sesuai harus dipilih ulang / dikosongkan).
  ========================================================= */

  const canSave =
    form.title.trim() !== "" &&
    form.leader.trim() !== "" &&
    (form.field.trim() === "" || isFocusArea(form.field));

  const handleSave = async () => {
    if (!canSave || saving) return;

    const isEdit = modal === "edit";
    const body = buildBody(form, imageFile, removeImage, isEdit);
    const url = isEdit ? `${ENDPOINT}/${form.id}` : ENDPOINT;

    setSaving(true);
    setSaveError("");

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: authHeaders(), // jangan set Content-Type, browser mengaturnya untuk FormData
        body,
      });

      if (!res.ok) throw new Error(await readError(res));

      const saved = fromApi((await res.json()).data as ApiResearch);

      if (isEdit) {
        setResearches((current) =>
          current.map((item) => (item.id === saved.id ? saved : item))
        );
      } else {
        setResearches((current) => [saved, ...current]);
      }

      closeModal();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Gagal menyimpan data penelitian."
      );
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================
     DELETE (DELETE ke API)
  ========================================================= */

  const handleDelete = async () => {
    if (!selected || saving) return;

    setSaving(true);
    setSaveError("");

    try {
      const res = await fetch(`${ENDPOINT}/${selected.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });

      if (!res.ok) throw new Error(await readError(res));

      setResearches((current) => current.filter((item) => item.id !== selected.id));

      closeModal();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Gagal menghapus data penelitian."
      );
    } finally {
      setSaving(false);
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
              Kelola data penelitian yang ditampilkan pada halaman pengguna.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className={`${btnPrimary} w-full sm:w-auto`}
          >
            <Plus size={16} strokeWidth={2} />
            Tambah Penelitian
          </button>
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
                box bidang pada halaman publik. Isi bidang fokus (salah satu dari 8
                bidang) kalau ingin ditampilkan di sana.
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

        <div className="mb-6 flex flex-wrap gap-2 sm:flex-nowrap">
          <SummaryPill
            label="Total"
            value={summary.total}
            grow={Math.max(summary.total, 1)}
            className="bg-[#2E7D32] text-white"
          />
          <SummaryPill
            label="Program Internal"
            value={summary.internal}
            grow={Math.max(summary.internal, 1)}
            className="bg-[#A5D6A7] text-[#1B5E20]"
          />
          <SummaryPill
            label="Program Eksternal"
            value={summary.eksternal}
            grow={Math.max(summary.eksternal, 1)}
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
                    <th className={`${thClass} w-[130px] text-center`}>Aksi</th>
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
                            <Thumb src={research.image} className="h-[45px] w-[80px]" iconSize={18} />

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
                                Perlu diperbarui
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

                            <IconButton label="Edit" onClick={() => openEditModal(research)}>
                              <Pencil size={16} strokeWidth={1.8} />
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
                                ? "Klik Tambah Penelitian untuk menambahkan data."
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
          ADD / EDIT MODAL
      ===================================================== */}

      {(modal === "add" || modal === "edit") && (
        <ModalShell onClose={saving ? () => {} : closeModal} maxWidth="max-w-[720px]">
          <div className="flex max-h-[92vh] flex-col">
            <ModalHeader
              title={modal === "add" ? "Tambah Penelitian" : "Edit Penelitian"}
              subtitle="Hanya judul dan ketua pengusul yang wajib diisi."
              onClose={closeModal}
            />

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField label="Judul Penelitian" required className="md:col-span-2">
                  <input
                    value={form.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="Masukkan judul penelitian"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Ketua Pengusul" required>
                  <input
                    value={form.leader}
                    onChange={(e) => updateField("leader", e.target.value)}
                    placeholder="Masukkan nama ketua pengusul"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Tahun" hint="Opsional">
                  <div className="relative">
                    <select
                      value={form.year}
                      onChange={(e) => updateField("year", e.target.value)}
                      className={`${inputClass} appearance-none pr-9`}
                    >
                      <option value="">Pilih tahun</option>
                      {!YEAR_OPTIONS.includes(form.year) && form.year && (
                        <option value={form.year}>{form.year}</option>
                      )}
                      {YEAR_OPTIONS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={15}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8A948E]"
                    />
                  </div>
                </FormField>

                {/* BIDANG FOKUS (dropdown 8 prioritas riset) */}

                <FormField
                  label="Bidang Fokus Riset"
                  hint="Opsional, menentukan box di halaman publik"
                  className="md:col-span-2"
                >
                  <div className="relative">
                    <select
                      value={form.field}
                      onChange={(e) => updateField("field", e.target.value)}
                      className={`${inputClass} appearance-none pr-9`}
                    >
                      <option value="">Pilih bidang fokus</option>

                      {/* nilai lama yang tidak sesuai tetap terlihat, tapi tidak bisa disimpan */}
                      {form.field && !isFocusArea(form.field) && (
                        <option value={form.field} disabled>
                          {form.field} (tidak sesuai, pilih ulang)
                        </option>
                      )}

                      {FOCUS_AREAS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={15}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8A948E]"
                    />
                  </div>

                  {form.field && !isFocusArea(form.field) ? (
                    <p className="mt-1.5 text-[11.5px] font-medium leading-5 text-[#B45309]">
                      Bidang lama &ldquo;{form.field}&rdquo; tidak termasuk 8
                      bidang fokus. Pilih salah satu bidang di atas, atau pilih
                      &ldquo;Pilih bidang fokus&rdquo; untuk mengosongkannya.
                    </p>
                  ) : (
                    !form.field && (
                      <p className="mt-1.5 text-[11.5px] leading-5 text-[#8A948E]">
                        Kalau dikosongkan, penelitian tidak tampil di box bidang
                        pada halaman publik.
                      </p>
                    )
                  )}
                </FormField>

                <FormField label="Kelompok Program" hint="Opsional">
                  <div className="relative">
                    <select
                      value={form.group}
                      onChange={(e) => updateField("group", e.target.value)}
                      className={`${inputClass} appearance-none pr-9`}
                    >
                      <option value="">Pilih kelompok</option>
                      {PROGRAM_GROUPS.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.label}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={15}
                      strokeWidth={1.8}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8A948E]"
                    />
                  </div>
                </FormField>

                <FormField label="Program" hint="Opsional, ketik atau pilih saran">
                  <input
                    list="program-suggestions"
                    value={form.program}
                    onChange={(e) => updateProgram(e.target.value)}
                    placeholder="Contoh: Penelitian Kerjasama"
                    autoComplete="off"
                    className={inputClass}
                  />

                  <datalist id="program-suggestions">
                    {PROGRAM_GROUPS.filter(
                      (group) => !form.group || group.id === form.group
                    )
                      .flatMap((group) => group.programs)
                      .map((program) => (
                        <option key={program} value={program} />
                      ))}
                  </datalist>
                </FormField>

                <FormField
                  label="Ringkasan Penelitian"
                  hint="Opsional"
                  className="md:col-span-2"
                >
                  <textarea
                    value={form.abstract}
                    onChange={(e) => updateField("abstract", e.target.value)}
                    rows={5}
                    placeholder="Masukkan ringkasan atau abstrak penelitian..."
                    className={textareaClass}
                  />
                </FormField>

                <FormField
                  label="Anggota Peneliti"
                  hint="Opsional, ketik nama lalu tekan Enter"
                  className="md:col-span-2"
                >
                  <TagInput
                    values={form.members}
                    onChange={(v) => updateField("members", v)}
                    placeholder="Contoh: Dr. Rina Marlina, S.Kom., M.Kom."
                    commaAdds={false}
                  />
                </FormField>

                <FormField
                  label="Kata Kunci"
                  hint="Opsional, tekan Enter atau koma"
                  className="md:col-span-2"
                >
                  <TagInput
                    values={form.keywords}
                    onChange={(v) => updateField("keywords", v)}
                    placeholder="Contoh: Filament"
                  />
                </FormField>

                {/* IMAGE */}

                <div className="md:col-span-2">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                    <label className="text-[12px] font-medium text-[#536059]">
                      Gambar Penelitian
                    </label>

                    <span className="text-[11px] text-[#9AA49F]">
                      Opsional, semua format gambar
                    </span>
                  </div>

                  <div className="rounded-2xl border border-dashed border-[#C9D7CB] bg-[#FAFCFA] p-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-[#EEF3EF] sm:w-[200px]">
                        {form.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={form.image}
                            alt="Preview gambar penelitian"
                            className="block h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center text-[#9AA49F]">
                            <ImagePlus size={22} strokeWidth={1.5} />
                            <span className="mt-1 text-[11px]">Belum ada gambar</span>
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-[#536059]">
                          Tambahkan gambar penelitian
                        </p>

                        <p className="mt-1 text-[11px] leading-5 text-[#929C96]">
                          Gunakan gambar dokumentasi atau thumbnail penelitian. Semua jenis gambar dan resolusi bisa dipakai.
                        </p>

                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <label className={btnSmall}>
                            <Upload size={14} strokeWidth={1.8} />
                            Pilih Gambar
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleImageChange}
                              className="hidden"
                            />
                          </label>

                          {form.image && (
                            <button type="button" onClick={handleRemoveImage} className={btnSmall}>
                              <Trash2 size={14} strokeWidth={1.8} />
                              Hapus Gambar
                            </button>
                          )}
                        </div>

                        {imageName && (
                          <p className="mt-1.5 max-w-full truncate text-[11px] text-[#7C8881]">
                            {imageName}
                          </p>
                        )}

                        {imageError && (
                          <p role="alert" className="mt-1.5 text-[12px] font-medium text-[#B91C1C]">
                            {imageError}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {saveError && (
                  <p
                    role="alert"
                    className="rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[12px] font-medium leading-5 text-[#B91C1C] md:col-span-2"
                  >
                    {saveError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EEF2EF] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className={`${btnGhost} w-full sm:w-auto`}
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave || saving}
                className={`${btnPrimary} w-full sm:w-auto`}
              >
                {saving
                  ? "Menyimpan..."
                  : modal === "add"
                    ? "Simpan Penelitian"
                    : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </ModalShell>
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
              {selected.image && (
                <Thumb
                  src={selected.image}
                  className="mb-5 aspect-video w-full rounded-2xl"
                  iconSize={30}
                />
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
              </div>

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
          DELETE MODAL
      ===================================================== */}

      {modal === "delete" && selected && (
        <ConfirmDelete
          title="Hapus Penelitian?"
          onCancel={closeModal}
          onConfirm={handleDelete}
          loading={saving}
          error={saveError}
        >
          Data penelitian{" "}
          <span className="font-medium text-[#475569]">{selected.title}</span>{" "}
          akan dihapus secara permanen dan tidak dapat dipulihkan.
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
   TAG INPUT (anggota peneliti dan kata kunci)
   commaAdds=false untuk nama, karena gelar memakai koma
   (contoh: "Dr. Rina, S.Kom., M.Kom.").
========================================================= */

function TagInput({
  values,
  onChange,
  placeholder,
  commaAdds = true,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  commaAdds?: boolean;
}) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const tag = (commaAdds ? draft.replace(/,/g, "") : draft).trim();

    if (tag && !values.some((v) => v.toLowerCase() === tag.toLowerCase())) {
      onChange([...values, tag]);
    }

    setDraft("");
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || (commaAdds && event.key === ",")) {
      event.preventDefault();
      add();
    } else if (event.key === "Backspace" && !draft && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className="rounded-xl border border-[#DCE4DE] bg-white p-2.5 transition focus-within:border-[#2E7D32] focus-within:ring-4 focus-within:ring-[#2E7D32]/10">
      <div className="flex flex-wrap gap-1.5">
        {values.map((tag) => (
          <span
            key={tag}
            className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#E3F1E4] py-1 pl-2.5 pr-1.5 text-[11.5px] font-medium leading-tight text-[#2E7D32]"
          >
            <span className="break-words">{tag}</span>
            <button
              type="button"
              onClick={() => onChange(values.filter((v) => v !== tag))}
              aria-label={`Hapus ${tag}`}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition hover:bg-[#2E7D32] hover:text-white"
            >
              <X size={10} strokeWidth={2.4} />
            </button>
          </span>
        ))}

        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={add}
          placeholder={values.length === 0 ? placeholder : "Tambah..."}
          className="h-7 min-w-[160px] flex-1 bg-transparent px-1 text-[13px] text-[#2B3830] outline-none placeholder:text-[#A3ADA7]"
        />
      </div>
    </div>
  );
}

/* =========================================================
   SUMMARY PILL
========================================================= */

function SummaryPill({
  label,
  value,
  grow,
  className = "",
}: {
  label: string;
  value: number;
  grow: number;
  className?: string;
}) {
  return (
    <div className="min-w-[110px] sm:min-w-0" style={{ flexGrow: grow, flexBasis: 0 }}>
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
   FORM FIELD
========================================================= */

function FormField({
  label,
  required,
  hint,
  children,
  className = "",
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 flex items-baseline justify-between gap-2 text-[12px] font-medium text-[#536059]">
        <span>
          {label}
          {required && <span className="ml-0.5 text-[#D84A4A]">*</span>}
        </span>

        {hint && (
          <span className="text-[11px] font-normal text-[#9AA49F]">{hint}</span>
        )}
      </label>

      {children}
    </div>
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