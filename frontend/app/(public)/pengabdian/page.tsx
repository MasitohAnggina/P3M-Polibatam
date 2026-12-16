"use client";

import { Poppins } from "next/font/google";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  Cpu,
  ExternalLink,
  Factory,
  FileText,
  Globe,
  GraduationCap,
  Handshake,
  HeartPulse,
  Images,
  Inbox,
  Layers,
  ListChecks,
  Loader2,
  Maximize2,
  RotateCcw,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Target,
  TreePine,
  User,
  Users,
  WalletCards,
  Wheat,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

/* =========================================================
   FONT
   Sama dengan halaman Penelitian, Profil, dan Beranda. Idealnya
   font didefinisikan sekali di src/app/layout.tsx lalu dipakai
   semua halaman.
========================================================= */

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* gradasi hero (sama dengan Beranda dan Profil).

   HERO: gaya sama dengan halaman Profil. Navbar (setinggi 72px)
   transparan di atas hero, jadi <main> diberi -mt-[72px] dan hero diberi
   pt-[72px]. Itu hanya berlaku di tampilan DAFTAR. Tampilan DETAIL dan
   daftar lengkap tidak punya hero, jadi di sana main tidak digeser dan
   navbar putih biasa. Halaman ini harus terdaftar di HERO_PATHS pada
   Navbar.tsx. */
const HERO_GRADIENT = [
  "linear-gradient(180deg, rgba(10,28,5,0.35) 0%, rgba(10,28,5,0) 45%)",
  "linear-gradient(135deg,#1B4010 0%,#2F5F1F 38%,#4C8E32 72%,#78B35A 100%)",
].join(", ");

/* set CSS variable --d (delay animasi) tanpa error TypeScript */
const delayStyle = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/* =========================================================
   PALET WARNA (sama dengan halaman Penelitian)
   teks utama #1F2A1A | hijau utama #31551F | muted #5E6B58 | garis #D9E2D3.
   Hijau tetap warna utama. Tiap bidang fokus dan program punya warna
   aksen yang kalem (ikon, garis atas card, badge, tombol). Semua class
   ditulis lengkap (tidak disambung) agar terbaca oleh Tailwind.

   POSTER / FOTO KEGIATAN
   Poster (banyak gambar) dan link video diisi admin lewat tombol Media.
   Gambar kecil di daftar = poster pertama (atau gambar lama kalau belum
   ada poster). Gambar ditampilkan UTUH sesuai bentuk aslinya (portrait
   atau landscape), tidak dipotong. Kalau tidak ada gambar sama sekali,
   area gambar tidak ditampilkan.
========================================================= */

type Tone = {
  soft: string; // latar lembut (kotak ikon, badge)
  text: string; // teks / ikon berwarna
  solid: string; // warna pekat (garis atas, tombol, badge solid)
  border: string; // garis tepi berwarna
  hoverBorder: string;
};

type ToneName =
  | "emerald"
  | "sky"
  | "amber"
  | "blue"
  | "rose"
  | "violet"
  | "orange"
  | "cyan"
  | "lime"
  | "fuchsia";

const tones: Record<ToneName, Tone> = {
  emerald: {
    soft: "bg-[#E3EEDC]",
    text: "text-[#31551F]",
    solid: "bg-[#31551F]",
    border: "border-[#31551F]",
    hoverBorder: "hover:border-[#31551F]",
  },
  sky: {
    soft: "bg-[#E1EDF2]",
    text: "text-[#2F6B85]",
    solid: "bg-[#2F6B85]",
    border: "border-[#2F6B85]",
    hoverBorder: "hover:border-[#2F6B85]",
  },
  amber: {
    soft: "bg-[#F8EED3]",
    text: "text-[#8A5A12]",
    solid: "bg-[#8A5A12]",
    border: "border-[#8A5A12]",
    hoverBorder: "hover:border-[#8A5A12]",
  },
  blue: {
    soft: "bg-[#E3EDF5]",
    text: "text-[#2F5F8A]",
    solid: "bg-[#2F5F8A]",
    border: "border-[#2F5F8A]",
    hoverBorder: "hover:border-[#2F5F8A]",
  },
  rose: {
    soft: "bg-[#F6E4E2]",
    text: "text-[#A23B3B]",
    solid: "bg-[#A23B3B]",
    border: "border-[#A23B3B]",
    hoverBorder: "hover:border-[#A23B3B]",
  },
  violet: {
    soft: "bg-[#ECE8F5]",
    text: "text-[#5B4A8C]",
    solid: "bg-[#5B4A8C]",
    border: "border-[#5B4A8C]",
    hoverBorder: "hover:border-[#5B4A8C]",
  },
  orange: {
    soft: "bg-[#F7E8DC]",
    text: "text-[#A5532A]",
    solid: "bg-[#A5532A]",
    border: "border-[#A5532A]",
    hoverBorder: "hover:border-[#A5532A]",
  },
  cyan: {
    soft: "bg-[#DFF0EE]",
    text: "text-[#1F6F6B]",
    solid: "bg-[#1F6F6B]",
    border: "border-[#1F6F6B]",
    hoverBorder: "hover:border-[#1F6F6B]",
  },
  lime: {
    soft: "bg-[#EAF1D8]",
    text: "text-[#5A7A22]",
    solid: "bg-[#5A7A22]",
    border: "border-[#5A7A22]",
    hoverBorder: "hover:border-[#5A7A22]",
  },
  fuchsia: {
    soft: "bg-[#F4E3EE]",
    text: "text-[#8E3F73]",
    solid: "bg-[#8E3F73]",
    border: "border-[#8E3F73]",
    hoverBorder: "hover:border-[#8E3F73]",
  },
};

/* urutan warna untuk daftar yang tidak punya warna tetap
   (mis. program dan kata kunci) */
const tonePalette: Tone[] = [
  tones.amber,
  tones.blue,
  tones.rose,
  tones.violet,
  tones.orange,
  tones.cyan,
  tones.lime,
  tones.fuchsia,
];

/* =========================================================
   DATA
========================================================= */

/* Rencana Induk Pengabdian kepada Masyarakat Politeknik Negeri Batam
   (RIPPM Polibatam), dokumen di situs P3M. */
const RIP_URL =
  "https://p2m.polibatam.ac.id/wp-content/uploads/2021/08/RIP-Pengabdian-Masyarakat-2021-2025.pdf";

const PANDUAN_URL =
  "https://polbat-my.sharepoint.com/:b:/g/personal/p3m_polibatam_ac_id/IQAI9PcvgLjgQriZuVKH8eW8AX72_cv1jt0xpUUQW5m2tKc?e=pSyo2v";

const ALL_YEARS = "Semua Tahun";
const ALL_FIELDS = "Semua Bidang";
const ALL_GROUPS = "Semua Program";

/* jumlah pengabdian per halaman di halaman daftar lengkap */
const PAGE_SIZE = 5;

/* jumlah pengabdian maksimal yang tampil di tiap card bidang. Kalau
   lebih banyak, muncul tombol "Lihat lebih banyak" yang membuka halaman
   daftar lengkap bidang itu. */
const FOCUS_PREVIEW = 2;

type ProgramItem = {
  title: string;
  description: string;
  icon: LucideIcon;
};

type ProgramGroup = {
  id: "Internal" | "Eksternal";
  title: string;
  description: string;
  icon: LucideIcon;
  tone: Tone;
  items: ProgramItem[];
};

/* Program pengabdian: 2 induk (Internal dan Eksternal), masing-masing
   punya anak. Judul anak harus sama persis dengan field `program` pada
   data pengabdian (huruf besar/kecil dan spasi berlebih diabaikan).
   Dipakai untuk menentukan label Internal/Eksternal kalau API tidak
   mengirim `kelompok`, dan untuk daftar program yang tampil di halaman.

   Sumber: situs P2M Polibatam (p2m.polibatam.ac.id):
   - Pengumuman Hasil Seleksi Penelitian dan Pengabdian TA 2026
     (daftar penerima pengabdian internal memakai kode skema PDB, PS, PU).
   - Pengumuman Penerima Pendanaan BIMA, Program Inovasi Seni Nusantara,
     HILIRISET, dan In-Saintek TA 2026.
   - Prosedur pengajuan proposal: usulan internal lewat SIMP3M,
     usulan eksternal lewat BIMA.
   PERHATIAN: kepanjangan kode PDB / PS / PU di bawah adalah tafsiran dari
   judul kegiatan penerima. Cocokkan dengan Buku Panduan 2026, lalu samakan
   juga dengan nama skema baku di importer Excel backend. */
const programGroups: ProgramGroup[] = [
  {
    id: "Internal",
    title: "Program Internal",
    description:
      "Pengabdian dari Politeknik Negeri Batam. Proposal diajukan lewat SIMP3M.",
    icon: Building2,
    tone: tones.emerald,
    items: [
      {
        title: "Pengabdian Desa Binaan",
        description:
          "Pemberdayaan desa atau kelurahan binaan Politeknik Negeri Batam (kode PDB).",
        icon: TreePine,
      },
      {
        title: "Pengabdian Sekolah Binaan",
        description:
          "Pelatihan dan pendampingan untuk sekolah dan SMK binaan (kode PS).",
        icon: GraduationCap,
      },
      {
        title: "Pengabdian UMKM Binaan",
        description:
          "Pendampingan UMKM binaan Politeknik Negeri Batam (kode PU).",
        icon: Store,
      },
      {
        title: "Penugasan Polibatam",
        description: "Pengabdian yang ditugaskan oleh Politeknik Negeri Batam.",
        icon: FileText,
      },
      {
        title: "Hibah PBL",
        description:
          "Pengabdian melalui kegiatan Project, Product, atau Problem Based Learning.",
        icon: Layers,
      },
    ],
  },
  {
    id: "Eksternal",
    title: "Program Eksternal",
    description:
      "Pengabdian dengan pendanaan dari luar Politeknik Negeri Batam. Proposal BIMA diajukan lewat aplikasi BIMA.",
    icon: Globe,
    tone: tones.sky,
    items: [
      {
        title: "Pengabdian BIMA",
        description:
          "Hibah nasional Kemdiktisaintek lewat aplikasi BIMA, skema Pemberdayaan Kemitraan Masyarakat.",
        icon: ClipboardList,
      },
      {
        title: "Program Inovasi Seni Nusantara",
        description:
          "Pengabdian bidang seni dan budaya lewat BIMA, skema Program Inovasi Seni Nusantara.",
        icon: Palette,
      },
      {
        title: "Program In-Saintek",
        description:
          "Fasilitasi Pengembangan Sentra Sains dan Teknologi Kemasyarakatan di Perguruan Tinggi.",
        icon: Sparkles,
      },
      {
        title: "Pengabdian CSR",
        description: "Pengabdian CSR bersama mitra.",
        icon: Handshake,
      },
      {
        title: "Kerja Sama dan Sumber Lainnya",
        description:
          "Kerja sama dengan lembaga lain, dana mandiri, dan dana masyarakat.",
        icon: WalletCards,
      },
    ],
  },
];

/* warna & ikon kelompok program (dipakai di badge) */
const groupTone = (group: ProgramGroup["id"] | ""): Tone =>
  group === "Eksternal" ? tones.sky : tones.emerald;

const groupIcon = (group: ProgramGroup["id"] | ""): LucideIcon =>
  group === "Eksternal" ? Globe : Building2;

/* Data pengabdian diambil dari API Laravel (diisi lewat impor Excel di
   halaman admin). id dipakai sebagai alamat detail: /pengabdian#detail-<id> */
type Poster = { path: string; url: string };

type CommunityService = {
  id: string;
  title: string;
  leader: string;
  partner: string;
  field: string;
  group: ProgramGroup["id"] | "";
  program: string;
  year: string;
  /* gambar kecil untuk daftar: poster pertama, atau gambar lama */
  image: string;
  posters: Poster[];
  videoUrl: string;
  abstract: string;
  members: string[];
  keywords: string[];
  /* kolom dari Excel (kosong kalau tidak diisi) */
  judulPbl: string;
  prodi: string;
  dana: number | null;
  jumlahDosen: number | null;
  jumlahMahasiswa: number | null;
  cox: string;
  kkt: string;
  sdgs: string;
  lokasi: string;
  jumlahKi: number | null;
  jenisKi: string;
};

/* Bentuk data dari API Laravel */
type ApiCommunityService = {
  id: number;
  judul: string;
  judul_pbl: string | null;
  ketua: string;
  mitra: string | null;
  bidang: string | null;
  kelompok: string | null;
  program: string;
  tahun: string | number;
  abstrak: string | null;
  anggota: string[] | null;
  kata_kunci: string[] | null;
  gambar: string | null;
  poster: Poster[] | null;
  video_url: string | null;
  prodi: string | null;
  dana: number | null;
  jumlah_dosen: number | null;
  jumlah_mahasiswa: number | null;
  cox: string | null;
  kkt: string | null;
  sdgs: string | null;
  lokasi: string | null;
  jumlah_ki: number | null;
  jenis_ki: string | null;
};

/* Atur NEXT_PUBLIC_API_URL di .env.local, contoh:
   NEXT_PUBLIC_API_URL=http://localhost:8000/api */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const BASE_URL = API_URL.replace(/\/api\/?$/, "");

/* Jaga-jaga kalau API mengirim path relatif, bukan URL lengkap.
   Mengembalikan string kosong kalau kegiatan tidak punya gambar. */
function imageUrl(path: string | null): string {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${BASE_URL}/storage/${path.replace(/^\/?(storage\/)?/, "")}`;
}

const normalize = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

function groupOfProgram(program: string): CommunityService["group"] {
  const target = normalize(program);

  return (
    programGroups.find((group) =>
      group.items.some((item) => normalize(item.title) === target)
    )?.id ?? ""
  );
}

function fromApi(item: ApiCommunityService): CommunityService {
  const posters = item.poster ?? [];
  const group =
    item.kelompok === "Internal" || item.kelompok === "Eksternal"
      ? item.kelompok
      : groupOfProgram(item.program);

  return {
    id: String(item.id),
    title: item.judul,
    leader: item.ketua,
    partner: item.mitra ?? "",
    field: item.bidang ?? "",
    group,
    program: item.program,
    year: String(item.tahun),
    image: posters[0]?.url || imageUrl(item.gambar),
    posters,
    videoUrl: item.video_url ?? "",
    abstract: item.abstrak ?? "",
    members: item.anggota ?? [],
    keywords: item.kata_kunci ?? [],
    judulPbl: item.judul_pbl ?? "",
    prodi: item.prodi ?? "",
    dana: item.dana ?? null,
    jumlahDosen: item.jumlah_dosen ?? null,
    jumlahMahasiswa: item.jumlah_mahasiswa ?? null,
    cox: item.cox ?? "",
    kkt: item.kkt ?? "",
    sdgs: item.sdgs ?? "",
    lokasi: item.lokasi ?? "",
    jumlahKi: item.jumlah_ki ?? null,
    jenisKi: item.jenis_ki ?? "",
  };
}

const formatRupiah = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;

/* =========================================================
   BIDANG FOKUS RISET (sama dengan halaman Penelitian)
   `title` harus sama persis dengan isi kolom `bidang` pada data
   pengabdian (huruf besar/kecil dan spasi berlebih diabaikan).
   `slug` dipakai untuk alamat halaman daftar: #lihat-bidang-<slug>.
   Jumlah bidang di judul dihitung otomatis dari panjang daftar ini.
   Daftar ini harus sama dengan BIDANG di backend dan FOCUS_AREAS di
   halaman admin.
========================================================= */

type FocusArea = {
  title: string;
  slug: string;
  icon: LucideIcon;
  tone: Tone;
};

const focusAreas: FocusArea[] = [
  {
    title: "Ketahanan Pangan dan Pertanian",
    slug: "pangan",
    icon: Wheat,
    tone: tones.amber,
  },
  {
    title: "Transisi Energi, Material, dan Manufaktur",
    slug: "energi",
    icon: Zap,
    tone: tones.blue,
  },
  {
    title: "Kesehatan dan Kemandirian Obat Nasional",
    slug: "kesehatan",
    icon: HeartPulse,
    tone: tones.rose,
  },
  {
    title: "Rekayasa dan Teknologi Digital (AI, IoT, Semikonduktor)",
    slug: "digital",
    icon: Cpu,
    tone: tones.violet,
  },
  {
    title: "Pertahanan dan Keamanan",
    slug: "pertahanan",
    icon: ShieldCheck,
    tone: tones.orange,
  },
  {
    title: "Kemaritiman",
    slug: "kemaritiman",
    icon: Anchor,
    tone: tones.cyan,
  },
  {
    title: "Industri dan Hilirisasi",
    slug: "industri",
    icon: Factory,
    tone: tones.lime,
  },
  {
    title: "Kemandirian Sosial dan Budaya",
    slug: "sosial",
    icon: Users,
    tone: tones.fuchsia,
  },
];

/* warna sebuah pengabdian mengikuti bidang fokusnya */
function toneOfField(field: string): Tone {
  return (
    focusAreas.find((area) => normalize(area.title) === normalize(field))
      ?.tone ?? tones.emerald
  );
}

/* satu card bidang */
type BidangGroup = {
  slug: string;
  title: string;
  icon: LucideIcon;
  tone: Tone;
  items: CommunityService[];
};

/* Satu halaman daftar lengkap (bidang) */
type ListingInfo = {
  title: string;
  icon: LucideIcon;
  tone: Tone;
  items: CommunityService[];
  backHash: string;
  backLabel: string;
};

/* terbaru dulu: tahun besar ke kecil, lalu id besar ke kecil */
function byNewest(a: CommunityService, b: CommunityService) {
  return Number(b.year) - Number(a.year) || Number(b.id) - Number(a.id);
}

function getPageItems(total: number, current: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = Array.from(
    new Set([1, total, current - 1, current, current + 1])
  )
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);

  const items: (number | "gap")[] = [];

  pages.forEach((n, index) => {
    if (index > 0 && n - pages[index - 1] > 1) items.push("gap");
    items.push(n);
  });

  return items;
}

/* Link YouTube / Google Drive diubah ke alamat embed. Selain itu null
   (video tampil sebagai tombol "Buka video"). Sama dengan fungsi di
   halaman admin. */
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
   HOOKS
========================================================= */

function useInView<T extends HTMLElement>(
  threshold = 0.15,
  rootMargin = "0px 0px -50px 0px"
) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  return { ref, inView };
}

/* Pengguna yang mematikan animasi di perangkatnya: animasi hero
   yang mengikuti scroll ikut dimatikan. */
function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(query.matches);

    const onChange = (e: MediaQueryListEvent) => setReduce(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return reduce;
}

/* Animasi hero yang mengikuti scroll (sama dengan Beranda dan Profil).
   Mengisi variabel CSS --p (0 = hero di posisi awal, 1 = hero sudah
   terscroll habis) pada elemen hero. Nilainya langsung ditulis ke DOM
   (bukan state), jadi halaman tidak dirender ulang tiap scroll.
   `disabled` = true saat hero tidak tampil (tampilan detail / daftar
   lengkap) atau saat pengguna mematikan animasi. */
function useHeroScroll<T extends HTMLElement>(disabled: boolean) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (disabled) {
      el.style.removeProperty("--p");
      return;
    }

    let raf = 0;

    const update = () => {
      raf = 0;
      /* hero belum tentu di paling atas halaman (ada navbar di atasnya),
         jadi tinggi yang dipakai = posisi atas + tinggi hero */
      const progress = Math.min(
        Math.max(window.scrollY / Math.max(el.offsetTop + el.offsetHeight, 1), 0),
        1
      );
      el.style.setProperty("--p", progress.toFixed(3));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [disabled]);

  return ref;
}

/* Cek orientasi gambar dari ukuran aslinya: true kalau landscape
   (lebar > tinggi). */
function useIsLandscape(src: string) {
  const [landscape, setLandscape] = useState(false);

  useEffect(() => {
    if (!src) return;

    let cancelled = false;
    const img = new window.Image();

    img.onload = () => {
      if (!cancelled) setLandscape(img.naturalWidth > img.naturalHeight);
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return landscape;
}

/* =========================================================
   ANIMASI MUNCUL (sama dengan Beranda)
   threshold={0} untuk elemen sangat tinggi supaya tetap muncul.
========================================================= */

function Reveal({
  children,
  delay = 0,
  className = "",
  threshold = 0.15,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  threshold?: number;
}) {
  const { ref, inView } = useInView<HTMLDivElement>(threshold);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: inView ? `${delay}ms` : "0ms",
        transitionTimingFunction: "cubic-bezier(.22,1,.36,1)",
      }}
      className={`transition-[opacity,transform] duration-700 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
        inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* Garis progres scroll di bagian paling atas halaman */
function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      const progress = max > 0 ? el.scrollTop / max : 0;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pointer-events-none fixed left-0 top-0 z-[60] h-[3px] w-full">
      <div
        ref={barRef}
        className="h-full origin-left scale-x-0 bg-[#31551F]"
      />
    </div>
  );
}

/* =========================================================
   JUDUL BAGIAN (rata kiri), ikon di depan judul besar
========================================================= */

function SectionTitle({
  icon: Icon,
  tone = tones.emerald,
  title,
  description,
}: {
  icon: LucideIcon;
  tone?: Tone;
  title: string;
  description?: string;
}) {
  /* kata terakhir judul emas, sama dengan Beranda */
  const words = title.split(" ");
  const last = words.pop();

  return (
    <Reveal className="mb-8 md:mb-10">
      <div className="flex items-center gap-3.5 md:gap-4">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl md:h-14 md:w-14 ${tone.soft} ${tone.text}`}
        >
          <Icon size={26} strokeWidth={1.8} aria-hidden />
        </span>

        <h2 className="max-w-[640px] text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1F2A1A] sm:text-[30px] md:text-[34px]">
          {words.join(" ")} <span className="text-[#8A5A12]">{last}</span>
        </h2>
      </div>

      {description && (
        <p className="mt-3 max-w-[560px] text-[14px] leading-[1.75] text-[#5E6B58]">
          {description}
        </p>
      )}
    </Reveal>
  );
}

/* Keadaan kosong / memuat / gagal, dengan ikon */
function EmptyState({
  loading,
  message,
  className = "pt-6",
}: {
  loading: boolean;
  message: string;
  className?: string;
}) {
  const Icon = loading ? Loader2 : Inbox;

  return (
    <p
      className={`flex items-center gap-2.5 text-[13px] leading-[1.6] text-[#5E6B58] ${className}`}
    >
      <Icon
        size={18}
        strokeWidth={1.8}
        aria-hidden
        className={`shrink-0 ${loading ? "animate-spin" : ""}`}
      />
      {loading ? "Memuat data pengabdian..." : message}
    </p>
  );
}

/* =========================================================
   HALAMAN PENGABDIAN
   - tampilan daftar  : /pengabdian
   - tampilan detail  : /pengabdian#detail-<id>
   - daftar lengkap   : /pengabdian#lihat-bidang-<slug>
   (dalam satu file, tombol Kembali / tombol back browser
    mengembalikan ke daftar)
========================================================= */

const DETAIL_HASH = "#detail-";
const LIST_HASH = "#lihat-";

/* Lompat langsung tanpa animasi. Karena html memakai
   scroll-behavior: smooth, tanpa ini halaman "meluncur" panjang
   setiap kali pindah daftar <-> detail. */
function jumpTo(target: HTMLElement | null) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;

  root.style.scrollBehavior = "auto";
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
  root.style.scrollBehavior = previous;
}

export default function PengabdianPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /* halaman daftar lengkap yang sedang dibuka (dari hash URL) */
  const [listKey, setListKey] = useState<string | null>(null);
  const prevView = useRef<string | null>(null);

  /* kartu program yang sedang dibuka (Internal / Eksternal) */
  const [openProgram, setOpenProgram] = useState<ProgramGroup["id"] | null>(
    null
  );

  /* animasi hero (hanya di tampilan daftar, yang punya hero) */
  const reduceMotion = usePrefersReducedMotion();
  const heroRef = useHeroScroll<HTMLElement>(
    reduceMotion || selectedId !== null || listKey !== null
  );

  /* data pengabdian dari API */
  const [communityServices, setCommunityServices] = useState<
    CommunityService[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/pengabdian`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (!res.ok) throw new Error(`Kode ${res.status}`);

        const json = await res.json();

        if (!cancelled) {
          setCommunityServices(
            ((json.data ?? []) as ApiCommunityService[]).map(fromApi)
          );
          setLoadError("");
        }
      } catch {
        if (!cancelled) setLoadError("Data pengabdian gagal dimuat.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  /* baca detail / daftar lengkap dari hash URL (juga untuk tombol
     back/forward browser) */
  useEffect(() => {
    const readHash = () => {
      const hash = window.location.hash;

      setSelectedId(
        hash.startsWith(DETAIL_HASH)
          ? decodeURIComponent(hash.slice(DETAIL_HASH.length))
          : null
      );

      setListKey(
        hash.startsWith(LIST_HASH)
          ? decodeURIComponent(hash.slice(LIST_HASH.length))
          : null
      );
    };

    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  /* atur posisi scroll saat pindah daftar <-> detail <-> daftar lengkap */
  const viewKey = selectedId
    ? `detail:${selectedId}`
    : listKey
      ? `list:${listKey}`
      : null;

  useEffect(() => {
    if (viewKey) {
      jumpTo(null);
    } else if (prevView.current) {
      const target =
        document.getElementById(window.location.hash.slice(1)) ??
        document.getElementById("daftar-pengabdian");
      jumpTo(target);
    }
    prevView.current = viewKey;
  }, [viewKey]);

  const closeDetail = () => {
    window.location.hash = "daftar-pengabdian";
  };

  const selectedService = communityServices.find(
    (service) => service.id === selectedId
  );

  /* filter bagian bidang fokus */
  const [keyword, setKeyword] = useState("");
  const [fieldFilter, setFieldFilter] = useState(ALL_FIELDS);
  const [groupFilter, setGroupFilter] = useState(ALL_GROUPS);
  const [yearFilter, setYearFilter] = useState(ALL_YEARS);

  const yearOptions = useMemo(
    () => [
      ALL_YEARS,
      ...Array.from(new Set(communityServices.map((item) => item.year))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    ],
    [communityServices]
  );

  /* pengabdian per bidang prioritas, sudah difilter, terbaru dulu */
  const bidangGroups = useMemo<BidangGroup[]>(() => {
    const q = normalize(keyword);
    const matched = communityServices.filter(
      (item) =>
        (!q ||
          normalize(`${item.title} ${item.leader} ${item.prodi}`).includes(q)) &&
        (groupFilter === ALL_GROUPS || item.group === groupFilter) &&
        (yearFilter === ALL_YEARS || item.year === yearFilter)
    );

    return focusAreas.map((area) => ({
      slug: area.slug,
      title: area.title,
      icon: area.icon,
      tone: area.tone,
      items: matched
        .filter(
          (service) => normalize(service.field) === normalize(area.title)
        )
        .sort(byNewest),
    }));
  }, [communityServices, keyword, groupFilter, yearFilter]);

  const isFiltering =
    keyword.trim() !== "" ||
    fieldFilter !== ALL_FIELDS ||
    groupFilter !== ALL_GROUPS ||
    yearFilter !== ALL_YEARS;

  /* saat memfilter, box yang kosong disembunyikan */
  const visibleGroups = bidangGroups.filter(
    (group) =>
      (fieldFilter === ALL_FIELDS || group.title === fieldFilter) &&
      (!isFiltering || group.items.length > 0)
  );

  const resetFilters = () => {
    setKeyword("");
    setFieldFilter(ALL_FIELDS);
    setGroupFilter(ALL_GROUPS);
    setYearFilter(ALL_YEARS);
  };

  /* isi halaman daftar lengkap sesuai hash */
  const listing = useMemo<ListingInfo | null>(() => {
    if (!listKey) return null;

    if (listKey.startsWith("bidang-")) {
      const slug = listKey.slice("bidang-".length);
      const group = bidangGroups.find((item) => item.slug === slug);

      return {
        title: group
          ? group.title
          : loading
            ? "Memuat data..."
            : "Bidang tidak ditemukan",
        icon: group ? group.icon : Layers,
        tone: group ? group.tone : tones.emerald,
        items: group ? group.items : [],
        backHash: "daftar-pengabdian",
        backLabel: "Kembali ke Bidang Fokus Riset",
      };
    }

    return null;
  }, [listKey, bidangGroups, loading]);

  /* angka di judul mengikuti data yang ada, bukan ditulis manual.
     Hanya pengabdian yang bidangnya cocok dengan bidang fokus yang
     dihitung, karena hanya itu yang tampil di card. */
  const focusCount = focusAreas.length;
  const totalServices = visibleGroups.reduce(
    (sum, group) => sum + group.items.length,
    0
  );

  return (
    <main
      className={`${poppins.className} ${
        selectedService || listing ? "" : "-mt-[72px]"
      } overflow-x-hidden bg-white text-[#1F2A1A] antialiased`}
    >
      <ScrollProgress />

      {selectedService ? (
        <ServiceDetail
          key={selectedService.id}
          service={selectedService}
          communityServices={communityServices}
          onBack={closeDetail}
        />
      ) : listing ? (
        <ServiceListing
          key={listKey}
          info={listing}
          loading={loading}
          loadError={loadError}
          onBack={() => {
            window.location.hash = listing.backHash;
          }}
        />
      ) : (
        <>
          {/* =====================================================
              HERO
          ===================================================== */}

          <section
            ref={heroRef}
            className="hero-bg relative overflow-hidden pt-[72px] text-white"
            style={{ backgroundImage: HERO_GRADIENT }}
          >
            <div className="hero-content relative z-10 mx-auto max-w-[1120px] px-5 pb-16 pt-14 text-center md:px-7 md:pb-24 md:pt-20">
              <div className="mx-auto max-w-[720px]">
                {/* judul muncul kata demi kata */}
                <h1 className="text-[36px] font-semibold uppercase leading-[1.15] tracking-[0.04em] [text-wrap:balance] sm:text-[44px] md:text-[52px]">
                  {"Pengabdian".split(" ").map((word, index) => (
                    <span key={`${word}-${index}`}>
                      <span
                        className="kata text-[#F5C96B]"
                        style={delayStyle(120 + index * 80)}
                      >
                        {word}
                      </span>{" "}
                    </span>
                  ))}
                </h1>

                <p
                  className="timbul mx-auto mt-5 max-w-[560px] text-[14px] font-normal leading-[1.8] text-white/90 [text-shadow:0_1px_12px_rgba(12,32,6,0.35)] sm:text-[15px]"
                  style={delayStyle(320)}
                >
                  Program, tahapan, dan kegiatan pengabdian kepada masyarakat
                  Politeknik Negeri Batam.
                </p>
              </div>
            </div>
          </section>

          {/* =====================================================
              RENSTRA PENGABDIAN (gaya sama dengan Renstra Penelitian)
          ===================================================== */}

          <section
            id="rip-pengabdian"
            className="scroll-mt-20 bg-white py-16 md:py-20"
          >
            <div className="mx-auto max-w-[1120px] px-5 md:px-7">
              <Reveal>
                <div className="flex items-center gap-3.5 md:gap-4">
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl md:h-14 md:w-14 ${tones.amber.soft} ${tones.amber.text}`}
                  >
                    <Compass size={26} strokeWidth={1.8} aria-hidden />
                  </span>

                  <h2 className="max-w-[640px] text-[21px] font-bold leading-[1.3] tracking-[-0.02em] text-[#1F2A1A] sm:text-[24px] md:text-[28px]">
                    Pengabdian yang terarah dan{" "}
                    <span className="text-[#8A5A12]">berdampak</span>
                  </h2>
                </div>
              </Reveal>

              {/* Teks dipecah jadi 3 paragraf pendek supaya rapi. Lebar
                  teks penuh sehingga sejajar dengan kartu dokumen di
                  bawahnya, rata kanan-kiri (text-justify). Jarak antar
                  paragraf 16px. */}
              <div className="mt-5 space-y-4 text-justify text-[14px] leading-[1.75] text-[#5E6B58]">
                <Reveal delay={100}>
                  <p>
                    Politeknik Negeri Batam (Polibatam) memiliki visi menjadi
                    politeknik generasi baru yang bermutu, adaptif, inovatif,
                    dan bermitra erat dengan industri dan masyarakat untuk
                    mendukung Indonesia Maju dan Sejahtera 2045.
                  </p>
                </Reveal>

                <Reveal delay={150}>
                  <p>
                    Untuk mendukung visi tersebut, Polibatam mengintegrasikan
                    Tridarma Perguruan Tinggi, yaitu pendidikan, penelitian,
                    dan pengabdian kepada masyarakat. Pusat Penelitian dan
                    Pengabdian kepada Masyarakat menyusun Rencana Strategis
                    Pengabdian kepada Masyarakat (Renstra PPM) sebagai pedoman
                    arah kegiatan pengabdian.
                  </p>
                </Reveal>

                <Reveal delay={200}>
                  <p>
                    Pelaksanaan pengabdian mengacu pada Standar Nasional
                    Pendidikan Tinggi yang berlaku, yang mencakup standar
                    luaran, standar proses, dan standar masukan pengabdian
                    kepada masyarakat.
                  </p>
                </Reveal>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <Reveal delay={100} className="flex">
                  <DocumentCard
                    title="Rencana Induk Pengabdian"
                    subtitle="Lihat dokumen"
                    href={RIP_URL}
                    primary
                  />
                </Reveal>

                <Reveal delay={200} className="flex">
                  <DocumentCard
                    title="Panduan Penelitian dan Pengabdian 2026"
                    subtitle="Lihat panduan"
                    href={PANDUAN_URL}
                    tone={tones.amber}
                  />
                </Reveal>
              </div>
            </div>
          </section>

          {/* =====================================================
              PROGRAM PENGABDIAN: 2 kartu, daftar program muncul
              saat kartu diklik (sama dengan halaman Penelitian)
          ===================================================== */}

          <section
            id="program-pengabdian"
            className="scroll-mt-20 bg-[#EEF5E8] py-16 md:py-20"
          >
            <div className="mx-auto max-w-[1120px] px-5 md:px-7">
              <SectionTitle
                icon={Layers}
                tone={tones.sky}
                title="Program internal dan eksternal"
                description="Pilih salah satu untuk melihat program pengabdian yang tersedia."
              />

              <div className="grid gap-4 md:grid-cols-2 md:gap-6">
                {programGroups.map((group, index) => {
                  const GroupIcon = group.icon;
                  const isOpen = openProgram === group.id;

                  return (
                    <Reveal key={group.id} delay={index * 100} className="flex">
                      <button
                        type="button"
                        onClick={() => setOpenProgram(isOpen ? null : group.id)}
                        aria-expanded={isOpen}
                        aria-controls="daftar-program"
                        className={`group flex w-full items-center gap-5 rounded-2xl border bg-white p-6 text-left transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(31,42,26,0.10)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F] md:p-8 ${
                          isOpen
                            ? `${group.tone.border} shadow-[0_14px_32px_rgba(31,42,26,0.10)]`
                            : `border-[#D9E2D3] ${group.tone.hoverBorder}`
                        }`}
                      >
                        <span
                          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${group.tone.soft} ${group.tone.text}`}
                        >
                          <GroupIcon size={28} strokeWidth={1.7} aria-hidden />
                        </span>

                        <span className="block min-w-0 flex-1">
                          <span className="block text-[17px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#1F2A1A] md:text-[18px]">
                            {group.title}
                          </span>

                          <span className="mt-1.5 block text-[13px] leading-[1.6] text-[#5E6B58]">
                            {group.description}
                          </span>

                          <span
                            className={`mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${group.tone.text}`}
                          >
                            <ListChecks size={14} strokeWidth={2.1} aria-hidden />
                            {group.items.length} program
                          </span>
                        </span>

                        <ChevronDown
                          size={20}
                          strokeWidth={2.2}
                          aria-hidden
                          className={`shrink-0 ${group.tone.text} transition-transform duration-300 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </Reveal>
                  );
                })}
              </div>

              {/* DAFTAR PROGRAM (muncul setelah kartu diklik) */}
              {programGroups.map((group) =>
                openProgram === group.id ? (
                  <div
                    key={group.id}
                    id="daftar-program"
                    role="region"
                    aria-label={group.title}
                    className="timbul mt-6 rounded-2xl border border-[#D9E2D3] bg-white p-6 md:p-8"
                  >
                    <h3
                      className={`flex items-center gap-2.5 text-[16px] font-semibold ${group.tone.text}`}
                    >
                      <group.icon size={18} strokeWidth={2} aria-hidden />
                      {group.title}
                    </h3>

                    <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                      {group.items.map((item, itemIndex) => {
                        const ItemIcon = item.icon;
                        const itemTone =
                          tonePalette[itemIndex % tonePalette.length];

                        return (
                          <li
                            key={item.title}
                            className={`flex items-start gap-3.5 rounded-xl border border-[#D9E2D3] bg-white p-4 transition-colors duration-300 ${itemTone.hoverBorder}`}
                          >
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${itemTone.soft} ${itemTone.text}`}
                            >
                              <ItemIcon size={19} strokeWidth={1.8} aria-hidden />
                            </span>

                            <span className="block min-w-0">
                              <span className="block text-[14px] font-semibold leading-[1.45] text-[#1F2A1A]">
                                {item.title}
                              </span>

                              <span className="mt-1 block text-[12.5px] leading-[1.6] text-[#5E6B58]">
                                {item.description}
                              </span>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null
              )}
            </div>
          </section>

          {/* =====================================================
              BIDANG FOKUS RISET (paling bawah)
              Card bidang prioritas riset (sama dengan Penelitian),
              2 kolom, sebaris otomatis sama tinggi. Tiap card maksimal
              2 pengabdian (baris polos tanpa card); kalau lebih,
              tombol "Lihat lebih banyak" membuka halaman daftar lengkap
              bidang itu (dengan cari, filter tahun, dan halaman).
          ===================================================== */}

          <section
            id="daftar-pengabdian"
            className="scroll-mt-20 bg-white py-16 md:py-20"
          >
            <div className="mx-auto max-w-[1120px] px-5 md:px-7">
              <SectionTitle
                icon={Target}
                tone={tones.rose}
                title={`${focusCount} Bidang fokus riset`}
                description={
                  loading
                    ? `Temukan kegiatan pengabdian berdasarkan ${focusCount} bidang prioritas.`
                    : `Temukan ${totalServices} kegiatan pengabdian berdasarkan ${focusCount} bidang prioritas.`
                }
              />

              {/* FILTER */}
              <div className="mb-8 rounded-2xl border border-[#D9E2D3] bg-white p-3 shadow-[0_8px_30px_rgba(31,42,26,0.05)]">
                <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-[1fr_260px_190px_170px]">
                  <div className="relative">
                    <Search
                      size={16}
                      aria-hidden
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5E6B58]"
                    />
                    <input
                      type="text"
                      value={keyword}
                      onChange={(event) => setKeyword(event.target.value)}
                      placeholder="Cari judul, ketua, atau prodi..."
                      aria-label="Cari pengabdian"
                      className="h-11 w-full rounded-xl border border-transparent bg-[#F6F9F3] pl-10 pr-4 text-[13.5px] outline-none focus:border-[#31551F] focus:bg-white"
                    />
                  </div>

                  <SelectField
                    label="Bidang fokus"
                    icon={Target}
                    tone={tones.rose}
                    options={[ALL_FIELDS, ...focusAreas.map((area) => area.title)]}
                    value={fieldFilter}
                    onChange={setFieldFilter}
                  />

                  <SelectField
                    label="Jenis program"
                    icon={Layers}
                    tone={tones.emerald}
                    options={[ALL_GROUPS, "Internal", "Eksternal"]}
                    value={groupFilter}
                    onChange={setGroupFilter}
                  />

                  <SelectField
                    label="Tahun"
                    icon={CalendarDays}
                    tone={tones.emerald}
                    options={yearOptions}
                    value={yearFilter}
                    onChange={setYearFilter}
                  />
                </div>

                {isFiltering && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#8A5A12]"
                  >
                    <RotateCcw size={14} aria-hidden />
                    Reset filter
                  </button>
                )}
              </div>

              {isFiltering && !loading && visibleGroups.length === 0 && (
                <p className="py-10 text-center text-[14px] text-[#5E6B58]">
                  Pengabdian tidak ditemukan. Coba ubah filter.
                </p>
              )}

              <div className="grid gap-6 md:grid-cols-2">
                {visibleGroups.map((group) => {
                  const GroupIcon = group.icon;
                  const total = group.items.length;
                  const visible = group.items.slice(0, FOCUS_PREVIEW);
                  const remaining = total - visible.length;

                  return (
                    <Reveal key={group.slug} className="h-full">
                      <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white p-7 pt-8 transition-shadow duration-300 hover:shadow-[0_14px_32px_rgba(31,42,26,0.08)] md:p-9 md:pt-10">
                        {/* garis warna di atas card */}
                        <span
                          aria-hidden
                          className={`absolute inset-x-0 top-0 h-1.5 ${group.tone.solid}`}
                        />

                        {/* KEPALA CARD */}
                        <header className="flex items-center gap-5">
                          <span
                            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${group.tone.soft} ${group.tone.text}`}
                          >
                            <GroupIcon size={28} strokeWidth={1.7} aria-hidden />
                          </span>

                          <div className="min-w-0 flex-1">
                            <h3 className="text-[17px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#1F2A1A] md:text-[18px]">
                              {group.title}
                            </h3>

                            <p
                              className={`mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${group.tone.text}`}
                            >
                              <BookOpen size={14} strokeWidth={2.1} aria-hidden />
                              {total} pengabdian
                            </p>
                          </div>
                        </header>

                        {/* DAFTAR PENGABDIAN (baris polos, tanpa card) */}
                        <div className="mt-6 border-t border-[#D9E2D3]">
                          {visible.length > 0 ? (
                            <ul className="divide-y divide-[#D9E2D3]">
                              {visible.map((service) => (
                                <li key={service.id}>
                                  <ServiceRow service={service} />
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <EmptyState
                              loading={loading}
                              message={
                                loadError ||
                                "Belum ada pengabdian pada bidang ini."
                              }
                            />
                          )}
                        </div>

                        {/* TOMBOL (hanya kalau pengabdiannya lebih dari 2),
                            selalu menempel di bagian bawah card */}
                        {remaining > 0 && (
                          <div className="mt-auto pt-6">
                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-[#D9E2D3] pt-5">
                              <p className="inline-flex items-center gap-2 text-[12.5px] leading-none text-[#5E6B58]">
                                <ListChecks
                                  size={15}
                                  strokeWidth={2}
                                  aria-hidden
                                  className={group.tone.text}
                                />
                                <span>
                                  Menampilkan{" "}
                                  <span className="font-semibold text-[#2F3B2A]">
                                    {visible.length}
                                  </span>{" "}
                                  dari{" "}
                                  <span className="font-semibold text-[#2F3B2A]">
                                    {total}
                                  </span>{" "}
                                  pengabdian
                                </span>
                              </p>

                              <a
                                href={`${LIST_HASH}bidang-${group.slug}`}
                                className={`group inline-flex items-center gap-2 rounded-lg ${group.tone.solid} py-2.5 pl-4 pr-3.5 text-[13px] font-semibold leading-none text-white shadow-[0_4px_14px_rgba(31,42,26,0.18)] transition-all duration-300 hover:brightness-110 hover:shadow-[0_8px_22px_rgba(31,42,26,0.26)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]`}
                              >
                                Lihat lebih banyak
                                <ArrowRight
                                  size={15}
                                  strokeWidth={2.2}
                                  aria-hidden
                                  className="transition-transform duration-300 group-hover:translate-x-1"
                                />
                                <span className="sr-only"> {group.title}</span>
                              </a>
                            </div>
                          </div>
                        )}
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}

      {/* =====================================================
          ANIMASI (sama dengan Beranda)
      ===================================================== */}

      <style>{`
        html {
          scroll-behavior: smooth;
        }

        /* isi hero muncul dari bawah saat halaman dibuka */
        .timbul {
          animation: timbul 650ms cubic-bezier(.22,1,.36,1) both;
          animation-delay: var(--d, 0ms);
        }

        @keyframes timbul {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* judul hero: tiap kata naik sambil menajam */
        .kata {
          display: inline-block;
          animation: kata 750ms cubic-bezier(.22,1,.36,1) both;
          animation-delay: var(--d, 0ms);
        }

        @keyframes kata {
          from {
            opacity: 0;
            transform: translateY(0.45em);
            filter: blur(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }

        /* ANIMASI HERO SAAT SCROLL
           --p = 0 (awal) sampai 1 (hero terscroll habis), diisi oleh
           useHeroScroll. Tanpa animasi berulang: kalau scroll berhenti,
           semuanya diam. */
        .hero-content {
          transform: translate3d(0, calc(var(--p, 0) * 70px), 0);
          opacity: max(0, calc(1 - var(--p, 0) * 1.25));
          will-change: transform, opacity;
        }

        @media (prefers-reduced-motion: reduce) {
          html {
            scroll-behavior: auto;
          }

          .timbul,
          .kata {
            animation: none;
          }

          .hero-content {
            transform: none;
            opacity: 1;
          }
        }
      `}</style>
    </main>
  );
}

/* =========================================================
   BARIS PENGABDIAN (dipakai di card bidang dan halaman daftar lengkap)
   Baris polos tanpa card. Thumbnail hanya tampil kalau ada gambar dan
   mengikuti bentuk asli gambar (portrait / landscape), tidak dipotong.
   Lebar tempatnya tetap supaya teks antar baris tetap sejajar.
========================================================= */

function ServiceRow({
  service,
  large = false,
}: {
  service: CommunityService;
  large?: boolean;
}) {
  const tone = toneOfField(service.field);
  const gTone = groupTone(service.group);
  const GroupIcon = groupIcon(service.group);

  return (
    <a
      href={`${DETAIL_HASH}${encodeURIComponent(service.id)}`}
      aria-label={`Lihat detail: ${service.title}`}
      className="group -mx-3 block rounded-xl px-3 py-5 transition-colors duration-300 hover:bg-[#F8FAF6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
    >
      <span className="flex items-center gap-4 md:gap-5">
        {/* THUMBNAIL (hanya tampil kalau ada gambar) */}
        {service.image && (
          <span
            className={`flex shrink-0 justify-center ${
              large ? "w-[104px] sm:w-[160px]" : "w-[80px] sm:w-[104px]"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={service.image}
              alt=""
              loading="lazy"
              className={`block h-auto w-auto max-w-full rounded-lg border border-[#D9E2D3] transition-transform duration-500 group-hover:scale-105 ${tone.soft} ${
                large
                  ? "max-h-[128px] sm:max-h-[150px]"
                  : "max-h-[100px] sm:max-h-[112px]"
              }`}
            />
          </span>
        )}

        <span className="block min-w-0 flex-1">
          <span className="mb-2 flex flex-wrap items-center gap-1.5">
            {service.group && (
              <span
                className={`inline-flex items-center gap-1 rounded-md ${gTone.solid} px-2 py-0.5 text-[10.5px] font-semibold text-white`}
              >
                <GroupIcon size={11} strokeWidth={2.2} aria-hidden />
                {service.group}
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1 rounded-md ${tone.soft} px-2 py-0.5 text-[10.5px] font-semibold ${tone.text}`}
            >
              <Layers size={11} strokeWidth={2.2} aria-hidden />
              {service.program}
            </span>

            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5E6B58]">
              <CalendarDays size={12} strokeWidth={2} aria-hidden />
              {service.year}
            </span>
          </span>

          <span className="line-clamp-2 block text-[14.5px] font-semibold leading-[1.5] text-[#1F2A1A] transition-colors duration-300 group-hover:text-[#31551F] md:text-[15px]">
            {service.title}
          </span>

          <span className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-[#5E6B58]">
            <User
              size={13}
              strokeWidth={2}
              aria-hidden
              className={`shrink-0 ${tone.text}`}
            />
            <span className="truncate">
              <span className="font-medium text-[#2F3B2A]">Ketua Pengusul:</span>{" "}
              {service.leader}
            </span>
          </span>

          {large && service.partner && (
            <span className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-[#5E6B58]">
              <Handshake
                size={13}
                strokeWidth={2}
                aria-hidden
                className={`shrink-0 ${tone.text}`}
              />
              <span className="truncate">
                <span className="font-medium text-[#2F3B2A]">Mitra:</span>{" "}
                {service.partner}
              </span>
            </span>
          )}
        </span>

        <ChevronRight
          size={18}
          strokeWidth={2.2}
          aria-hidden
          className={`shrink-0 ${tone.text} transition-transform duration-300 group-hover:translate-x-1`}
        />
      </span>
    </a>
  );
}

/* =========================================================
   HALAMAN DAFTAR LENGKAP (satu bidang)
   Punya cari, filter tahun, dan halaman 1-2-3.
========================================================= */

function ServiceListing({
  info,
  loading,
  loadError,
  onBack,
}: {
  info: ListingInfo;
  loading: boolean;
  loadError: string;
  onBack: () => void;
}) {
  const [search, setSearch] = useState("");
  const [year, setYear] = useState(ALL_YEARS);
  const [page, setPage] = useState(1);
  const InfoIcon = info.icon;

  /* kembali ke halaman 1 saat filter berubah */
  useEffect(() => {
    setPage(1);
  }, [search, year]);

  /* pilihan tahun diambil dari data yang ada */
  const yearOptions = useMemo(
    () => [
      ALL_YEARS,
      ...Array.from(new Set(info.items.map((service) => service.year))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    ],
    [info.items]
  );

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return info.items.filter((service) => {
      const matchSearch =
        service.title.toLowerCase().includes(keyword) ||
        service.leader.toLowerCase().includes(keyword) ||
        service.program.toLowerCase().includes(keyword) ||
        service.partner.toLowerCase().includes(keyword);

      return matchSearch && (year === ALL_YEARS || service.year === year);
    });
  }, [info.items, search, year]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const goToPage = (next: number) => {
    setPage(next);
    document
      .getElementById("daftar-lengkap")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="bg-white pb-16 pt-8 md:pb-24 md:pt-10">
      <div className="mx-auto max-w-[1120px] px-5 md:px-7">
        <BackButton onClick={onBack}>{info.backLabel}</BackButton>

        <Reveal className="mt-6">
          <div className="flex items-center gap-4 md:gap-5">
            <span
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${info.tone.soft} ${info.tone.text}`}
            >
              <InfoIcon size={32} strokeWidth={1.6} aria-hidden />
            </span>

            <div className="min-w-0">
              <h1 className="text-[22px] font-bold leading-[1.25] tracking-[-0.02em] text-[#1F2A1A] sm:text-[26px] md:text-[30px]">
                {info.title}
              </h1>

              <p
                className={`mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold ${info.tone.text}`}
              >
                <BookOpen size={14} strokeWidth={2.1} aria-hidden />
                {info.items.length} pengabdian
              </p>
            </div>
          </div>
        </Reveal>

        <div id="daftar-lengkap" className="scroll-mt-20">
          {/* FILTER */}
          <Reveal delay={100} className="mt-8 md:mt-10">
            <div className="rounded-2xl border border-[#D9E2D3] bg-white p-3 shadow-[0_8px_30px_rgba(31,42,26,0.05)]">
              <div className="grid gap-2 md:grid-cols-[1fr_200px]">
                <div className="relative">
                  <Search
                    size={16}
                    aria-hidden
                    className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${info.tone.text}`}
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari judul, ketua, program, atau mitra..."
                    aria-label="Cari pengabdian"
                    className="h-11 w-full rounded-xl border border-transparent bg-[#F6F9F3] pl-10 pr-3 text-[13.5px] text-[#1F2A1A] outline-none transition-all placeholder:text-[#8A9684] focus:border-[#31551F] focus:bg-white"
                  />
                </div>

                <SelectField
                  label="Tahun"
                  icon={CalendarDays}
                  tone={info.tone}
                  value={year}
                  onChange={setYear}
                  options={yearOptions}
                />
              </div>
            </div>
          </Reveal>

          {/* HASIL. threshold={0}: daftar bisa sangat tinggi, jadi cukup
              tersentuh sedikit saja di layar supaya langsung muncul. */}
          <Reveal delay={150} threshold={0} className="mt-6">
            <div className="relative overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white px-6 py-2 pt-3 md:px-10">
              <span
                aria-hidden
                className={`absolute inset-x-0 top-0 h-1.5 ${info.tone.solid}`}
              />

              {visible.length > 0 ? (
                <ul className="divide-y divide-[#D9E2D3]">
                  {visible.map((service) => (
                    <li key={service.id}>
                      <ServiceRow service={service} large />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  loading={loading}
                  className="justify-center py-10 text-[13.5px]"
                  message={
                    loadError ||
                    (info.items.length === 0
                      ? "Belum ada pengabdian pada bidang ini."
                      : "Pengabdian tidak ditemukan. Coba gunakan kata kunci atau filter yang berbeda.")
                  }
                />
              )}
            </div>
          </Reveal>
        </div>

        {/* PAGINATION (tampil kalau lebih dari satu halaman) */}
        {totalPages > 1 && (
          <nav
            aria-label="Halaman daftar pengabdian"
            className="mt-8 flex items-center justify-center gap-1.5"
          >
            <button
              type="button"
              aria-label="Halaman sebelumnya"
              disabled={currentPage === 1}
              onClick={() => goToPage(currentPage - 1)}
              className={`flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9E2D3] bg-white ${info.tone.text} transition-all duration-300 hover:bg-[#F3F6F0] disabled:pointer-events-none disabled:opacity-40`}
            >
              <ChevronLeft size={16} aria-hidden />
            </button>

            {getPageItems(totalPages, currentPage).map((item, index) =>
              item === "gap" ? (
                <span
                  key={`gap-${index}`}
                  className="px-1 text-[13px] text-[#A3AE9E]"
                >
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  aria-label={`Halaman ${item}`}
                  aria-current={item === currentPage ? "page" : undefined}
                  onClick={() => goToPage(item)}
                  className={`h-9 w-9 rounded-lg text-[12.5px] font-semibold transition-all duration-300 ${
                    item === currentPage
                      ? `${info.tone.solid} text-white`
                      : "border border-[#D9E2D3] bg-white text-[#4A5646] hover:bg-[#F3F6F0]"
                  }`}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              aria-label="Halaman berikutnya"
              disabled={currentPage === totalPages}
              onClick={() => goToPage(currentPage + 1)}
              className={`flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9E2D3] bg-white ${info.tone.text} transition-all duration-300 hover:bg-[#F3F6F0] disabled:pointer-events-none disabled:opacity-40`}
            >
              <ChevronRight size={16} aria-hidden />
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}

/* Tombol kembali (dipakai di halaman daftar lengkap dan detail) */
function BackButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center gap-2 rounded-lg text-[13px] font-semibold text-[#31551F] transition-colors duration-300 hover:text-[#3F6B28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#31551F]"
    >
      <ArrowLeft
        size={15}
        strokeWidth={2}
        aria-hidden
        className="transition-transform duration-300 group-hover:-translate-x-1"
      />
      {children}
    </button>
  );
}

/* =========================================================
   POSTER (halaman detail)
   PosterLightbox: tampilan penuh, gambar selalu pas dengan ukuran layar.
   Escape menutup, panah kiri/kanan berpindah.
   PosterPanel: pratinjau poster sesuai bentuk aslinya + tombol
   "Lihat poster penuh".
========================================================= */

function PosterLightbox({
  posters,
  index,
  title,
  onChange,
  onClose,
}: {
  posters: Poster[];
  index: number;
  title: string;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const count = posters.length;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") onChange((index + 1) % count);
      else if (event.key === "ArrowLeft") onChange((index - 1 + count) % count);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [index, count, onChange, onClose]);

  /* createPortal: lightbox ditempel langsung ke <body>. Kalau tetap di dalam <Reveal>
     (yang memakai translate), posisi "fixed" mengikuti kartu detail, bukan layar,
     sehingga poster terlihat kebesaran / terpotong. */
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Poster ${index + 1} dari ${count}`}
      className={`${poppins.className} fixed inset-0 z-[100] flex flex-col bg-[#0F1A0C]/90 p-4 backdrop-blur-sm sm:p-6`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* BARIS ATAS: nomor poster dan tombol tutup */}
      <div className="flex shrink-0 items-center justify-between gap-3">
        <span className="rounded-full bg-white/15 px-3 py-1 text-[12px] font-medium text-white">
          {index + 1} / {count}
        </span>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
        >
          <X size={20} strokeWidth={2} aria-hidden />
        </button>
      </div>

      {/* AREA GAMBAR: mengisi sisa tinggi layar */}
      <div
        className="relative mx-auto mt-3 min-h-0 w-full max-w-[1100px] flex-1"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={posters[index].url}
          alt={`Poster ${index + 1}: ${title}`}
          className="absolute inset-0 m-auto h-auto max-h-full w-auto max-w-full rounded-lg object-contain shadow-2xl"
        />

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => onChange((index - 1 + count) % count)}
              aria-label="Poster sebelumnya"
              className="absolute left-0 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
            >
              <ChevronLeft size={22} strokeWidth={2} aria-hidden />
            </button>

            <button
              type="button"
              onClick={() => onChange((index + 1) % count)}
              aria-label="Poster berikutnya"
              className="absolute right-0 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
            >
              <ChevronRight size={22} strokeWidth={2} aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

function PosterPanel({
  posters,
  title,
  tone,
}: {
  posters: Poster[];
  title: string;
  tone: Tone;
}) {
  const [active, setActive] = useState<number | null>(null);
  const count = posters.length;

  /* belum ada poster: kotak placeholder */
  if (count === 0) {
    return (
      <div
        className={`flex aspect-[3/4] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#D9E2D3] px-4 text-center ${tone.soft}`}
      >
        <Images
          size={26}
          strokeWidth={1.6}
          aria-hidden
          className={tone.text}
        />
        <p className="mt-3 text-[13px] font-semibold text-[#1F2A1A]">
          Poster Pengabdian
        </p>
        <p className="mt-1 text-[11.5px] text-[#5E6B58]">Belum tersedia</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col items-center">
        {/* ukuran kotak mengikuti gambar: portrait tetap portrait, landscape tetap landscape */}
        <button
          type="button"
          onClick={() => setActive(0)}
          aria-label="Perbesar poster pengabdian"
          className="group block max-w-full overflow-hidden rounded-xl border border-[#D9E2D3] bg-[#F3F6F0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posters[0].url}
            alt={`Poster: ${title}`}
            className="block h-auto max-h-[min(440px,60vh)] w-auto max-w-full transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => setActive(0)}
          className={`mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${tone.text} transition hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#31551F]`}
        >
          <Maximize2 size={13} strokeWidth={2.1} aria-hidden />
          {count > 1 ? `Lihat semua poster (${count})` : "Lihat poster penuh"}
        </button>

        {/* thumbnail poster lainnya (utuh, tidak dipotong) */}
        {count > 1 && (
          <ul className="mt-3 flex w-full flex-wrap justify-center gap-2">
            {posters.slice(1).map((poster, offset) => (
              <li key={poster.path}>
                <button
                  type="button"
                  onClick={() => setActive(offset + 1)}
                  aria-label={`Perbesar poster ${offset + 2} dari ${count}`}
                  className="group flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-lg border border-[#D9E2D3] bg-[#F3F6F0] p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={poster.url}
                    alt={`Poster ${offset + 2}: ${title}`}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {active !== null && (
        <PosterLightbox
          posters={posters}
          index={active}
          title={title}
          onChange={setActive}
          onClose={() => setActive(null)}
        />
      )}
    </>
  );
}

/* =========================================================
   TAMPILAN DETAIL PENGABDIAN (sama dengan detail penelitian)
========================================================= */

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="py-3.5 first:pt-0">
      <dt className="text-[11.5px] font-medium text-[#5E6B58]">{label}</dt>
      <dd className="mt-1 break-words text-[14px] font-semibold leading-[1.6] text-[#1F2A1A]">
        {value}
      </dd>
    </div>
  );
}

function ServiceDetail({
  service,
  communityServices,
  onBack,
}: {
  service: CommunityService;
  communityServices: CommunityService[];
  onBack: () => void;
}) {
  const tone = toneOfField(service.field);
  const gTone = groupTone(service.group);
  const GroupIcon = groupIcon(service.group);

  /* poster: dari admin, atau gambar lama kalau belum ada poster */
  const posters: Poster[] =
    service.posters.length > 0
      ? service.posters
      : service.image
        ? [{ path: "legacy", url: service.image }]
        : [];

  /* tata letak mengikuti bentuk poster pertama */
  const isLandscape = useIsLandscape(posters[0]?.url ?? "");

  const embed = service.videoUrl ? toEmbedUrl(service.videoUrl) : null;

  /* pengabdian lain: satu program dulu, lalu kelompok yang sama */
  const others = communityServices
    .filter((item) => item.id !== service.id)
    .sort(
      (a, b) =>
        Number(b.program === service.program) -
          Number(a.program === service.program) ||
        Number(b.group === service.group) - Number(a.group === service.group)
    )
    .slice(0, 3);

  return (
    <section className="bg-white pb-14 pt-8 md:pb-20 md:pt-10">
      <div className="mx-auto max-w-[1120px] px-5 md:px-7">
        {/* TOMBOL KEMBALI */}
        <BackButton onClick={onBack}>Kembali ke Daftar Pengabdian</BackButton>

        <Reveal className="mt-5" threshold={0}>
          <article className="relative overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white shadow-[0_8px_30px_rgba(31,42,26,0.05)]">
            <span
              aria-hidden
              className={`absolute inset-x-0 top-0 z-10 h-1.5 ${tone.solid}`}
            />

            <div className="p-6 pt-8 md:p-8 md:pt-10">
              {/* JUDUL + LABEL */}
              <h1 className="max-w-[900px] text-[19px] font-semibold leading-[1.4] tracking-[-0.015em] text-[#1F2A1A] sm:text-[21px] md:text-[24px]">
                {service.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {service.group && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md ${gTone.solid} px-2.5 py-1 text-[11px] font-semibold text-white`}
                  >
                    <GroupIcon size={12} strokeWidth={2.2} aria-hidden />
                    {service.group}
                  </span>
                )}

                <span
                  className={`inline-flex items-center gap-1.5 rounded-md ${tone.soft} px-2.5 py-1 text-[11px] font-semibold ${tone.text}`}
                >
                  <Layers size={12} strokeWidth={2.2} aria-hidden />
                  {service.program}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F3F6F0] px-2.5 py-1 text-[11px] font-semibold text-[#1F2A1A]">
                  <CalendarDays size={12} strokeWidth={2.2} aria-hidden />
                  {service.year}
                </span>
              </div>

              {/* POSTER + INFORMASI PENGABDIAN
                  portrait  : poster di kiri, informasi di kanan
                  landscape : poster di atas, informasi di bawah */}
              <div
                className={`mt-6 grid gap-8 border-t border-[#E7EDE3] pt-6 ${
                  isLandscape
                    ? "grid-cols-1"
                    : "md:grid-cols-[300px_1fr] md:gap-10"
                }`}
              >
                <div
                  className={`mx-auto w-full ${
                    isLandscape ? "max-w-[720px]" : "max-w-[300px] md:mx-0"
                  }`}
                >
                  <PosterPanel
                    posters={posters}
                    title={service.title}
                    tone={tone}
                  />
                </div>

                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-[#1F2A1A]">
                    Informasi Pengabdian
                  </h2>

                  <dl className="mt-4 divide-y divide-[#E7EDE3]">
                    <InfoRow label="Ketua Pengusul" value={service.leader} />

                    {service.members.length > 0 && (
                      <InfoRow
                        label="Anggota"
                        value={service.members.join(", ")}
                      />
                    )}

                    {service.field && (
                      <InfoRow label="Bidang Fokus" value={service.field} />
                    )}

                    <InfoRow label="Tahun" value={service.year} />

                    <InfoRow label="Skema" value={service.program} />

                    {service.judulPbl && (
                      <InfoRow label="Judul PBL" value={service.judulPbl} />
                    )}

                    {service.prodi && (
                      <InfoRow label="Program Studi" value={service.prodi} />
                    )}

                    {service.partner && (
                      <InfoRow label="Mitra" value={service.partner} />
                    )}

                    {service.dana != null && (
                      <InfoRow
                        label="Jumlah Dana"
                        value={formatRupiah(service.dana)}
                      />
                    )}

                    {service.jumlahDosen != null && (
                      <InfoRow
                        label="Dosen Terlibat"
                        value={`${service.jumlahDosen} orang`}
                      />
                    )}

                    {service.jumlahMahasiswa != null && (
                      <InfoRow
                        label="Mahasiswa Terlibat"
                        value={`${service.jumlahMahasiswa} orang`}
                      />
                    )}

                    {service.cox && (
                      <InfoRow label="CoX yang Terlibat" value={service.cox} />
                    )}

                    {service.kkt && <InfoRow label="KKT" value={service.kkt} />}

                    {service.sdgs && (
                      <InfoRow label="SDGs" value={service.sdgs} />
                    )}

                    {service.lokasi && (
                      <InfoRow label="Lokasi Kegiatan" value={service.lokasi} />
                    )}

                    {(service.jenisKi || service.jumlahKi != null) && (
                      <InfoRow
                        label="Kekayaan Intelektual"
                        value={
                          service.jenisKi
                            ? `${service.jenisKi}${service.jumlahKi ? ` (${service.jumlahKi})` : ""}`
                            : `${service.jumlahKi} KI`
                        }
                      />
                    )}

                    {service.keywords.length > 0 && (
                      <InfoRow
                        label="Kata Kunci"
                        value={
                          <span className="flex flex-wrap gap-2">
                            {service.keywords.map((keyword, index) => {
                              const chipTone =
                                tonePalette[index % tonePalette.length];

                              return (
                                <span
                                  key={`${keyword}-${index}`}
                                  className={`rounded-full ${chipTone.soft} px-3 py-0.5 text-[12px] font-semibold leading-[1.7] ${chipTone.text}`}
                                >
                                  {keyword}
                                </span>
                              );
                            })}
                          </span>
                        }
                      />
                    )}
                  </dl>
                </div>
              </div>

              {/* DESKRIPSI PENGABDIAN (ringkasan tidak ada di Excel, jadi hanya tampil kalau datanya ada) */}
              {service.abstract && (
                <div className="mt-8 border-t border-[#E7EDE3] pt-6">
                  <h2 className="text-[15px] font-semibold text-[#1F2A1A]">
                    Deskripsi Pengabdian
                  </h2>

                  <p className="mt-3 whitespace-pre-line text-[14px] leading-[1.8] text-[#5E6B58]">
                    {service.abstract}
                  </p>
                </div>
              )}

              {/* VIDEO KEGIATAN (hanya tampil kalau admin sudah mengisi link) */}
              {service.videoUrl && (
                <div className="mt-8 border-t border-[#E7EDE3] pt-6">
                  <h2 className="text-[15px] font-semibold text-[#1F2A1A]">
                    Video Kegiatan
                  </h2>

                  <div className="mt-4">
                    {embed ? (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#D9E2D3] bg-[#1F2A1A]">
                        <iframe
                          src={embed}
                          title={`Video: ${service.title}`}
                          loading="lazy"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                          className="absolute inset-0 h-full w-full"
                        />
                      </div>
                    ) : (
                      <a
                        href={service.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-2 rounded-lg ${tone.solid} px-4 py-2.5 text-[13px] font-semibold text-white transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]`}
                      >
                        <ExternalLink size={15} strokeWidth={2.1} aria-hidden />
                        Buka video
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </article>
        </Reveal>

        {/* PENGABDIAN LAINNYA */}
        {others.length > 0 && (
          <div className="mt-14 border-t border-[#D9E2D3] pt-10 md:mt-16 md:pt-12">
            <Reveal>
              <h2 className="flex items-center gap-3 text-[21px] font-bold leading-[1.3] tracking-[-0.02em] text-[#1F2A1A] sm:text-[24px]">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones.amber.soft} ${tones.amber.text}`}
                >
                  <Sparkles size={20} strokeWidth={1.9} aria-hidden />
                </span>
                <span>
                  Pengabdian <span className="text-[#8A5A12]">Lainnya</span>
                </span>
              </h2>
            </Reveal>

            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {others.map((item, index) => {
                const itemTone = toneOfField(item.field);

                return (
                  <li key={item.id}>
                    <Reveal delay={index * 90} className="h-full">
                      <a
                        href={`${DETAIL_HASH}${encodeURIComponent(item.id)}`}
                        className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white p-5 pt-6 transition-all duration-300 hover:-translate-y-0.5 ${itemTone.hoverBorder} hover:shadow-[0_14px_32px_rgba(31,42,26,0.10)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]`}
                      >
                        <span
                          aria-hidden
                          className={`absolute inset-x-0 top-0 h-1 ${itemTone.solid}`}
                        />

                        <span className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md ${itemTone.soft} px-2 py-0.5 text-[11px] font-semibold ${itemTone.text}`}
                          >
                            <Layers size={11} strokeWidth={2.2} aria-hidden />
                            {item.program}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#5E6B58]">
                            <CalendarDays size={12} strokeWidth={2} aria-hidden />
                            {item.year}
                          </span>
                        </span>

                        <span className="mt-3 line-clamp-3 block text-[14px] font-semibold leading-[1.55] text-[#1F2A1A] transition-colors duration-300 group-hover:text-[#31551F]">
                          {item.title}
                        </span>

                        <span className="mt-auto flex items-center justify-between gap-3 pt-4">
                          <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-[#5E6B58]">
                            <User
                              size={13}
                              strokeWidth={2}
                              aria-hidden
                              className={`shrink-0 ${itemTone.text}`}
                            />
                            <span className="truncate">{item.leader}</span>
                          </span>
                          <ChevronRight
                            size={16}
                            strokeWidth={2.2}
                            aria-hidden
                            className={`shrink-0 ${itemTone.text} transition-transform duration-300 group-hover:translate-x-1`}
                          />
                        </span>
                      </a>
                    </Reveal>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   KARTU DOKUMEN (tautan ke dokumen, dibuka di tab baru)
========================================================= */

function DocumentCard({
  title,
  subtitle,
  href,
  primary = false,
  tone = tones.emerald,
}: {
  title: string;
  subtitle: string;
  href: string;
  primary?: boolean;
  tone?: Tone;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group relative flex h-full w-full items-center gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-all duration-500 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F] ${
        primary
          ? "border-[#31551F] bg-[#31551F] hover:bg-[#3F6B28] hover:shadow-[0_20px_44px_rgba(49,85,31,0.28)]"
          : `border-[#D9E2D3] bg-white ${tone.hoverBorder} hover:shadow-[0_20px_44px_rgba(31,42,26,0.14)]`
      }`}
    >
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-500 group-hover:scale-105 ${
          primary
            ? "border border-white/25 bg-white/10 text-[#CFE8BF]"
            : `${tone.soft} ${tone.text}`
        }`}
      >
        <FileText size={22} strokeWidth={1.6} aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span
          className={`block text-[14.5px] font-semibold ${
            primary ? "text-white" : "text-[#1F2A1A]"
          }`}
        >
          {title}
        </span>

        <span
          className={`mt-0.5 block text-[12.5px] ${
            primary ? "text-white/75" : "text-[#5E6B58]"
          }`}
        >
          {subtitle}
        </span>
      </span>

      <ArrowRight
        size={17}
        strokeWidth={2}
        aria-hidden
        className={`shrink-0 transition-transform duration-300 group-hover:translate-x-1 ${
          primary ? "text-white/80" : tone.text
        }`}
      />
    </a>
  );
}

/* =========================================================
   SELECT FIELD (dengan ikon di depan)
========================================================= */

function SelectField({
  label,
  icon: Icon,
  tone,
  options,
  value,
  onChange,
}: {
  label: string;
  icon: LucideIcon;
  tone: Tone;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <Icon
        size={16}
        aria-hidden
        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${tone.text}`}
      />

      <select
        value={value}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full appearance-none rounded-xl border border-transparent bg-[#F6F9F3] pl-10 pr-9 text-[13.5px] text-[#1F2A1A] outline-none transition-all focus:border-[#31551F] focus:bg-white"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      <ChevronDown
        size={15}
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#5E6B58]"
      />
    </div>
  );
}