"use client";

import Image from "next/image";
import Link from "next/link";
import { Poppins } from "next/font/google";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Cpu,
  Download,
  Factory,
  FileText,
  FlaskConical,
  HandHeart,
  HeartPulse,
  Library,
  Megaphone,
  Newspaper,
  Search,
  ShieldCheck,
  Users,
  WalletCards,
  Wheat,
  Zap,
  type LucideIcon,
} from "lucide-react";

/* =========================================================
   FONT
   Poppins wajib menyebut weight. Poppins lebih lebar dari
   Plus Jakarta Sans, jadi ukuran font di bawah sudah
   disesuaikan (sedikit lebih kecil) dan tracking dibuat
   lebih longgar supaya tetap enak dibaca.
========================================================= */

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* =========================================================
   PALET WARNA (hijau utama #31551F)
   teks utama   : #1F2A1A
   hijau utama  : #31551F
   hijau gelap  : #213B14
   hijau medium : #3F6B28
   hijau aksen  : #8DC26F
   hijau muda   : #EEF4EA
   teks muted   : #5E6B58
   garis        : #D9E2D3
   latar sage   : #EEF5E8 (selang-seling dengan putih)
   gradasi ikon : #31551F ke #76AA58
   emas         : #F5C96B (teks di hero)
   emas tua     : #8A5A12 (kata terakhir judul seksi, label langkah)

   SKALA FONT (Poppins)
   hero judul   : 34 / 44 / 54 / 60
   judul seksi  : 26 / 30 / 34
   judul kartu  : 17-18
   isi          : 13.5-14 (leading 1.75)
   meta/chip    : 11-12.5

   URUTAN SEKSI (latar berselang-seling)
   Hero (hijau) > Layanan (sage) > Statistik (hijau) > Berita (putih)
   > Pengumuman & Agenda (sage) > Bidang Fokus (putih)
   > Alur Pengajuan (sage) > Panduan & Unduhan (putih)
   > Akses Cepat (sage)

   BREAKPOINT GRID KARTU
   Grid kartu (Layanan, Statistik, Akses Cepat) berpindah ke 3 / 5
   kolom mulai lebar 860px, bukan 1024px (lg). Jadi jendela browser
   yang tidak penuh atau layar laptop dengan scaling tinggi tetap
   mendapat susunan kolom yang sama dengan layar lebar.

   NAVBAR
   Navbar (Navbar.tsx) setinggi 72px. Di beranda navbar transparan
   di atas hero, jadi <main> diberi -mt-[72px] dan hero diberi
   pt-[72px] supaya gradasi hero tampil di belakang navbar. Kalau
   tinggi navbar diubah, ubah kedua angka 72px itu juga.
========================================================= */

/* =========================================================
   DATA
========================================================= */

/* Tipe layanan.
   - external : true bila tautan ke situs luar (dibuka di tab baru) */
type Service = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
};

/* href internal disamakan dengan menu di Navbar */
const services: Service[] = [
  {
    title: "Penelitian",
    description:
      "Program penelitian internal dan eksternal, mulai dari fasilitasi pendanaan dan pengelolaan kegiatan hingga dokumentasi hasil penelitian.",
    href: "/penelitian",
    icon: FlaskConical,
  },
  {
    title: "Pengabdian",
    description:
      "Program pengabdian kepada masyarakat internal dan eksternal beserta skema pendanaannya.",
    href: "/pengabdian",
    icon: HandHeart,
  },
  {
    title: "Publikasi",
    description:
      "Menyediakan informasi mengenai publikasi ilmiah, karya akademik, dan hasil penelitian sivitas akademika.",
    href: "/publikasi",
    icon: BookOpen,
  },
  {
    title: "Jurnal",
    description:
      "Portal jurnal ilmiah Politeknik Negeri Batam untuk menelusuri dan membaca artikel dari jurnal-jurnal terbitan Polibatam.",
    href: "https://jurnal.polibatam.ac.id/",
    icon: Library,
    external: true,
  },
  {
    title: "HKI",
    description:
      "Hak Kekayaan Intelektual (HKI) adalah perlindungan atas hasil karya, seperti hak cipta, paten, dan desain industri. Informasi pendaftaran dan data HKI Polibatam.",
    href: "/hki/hki",
    icon: Award,
  },
  {
    title: "Informasi",
    description:
      "Pusat berita, pengumuman, panduan, dan agenda kegiatan terbaru P3M Politeknik Negeri Batam.",
    href: "/informasi",
    icon: Newspaper,
  },
];

/* Statistik diambil dari API (GET /api/statistik): jumlah data
   Penelitian, Pengabdian, Publikasi, HKI, dan Profil Peneliti. */
type StatsData = {
  penelitian: number;
  pengabdian: number;
  publikasi: number;
  hki: number;
  dosen: number;
};

const statCards: { key: keyof StatsData; label: string; icon: LucideIcon }[] = [
  { key: "penelitian", label: "Penelitian", icon: FlaskConical },
  { key: "pengabdian", label: "Pengabdian", icon: HandHeart },
  { key: "publikasi", label: "Publikasi", icon: FileText },
  { key: "hki", label: "HKI", icon: Award },
  { key: "dosen", label: "Dosen Aktif", icon: Users },
];

/* Berita, Pengumuman, dan Agenda diambil dari API Informasi
   (GET /api/informasi), yaitu data yang sama dengan halaman Informasi
   dan diisi lewat admin Informasi. Dibedakan lewat kategori:
   - Berita Terbaru : SEMUA kategori (Kegiatan, Informasi, Pengumuman,
                      Agenda, dst.), difilter lewat tab
   - panel Pengumuman        : kategori "Pengumuman"
   - panel Agenda Kegiatan   : kategori "Agenda"
   Pengumuman dan Agenda jadi tampil di dua tempat: sebagai card di
   Berita Terbaru dan di panel masing-masing. */
type NewsItem = {
  id: string;
  title: string;
  category: string;
  date: string; // tampilan: "12 Sep 2026"
  excerpt: string;
  image: string;
};

/* Bentuk data dari API Laravel (hanya field yang dipakai di beranda) */
type ApiInformation = {
  id: number;
  judul: string;
  kategori: string;
  tanggal: string;
  isi: { type: string; text?: string }[] | null;
  gambar: string | null;
};

/* Nama kategori harus sama dengan pilihan di admin Informasi
   dan KATEGORI di InformasiController. */
const ANNOUNCEMENT_CATEGORY = "Pengumuman";
const AGENDA_CATEGORY = "Agenda";

/* jumlah item yang tampil di panel Pengumuman dan Agenda */
const ANNOUNCEMENT_LIMIT = 4;
const AGENDA_LIMIT = 3;

/* Atur NEXT_PUBLIC_API_URL di .env.local, contoh:
   NEXT_PUBLIC_API_URL=http://localhost:8000/api */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const BASE_URL = API_URL.replace(/\/api\/?$/, "");

/* Jaga-jaga kalau API mengirim path relatif, bukan URL lengkap */
function imageUrl(path: string | null): string {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${BASE_URL}/storage/${path.replace(/^\/?(storage\/)?/, "")}`;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/* "2026-09-12" -> "12 Sep 2026" */
function formatShortDate(value: string) {
  const [year, month, day] = value.split("-");

  if (!year || !month || !day) return value;

  return `${day.padStart(2, "0")} ${SHORT_MONTHS[Number(month) - 1] ?? ""} ${year}`;
}

/* ringkasan = paragraf pertama dari isi informasi, dipotong */
function makeExcerpt(blocks: ApiInformation["isi"]) {
  const first = (blocks ?? []).find(
    (block) => block.type === "p" && block.text?.trim()
  );
  const text = first?.text?.trim().replace(/\s+/g, " ") ?? "";

  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}...` : text;
}

function newsFromApi(item: ApiInformation): NewsItem {
  return {
    id: String(item.id),
    title: item.judul,
    category: item.kategori,
    date: formatShortDate(item.tanggal),
    excerpt: makeExcerpt(item.isi),
    image: imageUrl(item.gambar),
  };
}

/* alamat detail di halaman Informasi */
const detailHref = (id: string) =>
  `/informasi#detail-${encodeURIComponent(id)}`;

/* Tab kategori Berita Terbaru. Nama tab = nama kategori di admin. */
const newsTabs = [
  "Semua",
  "Kegiatan",
  "Informasi",
  ANNOUNCEMENT_CATEGORY,
  AGENDA_CATEGORY,
] as const;
type NewsTab = (typeof newsTabs)[number];

/* jumlah berita terbaru yang ditampilkan di beranda */
const NEWS_LIMIT = 6;

/* jumlah berita yang tampil di daftar samping */
const NEWS_PER_PAGE = 4;

/* Akses Cepat. Urutan tampil mengikuti urutan array ini:
   SINTA, BIMA, Hiliriset, SEMESTA, PDKI, GARUDA.
   SINTA mengarah ke profil afiliasi Politeknik Negeri Batam
   (ID afiliasi 564, kode PT 005029). */
const quickLinks = [
  {
    name: "SINTA",
    desc: "Science & Technology Index",
    href: "https://sinta.kemdiktisaintek.go.id/affiliations/profile/564",
  },
  {
    name: "BIMA",
    desc: "Penelitian & Pengabdian",
    href: "https://bima.kemdiktisaintek.go.id/",
  },
  {
    name: "HILIRISET",
    desc: "Hilirisasi Riset Prioritas",
    href: "https://hiliriset.kemdiktisaintek.go.id/",
  },
  {
    name: "SEMESTA",
    desc: "Pendanaan Sains & Teknologi",
    href: "https://semesta.kemdiktisaintek.go.id/",
  },
  {
    name: "PDKI",
    desc: "Pangkalan Data Kekayaan Intelektual",
    href: "https://pdki-indonesia.dgip.go.id/",
  },
  {
    name: "GARUDA",
    desc: "Garba Rujukan Digital",
    href: "https://garuda.kemdiktisaintek.go.id/",
  },
];

/* =========================================================
   BIDANG FOKUS RISET (8 prioritas)
   Sama dengan daftar di halaman Penelitian. `slug` dipakai untuk
   alamat daftar lengkap: /penelitian#daftar-<slug>.
   Kalau daftar di halaman Penelitian diubah, ubah juga di sini
   (idealnya dipindah ke satu file bersama, mis. src/data/focus.ts).
========================================================= */

const focusAreas: { title: string; slug: string; icon: LucideIcon }[] = [
  { title: "Ketahanan Pangan dan Pertanian", slug: "pangan", icon: Wheat },
  {
    title: "Transisi Energi, Material, dan Manufaktur",
    slug: "energi",
    icon: Zap,
  },
  {
    title: "Kesehatan dan Kemandirian Obat Nasional",
    slug: "kesehatan",
    icon: HeartPulse,
  },
  {
    title: "Rekayasa dan Teknologi Digital (AI, IoT, Semikonduktor)",
    slug: "digital",
    icon: Cpu,
  },
  { title: "Pertahanan dan Keamanan", slug: "pertahanan", icon: ShieldCheck },
  { title: "Kemaritiman", slug: "kemaritiman", icon: Anchor },
  { title: "Industri dan Hilirisasi", slug: "industri", icon: Factory },
  { title: "Kemandirian Sosial dan Budaya", slug: "sosial", icon: Users },
];

/* =========================================================
   ALUR PENGAJUAN
   Empat langkah singkat. PERLU DIKONFIRMASI ke P3M: isi dan urutan
   langkah di bawah adalah gambaran umum, sesuaikan dengan proses
   yang sebenarnya berlaku.
========================================================= */

const SIMP3M_URL = "https://simp3m.polibatam.ac.id/index.php?page=login";

const steps: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: "Ajukan Usulan",
    description:
      "Siapkan proposal sesuai panduan, lalu ajukan lewat SIMP3M pada masa pengusulan.",
    icon: ClipboardList,
  },
  {
    title: "Seleksi dan Review",
    description:
      "Proposal diperiksa secara administrasi dan substansi oleh reviewer. Hasilnya diumumkan lewat halaman Pengumuman.",
    icon: Search,
  },
  {
    title: "Kontrak dan Pelaksanaan",
    description:
      "Pengusul yang lolos melengkapi revisi proposal dan RAB, menandatangani kontrak, lalu melaksanakan kegiatan sesuai jadwal.",
    icon: WalletCards,
  },
  {
    title: "Monev, Laporan, dan Luaran",
    description:
      "Kirim laporan kemajuan, ikuti monev, serahkan laporan akhir beserta luaran sesuai skema, lalu ikuti seminar hasil.",
    icon: FileText,
  },
];

/* =========================================================
   PANDUAN & UNDUHAN
   Tambah dokumen baru (template proposal, template laporan, dll.)
   cukup dengan menambah satu objek di array ini.
========================================================= */

const documents: {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  isWebsite?: boolean;
}[] = [
  {
    title: "Rencana Strategis Penelitian",
    description: "Arah dan prioritas penelitian Polibatam periode 2021-2025.",
    href: "http://p2m.polibatam.ac.id/wp-content/uploads/2021/08/Renstra-Penelitian-2021-2025.pdf",
    icon: FileText,
  },
  {
    title: "Panduan Penelitian dan Pengabdian 2026",
    description:
      "Skema, persyaratan, dan ketentuan penelitian dan pengabdian kepada masyarakat.",
    href: "https://polbat-my.sharepoint.com/:b:/g/personal/p3m_polibatam_ac_id/IQAI9PcvgLjgQriZuVKH8eW8AX72_cv1jt0xpUUQW5m2tKc?e=pSyo2v",
    icon: BookOpen,
  },
    {
    title: "SIMP3M",
    description:
      "Sistem informasi P3M untuk mengajukan usulan dan mengelola kegiatan.",
    href: SIMP3M_URL,
    icon: ArrowUpRight,
    isWebsite: true,
  },
];

/* =========================================================
   HERO
   Satu tampilan saja (tanpa slide, tanpa gambar, tanpa ikon),
   isi rata tengah dengan latar gradasi hijau.

   ANIMASI HERO (tidak bergerak terus-menerus)
   - saat halaman dibuka: judul muncul kata demi kata, lalu teks
     dan tombol menyusul
   - saat di-scroll ke bawah: isi hero bergeser turun pelan sambil
     memudar (lihat useHeroScroll). Berhenti bergerak saat scroll
     berhenti.
   Semuanya otomatis mati bila pengguna memilih "kurangi animasi".
========================================================= */

const HERO = {
  eyebrow: "P3M Politeknik Negeri Batam",
  title: "Mendorong Riset, Inovasi, dan Dampak Nyata.",
  description:
    "Pusat Penelitian dan Pengabdian kepada Masyarakat Politeknik Negeri Batam mendukung pengembangan penelitian, inovasi, dan pengabdian kepada masyarakat.",
};

/* gradasi hero: halus dan satu arah, hijau tua di kiri atas makin
   terang ke kanan bawah. Lapisan kedua hanya menggelapkan bagian atas
   sedikit (juga gradasi lurus, bukan bercak) supaya teks putih navbar
   tetap terbaca. Terlihat penuh sejak halaman dibuka. */
const HERO_GRADIENT = [
  "linear-gradient(180deg, rgba(10,28,5,0.35) 0%, rgba(10,28,5,0) 45%)",
  "linear-gradient(135deg,#1B4010 0%,#2F5F1F 38%,#4C8E32 72%,#78B35A 100%)",
].join(", ");

/* mulai kata ke-4 ("Dampak Nyata.") judul hero berwarna emas.
   Kalau judul diganti, sesuaikan angkanya (dihitung dari 0). */
const HERO_ACCENT_FROM = 4;

const NEWS_INTERVAL = 6000;

/* =========================================================
   HELPER
========================================================= */

/* set CSS variable --d (delay animasi) tanpa error TypeScript */
const delayStyle = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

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

/* Pengguna yang mematikan animasi di perangkatnya:
   slide otomatis ikut dimatikan (slide tetap bisa diganti manual). */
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

/* Animasi hero yang mengikuti scroll.
   Mengisi variabel CSS --p (0 = hero di posisi awal, 1 = hero sudah
   terscroll habis) pada elemen hero. Nilainya langsung ditulis ke DOM
   (bukan state), jadi halaman tidak dirender ulang tiap scroll. */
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
        Math.max(window.scrollY / Math.max(el.offsetHeight, 1), 0),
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

/* =========================================================
   ANIMASI MUNCUL (satu gaya untuk semua elemen)
========================================================= */

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();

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

/* Angka berjalan naik saat terlihat */
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.4, "0px");
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setValue(to);
      return;
    }

    const duration = 1800;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(to * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);

  return (
    <span ref={ref} translate="no" className="notranslate">
      {`${value}${suffix}`}
    </span>
  );
}

/* Garis progres scroll di bagian paling atas halaman */
function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      const progress = max > 0 ? el.scrollTop / max : 0;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[60] h-[3px] w-full"
    >
      <div
        ref={barRef}
        className="h-full origin-left scale-x-0 bg-[#31551F]"
      />
    </div>
  );
}

/* =========================================================
   KOMPONEN KECIL
========================================================= */

/* garis hijau yang menyapu dari kiri saat kartu di-hover.
   Induknya harus punya class: group relative overflow-hidden */
function HoverLine() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[#31551F] to-[#8DC26F] transition-transform duration-500 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
    />
  );
}

/* Kata terakhir judul seksi diberi warna emas tua (senada dengan hero). */
function SectionTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  const words = title.split(" ");
  const last = words.pop();

  return (
    <Reveal className="mb-10 text-center md:mb-14">
      <h2 className="text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1F2A1A] sm:text-[30px] md:text-[34px]">
        {words.join(" ")} <span className="text-[#8A5A12]">{last}</span>
      </h2>

      {description && (
        <p className="mx-auto mt-3 max-w-[580px] text-[14px] leading-[1.75] text-[#5E6B58]">
          {description}
        </p>
      )}
    </Reveal>
  );
}

function PanelHeader({
  icon: Icon,
  title,
}: {
  icon: LucideIcon;
  title: string;
}) {
  return (
    <div className="mb-1 flex items-center gap-3 border-b border-[#D9E2D3] pb-4">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#31551F] to-[#76AA58] text-white">
        <Icon size={19} strokeWidth={1.8} />
      </span>
      <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1F2A1A]">
        {title}
      </h3>
    </div>
  );
}

/* pesan di dalam panel (memuat / gagal / kosong) */
function PanelMessage({ children }: { children: ReactNode }) {
  return (
    <p className="py-8 text-center text-[13px] leading-[1.8] text-[#5E6B58]">
      {children}
    </p>
  );
}

/* Foto berita: gambar dari Laravel, atau latar hijau kalau belum ada.
   Induknya harus relative dan punya ukuran. */
function NewsPhoto({
  src,
  alt,
  sizes,
  className = "",
  hidden = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  hidden?: boolean;
}) {
  if (!src) {
    return (
      <div
        aria-hidden
        className={`absolute inset-0 bg-gradient-to-br from-[#3F6B28] via-[#31551F] to-[#213B14] ${className}`}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      aria-hidden={hidden}
      fill
      unoptimized
      sizes={sizes}
      className={className}
    />
  );
}

/* Kartu layanan.
   Tautan internal memakai <Link>; tautan luar (mis. Jurnal) memakai
   <a> yang dibuka di tab baru dan diberi ikon panah miring.

   Padding: p-6 (mobile), p-5 di 860-1023px (3 kolom masih sempit),
   p-7 mulai 1024px. */
const serviceCardClass =
  "group relative flex w-full flex-col overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white p-6 transition-all duration-500 hover:-translate-y-1.5 hover:border-[#8DC26F] hover:shadow-[0_20px_44px_rgba(49,85,31,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F] min-[860px]:p-5 lg:p-7";

function ServiceCard({ service }: { service: Service }) {
  const Icon = service.icon;

  const content = (
    <>
      <HoverLine />

      <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#31551F] to-[#76AA58] text-white transition-all duration-500 group-hover:scale-110">
        <Icon size={26} strokeWidth={1.6} />
      </span>

      <h3 className="mt-5 text-[18px] font-semibold leading-snug tracking-[-0.01em] text-[#1F2A1A]">
        {service.title}
      </h3>

      <p className="mt-2 text-[13.5px] leading-[1.75] text-[#5E6B58]">
        {service.description}
      </p>

      <span className="mt-auto inline-flex items-center gap-0.5 pt-5 text-[13px] font-semibold text-[#31551F]">
        {service.external ? "Kunjungi Situs" : "Selengkapnya"}
        {service.external ? (
          <>
            <ArrowUpRight
              size={15}
              strokeWidth={2.2}
              aria-hidden
              className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
            <span className="sr-only"> (membuka tab baru)</span>
          </>
        ) : (
          <ChevronRight
            size={15}
            strokeWidth={2.2}
            aria-hidden
            className="transition-transform duration-300 group-hover:translate-x-1"
          />
        )}
      </span>
    </>
  );

  if (service.external) {
    return (
      <a
        href={service.href}
        target="_blank"
        rel="noopener noreferrer"
        className={serviceCardClass}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={service.href} className={serviceCardClass}>
      {content}
    </Link>
  );
}

/* =========================================================
   BERANDA
========================================================= */

export default function HomePage() {
  const reduceMotion = usePrefersReducedMotion();
  const heroRef = useHeroScroll<HTMLElement>(reduceMotion);

  /* DATA INFORMASI (dari API): berita, pengumuman, dan agenda */
  const [entries, setEntries] = useState<NewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState("");

  /* STATISTIK (dari API) */
  const [statsData, setStatsData] = useState<StatsData | null>(null);
  const [statsError, setStatsError] = useState(false);

  /* BERITA */
  const [newsTab, setNewsTab] = useState<NewsTab>("Semua");
  const [activeNews, setActiveNews] = useState(0);
  const [newsPaused, setNewsPaused] = useState(false);
  /* berita samping yang diklik user (null = belum ada yang diklik) */
  const [clickedNews, setClickedNews] = useState<number | null>(null);

  /* data sudah terurut terbaru di atas dari API */
  const announcements = entries.filter(
    (item) => item.category === ANNOUNCEMENT_CATEGORY
  );
  const agendas = entries.filter((item) => item.category === AGENDA_CATEGORY);

  /* Panel Pengumuman / Agenda disembunyikan kalau datanya kosong.
     Selama memuat atau saat gagal, panel tetap tampil supaya
     pengunjung melihat keterangannya. Kalau keduanya disembunyikan,
     seksinya ikut hilang. */
  const stillLoadingOrError = newsLoading || newsError !== "";
  const showAnnouncements = stillLoadingOrError || announcements.length > 0;
  const showAgendas = stillLoadingOrError || agendas.length > 0;
  const showAnnouncementSection = showAnnouncements || showAgendas;

  /* Berita Terbaru memuat SEMUA kategori, termasuk Pengumuman dan
     Agenda (keduanya juga tampil di panel masing-masing di bawah) */
  const filteredNews = entries
    .filter((item) => newsTab === "Semua" || item.category === newsTab)
    .slice(0, NEWS_LIMIT);

  const newsCount = filteredNews.length;
  const safeActiveNews = newsCount > 0 ? activeNews % newsCount : 0;

  /* daftar samping dibagi per halaman supaya semua berita bisa dijangkau */
  const sidePageStart =
    Math.floor(safeActiveNews / NEWS_PER_PAGE) * NEWS_PER_PAGE;
  const sideNews = filteredNews.slice(
    sidePageStart,
    sidePageStart + NEWS_PER_PAGE
  );

  /* teks di panel saat belum ada data */
  const panelEmptyText = (name: string) =>
    newsLoading
      ? "Memuat..."
      : newsError
        ? "Data gagal dimuat."
        : `Belum ada ${name}.`;

  /* AMBIL DATA INFORMASI DARI API */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/informasi`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (!res.ok) throw new Error(`Kode ${res.status}`);

        const json = await res.json();

        if (!cancelled) {
          setEntries(((json.data ?? []) as ApiInformation[]).map(newsFromApi));
          setNewsError("");
        }
      } catch {
        if (!cancelled) setNewsError("Berita gagal dimuat.");
      } finally {
        if (!cancelled) setNewsLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  /* AMBIL STATISTIK DARI API */
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/statistik`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (!res.ok) throw new Error(`Kode ${res.status}`);

        const json = await res.json();

        if (!cancelled) {
          setStatsData(json.data as StatsData);
          setStatsError(false);
        }
      } catch {
        if (!cancelled) setStatsError(true);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  /* AUTO SLIDE BERITA (berhenti saat kursor di area berita
     atau saat pengguna memilih animasi dikurangi) */
  useEffect(() => {
    if (newsPaused || reduceMotion || newsCount < 2) return;

    const timer = setTimeout(() => {
      setActiveNews((current) => (current + 1) % newsCount);
      setClickedNews(null);
    }, NEWS_INTERVAL);

    return () => clearTimeout(timer);
  }, [newsPaused, reduceMotion, activeNews, newsCount]);

  const changeNewsTab = (tab: NewsTab) => {
    setNewsTab(tab);
    setActiveNews(0);
    setClickedNews(null);
  };

  const previousNews = () => {
    if (newsCount === 0) return;
    setActiveNews((current) => (current - 1 + newsCount) % newsCount);
    setClickedNews(null);
  };

  const nextNews = () => {
    if (newsCount === 0) return;
    setActiveNews((current) => (current + 1) % newsCount);
    setClickedNews(null);
  };

  /* klik berita samping -> tampil di berita utama + diberi highlight hijau */
  const selectNews = (globalIndex: number) => {
    setActiveNews(globalIndex);
    setClickedNews(globalIndex);
  };

  const featuredNews = filteredNews[safeActiveNews];

  return (
    <main
      className={`${poppins.className} -mt-[72px] overflow-x-hidden bg-white text-[#1F2A1A] antialiased`}
    >
      <ScrollProgress />

      {/* =====================================================
          HERO
          sederhana: rata tengah, gradasi hijau, tanpa gambar dan ikon.
          pt-[72px] = tinggi navbar (main digeser naik 72px supaya
          hero ada di belakang navbar yang transparan)
      ===================================================== */}

      <section
        ref={heroRef}
        className="hero-bg relative overflow-hidden pt-[72px] text-white"
        style={{ backgroundImage: HERO_GRADIENT }}
      >
        <div className="hero-content relative z-10 mx-auto flex min-h-[540px] max-w-[1120px] flex-col items-center justify-center px-5 pb-20 pt-12 text-center md:min-h-[600px] md:px-7">
          <p
            className="timbul mb-5 text-[12px] font-medium uppercase tracking-[0.18em] text-[#F5C96B]"
            style={delayStyle(0)}
          >
            {HERO.eyebrow}
          </p>

          {/* judul muncul kata demi kata */}
          <h1 className="max-w-[780px] text-[32px] font-medium leading-[1.25] tracking-[-0.02em] [text-wrap:balance] sm:text-[40px] md:text-[48px]">
            {HERO.title.split(" ").map((word, index) => (
              <span key={`${word}-${index}`}>
                <span
                  className={`kata ${index >= HERO_ACCENT_FROM ? "text-[#F5C96B]" : ""}`}
                  style={delayStyle(120 + index * 80)}
                >
                  {word}
                </span>{" "}
              </span>
            ))}
          </h1>

          <p
            className="timbul mt-6 max-w-[800px] text-[14px] leading-[1.8] text-white/90 [text-shadow:0_1px_12px_rgba(12,32,6,0.35)] sm:text-[15px]"
            style={delayStyle(620)}
          >
            {HERO.description}
          </p>

          <div
            className="timbul mt-10 flex flex-wrap items-center justify-center gap-3"
            style={delayStyle(760)}
          >
            <Link
              href="/profil"
              className="inline-flex items-center rounded-md bg-[#F5C96B] px-8 py-3 text-[13.5px] font-semibold text-[#2B2108] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FFD985] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Profil Selengkapnya
            </Link>

            <a
              href="#layanan"
              className="inline-flex items-center rounded-md border border-white/60 px-8 py-3 text-[13.5px] font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:text-[#31551F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Lihat Layanan
            </a>
          </div>
        </div>
      </section>

      {/* =====================================================
          LAYANAN UTAMA
          grid: 1 kolom (< 640px), 2 kolom (640-859px),
          3 kolom (>= 860px)
      ===================================================== */}

      <section id="layanan" className="scroll-mt-24 bg-[#EEF5E8] py-20 md:py-28">
        <div className="mx-auto max-w-[1120px] px-5 md:px-7">
          <SectionTitle
            title="Layanan Utama"
            description="Layanan P3M Politeknik Negeri Batam untuk mendukung penelitian, pengabdian, publikasi, jurnal ilmiah, pengelolaan kekayaan intelektual, dan informasi kegiatan."
          />

          {/* Grid otomatis: kolom selebar minimal 280px, sisanya dibagi rata.
              Container 1120px -> 3 kolom, tablet -> 2 kolom, HP -> 1 kolom.
              Tidak bergantung pada breakpoint Tailwind atau ukuran font
              browser, jadi hasilnya sama di Chrome dan Edge. */}
          <div
            className="grid gap-5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
            }}
          >
            {services.map((service, index) => (
              <Reveal key={service.href} delay={index * 100} className="flex">
                <ServiceCard service={service} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================
          STATISTIK
          grid otomatis: 5 statistik dalam satu baris di layar lebar
      ===================================================== */}

      <section
        className="relative overflow-hidden bg-[#31551F] py-14 text-white md:py-16"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#8DC26F]/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#8DC26F]/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-[1120px] px-5 md:px-7">
          {/* Grid otomatis: 5 statistik muat satu baris selama wadah
              minimal sekitar 660px (laptop dan desktop). Di HP otomatis
              turun jadi 2 kolom. Tidak bergantung pada breakpoint. */}
          <div
            className="grid gap-x-4 gap-y-10"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            }}
          >
            {statCards.map((stat, index) => {
              const Icon = stat.icon;

              return (
                <Reveal
                  key={stat.label}
                  delay={index * 90}
                  className="text-center"
                >
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/10 text-[#CFE8BF]">
                    <Icon size={22} strokeWidth={1.6} />
                  </span>
                  <p className="mt-4 text-[30px] font-bold leading-none tracking-[-0.02em] tabular-nums md:text-[36px]">
                    {statsError ? "-" : <Counter to={statsData?.[stat.key] ?? 0} />}
                  </p>
                  <p className="mt-2 text-[12.5px] font-medium text-white/75">
                    {stat.label}
                  </p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================
          BERITA TERBARU
          kartu, chip, dan tombol disamakan dengan halaman Informasi.
          Memuat semua kategori, termasuk Pengumuman dan Agenda.
      ===================================================== */}

      <section className="bg-white py-20 md:py-24">
        <div className="mx-auto max-w-[1120px] px-5 md:px-7">
          {/* HEADER: judul kiri, tombol kanan */}
          <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1F2A1A] sm:text-[30px] md:text-[34px]">
                Berita <span className="text-[#8A5A12]">Terbaru</span>
              </h2>
              <p className="mt-2 max-w-[520px] text-[14px] leading-[1.75] text-[#5E6B58]">
                Informasi terbaru mengenai kegiatan, program, pengumuman, dan
                perkembangan P3M Politeknik Negeri Batam.
              </p>
            </div>

            <Link
              href="/informasi"
              className="group inline-flex items-center gap-2 rounded-xl border border-[#D9E2D3] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#31551F] transition-all duration-300 hover:border-[#31551F] hover:bg-[#31551F] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
            >
              Semua Berita
              <ArrowRight
                size={15}
                strokeWidth={2}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </Reveal>

          {/* TAB KATEGORI */}
          <Reveal delay={60} className="mb-6 flex flex-wrap gap-2">
            {newsTabs.map((tab) => {
              const isActive = newsTab === tab;

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => changeNewsTab(tab)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[12px] font-medium transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F] ${
                    isActive
                      ? "border-[#31551F] bg-[#31551F] text-white"
                      : "border-[#D9E2D3] bg-white text-[#4A5646] hover:border-[#31551F] hover:text-[#31551F]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </Reveal>

          {featuredNews ? (
            <Reveal delay={100}>
              <div
                className="grid gap-5 lg:grid-cols-[1.75fr_1fr] lg:items-stretch"
                onMouseEnter={() => setNewsPaused(true)}
                onMouseLeave={() => setNewsPaused(false)}
              >
                {/* ---------- BERITA UTAMA ---------- */}
                <div className="relative min-h-[360px] overflow-hidden rounded-2xl border border-[#D9E2D3] bg-[#213B14] shadow-[0_8px_30px_rgba(31,42,26,0.08)] lg:min-h-[420px]">
                  {filteredNews.map((item, index) => (
                    <NewsPhoto
                      key={item.id}
                      src={item.image}
                      alt={item.title}
                      hidden={index !== safeActiveNews}
                      sizes="(max-width: 1024px) 100vw, 62vw"
                      className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${
                        index === safeActiveNews ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  ))}

                  {/* gradasi hijau gelap supaya teks selalu terbaca,
                      termasuk di atas gambar yang berisi tulisan */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F1E08] via-[#0F1E08]/75 via-45% to-[#0F1E08]/10" />

                  {/* BADGE TERBARU (gaya chip Informasi) */}
                  {safeActiveNews === 0 && (
                    <span className="absolute left-4 top-4 z-10 inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#31551F] shadow-sm backdrop-blur-sm">
                      Terbaru
                    </span>
                  )}

                  {/* PANAH */}
                  {newsCount > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={previousNews}
                        aria-label="Berita sebelumnya"
                        className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/15 text-white backdrop-blur-md transition-colors duration-300 hover:bg-white hover:text-[#31551F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        <ArrowLeft size={16} strokeWidth={2} />
                      </button>

                      <button
                        type="button"
                        onClick={nextNews}
                        aria-label="Berita berikutnya"
                        className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/15 text-white backdrop-blur-md transition-colors duration-300 hover:bg-white hover:text-[#31551F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        <ArrowRight size={16} strokeWidth={2} />
                      </button>
                    </>
                  )}

                  {/* TEKS */}
                  <div
                    key={`${newsTab}-${safeActiveNews}`}
                    className="absolute inset-x-0 bottom-0 z-10 p-5 pb-6 text-white md:px-14 md:pb-7"
                  >
                    <div
                      className="timbul flex items-center gap-3"
                      style={delayStyle(0)}
                    >
                      {/* chip kategori: sama dengan halaman Informasi */}
                      <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#31551F] shadow-sm backdrop-blur-sm">
                        {featuredNews.category}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white/90">
                        <CalendarDays size={14} strokeWidth={1.8} />
                        {featuredNews.date}
                      </span>
                    </div>

                    <h3
                      className="timbul mt-3 line-clamp-2 max-w-[600px] text-[19px] font-semibold leading-[1.35] tracking-[-0.015em] text-white [text-shadow:0_2px_14px_rgba(8,20,4,0.6)] md:text-[24px]"
                      style={delayStyle(90)}
                    >
                      {featuredNews.title}
                    </h3>

                    {featuredNews.excerpt && (
                      <p
                        className="timbul mt-2 line-clamp-2 max-w-[560px] text-[13px] leading-[1.7] text-white/85 [text-shadow:0_1px_10px_rgba(8,20,4,0.6)]"
                        style={delayStyle(170)}
                      >
                        {featuredNews.excerpt}
                      </p>
                    )}

                    <div className="timbul mt-4" style={delayStyle(250)}>
                      {/* tombol baca: teks + lingkaran panah, sama dengan footer kartu Informasi */}
                      <Link
                        href={detailHref(featuredNews.id)}
                        className="group inline-flex items-center gap-3 rounded-full bg-white py-1.5 pl-5 pr-1.5 text-[12.5px] font-semibold text-[#31551F] shadow-lg shadow-black/15 transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        Baca Selengkapnya
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF4EA] text-[#31551F] transition-all duration-300 group-hover:bg-[#31551F] group-hover:text-white">
                          <ArrowRight
                            size={15}
                            strokeWidth={2}
                            className="transition-transform duration-300 group-hover:translate-x-0.5"
                          />
                        </span>
                      </Link>
                    </div>
                  </div>

                  {/* TITIK INDIKATOR */}
                  {newsCount > 1 && (
                    <div className="absolute bottom-6 right-14 z-10 hidden items-center gap-1.5 md:flex">
                      {filteredNews.map((item, index) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveNews(index);
                            setClickedNews(null);
                          }}
                          aria-label={`Berita ${index + 1}`}
                          aria-current={index === safeActiveNews}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            index === safeActiveNews
                              ? "w-5 bg-white"
                              : "w-1.5 bg-white/50 hover:bg-white/80"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* ---------- DAFTAR BERITA SAMPING ---------- */}
                <div
                  key={`${newsTab}-${sidePageStart}`}
                  className="flex flex-col gap-3"
                >
                  {sideNews.map((item, i) => {
                    const globalIndex = sidePageStart + i;
                    /* highlight hijau hanya muncul setelah item ini diklik */
                    const isSelected = clickedNews === globalIndex;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectNews(globalIndex)}
                        aria-pressed={isSelected}
                        className={`timbul group relative flex min-h-[88px] w-full flex-1 items-center gap-3.5 overflow-hidden rounded-2xl border p-3 text-left shadow-[0_4px_18px_rgba(31,42,26,0.04)] transition-all duration-500 hover:-translate-y-1 hover:border-[#8DC26F] hover:shadow-[0_16px_36px_rgba(49,85,31,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F] ${
                          isSelected
                            ? "border-[#31551F] bg-[#EEF4EA]"
                            : "border-[#D9E2D3] bg-white"
                        }`}
                        style={delayStyle(i * 70)}
                      >
                        <div className="relative h-[68px] w-[88px] shrink-0 overflow-hidden rounded-xl bg-[#EEF4EA]">
                          <NewsPhoto
                            src={item.image}
                            alt={item.title}
                            sizes="90px"
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 text-[11px] font-medium text-[#5E6B58]">
                            <span className="font-semibold text-[#3F6B28]">
                              {item.category}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays
                                size={12}
                                strokeWidth={1.8}
                                className="text-[#3F6B28]"
                              />
                              {item.date}
                            </span>
                          </p>
                          <h4
                            className={`mt-1 line-clamp-2 text-[13px] font-semibold leading-[1.45] transition-colors duration-300 group-hover:text-[#31551F] ${
                              isSelected ? "text-[#31551F]" : "text-[#1F2A1A]"
                            }`}
                          >
                            {item.title}
                          </h4>
                        </div>

                        {/* lingkaran panah: sama dengan kartu Informasi */}
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 group-hover:bg-[#31551F] group-hover:text-white ${
                            isSelected
                              ? "bg-[#31551F] text-white"
                              : "bg-[#EEF4EA] text-[#31551F]"
                          }`}
                        >
                          <ArrowRight
                            size={15}
                            strokeWidth={2}
                            className="transition-transform duration-300 group-hover:translate-x-0.5"
                          />
                        </span>

                        {/* sapuan warna saat hover */}
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[#31551F] to-[#8DC26F] transition-transform duration-500 group-hover:scale-x-100"
                        />
                      </button>
                    );
                  })}

                  <Link
                    href="/informasi"
                    className="group inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#B9CBB0] px-4 py-3 text-[13px] font-semibold text-[#31551F] transition-all duration-300 hover:border-solid hover:border-[#31551F] hover:bg-[#31551F] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
                  >
                    Lihat Semua Berita
                    <ArrowRight
                      size={15}
                      strokeWidth={2}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </Link>
                </div>
              </div>
            </Reveal>
          ) : (
            <p className="text-[14px] text-[#5E6B58]">
              {newsLoading
                ? "Memuat berita..."
                : newsError
                  ? newsError
                  : entries.length === 0
                    ? "Belum ada berita."
                    : "Belum ada berita pada kategori ini."}
            </p>
          )}
        </div>
      </section>

      {/* =====================================================
          PENGUMUMAN & AGENDA KEGIATAN
          data dari Informasi (kategori "Pengumuman" dan "Agenda")
          disusun atas-bawah: Pengumuman, lalu Agenda.
          Panel yang datanya kosong disembunyikan; kalau keduanya
          kosong, seluruh seksi ikut hilang.
      ===================================================== */}

      {showAnnouncementSection && (
        <section className="bg-[#EEF5E8] py-20 md:py-28">
          <div className="mx-auto max-w-[1120px] px-5 md:px-7">
            <SectionTitle
              title="Pengumuman & Agenda"
              description="Pengumuman resmi dan agenda kegiatan terbaru dari P3M Politeknik Negeri Batam."
            />

            <div className="flex flex-col gap-6 lg:gap-8">
              {/* PENGUMUMAN */}
              {showAnnouncements && (
                <Reveal>
                  <div className="rounded-2xl border border-[#D9E2D3] bg-white p-6 shadow-[0_8px_30px_rgba(31,42,26,0.05)] md:p-8">
                    <PanelHeader icon={Megaphone} title="Pengumuman" />

                    {announcements.length > 0 ? (
                      <div>
                        {announcements
                          .slice(0, ANNOUNCEMENT_LIMIT)
                          .map((item, index) => (
                            <Reveal key={item.id} delay={index * 80}>
                              <Link
                                href={detailHref(item.id)}
                                className="group flex items-center gap-4 border-b border-[#E7EDE3] py-4 last:border-b-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
                              >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#31551F] text-[12.5px] font-semibold text-white transition-transform duration-300 group-hover:scale-105">
                                  {String(index + 1).padStart(2, "0")}
                                </span>

                                <span className="min-w-0 flex-1">
                                  <span className="line-clamp-2 block text-[13.5px] font-medium leading-snug text-[#2F3B2A] transition-colors duration-300 group-hover:text-[#31551F]">
                                    {item.title}
                                  </span>
                                  <span className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-[#5E6B58]">
                                    <CalendarDays
                                      size={12}
                                      strokeWidth={1.8}
                                      aria-hidden
                                      className="text-[#3F6B28]"
                                    />
                                    {item.date}
                                  </span>
                                </span>

                                <ChevronRight
                                  size={18}
                                  strokeWidth={2}
                                  aria-hidden
                                  className="shrink-0 text-[#A3AE9E] transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#31551F]"
                                />
                              </Link>
                            </Reveal>
                          ))}
                      </div>
                    ) : (
                      <PanelMessage>
                        {panelEmptyText("pengumuman")}
                      </PanelMessage>
                    )}

                    {announcements.length > ANNOUNCEMENT_LIMIT && (
                      <Link
                        href="/informasi#pengumuman-agenda"
                        className="group mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#31551F] transition-colors duration-300 hover:text-[#3F6B28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#31551F]"
                      >
                        Lihat semua pengumuman
                        <ArrowRight
                          size={15}
                          strokeWidth={2}
                          aria-hidden
                          className="transition-transform duration-300 group-hover:translate-x-1"
                        />
                      </Link>
                    )}
                  </div>
                </Reveal>
              )}

              {/* AGENDA KEGIATAN */}
              {showAgendas && (
                <Reveal delay={80}>
                  <div className="rounded-2xl border border-[#D9E2D3] bg-white p-6 shadow-[0_8px_30px_rgba(31,42,26,0.05)] md:p-8">
                    <PanelHeader icon={CalendarDays} title="Agenda Kegiatan" />

                    {agendas.length > 0 ? (
                      <div>
                        {agendas.slice(0, AGENDA_LIMIT).map((item, index) => (
                          <Reveal key={item.id} delay={index * 80}>
                            <Link
                              href={detailHref(item.id)}
                              className="group flex items-center gap-4 border-b border-[#E7EDE3] py-4 last:border-b-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
                            >
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4EA] text-[#31551F] transition-colors duration-300 group-hover:bg-[#31551F] group-hover:text-white">
                                <CalendarDays size={18} strokeWidth={1.8} />
                              </span>

                              <span className="min-w-0 flex-1">
                                <span className="line-clamp-2 block text-[13.5px] font-medium leading-snug text-[#2F3B2A] transition-colors duration-300 group-hover:text-[#31551F]">
                                  {item.title}
                                </span>
                                <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] leading-5 text-[#5E6B58]">
                                  <span className="rounded-md bg-[#EEF4EA] px-2 py-0.5 font-medium text-[#3F6B28]">
                                    {item.date}
                                  </span>
                                  {item.excerpt && (
                                    <span className="line-clamp-1">
                                      {item.excerpt}
                                    </span>
                                  )}
                                </span>
                              </span>

                              <ChevronRight
                                size={18}
                                strokeWidth={2}
                                aria-hidden
                                className="shrink-0 text-[#A3AE9E] transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#31551F]"
                              />
                            </Link>
                          </Reveal>
                        ))}
                      </div>
                    ) : (
                      <PanelMessage>{panelEmptyText("agenda")}</PanelMessage>
                    )}

                    {agendas.length > AGENDA_LIMIT && (
                      <Link
                        href="/informasi#pengumuman-agenda"
                        className="group mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#31551F] transition-colors duration-300 hover:text-[#3F6B28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#31551F]"
                      >
                        Lihat semua agenda
                        <ArrowRight
                          size={15}
                          strokeWidth={2}
                          aria-hidden
                          className="transition-transform duration-300 group-hover:translate-x-1"
                        />
                      </Link>
                    )}
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          BIDANG FOKUS RISET
          8 prioritas riset. Tiap kartu membuka daftar penelitian
          bidang itu di halaman Penelitian (/penelitian#daftar-<slug>).
          grid: 2 kolom (HP), 4 kolom (>= 768px)
      ===================================================== */}

      <section id="bidang-fokus" className="scroll-mt-24 bg-white py-20 md:py-28">
        <div className="mx-auto max-w-[1120px] px-5 md:px-7">
          <SectionTitle
            title="Bidang Fokus Riset"
            description="Delapan bidang prioritas penelitian Politeknik Negeri Batam. Pilih salah satu untuk melihat penelitiannya."
          />

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {focusAreas.map((area, index) => {
              const Icon = area.icon;

              return (
                <Reveal
                  key={area.slug}
                  delay={(index % 4) * 80}
                  className="flex"
                >
                  <Link
                    href={`/penelitian#daftar-${area.slug}`}
                    className="group relative flex w-full flex-col items-start overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white p-5 transition-all duration-500 hover:-translate-y-1.5 hover:border-[#8DC26F] hover:shadow-[0_20px_44px_rgba(49,85,31,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F] md:p-6"
                  >
                    <HoverLine />
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#31551F] to-[#76AA58] text-white transition-all duration-500 group-hover:scale-110">
                      <Icon size={24} strokeWidth={1.6} aria-hidden />
                    </span>

                    <h3 className="mt-4 text-[14px] font-semibold leading-[1.5] text-[#1F2A1A] transition-colors duration-300 group-hover:text-[#31551F] md:text-[14.5px]">
                      {area.title}
                    </h3>

                    <span className="mt-auto inline-flex items-center gap-0.5 pt-4 text-[12.5px] font-semibold text-[#31551F]">
                      Lihat penelitian
                      <ChevronRight
                        size={14}
                        strokeWidth={2.2}
                        aria-hidden
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================
          ALUR PENGAJUAN
          4 langkah dari usulan sampai laporan. Isi langkah perlu
          dikonfirmasi ke P3M (lihat catatan di bagian DATA).
          grid: 1 kolom (HP), 2 kolom (>= 640px), 4 kolom (>= 1024px)
      ===================================================== */}

      <section id="alur" className="scroll-mt-24 bg-[#EEF5E8] py-20 md:py-28">
        <div className="mx-auto max-w-[1120px] px-5 md:px-7">
          <SectionTitle
            title="Alur Pengajuan"
            description="Empat tahap sederhana dari pengajuan usulan penelitian atau pengabdian sampai pelaporan hasil."
          />

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => {
              const Icon = step.icon;

              return (
                <Reveal key={step.title} delay={index * 100} className="flex">
                  <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white p-6 transition-all duration-500 hover:-translate-y-1.5 hover:border-[#8DC26F] hover:shadow-[0_20px_44px_rgba(49,85,31,0.14)] md:p-7">
                    <HoverLine />
                    {/* nomor langkah */}
                    <span
                      aria-hidden
                      className="absolute right-5 top-4 text-[40px] font-bold leading-none tracking-[-0.04em] text-[#E0EDD8]"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#31551F] to-[#76AA58] text-white transition-transform duration-500 group-hover:scale-110">
                      <Icon size={22} strokeWidth={1.7} aria-hidden />
                    </span>

                    <p className="mt-5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#8A5A12]">
                      Langkah {index + 1}
                    </p>

                    <h3 className="mt-1.5 text-[17px] font-semibold leading-snug tracking-[-0.01em] text-[#1F2A1A]">
                      {step.title}
                    </h3>

                    <p className="mt-2 text-[13.5px] leading-[1.75] text-[#5E6B58]">
                      {step.description}
                    </p>
                  </article>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={150} className="mt-10 flex justify-center">
            <a
              href={SIMP3M_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 rounded-md bg-[#31551F] px-7 py-3 text-[13.5px] font-semibold text-white shadow-[0_8px_22px_rgba(49,85,31,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#3F6B28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
            >
              Buka SIMP3M
              <ArrowUpRight
                size={16}
                strokeWidth={2.2}
                aria-hidden
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
              <span className="sr-only"> (membuka tab baru)</span>
            </a>
          </Reveal>
        </div>
      </section>

      {/* =====================================================
          PANDUAN & UNDUHAN
          dokumen yang paling sering dicari. Tambah dokumen baru
          lewat array `documents` di bagian DATA.
          grid otomatis: kolom minimal 280px
      ===================================================== */}

      <section id="panduan" className="scroll-mt-24 bg-white py-20 md:py-28">
        <div className="mx-auto max-w-[1120px] px-5 md:px-7">
          <SectionTitle
            title="Panduan & Unduhan"
            description="Dokumen dan tautan yang sering dibutuhkan dosen dan peneliti."
          />

          <div
            className="grid gap-5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
            }}
          >
            {documents.map((doc, index) => {
              const Icon = doc.icon;

              return (
                <Reveal key={doc.title} delay={index * 100} className="flex">
                  <a
                    href={doc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative flex w-full items-start gap-4 overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white p-5 transition-all duration-500 hover:-translate-y-1.5 hover:border-[#8DC26F] hover:shadow-[0_20px_44px_rgba(49,85,31,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F] md:p-6"
                  >
                    <HoverLine />
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#31551F] to-[#76AA58] text-white transition-all duration-500 group-hover:scale-110">
                      <Icon size={22} strokeWidth={1.6} aria-hidden />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-[15.5px] font-semibold leading-snug text-[#1F2A1A] transition-colors duration-300 group-hover:text-[#31551F]">
                        {doc.title}
                      </span>

                      <span className="mt-1.5 block text-[13px] leading-[1.7] text-[#5E6B58]">
                        {doc.description}
                      </span>

                      <span className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#31551F]">
  {doc.isWebsite ? (
    <ArrowUpRight size={14} strokeWidth={2} aria-hidden />
  ) : (
    <Download size={14} strokeWidth={2} aria-hidden />
  )}
  {doc.isWebsite ? "Buka website" : "Buka dokumen"}
  <span className="sr-only"> (membuka tab baru)</span>
</span>
                    </span>
                  </a>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================
          AKSES CEPAT
          grid: 1 kolom, 2 kolom (>= 640px), 3 kolom (>= 860px)
          6 tautan = 2 baris x 3 kolom di layar lebar
      ===================================================== */}

      <section className="bg-[#EEF5E8] py-20 md:py-28">
        <div className="mx-auto max-w-[1120px] px-5 md:px-7">
          <SectionTitle
            title="Akses Cepat"
            description="Tautan ke platform penelitian dan publikasi yang sering digunakan sivitas akademika."
          />

          <div className="grid grid-flow-col grid-rows-3 grid-cols-2 gap-4">
            {quickLinks.map((link, index) => (
              <Reveal key={link.name} delay={(index % 3) * 90}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 rounded-xl border border-[#D9E2D3] bg-white px-5 py-4 transition-all duration-300 hover:-translate-y-1 hover:border-[#31551F] hover:bg-[#31551F] hover:shadow-[0_14px_32px_rgba(49,85,31,0.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
                >
                  <span>
                    <span className="block text-[14px] font-semibold text-[#1F2A1A] transition-colors duration-300 group-hover:text-white">
                      {link.name}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] text-[#5E6B58] transition-colors duration-300 group-hover:text-white/75">
                      {link.desc}
                    </span>
                  </span>

                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF4EA] text-[#31551F] transition-all duration-300 group-hover:bg-white/15 group-hover:text-white">
                    <ArrowUpRight
                      size={17}
                      strokeWidth={2}
                      className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================
          ANIMASI
      ===================================================== */}

      <style>{`
        html {
          scroll-behavior: smooth;

          /* kunci ukuran dasar rem = 16px. Padding, ikon, dan jarak di
             Tailwind memakai rem, sedangkan teks memakai px. Tanpa ini,
             browser dengan pengaturan font besar (mis. Chrome "Large")
             membuat kartu dan jarak membesar sementara teks tetap. */
          font-size: 16px;
        }

        /* animasi "timbul": muncul dari bawah (hero saat halaman dibuka,
           berita saat berita berganti) */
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