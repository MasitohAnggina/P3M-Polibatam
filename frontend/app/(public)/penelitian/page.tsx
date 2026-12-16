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
  Handshake,
  HeartPulse,
  Images,
  Inbox,
  Layers,
  ListChecks,
  Loader2,
  Maximize2,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  Users,
  WalletCards,
  Wheat,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

/* FONT */

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const HERO_GRADIENT = [
  "linear-gradient(180deg, rgba(10,28,5,0.35) 0%, rgba(10,28,5,0) 45%)",
  "linear-gradient(135deg,#1B4010 0%,#2F5F1F 38%,#4C8E32 72%,#78B35A 100%)",
].join(", ");

const delayStyle = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/* WARNA
   Hijau tetap jadi warna utama (#31551F). Tiap bidang fokus, program, dan label punya warna aksen sendiri
   supaya halaman tidak monoton. Semua class ditulis lengkap (tidak disambung) agar terbaca oleh Tailwind.
   Teks #1F2A1A | muted #5E6B58 | garis #D9E2D3.
   Poster (banyak gambar) dan link video diisi admin lewat tombol Media, bukan dari Excel.
   Tanpa poster dan video, bagian media tidak tampil. */

type Tone = {
  soft: string; // latar lembut (kotak ikon, badge)
  text: string; // teks / ikon berwarna
  solid: string; // warna pekat (garis atas, tombol, badge solid)
  border: string; // garis tepi berwarna (kartu aktif)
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

/* urutan warna untuk daftar yang tidak punya warna tetap (mis. program) */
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

/* DATA */

const RENSTRA_URL =
  "http://p2m.polibatam.ac.id/wp-content/uploads/2021/08/Renstra-Penelitian-2021-2025.pdf";

const PANDUAN_URL =
  "https://polbat-my.sharepoint.com/:b:/g/personal/p3m_polibatam_ac_id/IQAI9PcvgLjgQriZuVKH8eW8AX72_cv1jt0xpUUQW5m2tKc?e=pSyo2v";

/* jumlah penelitian maksimal yang tampil di tiap box bidang fokus. */
const FOCUS_PREVIEW = 2;

/* jumlah penelitian per halaman pada daftar lengkap satu bidang fokus (pagination). */
const FOCUS_PAGE_SIZE = 8;

/* BIDANG FOKUS RISET: `title` harus sama persis dengan kolom `bidang` pada data;
   `slug` untuk alamat /penelitian#daftar-<slug>. Jumlah bidang yang tampil di judul
   ("8 Prioritas Riset", dst.) dihitung otomatis dari panjang daftar ini.
   Data masuk HANYA lewat impor Excel di halaman admin (kolom Bidang Fokus dicocokkan
   otomatis ke salah satu dari 8 bidang ini). Daftar ini harus sama dengan
   BIDANG di PenelitianController.php dan FOCUS_AREAS di halaman admin. */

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

const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

/* warna sebuah penelitian mengikuti bidang fokusnya */
function toneOfField(field: string): Tone {
  return (
    focusAreas.find((area) => normalize(area.title) === normalize(field))
      ?.tone ?? tones.emerald
  );
}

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

/* Program penelitian: Internal dan Eksternal. Judul anak harus sama persis dengan field `program`.
   Daftar ini mengikuti nama skema baku hasil impor Excel di backend
   (SKEMA_POLA dan SKEMA_INTERNAL di PenelitianExcelImporter.php) dan
   PROGRAM_GROUPS di halaman admin, jadi kategori Internal/Eksternal di sini
   selalu sama dengan kolom `kelompok` pada data.
   Sumber: Buku Panduan 2026 (bagian 6.3), pengumuman pendanaan TA 2026 di web P2M
   (BIMA, HILIRISET, LPDP), dan arsip Publikasi di p2m.polibatam.ac.id. */
const programGroups: ProgramGroup[] = [
  {
    id: "Internal",
    title: "Program Internal",
    description:
      "Kompetisi Penelitian Internal Politeknik Negeri Batam. Proposal diajukan lewat SIMP3M.",
    icon: Building2,
    tone: tones.emerald,
    items: [
      {
        title: "Penelitian Terapan",
        description: "Penelitian terapan dengan pendanaan internal Politeknik Negeri Batam.",
        icon: ClipboardList,
      },
      {
        title: "Penelitian Kerjasama",
        description: "Penelitian yang dikerjakan bersama mitra industri atau lembaga lain.",
        icon: Handshake,
      },
      {
        title: "Penelitian Penunjukan Langsung/Penugasan",
        description: "Penelitian yang ditunjuk atau ditugaskan langsung oleh institusi.",
        icon: FileText,
      },
      {
        title: "Penelitian Penugasan Polibatam",
        description: "Hibah penelitian penugasan Politeknik Negeri Batam.",
        icon: FileText,
      },
      {
        title: "Penelitian PBL",
        description:
          "Penelitian melalui kegiatan Project, Product, atau Problem Based Learning.",
        icon: Layers,
      },
      {
        title: "Penelitian Dosen Muda",
        description: "Skema lama untuk dosen muda (arsip 2014–2020).",
        icon: Users,
      },
      {
        title: "Penelitian Dosen Madya",
        description: "Skema lama untuk dosen madya (arsip 2014–2020).",
        icon: Users,
      },
    ],
  },
  {
    id: "Eksternal",
    title: "Program Eksternal",
    description:
      "Hibah dari kementerian, lembaga, pemerintah daerah, dan mitra.",
    icon: Globe,
    tone: tones.sky,
    items: [
      {
        title: "Penelitian Dasar Unggulan Perguruan Tinggi",
        description: "Hibah Kemendikbud lewat Simlitabmas (arsip 2022).",
        icon: ClipboardList,
      },
      {
        title: "Penelitian Produk Vokasi Unggulan Perguruan Tinggi",
        description: "Hibah Kemendikbud lewat Simlitabmas untuk produk vokasi (arsip 2022).",
        icon: Factory,
      },
      {
        title: "Penelitian Dosen Pemula",
        description: "Hibah Kemendikbud lewat Simlitabmas untuk dosen pemula (arsip 2022).",
        icon: Users,
      },
      {
        title: "Penelitian Terapan Jalur Hilirisasi",
        description: "Hibah Kemendikbud lewat BIMA, jalur hilirisasi.",
        icon: Factory,
      },
      {
        title: "Penelitian BIMA",
        description: "Hibah nasional Kemdiktisaintek lewat aplikasi BIMA.",
        icon: ClipboardList,
      },
      {
        title: "Penelitian HILIRISET",
        description: "Program Hilirisasi Riset Prioritas (HILIRISET), skema Dorongan Teknologi.",
        icon: Factory,
      },
      {
        title: "Hilirisasi Riset Strategis LPDP",
        description: "Hilirisasi riset strategis LPDP: Ajakan Industri dan SINERGI (inovasi sosial).",
        icon: WalletCards,
      },
      {
        title: "Penelitian BRIN",
        description: "Program riset dan inovasi BRIN.",
        icon: Layers,
      },
      {
        title: "Penelitian KONEKSI",
        description: "Program hibah Kemdiktisaintek-KONEKSI.",
        icon: Handshake,
      },
      {
        title: "Penelitian BPDPKS",
        description: "Hibah riset sawit dari BPDPKS.",
        icon: WalletCards,
      },
      {
        title: "Penelitian Bestari-Saintek",
        description: "Program hibah Bestari-Saintek (SEMESTA).",
        icon: Users,
      },
      {
        title: "Penelitian Pemerintah Daerah",
        description: "Program hibah dari pemerintah daerah.",
        icon: Building2,
      },
      {
        title: "Penelitian CSR",
        description: "Penelitian CSR bersama mitra.",
        icon: Handshake,
      },
      {
        title: "Penelitian Hibah Lainnya",
        description: "Hibah dari sumber lain yang sah.",
        icon: Globe,
      },
    ],
  },
];

/* Data penelitian diambil dari API Laravel (diisi lewat impor Excel di halaman admin). */
type Poster = { path: string; url: string };

type Research = {
  id: string;
  title: string;
  leader: string;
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
  jumlahDosen: number | null;
  jumlahMahasiswa: number | null;
  cox: string;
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
  program: string;
  tahun: string | number;
  abstrak: string | null;
  anggota: string[] | null;
  kata_kunci: string[] | null;
  gambar: string | null;
  poster: Poster[] | null;
  video_url: string | null;
  jumlah_dosen: number | null;
  jumlah_mahasiswa: number | null;
  cox: string | null;
  dana: number | null;
  prodi: string | null;
  mitra: string | null;
  kkt: string | null;
  sdgs: string | null;
  lokasi: string | null;
  jumlah_ki: number | null;
  jenis_ki: string | null;
};

/* Atur NEXT_PUBLIC_API_URL di .env.local, contoh: NEXT_PUBLIC_API_URL=http://localhost:8000/api */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const BASE_URL = API_URL.replace(/\/api\/?$/, "");

/* Jaga-jaga kalau API mengirim path relatif, bukan URL lengkap. */
function imageUrl(path: string | null): string {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${BASE_URL}/storage/${path.replace(/^\/?(storage\/)?/, "")}`;
}

function groupOfProgram(program: string): Research["group"] {
  return (
    programGroups.find((group) =>
      group.items.some((item) => item.title === program)
    )?.id ?? ""
  );
}

function fromApi(item: ApiResearch): Research {
  const posters = item.poster ?? [];
  const group =
    item.kelompok === "Internal" || item.kelompok === "Eksternal"
      ? item.kelompok
      : groupOfProgram(item.program);

  return {
    id: String(item.id),
    title: item.judul,
    leader: item.ketua,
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
    jumlahDosen: item.jumlah_dosen ?? null,
    jumlahMahasiswa: item.jumlah_mahasiswa ?? null,
    cox: item.cox ?? "",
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

const formatRupiah = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;

/* Link YouTube / Google Drive diubah ke alamat embed. Selain itu null
   (video tampil sebagai tombol "Buka video"). Sama dengan fungsi di halaman admin. */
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

function matchesFocus(research: Research, selected: string) {
  return normalize(research.field) === normalize(selected);
}

/* terbaru dulu: tahun besar ke kecil, lalu id besar ke kecil */
function byNewest(a: Research, b: Research) {
  return Number(b.year) - Number(a.year) || Number(b.id) - Number(a.id);
}

/* HOOKS */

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

/* Cek orientasi gambar dari ukuran aslinya: true kalau landscape (lebar > tinggi). */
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

/* ANIMASI MUNCUL. threshold={0} untuk elemen sangat tinggi supaya tetap muncul. */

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

/* JUDUL BAGIAN (rata kiri) */

function SectionTitle({
  icon,
  tone = tones.emerald,
  title,
  description,
}: {
  icon: LucideIcon;
  tone?: Tone;
  title: string;
  description?: string;
}) {
  const TitleIcon = icon;
  const words = title.split(" ");
  const last = words.pop();

  return (
    <Reveal className="mb-8 md:mb-10">
      <div className="flex items-center gap-3.5 md:gap-4">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl md:h-14 md:w-14 ${tone.soft} ${tone.text}`}
        >
          <TitleIcon size={26} strokeWidth={1.8} aria-hidden />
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

/* HALAMAN PENELITIAN */

const DETAIL_HASH = "#detail-";
const FOCUS_HASH = "#daftar-";

/* Lompat langsung tanpa animasi. */
function jumpTo(target: HTMLElement | null) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;

  root.style.scrollBehavior = "auto";
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
  root.style.scrollBehavior = previous;
}

export default function PenelitianPage() {
  /* halaman daftar lengkap satu bidang fokus (slug), dari hash URL */
  const [selectedFocusSlug, setSelectedFocusSlug] = useState<string | null>(
    null
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const prevSelected = useRef<string | null>(null);

  /* kartu program yang sedang dibuka (Internal / Eksternal) */
  const [openProgram, setOpenProgram] = useState<ProgramGroup["id"] | null>(
    null
  );

  const reduceMotion = usePrefersReducedMotion();
  const heroRef = useHeroScroll<HTMLElement>(
    reduceMotion || selectedId !== null || selectedFocusSlug !== null
  );

  /* data penelitian dari API */
  const [researches, setResearches] = useState<Research[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/penelitian`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (!res.ok) throw new Error(`Kode ${res.status}`);

        const json = await res.json();

        if (!cancelled) {
          setResearches(((json.data ?? []) as ApiResearch[]).map(fromApi));
          setLoadError("");
        }
      } catch {
        if (!cancelled) setLoadError("Data penelitian gagal dimuat.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  /* baca id detail dari hash URL (juga untuk tombol back/forward browser) */
  useEffect(() => {
    const readHash = () => {
      const hash = window.location.hash;
      setSelectedId(
        hash.startsWith(DETAIL_HASH)
          ? decodeURIComponent(hash.slice(DETAIL_HASH.length))
          : null
      );
      setSelectedFocusSlug(
        hash.startsWith(FOCUS_HASH)
          ? decodeURIComponent(hash.slice(FOCUS_HASH.length))
          : null
      );
    };

    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  /* atur posisi scroll saat pindah daftar <-> detail <-> daftar bidang */
  const viewKey = selectedId
    ? `detail:${selectedId}`
    : selectedFocusSlug
      ? `daftar:${selectedFocusSlug}`
      : null;

  useEffect(() => {
    if (viewKey) {
      jumpTo(null);
    } else if (prevSelected.current) {
      jumpTo(document.getElementById("bidang-fokus"));
    }
    prevSelected.current = viewKey;
  }, [viewKey]);

  const closeDetail = () => {
    window.location.hash = "bidang-fokus";
  };

  const selectedResearch = researches.find(
    (research) => research.id === selectedId
  );

  /* filter bagian bidang fokus */
  const [keyword, setKeyword] = useState("");
  const [fieldFilter, setFieldFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");

  const years = useMemo(
    () =>
      Array.from(new Set(researches.map((r) => r.year))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    [researches]
  );

  /* penelitian per bidang fokus, sudah difilter, terbaru dulu */
  const focusGroups = useMemo(() => {
    const q = normalize(keyword);
    const filtered = researches.filter(
      (r) =>
        (!q || normalize(`${r.title} ${r.leader} ${r.prodi}`).includes(q)) &&
        (!groupFilter || r.group === groupFilter) &&
        (!yearFilter || r.year === yearFilter)
    );

    return focusAreas.map((area) => ({
      ...area,
      items: filtered
        .filter((research) => matchesFocus(research, area.title))
        .sort(byNewest),
    }));
  }, [researches, keyword, groupFilter, yearFilter]);

  const selectedFocus =
    focusGroups.find((area) => area.slug === selectedFocusSlug) ?? null;

  const isFiltering = Boolean(
    keyword.trim() || fieldFilter || groupFilter || yearFilter
  );

  /* saat memfilter, box yang kosong disembunyikan */
  const visibleGroups = focusGroups.filter(
    (area) =>
      (!fieldFilter || area.slug === fieldFilter) &&
      (!isFiltering || area.items.length > 0)
  );

  const resetFilters = () => {
    setKeyword("");
    setFieldFilter("");
    setGroupFilter("");
    setYearFilter("");
  };

  const focusCount = focusAreas.length;
  const totalResearch = visibleGroups.reduce(
    (sum, area) => sum + area.items.length,
    0
  );

  return (
    <main
      className={`${poppins.className} ${
        selectedResearch || selectedFocus ? "" : "-mt-[72px]"
      } overflow-x-hidden bg-white text-[#1F2A1A] antialiased`}
    >
      <ScrollProgress />

      {selectedResearch ? (
        <ResearchDetail
          key={selectedResearch.id}
          research={selectedResearch}
          researches={researches}
          onBack={closeDetail}
        />
      ) : selectedFocus ? (
        <FocusListing
          key={selectedFocus.slug}
          area={selectedFocus}
          loading={loading}
          loadError={loadError}
          onBack={closeDetail}
        />
      ) : (
        <>
          {/* HERO */}

          <section
            ref={heroRef}
            className="hero-bg relative overflow-hidden pt-[72px] text-white"
            style={{ backgroundImage: HERO_GRADIENT }}
          >
            <div className="hero-content relative z-10 mx-auto max-w-[1120px] px-5 pb-16 pt-14 text-center md:px-7 md:pb-24 md:pt-20">
              <div className="mx-auto max-w-[720px]">
                <h1 className="text-[36px] font-semibold uppercase leading-[1.15] tracking-[0.04em] [text-wrap:balance] sm:text-[44px] md:text-[52px]">
                  {"Penelitian".split(" ").map((word, index) => (
                    <span key={`${word}-${index}`}>
                      <span className="kata text-[#F5C96B]" style={delayStyle(120 + index * 80)}>
                        {word}
                      </span>{" "}
                    </span>
                  ))}
                </h1>

                <p
                  className="timbul mx-auto mt-5 max-w-[560px] text-[14px] font-normal leading-[1.8] text-white/90 [text-shadow:0_1px_12px_rgba(12,32,6,0.35)] sm:text-[15px]"
                  style={delayStyle(320)}
                >
                  Program, tahapan, dan kegiatan penelitian Politeknik Negeri
                  Batam.
                </p>
              </div>
            </div>
          </section>

          {/* RENSTRA (gaya sama dengan "Tentang Kami" di Profil) */}

          <section
            id="renstra"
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
                    Penelitian yang terarah dan{" "}
                    <span className="text-[#8A5A12]">berkelanjutan</span>
                  </h2>
                </div>
              </Reveal>

              {/* Teks Renstra dipecah jadi 2 paragraf pendek supaya rapi. */}
              <div className="mt-5 space-y-4 text-justify text-[14px] leading-[1.75] text-[#5E6B58]">
                <Reveal delay={100}>
                  <p>
                    Rencana Strategis (Renstra) Penelitian adalah arah kebijakan
                    dan dasar pengambilan keputusan dalam pengelolaan penelitian
                    institusi selama lima tahun.
                  </p>
                </Reveal>

                <Reveal delay={150}>
                  <p>
                    Sebagai lembaga pendidikan vokasi, Politeknik Negeri Batam
                    berupaya menghasilkan riset yang bermanfaat bagi
                    kesejahteraan masyarakat, bangsa, dan kemanusiaan. Untuk
                    itu, program riset unggulan ditetapkan berdasarkan
                    kompetensi nyata dan rekam jejak para peneliti
                    (<em>bottom-up</em>), berciri khas vokasi, serta mampu
                    bersaing di tingkat nasional dan internasional.
                  </p>
                </Reveal>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <Reveal delay={100} className="flex">
                  <DocumentCard
                    title="Rencana Strategis Penelitian"
                    subtitle="Lihat dokumen periode 2021–2025"
                    href={RENSTRA_URL}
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

          {/* PROGRAM PENELITIAN: 2 kartu, daftar program muncul saat kartu diklik */}

          <section
            id="program-penelitian"
            className="scroll-mt-20 bg-[#EEF5E8] py-16 md:py-20"
          >
            <div className="mx-auto max-w-[1120px] px-5 md:px-7">
              <SectionTitle
                icon={Layers}
                tone={tones.sky}
                title="Program internal dan eksternal"
                description="Pilih salah satu untuk melihat program penelitian yang tersedia."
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

          {/* BIDANG FOKUS RISET (paling bawah) */}

          <section
            id="bidang-fokus"
            className="scroll-mt-20 bg-white py-16 md:py-20"
          >
            <div className="mx-auto max-w-[1120px] px-5 md:px-7">
              <SectionTitle
                icon={Target}
                tone={tones.rose}
                title={`${focusCount} Bidang fokus riset`}
                description={
                  loading
                    ? `Temukan penelitian berdasarkan ${focusCount} bidang prioritas.`
                    : `Temukan ${totalResearch} penelitian berdasarkan ${focusCount} bidang prioritas.`
                }
              />

              {/* FILTER */}
              <div className="mb-8 rounded-2xl border border-[#D9E2D3] bg-[#F8FAF6] p-4">
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_260px_170px_150px]">
                  <label className="relative block">
                    <Search
                      size={16}
                      aria-hidden
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5E6B58]"
                    />
                    <input
                      type="text"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder="Cari judul, ketua, atau prodi..."
                      aria-label="Cari penelitian"
                      className="h-11 w-full rounded-xl border border-[#D9E2D3] bg-white pl-11 pr-4 text-[13px] outline-none focus:border-[#31551F]"
                    />
                  </label>

                  <FilterSelect label="Bidang fokus" value={fieldFilter} onChange={setFieldFilter}>
                    <option value="">Semua Bidang</option>
                    {focusAreas.map((area) => (
                      <option key={area.slug} value={area.slug}>
                        {area.title}
                      </option>
                    ))}
                  </FilterSelect>

                  <FilterSelect label="Jenis program" value={groupFilter} onChange={setGroupFilter}>
                    <option value="">Semua Program</option>
                    <option value="Internal">Internal</option>
                    <option value="Eksternal">Eksternal</option>
                  </FilterSelect>

                  <FilterSelect label="Tahun" value={yearFilter} onChange={setYearFilter}>
                    <option value="">Semua Tahun</option>
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </FilterSelect>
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
                  Penelitian tidak ditemukan. Coba ubah filter.
                </p>
              )}

              {/* BOX BIDANG, 2 KOLOM. */}
              <div className="grid gap-6 md:grid-cols-2">
                {visibleGroups.map((area) => {
                  const AreaIcon = area.icon;
                  const total = area.items.length;
                  const visible = area.items.slice(0, FOCUS_PREVIEW);
                  const remaining = total - visible.length;

                  return (
                    <Reveal key={area.title} className="h-full">
                      <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white p-7 pt-8 transition-shadow duration-300 hover:shadow-[0_14px_32px_rgba(31,42,26,0.08)] md:p-9 md:pt-10">
                        {/* garis warna di atas box */}
                        <span
                          aria-hidden
                          className={`absolute inset-x-0 top-0 h-1.5 ${area.tone.solid}`}
                        />

                        {/* KEPALA BOX */}
                        <header className="flex items-center gap-5">
                          <span
                            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${area.tone.soft} ${area.tone.text}`}
                          >
                            <AreaIcon size={28} strokeWidth={1.7} aria-hidden />
                          </span>

                          <div className="min-w-0 flex-1">
                            <h3 className="text-[17px] font-semibold leading-[1.35] tracking-[-0.01em] text-[#1F2A1A] md:text-[18px]">
                              {area.title}
                            </h3>

                            <p
                              className={`mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${area.tone.text}`}
                            >
                              <BookOpen size={14} strokeWidth={2.1} aria-hidden />
                              {total} penelitian
                            </p>
                          </div>
                        </header>

                        {/* DAFTAR PENELITIAN (baris polos, tanpa card) */}
                        <div className="mt-6 border-t border-[#D9E2D3]">
                          {visible.length > 0 ? (
                            <ul className="divide-y divide-[#D9E2D3]">
                              {visible.map((research) => (
                                <li key={research.id}>
                                  <ResearchRow research={research} />
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <EmptyState loading={loading} loadError={loadError} />
                          )}
                        </div>

                        {/* TOMBOL (hanya kalau penelitiannya lebih dari 2), selalu menempel di bagian bawah box */}
                        {remaining > 0 && (
                          <div className="mt-auto pt-6">
                            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-[#D9E2D3] pt-5">
                              <p className="inline-flex items-center gap-2 text-[12.5px] leading-none text-[#5E6B58]">
                                <ListChecks
                                  size={15}
                                  strokeWidth={2}
                                  aria-hidden
                                  className={area.tone.text}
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
                                  penelitian
                                </span>
                              </p>

                              <a
                                href={`${FOCUS_HASH}${area.slug}`}
                                className={`group inline-flex items-center gap-2 rounded-lg ${area.tone.solid} py-2.5 pl-4 pr-3.5 text-[13px] font-semibold leading-none text-white shadow-[0_4px_14px_rgba(31,42,26,0.18)] transition-all duration-300 hover:brightness-110 hover:shadow-[0_8px_22px_rgba(31,42,26,0.26)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]`}
                              >
                                Lihat lebih banyak
                                <ArrowRight
                                  size={15}
                                  strokeWidth={2.2}
                                  aria-hidden
                                  className="transition-transform duration-300 group-hover:translate-x-1"
                                />
                                <span className="sr-only"> {area.title}</span>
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

      {/* ANIMASI (sama dengan Beranda) */}

      <style>{`
  html {
    scroll-behavior: smooth;
  }

  .timbul {
    animation: timbul 650ms cubic-bezier(.22,1,.36,1) both;
    animation-delay: var(--d, 0ms);
  }

  @keyframes timbul {
    from { opacity: 0; transform: translateY(18px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .kata {
    display: inline-block;
    animation: kata 750ms cubic-bezier(.22,1,.36,1) both;
    animation-delay: var(--d, 0ms);
  }

  @keyframes kata {
    from { opacity: 0; transform: translateY(0.45em); filter: blur(6px); }
    to { opacity: 1; transform: translateY(0); filter: blur(0); }
  }

  .hero-content {
    transform: translate3d(0, calc(var(--p, 0) * 70px), 0);
    opacity: max(0, calc(1 - var(--p, 0) * 1.25));
    will-change: transform, opacity;
  }

  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    .timbul, .kata { animation: none; }
    .hero-content { transform: none; opacity: 1; }
  }
`}</style>
    </main>
  );
}

/* Dropdown filter */
function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <span className="relative block">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-xl border border-[#D9E2D3] bg-white pl-4 pr-10 text-[13px] outline-none focus:border-[#31551F]"
      >
        {children}
      </select>
      <ChevronDown
        size={15}
        aria-hidden
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#5E6B58]"
      />
    </span>
  );
}

/* Keadaan kosong / memuat / gagal, dengan ikon */
function EmptyState({
  loading,
  loadError,
}: {
  loading: boolean;
  loadError: string;
}) {
  const Icon = loading ? Loader2 : Inbox;

  return (
    <p className="flex items-center gap-2.5 pt-6 text-[13px] leading-[1.6] text-[#5E6B58]">
      <Icon
        size={18}
        strokeWidth={1.8}
        aria-hidden
        className={`shrink-0 text-[#5E6B58] ${loading ? "animate-spin" : ""}`}
      />
      {loading
        ? "Memuat data penelitian..."
        : loadError || "Belum ada penelitian pada bidang ini."}
    </p>
  );
}

/* Tombol kembali (dipakai di halaman daftar bidang dan detail) */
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

/* BARIS PENELITIAN (dipakai di box bidang fokus dan halaman daftar) */

function ResearchRow({
  research,
  large = false,
}: {
  research: Research;
  large?: boolean;
}) {
  const tone = toneOfField(research.field);
  const groupTone =
    research.group === "Eksternal" ? tones.sky : tones.emerald;
  const GroupIcon = research.group === "Eksternal" ? Globe : Building2;

  return (
    <a
      href={`${DETAIL_HASH}${encodeURIComponent(research.id)}`}
      aria-label={`Lihat detail: ${research.title}`}
      className="group -mx-3 block rounded-xl px-3 py-5 transition-colors duration-300 hover:bg-[#F8FAF6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
    >
      <span className="flex items-center gap-4 md:gap-5">
        {/* THUMBNAIL mengikuti bentuk asli gambar (portrait / landscape), tidak dipotong.
            Lebar tempatnya tetap supaya teks antar baris tetap sejajar. */}
        {research.image && (
          <span
            className={`flex shrink-0 justify-center ${
              large ? "w-[104px] sm:w-[160px]" : "w-[80px] sm:w-[104px]"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={research.image}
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
            {research.group && (
              <span
                className={`inline-flex items-center gap-1 rounded-md ${groupTone.solid} px-2 py-0.5 text-[10.5px] font-semibold text-white`}
              >
                <GroupIcon size={11} strokeWidth={2.2} aria-hidden />
                {research.group}
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1 rounded-md ${tone.soft} px-2 py-0.5 text-[10.5px] font-semibold ${tone.text}`}
            >
              <Layers size={11} strokeWidth={2.2} aria-hidden />
              {research.program}
            </span>

            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5E6B58]">
              <CalendarDays size={12} strokeWidth={2} aria-hidden />
              {research.year}
            </span>
          </span>

          <span className="line-clamp-2 block text-[14.5px] font-semibold leading-[1.5] text-[#1F2A1A] transition-colors duration-300 group-hover:text-[#31551F] md:text-[15px]">
            {research.title}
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
              {research.leader}
            </span>
          </span>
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

/* PAGINATION */

function getPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | "...")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push("...");

  pages.push(total);
  return pages;
}

function Pagination({
  page,
  totalPages,
  tone,
  onChange,
}: {
  page: number;
  totalPages: number;
  tone: Tone;
  onChange: (page: number) => void;
}) {
  const pages = getPageNumbers(page, totalPages);

  const baseButton =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-[13px] font-semibold leading-none transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]";

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Halaman sebelumnya"
        className={`${baseButton} gap-1 border-[#D9E2D3] bg-white ${tone.text} hover:bg-[#F3F6F0] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white`}
      >
        <ChevronLeft size={15} strokeWidth={2.2} aria-hidden />
        <span className="hidden sm:inline">Sebelumnya</span>
      </button>

      {pages.map((item, index) =>
        item === "..." ? (
          <span
            key={`gap-${index}`}
            aria-hidden
            className="px-1 text-[13px] text-[#5E6B58]"
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-label={`Halaman ${item}`}
            aria-current={item === page ? "page" : undefined}
            className={`${baseButton} ${
              item === page
                ? `border-transparent ${tone.solid} text-white`
                : "border-[#D9E2D3] bg-white text-[#1F2A1A] hover:bg-[#F3F6F0]"
            }`}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        aria-label="Halaman berikutnya"
        className={`${baseButton} gap-1 border-[#D9E2D3] bg-white ${tone.text} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white`}
      >
        <span className="hidden sm:inline">Berikutnya</span>
        <ChevronRight size={15} strokeWidth={2.2} aria-hidden />
      </button>
    </nav>
  );
}

/* HALAMAN DAFTAR LENGKAP SATU BIDANG FOKUS */

function FocusListing({
  area,
  loading,
  loadError,
  onBack,
}: {
  area: FocusArea & { items: Research[] };
  loading: boolean;
  loadError: string;
  onBack: () => void;
}) {
  const AreaIcon = area.icon;

  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  const total = area.items.length;
  const totalPages = Math.max(1, Math.ceil(total / FOCUS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const startIndex = (currentPage - 1) * FOCUS_PAGE_SIZE;
  const pageItems = area.items.slice(startIndex, startIndex + FOCUS_PAGE_SIZE);

  /* setiap pindah halaman, naik ke awal daftar (bukan di render pertama) */
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    jumpTo(listRef.current);
  }, [currentPage]);

  return (
    <section className="bg-white pb-16 pt-8 md:pb-24 md:pt-10">
      <div className="mx-auto max-w-[1120px] px-5 md:px-7">
        <BackButton onClick={onBack}>Kembali ke Bidang Fokus Riset</BackButton>

        <Reveal className="mt-6">
          <div className="flex items-center gap-4 md:gap-5">
            <span
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${area.tone.soft} ${area.tone.text}`}
            >
              <AreaIcon size={32} strokeWidth={1.6} aria-hidden />
            </span>

            <div className="min-w-0">
              <h1 className="text-[22px] font-bold leading-[1.25] tracking-[-0.02em] text-[#1F2A1A] sm:text-[26px] md:text-[30px]">
                {area.title}
              </h1>

              <p
                className={`mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-semibold ${area.tone.text}`}
              >
                <BookOpen size={14} strokeWidth={2.1} aria-hidden />
                {total} penelitian
              </p>
            </div>
          </div>
        </Reveal>

        {/* threshold={0}: daftar bisa sangat tinggi, jadi cukup tersentuh sedikit saja di layar supaya langsung muncul. */}
        <Reveal delay={100} threshold={0} className="mt-8 md:mt-10">
          <div
            ref={listRef}
            className="relative scroll-mt-6 overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white px-6 py-2 pt-3 md:px-10"
          >
            <span
              aria-hidden
              className={`absolute inset-x-0 top-0 h-1.5 ${area.tone.solid}`}
            />

            {pageItems.length > 0 ? (
              <ul className="divide-y divide-[#D9E2D3]">
                {pageItems.map((research) => (
                  <li key={research.id}>
                    <ResearchRow research={research} large />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="pb-6">
                <EmptyState loading={loading} loadError={loadError} />
              </div>
            )}
          </div>
        </Reveal>

        {/* PAGINATION (hanya kalau lebih dari satu halaman) */}
        {totalPages > 1 && (
          <div className="mt-8 flex flex-col items-center gap-4">
            <p className="inline-flex items-center gap-2 text-[12.5px] text-[#5E6B58]">
              <ListChecks
                size={15}
                strokeWidth={2}
                aria-hidden
                className={area.tone.text}
              />
              <span>
                Menampilkan{" "}
                <span className="font-semibold text-[#2F3B2A]">
                  {startIndex + 1}–{startIndex + pageItems.length}
                </span>{" "}
                dari{" "}
                <span className="font-semibold text-[#2F3B2A]">{total}</span>{" "}
                penelitian
              </span>
            </p>

            <Pagination
              page={currentPage}
              totalPages={totalPages}
              tone={area.tone}
              onChange={setPage}
            />
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   POSTER (halaman detail)
   PosterLightbox: tampilan penuh, gambar selalu pas dengan ukuran layar.
   Escape menutup, panah kiri/kanan berpindah.
   PosterPanel: pratinjau poster sesuai bentuk aslinya + tombol "Lihat poster penuh".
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
          Poster Penelitian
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
          aria-label="Perbesar poster penelitian"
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

/* TAMPILAN DETAIL PENELITIAN */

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

function ResearchDetail({
  research,
  researches,
  onBack,
}: {
  research: Research;
  researches: Research[];
  onBack: () => void;
}) {
  const tone = toneOfField(research.field);
  const groupTone =
    research.group === "Eksternal" ? tones.sky : tones.emerald;
  const GroupIcon = research.group === "Eksternal" ? Globe : Building2;

  /* poster: dari admin, atau gambar lama kalau belum ada poster */
  const posters: Poster[] =
    research.posters.length > 0
      ? research.posters
      : research.image
        ? [{ path: "legacy", url: research.image }]
        : [];

  /* tata letak mengikuti bentuk poster pertama */
  const isLandscape = useIsLandscape(posters[0]?.url ?? "");

  const embed = research.videoUrl ? toEmbedUrl(research.videoUrl) : null;

  /* penelitian lain: satu program dulu, lalu kelompok yang sama */
  const others = researches
    .filter((item) => item.id !== research.id)
    .sort(
      (a, b) =>
        Number(b.program === research.program) -
          Number(a.program === research.program) ||
        Number(b.group === research.group) - Number(a.group === research.group)
    )
    .slice(0, 3);

  return (
    <section className="bg-white pb-14 pt-8 md:pb-20 md:pt-10">
      <div className="mx-auto max-w-[1120px] px-5 md:px-7">
        {/* TOMBOL KEMBALI */}
        <BackButton onClick={onBack}>Kembali ke Daftar Penelitian</BackButton>

        <Reveal className="mt-5" threshold={0}>
          <article className="relative overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white shadow-[0_8px_30px_rgba(31,42,26,0.05)]">
            <span
              aria-hidden
              className={`absolute inset-x-0 top-0 z-10 h-1.5 ${tone.solid}`}
            />

            <div className="p-6 pt-8 md:p-8 md:pt-10">
              {/* JUDUL + LABEL */}
              <h1 className="max-w-[900px] text-[19px] font-semibold leading-[1.4] tracking-[-0.015em] text-[#1F2A1A] sm:text-[21px] md:text-[24px]">
                {research.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {research.group && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md ${groupTone.solid} px-2.5 py-1 text-[11px] font-semibold text-white`}
                  >
                    <GroupIcon size={12} strokeWidth={2.2} aria-hidden />
                    {research.group}
                  </span>
                )}

                <span
                  className={`inline-flex items-center gap-1.5 rounded-md ${tone.soft} px-2.5 py-1 text-[11px] font-semibold ${tone.text}`}
                >
                  <Layers size={12} strokeWidth={2.2} aria-hidden />
                  {research.program}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F3F6F0] px-2.5 py-1 text-[11px] font-semibold text-[#1F2A1A]">
                  <CalendarDays size={12} strokeWidth={2.2} aria-hidden />
                  {research.year}
                </span>
              </div>

              {/* POSTER + INFORMASI PENELITIAN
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
                    title={research.title}
                    tone={tone}
                  />
                </div>

                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-[#1F2A1A]">
                    Informasi Penelitian
                  </h2>

                  <dl className="mt-4 divide-y divide-[#E7EDE3]">
                    <InfoRow label="Ketua Pengusul" value={research.leader} />

                    {research.members.length > 0 && (
                      <InfoRow
                        label="Anggota"
                        value={research.members.join(", ")}
                      />
                    )}

                    {research.field && (
                      <InfoRow label="Bidang Fokus" value={research.field} />
                    )}

                    <InfoRow label="Tahun" value={research.year} />

                    <InfoRow label="Jenis Penelitian" value={research.program} />

                    {research.judulPbl && (
                      <InfoRow label="Judul PBL" value={research.judulPbl} />
                    )}

                    {research.prodi && (
                      <InfoRow label="Program Studi" value={research.prodi} />
                    )}

                    {research.mitra && (
                      <InfoRow label="Mitra" value={research.mitra} />
                    )}

                    {research.dana != null && (
                      <InfoRow
                        label="Jumlah Dana"
                        value={formatRupiah(research.dana)}
                      />
                    )}

                    {research.jumlahDosen != null && (
                      <InfoRow
                        label="Dosen Terlibat"
                        value={`${research.jumlahDosen} orang`}
                      />
                    )}

                    {research.jumlahMahasiswa != null && (
                      <InfoRow
                        label="Mahasiswa Terlibat"
                        value={`${research.jumlahMahasiswa} orang`}
                      />
                    )}

                    {research.cox && (
                      <InfoRow label="CoX yang Terlibat" value={research.cox} />
                    )}

                    {research.kkt && <InfoRow label="KKT" value={research.kkt} />}

                    {research.sdgs && (
                      <InfoRow label="SDGs" value={research.sdgs} />
                    )}

                    {research.lokasi && (
                      <InfoRow label="Lokasi Kegiatan" value={research.lokasi} />
                    )}

                    {(research.jenisKi || research.jumlahKi != null) && (
                      <InfoRow
                        label="Kekayaan Intelektual"
                        value={
                          research.jenisKi
                            ? `${research.jenisKi}${research.jumlahKi ? ` (${research.jumlahKi})` : ""}`
                            : `${research.jumlahKi} KI`
                        }
                      />
                    )}

                    {research.keywords.length > 0 && (
                      <InfoRow
                        label="Kata Kunci"
                        value={
                          <span className="flex flex-wrap gap-2">
                            {research.keywords.map((keyword, index) => {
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

              {/* DESKRIPSI PENELITIAN (ringkasan tidak ada di Excel, jadi hanya tampil kalau datanya ada) */}
              {research.abstract && (
                <div className="mt-8 border-t border-[#E7EDE3] pt-6">
                  <h2 className="text-[15px] font-semibold text-[#1F2A1A]">
                    Deskripsi Penelitian
                  </h2>

                  <p className="mt-3 whitespace-pre-line text-[14px] leading-[1.8] text-[#5E6B58]">
                    {research.abstract}
                  </p>
                </div>
              )}

              {/* VIDEO HASIL PENELITIAN (hanya tampil kalau admin sudah mengisi link) */}
              {research.videoUrl && (
                <div className="mt-8 border-t border-[#E7EDE3] pt-6">
                  <h2 className="text-[15px] font-semibold text-[#1F2A1A]">
                    Video Hasil Penelitian
                  </h2>

                  <div className="mt-4">
                    {embed ? (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#D9E2D3] bg-[#1F2A1A]">
                        <iframe
                          src={embed}
                          title={`Video: ${research.title}`}
                          loading="lazy"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                          className="absolute inset-0 h-full w-full"
                        />
                      </div>
                    ) : (
                      <a
                        href={research.videoUrl}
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

        {/* PENELITIAN LAINNYA */}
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
                  Penelitian <span className="text-[#8A5A12]">Lainnya</span>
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

/* KARTU DOKUMEN (tautan ke dokumen, dibuka di tab baru) */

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