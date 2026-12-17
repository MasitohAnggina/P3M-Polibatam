"use client";

import { Poppins } from "next/font/google";
import {
  createContext,
  useContext,
  useId,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  Download,
  FlaskConical,
  Handshake,
  Image as ImageIcon,
  Layers,
  LineChart,
  ListChecks,
  Loader2,
  PieChart,
  RotateCcw,
  Table,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

/* =========================================================
   KONSTANTA
   Gaya mengikuti halaman Penelitian: hijau sebagai warna utama,
   kartu putih dengan garis atas berwarna dan kotak ikon, judul bagian
   dengan kata terakhir berwarna hijau muda, latar bagian bergantian
   putih dan #EEF5E8.
   Teks #1F2A1A | muted #5E6B58 | garis #D9E2D3 | hijau #31551F
   | hijau medium #3F6B28 | hijau aksen #4C8E32 | hijau muda #CDEBB5.
   Grafik hanya memakai variasi hijau.
========================================================= */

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

/* warna aksen kartu (sama dengan halaman Penelitian) */
type Tone = {
  soft: string; // latar lembut (kotak ikon)
  text: string; // teks / ikon berwarna
  solid: string; // warna pekat (garis atas kartu)
  hoverBorder: string;
};

const tones: Record<
  | "emerald"
  | "sky"
  | "amber"
  | "blue"
  | "rose"
  | "violet"
  | "orange"
  | "cyan"
  | "lime"
  | "fuchsia",
  Tone
> = {
  emerald: {
    soft: "bg-[#E3EEDC]",
    text: "text-[#31551F]",
    solid: "bg-[#31551F]",
    hoverBorder: "hover:border-[#31551F]",
  },
  sky: {
    soft: "bg-[#E0EFE8]",
    text: "text-[#1F5C45]",
    solid: "bg-[#1F5C45]",
    hoverBorder: "hover:border-[#1F5C45]",
  },
  amber: {
    soft: "bg-[#EAF3E4]",
    text: "text-[#4C7A34]",
    solid: "bg-[#4C7A34]",
    hoverBorder: "hover:border-[#4C7A34]",
  },
  blue: {
    soft: "bg-[#E2F0E9]",
    text: "text-[#2B6148]",
    solid: "bg-[#2B6148]",
    hoverBorder: "hover:border-[#2B6148]",
  },
  rose: {
    soft: "bg-[#E7F0E1]",
    text: "text-[#3F6B28]",
    solid: "bg-[#3F6B28]",
    hoverBorder: "hover:border-[#3F6B28]",
  },
  violet: {
    soft: "bg-[#DFEBE4]",
    text: "text-[#24503A]",
    solid: "bg-[#24503A]",
    hoverBorder: "hover:border-[#24503A]",
  },
  orange: {
    soft: "bg-[#ECF3DF]",
    text: "text-[#557A2A]",
    solid: "bg-[#557A2A]",
    hoverBorder: "hover:border-[#557A2A]",
  },
  cyan: {
    soft: "bg-[#DEF0EA]",
    text: "text-[#1F6650]",
    solid: "bg-[#1F6650]",
    hoverBorder: "hover:border-[#1F6650]",
  },
  lime: {
    soft: "bg-[#E9F1DC]",
    text: "text-[#476B22]",
    solid: "bg-[#476B22]",
    hoverBorder: "hover:border-[#476B22]",
  },
  fuchsia: {
    soft: "bg-[#E4F1E5]",
    text: "text-[#356B3A]",
    solid: "bg-[#356B3A]",
    hoverBorder: "hover:border-[#356B3A]",
  },
};

/* warna seri grafik: hijau tua, hijau muda, hijau laut, hijau limau
   (dibuat berbeda jelas satu sama lain, tetap satu keluarga hijau) */
const SERIES = ["#31551F", "#8DC26F", "#2E8B73", "#A7B83A"];

/* warna donat / batang bervariasi (7 warna = PRODI_PAGE_SIZE, jadi
   tiap halaman prodi tidak punya irisan berwarna kembar) */
const PIE_COLORS = [
  "#31551F",
  "#8DC26F",
  "#1F6650",
  "#4C8E32",
  "#B7D6A5",
  "#24503A",
  "#A5D08A",
];

const PRODI_PAGE_SIZE = 7;
const CHART_PAGE_WINDOW = 5;
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

/* class yang dipakai berulang */
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]";
const fieldCls =
  "rounded-xl border border-[#D9E2D3] bg-white text-[#1F2A1A] outline-none transition-all duration-300 hover:border-[#31551F] focus:border-[#31551F] focus:ring-2 focus:ring-[#E3EEDC]";
const pageBtn =
  "flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9E2D3] bg-white text-[#31551F] transition-all duration-300 hover:border-[#31551F] hover:bg-[#31551F] hover:text-white disabled:pointer-events-none disabled:opacity-40";
const toolbarButton = `flex h-8 w-8 items-center justify-center rounded-lg text-[#31551F] transition-colors duration-300 enabled:hover:bg-[#E3EEDC] ${focusRing} disabled:cursor-not-allowed disabled:opacity-40`;
const th =
  "whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-white";
const td = "whitespace-nowrap px-4 py-3 text-[12.5px] text-[#2F3B2A]";

/* =========================================================
   CONTEXT, TANGGAL, BAHASA UNDUHAN
   Google Translate hanya mengubah teks di layar. PNG dan CSV dibuat
   dari kode, jadi diterjemahkan lewat: 1) terjemahan dari database,
   2) kamus EN di bawah, 3) teks asli. Aktif kalau cookie googtrans
   = /id/en.
========================================================= */

const UpdatedAtContext = createContext("");
const TranslationsContext = createContext<Record<string, string>>({});

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/* "2026-10-14" -> "14 Oktober 2026" (tanpa Intl, anti hydration error) */
function formatDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day || month < 1 || month > 12) return iso;

  return `${String(day).padStart(2, "0")} ${MONTH_NAMES[month - 1]} ${year}`;
}

function isEnglish() {
  if (typeof document === "undefined") return false;

  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/);

  return !!match && decodeURIComponent(match[1]) === "/id/en";
}

const EN: Record<string, string> = {
  "Total Penelitian, Pengabdian, Publikasi dan HKI":
    "Total Research, Community Service, Publications and IPR",
  "Penelitian, Pengabdian, Publikasi dan HKI Jurusan":
    "Research, Community Service, Publications and IPR by Department",
  "Grafik Persentase Partisipasi Dosen":
    "Lecturer Participation Percentage Chart",
  "Total Penelitian, Pengabdian, Publikasi Per Tahun":
    "Total Research, Community Service, Publications Per Year",
  "Perbandingan Penelitian Per Tahun": "Research Comparison Per Year",
  "Perbandingan Publikasi Ilmiah Per Tahun":
    "Scientific Publication Comparison Per Year",
  "Perbandingan Penelitian Per Prodi":
    "Research Comparison Per Study Program",
  "Perbandingan Publikasi Ilmiah Per Prodi":
    "Scientific Publication Comparison Per Study Program",
  "Perbandingan Pengabdian Per Jenis":
    "Community Service Comparison Per Type",
  Penelitian: "Research",
  Pengabdian: "Community Service",
  Publikasi: "Publications",
  HKI: "IPR",
  Total: "Total",
  Kegiatan: "Activity",
  Tahun: "Year",
  Jurusan: "Department",
  "Program Studi": "Study Program",
  Jenis: "Type",
  Kategori: "Category",
  "Persen (%)": "Percent (%)",
  "Total Data": "Total Data",
  Lainnya: "Others",
  "Dihitung dari dosen yang terdaftar di Profil Peneliti.":
    "Calculated from lecturers registered in the Researcher Profile.",
  "total-p3m": "total-p3m",
  "p3m-per-jurusan": "p3m-per-department",
  "partisipasi-dosen": "lecturer-participation",
  "total-per-tahun": "total-per-year",
  "penelitian-per-tahun": "research-per-year",
  "publikasi-per-tahun": "publications-per-year",
  "penelitian-per-prodi": "research-per-study-program",
  "publikasi-per-prodi": "publications-per-study-program",
  "pengabdian-per-jenis": "community-service-per-type",
};

function tr(text: string, dict: Record<string, string> = {}) {
  if (!isEnglish()) return text;

  return dict[text] ?? EN[text] ?? text;
}

/* terjemahkan semua teks pada data satu grafik */
function translateChartProps<T extends ChartProps>(
  props: T,
  dict: Record<string, string>
): T {
  if (!isEnglish()) return props;

  /* fungsi panah, bukan .map(t): map mengirim indeks sebagai argumen kedua */
  const t = (text: string) => tr(text, dict);

  return {
    ...props,
    title: t(props.title),
    labels: props.labels.map((label) => t(label)),
    fullLabels: props.fullLabels?.map((label) => t(label)),
    labelHeader: props.labelHeader ? t(props.labelHeader) : props.labelHeader,
    fileName: t(props.fileName),
    note: props.note ? t(props.note) : props.note,
    yTitle: props.yTitle ? t(props.yTitle) : props.yTitle,
    series: props.series.map((s) => ({ ...s, name: t(s.name) })),
  };
}

/* =========================================================
   DATA DARI BACKEND
   Data per (tahun, program studi). Baris tanpa program studi
   ("-" dari SINTA) dibuang supaya angka di semua grafik konsisten.
========================================================= */

const NUM_KEYS = [
  "dosen",
  "partPenelitian",
  "partPengabdian",
  "partPublikasi",
  "penelitian",
  "pengabdian",
  "publikasi",
  "hki",
  "pubInternal",
  "pubNasional",
  "pubInternasional",
  "jurnal",
  "prosiding",
  "buku",
  "lainnya",
] as const;

type Totals = Record<(typeof NUM_KEYS)[number], number>;
type Row = {
  year: number;
  prodi: string;
  jurusan: string;
  category: string;
  programPenelitian: Record<string, number>;
  jenisPengabdian: Record<string, number>;
} & Totals;

type ProdiInfo = { name: string; short: string; jurusan: string };

type DosenItem = {
  name: string;
  prodi: string;
  jurusan: string;
  penelitian: number;
  pengabdian: number;
  publikasi: number;
};

type InfografisData = {
  updated_at: string;
  years: number[];
  jurusan: string[];
  prodi: ProdiInfo[];
  rows: Row[];
  dosen: DosenItem[];
  /** nama Indonesia -> nama Inggris, dari database */
  translations: Record<string, string>;
};

const EMPTY_DATA: InfografisData = {
  updated_at: "",
  years: [],
  jurusan: [],
  prodi: [],
  rows: [],
  dosen: [],
  translations: {},
};

const isBlank = (value: unknown) =>
  typeof value !== "string" || /^[\s\-\u2013\u2014]*$/.test(value);

function sanitizeData(raw: InfografisData): InfografisData {
  return {
    ...raw,
    jurusan: (raw.jurusan ?? []).filter((name) => !isBlank(name)),
    prodi: (raw.prodi ?? []).filter((p) => !isBlank(p.name)),
    rows: (raw.rows ?? []).filter((row) => !isBlank(row.prodi)),
    dosen: (raw.dosen ?? []).filter((d) => !isBlank(d.prodi)),
  };
}

/* jumlahkan peta {label: jumlah} dari banyak baris, urut terbanyak */
function sumMap(rows: Row[], key: "programPenelitian" | "jenisPengabdian") {
  const total: Record<string, number> = {};

  rows.forEach((row) => {
    Object.entries(row[key] ?? {}).forEach(([label, value]) => {
      total[label] = (total[label] ?? 0) + value;
    });
  });

  return Object.entries(total)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

function aggregate(rows: Row[]): Totals {
  const totals = Object.fromEntries(
    NUM_KEYS.map((key) => [key, 0])
  ) as Totals;

  rows.forEach((row) => {
    NUM_KEYS.forEach((key) => {
      totals[key] += row[key];
    });
  });

  return totals;
}

/* persentase dengan 2 desimal, contoh 87.13 */
const pct2 = (part: number, total: number) =>
  total > 0 ? Math.round((part / total) * 10000) / 100 : 0;

type YearRow = { year: number } & Totals;

/* total per tahun, dari baris yang sudah difilter */
const perYear = (rows: Row[], years: number[]): YearRow[] =>
  years.map((year) => ({
    year,
    ...aggregate(rows.filter((r) => r.year === year)),
  }));

/* =========================================================
   FILTER
========================================================= */

type FilterDim = "year" | "jurusan" | "prodi";
type PanelFilterState = Record<FilterDim, string>;

const ALL: PanelFilterState = {
  year: "Semua Tahun",
  jurusan: "Semua Jurusan",
  prodi: "Semua Program Studi",
};

const FILTER_LABEL: Record<FilterDim, string> = {
  year: "Tahun",
  jurusan: "Jurusan",
  prodi: "Program Studi",
};

const filterRows = (rows: Row[], f: PanelFilterState) =>
  rows.filter(
    (r) =>
      (f.year === ALL.year || String(r.year) === f.year) &&
      (f.jurusan === ALL.jurusan || r.jurusan === f.jurusan) &&
      (f.prodi === ALL.prodi || r.prodi === f.prodi)
  );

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

/* mengisi variabel CSS --p (0..1) pada hero saat scroll, langsung ke DOM */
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

/* lebar elemen, agar grafik SVG pas dengan kartunya */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    setWidth(el.clientWidth);
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.floor(entry.contentRect.width));
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

/* =========================================================
   KOMPONEN KECIL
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
      className={`min-w-0 transition-[opacity,transform] duration-700 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
        inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* garis progres scroll di bagian paling atas halaman */
function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${max > 0 ? el.scrollTop / max : 0})`;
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

/* judul bagian: kotak ikon + judul, kata terakhir berwarna hijau aksen
   (gaya sama dengan halaman Penelitian) */
function SectionTitle({
  icon,
  tone = tones.emerald,
  title,
  description,
  accentWords = 1,
  extra,
}: {
  icon: LucideIcon;
  tone?: Tone;
  title: string;
  description?: string;
  /** jumlah kata terakhir judul yang berwarna hijau aksen */
  accentWords?: number;
  /** isi tambahan di bawah deskripsi (mis. tanggal pembaruan) */
  extra?: ReactNode;
}) {
  const TitleIcon = icon;
  const words = title.split(" ");
  const accent = words.splice(-accentWords).join(" ");

  return (
    <Reveal className="mb-8 md:mb-10">
      <div className="flex items-center gap-3.5 md:gap-4">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl md:h-14 md:w-14 ${tone.soft} ${tone.text}`}
        >
          <TitleIcon size={26} strokeWidth={1.8} aria-hidden />
        </span>

        <h2 className="max-w-[720px] text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1F2A1A] sm:text-[30px] md:text-[34px]">
          {words.join(" ")} <span className="text-[#4C8E32]">{accent}</span>
        </h2>
      </div>

      {description && (
        <p className="mt-3 max-w-[680px] text-[14px] leading-[1.75] text-[#5E6B58]">
          {description}
        </p>
      )}

      {extra && <div className="mt-3">{extra}</div>}
    </Reveal>
  );
}

function SelectField({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  compact = false,
}: {
  id?: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  compact?: boolean;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${compact ? "h-9 px-3 pr-8 text-[12.5px]" : "h-10 px-4 pr-10 text-[13.5px]"} w-full appearance-none ${fieldCls}`}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      <ChevronDown
        size={16}
        strokeWidth={1.8}
        aria-hidden
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#5E6B58]"
      />
    </div>
  );
}

/* "Diperbarui: 14 Oktober 2026" */
function UpdatedAt({
  date,
  className = "text-[12.5px]",
}: {
  date: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium text-[#5E6B58] ${className}`}
    >
      <CalendarDays
        size={13}
        strokeWidth={1.8}
        aria-hidden
        className="shrink-0 text-[#3F6B28]"
      />
      Diperbarui:
      <time dateTime={date} className="font-semibold text-[#31551F]">
        {formatDate(date)}
      </time>
    </span>
  );
}

/* kartu: garis atas berwarna, kotak ikon + judul di kiri, isi, lalu catatan
   (opsional) dan tanggal pembaruan di bagian bawah */
function PanelShell({
  title,
  icon: Icon = BarChart3,
  tone = tones.emerald,
  children,
  note,
  updatedAt: updatedAtProp,
  filters,
}: {
  title: string;
  icon?: LucideIcon;
  tone?: Tone;
  children: ReactNode;
  note?: string;
  updatedAt?: string;
  filters?: ReactNode;
}) {
  const updatedFromContext = useContext(UpdatedAtContext);
  const updatedAt = updatedAtProp ?? updatedFromContext;

  return (
    <article
      className={`group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white shadow-[0_8px_30px_rgba(31,42,26,0.05)] transition-all duration-300 hover:shadow-[0_14px_32px_rgba(31,42,26,0.10)] ${tone.hoverBorder}`}
    >
      <span
        aria-hidden
        className={`absolute inset-x-0 top-0 h-1.5 ${tone.solid}`}
      />

      <header className="flex items-center gap-3.5 px-5 pt-7 md:px-6">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.soft} ${tone.text}`}
        >
          <Icon size={22} strokeWidth={1.8} aria-hidden />
        </span>

        <h3 className="text-[15px] font-semibold leading-[1.4] tracking-[-0.01em] text-[#1F2A1A] md:text-[16px]">
          {title}
        </h3>
      </header>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-5 md:px-6 md:pb-6">
        {filters && <div className="mb-4">{filters}</div>}

        <div className="flex-1">{children}</div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-[#E7EDE3] pt-3.5">
          {note ? (
            <p className="text-[11px] leading-5 text-[#5E6B58]">{note}</p>
          ) : (
            <span />
          )}
          {updatedAt && <UpdatedAt date={updatedAt} className="text-[11px]" />}
        </div>
      </div>
    </article>
  );
}

type LegendItem = { label: string; color: string };

function Legend({ items }: { items: LegendItem[] }) {
  return (
    <div className="mb-4 flex flex-wrap justify-center gap-x-5 gap-y-2">
      {items.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-2 text-[11.5px] font-medium text-[#4A5646]"
        >
          <span
            aria-hidden
            className="h-2.5 w-2.5 rounded-[3px]"
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

/* =========================================================
   GRAFIK (SVG, tanpa library)
========================================================= */

type Series = { name: string; color: string; data: number[] };

function niceMax(value: number) {
  if (value <= 5) return 5;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const f = value / exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * exp;
}

/* label panjang jadi maksimal 2 baris; sisanya dipotong dengan "…" */
function wrapLabel(label: string, maxChars: number) {
  const max = Math.max(maxChars, 5);
  if (label.length <= max) return [label];

  const lines: string[] = [];
  let current = "";

  label.split(" ").forEach((word) => {
    const next = `${current} ${word}`.trim();
    if (next.length <= max) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  });

  if (current) lines.push(current);

  if (lines.length > 2) {
    const second = lines[1];
    return [
      lines[0],
      second.length >= max ? `${second.slice(0, max - 1)}…` : `${second}…`,
    ];
  }

  return lines.map((line) =>
    line.length > max ? `${line.slice(0, max - 1)}…` : line
  );
}

/* batang dengan sudut atas membulat */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x} ${y + h} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h} Z`;
}

function XYChart({
  labels,
  series,
  kind,
  percent = false,
  vary = false,
  yTitle,
  ariaLabel,
}: {
  labels: string[];
  series: Series[];
  kind: "bar" | "line";
  percent?: boolean;
  vary?: boolean;
  yTitle?: string;
  ariaLabel?: string;
}) {
  const { ref, width } = useWidth<HTMLDivElement>();

  const H = 310;
  const m = { t: 20, r: 18, b: 56, l: yTitle ? 62 : 44 };
  const n = Math.max(labels.length, 1);

  const perGroup =
    kind === "bar" ? Math.max(series.length * 22 + 30, 72) : 84;
  const W = Math.max(width, m.l + m.r + n * perGroup, 300);

  const plotW = W - m.l - m.r;
  const plotH = H - m.t - m.b;
  const groupW = plotW / n;

  const max = percent
    ? 100
    : niceMax(Math.max(5, ...series.flatMap((s) => s.data)));
  const ticks = Array.from({ length: 6 }, (_, i) => (max / 5) * i);

  const yPos = (value: number) => m.t + plotH * (1 - value / max);
  const cx = (i: number) => m.l + groupW * (i + 0.5);

  /* angka di sumbu: bulat; angka di grafik: persen 1 desimal */
  const fmt = (value: number) =>
    percent
      ? value.toFixed(1)
      : Number.isInteger(value)
        ? String(value)
        : value.toFixed(1);
  const tip = (i: number, s: Series, v: number) =>
    `${labels[i]} - ${s.name}: ${fmt(v)}${percent ? "%" : ""}`;

  const showBarValues = n * series.length <= 24;
  const showLineValues = n <= 8 && series.length <= 3;

  return (
    <div ref={ref} className="overflow-x-auto">
      <svg
        width={W}
        height={H}
        role="img"
        aria-label={ariaLabel ?? "Grafik"}
        className="block"
      >
        {/* garis bantu putus-putus + angka sumbu Y */}
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={m.l}
              x2={W - m.r}
              y1={yPos(tick)}
              y2={yPos(tick)}
              stroke={tick === 0 ? "#BFCDB6" : "#E3EADF"}
              strokeDasharray={tick === 0 ? undefined : "3 4"}
            />
            <text
              x={m.l - 10}
              y={yPos(tick) + 3.5}
              textAnchor="end"
              fontSize="10.5"
              fill="#7B8776"
            >
              {Math.round(tick)}
            </text>
          </g>
        ))}

        {yTitle && (
          <text
            transform={`translate(13 ${m.t + plotH / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="#5E6B58"
          >
            {yTitle}
          </text>
        )}

        {/* batang */}
        {kind === "bar" &&
          labels.map((_, i) => {
            const bw = Math.min(36, (groupW * 0.7) / series.length);
            const start = m.l + groupW * i + (groupW - bw * series.length) / 2;

            return series.map((s, si) => {
              const value = s.data[i];
              const x = start + bw * si;

              return (
                <g key={`${i}-${s.name}`}>
                  {value > 0 && (
                    <path
                      d={barPath(
                        x + 1,
                        yPos(value),
                        Math.max(bw - 2, 2),
                        Math.max(plotH * (value / max), 2)
                      )}
                      fill={vary ? PIE_COLORS[i % PIE_COLORS.length] : s.color}
                      className="transition-opacity duration-300 hover:opacity-75"
                    >
                      <title>{tip(i, s, value)}</title>
                    </path>
                  )}

                  {showBarValues && value > 0 && bw >= 14 && (
                    <text
                      x={x + bw / 2}
                      y={yPos(value) - 6}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#1F2A1A"
                    >
                      {fmt(value)}
                    </text>
                  )}
                </g>
              );
            });
          })}

        {/* garis */}
        {kind === "line" &&
          series.map((s) => (
            <g key={s.name}>
              <path
                d={s.data
                  .map((v, i) => `${i === 0 ? "M" : "L"}${cx(i)} ${yPos(v)}`)
                  .join(" ")}
                fill="none"
                stroke={s.color}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {s.data.map((v, i) => (
                <g key={i}>
                  <circle
                    cx={cx(i)}
                    cy={yPos(v)}
                    r={4}
                    fill="#fff"
                    stroke={s.color}
                    strokeWidth={2.5}
                  >
                    <title>{tip(i, s, v)}</title>
                  </circle>

                  {showLineValues && (
                    <text
                      x={cx(i)}
                      y={yPos(v) - 10}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#31551F"
                    >
                      {fmt(v)}
                    </text>
                  )}
                </g>
              ))}
            </g>
          ))}

        {/* label sumbu X */}
        {labels.map((label, i) => (
          <text
            key={`${label}-${i}`}
            textAnchor="middle"
            fontSize="11"
            fontWeight="500"
            fill="#5E6B58"
          >
            <title>{label}</title>
            {wrapLabel(label, Math.floor((groupW - 8) / 6.6)).map((line, k) => (
              <tspan key={k} x={cx(i)} y={H - m.b + 22} dy={k * 14}>
                {line}
              </tspan>
            ))}
          </text>
        ))}
      </svg>
    </div>
  );
}

/* donat + daftar nilai; nama panjang turun baris supaya angka tidak terpotong */
function PieView({
  items,
  ariaLabel,
}: {
  items: { label: string; value: number }[];
  ariaLabel?: string;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const R = 88;
  const r = 56;
  const c = 100;

  let angle = -Math.PI / 2;
  const slices = items.map((item, i) => {
    const frac = total > 0 ? item.value / total : 0;
    const start = angle;
    const end = angle + frac * 2 * Math.PI;
    angle = end;

    /* dibulatkan: cos/sin bisa beda di digit terakhir antara server dan browser */
    const p = (radius: number, a: number) =>
      `${(c + radius * Math.cos(a)).toFixed(3)} ${(c + radius * Math.sin(a)).toFixed(3)}`;
    const large = frac > 0.5 ? 1 : 0;
    const d = `M ${p(R, start)} A ${R} ${R} 0 ${large} 1 ${p(R, end)} L ${p(r, end)} A ${r} ${r} 0 ${large} 0 ${p(r, start)} Z`;

    return { ...item, frac, d, color: PIE_COLORS[i % PIE_COLORS.length] };
  });

  const ring = (stroke: string) => (
    <circle
      cx={c}
      cy={c}
      r={(R + r) / 2}
      fill="none"
      stroke={stroke}
      strokeWidth={R - r}
    />
  );

  return (
    <div className="flex flex-col items-center gap-6 py-2 sm:flex-row sm:gap-8">
      <svg
        viewBox="0 0 200 200"
        className="h-[190px] w-[190px] shrink-0"
        role="img"
        aria-label={ariaLabel ?? "Diagram lingkaran"}
      >
        {total === 0 && ring("#E3EEDC")}

        {slices
          .filter((s) => s.frac > 0)
          .map((s) =>
            s.frac >= 0.9999 ? (
              <g key={s.label}>
                {ring(s.color)}
                <title>{`${s.label}: ${s.value}`}</title>
              </g>
            ) : (
              <path
                key={s.label}
                d={s.d}
                fill={s.color}
                stroke="#fff"
                strokeWidth={2}
                className="transition-opacity duration-300 hover:opacity-75"
              >
                <title>{`${s.label}: ${s.value} (${(s.frac * 100).toFixed(2)}%)`}</title>
              </path>
            )
          )}

        {/* total di tengah donat */}
        <text
          x={c}
          y={c + 2}
          textAnchor="middle"
          fontSize="24"
          fontWeight="700"
          fill="#1F2A1A"
        >
          {total}
        </text>
        <text
          x={c}
          y={c + 20}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="500"
          fill="#5E6B58"
        >
          Total
        </text>
      </svg>

      <div className="w-full min-w-0 sm:w-auto sm:flex-1">
        {slices.map((s) => (
          <div
            key={s.label}
            className="flex items-start justify-between gap-3 border-b border-[#E7EDE3] py-2.5 last:border-b-0"
          >
            <span className="flex min-w-0 items-start gap-2.5">
              <span
                aria-hidden
                className="mt-[5px] h-2.5 w-2.5 shrink-0 rounded-[3px]"
                style={{ backgroundColor: s.color }}
              />
              <span className="min-w-0 break-words text-[12px] font-medium leading-snug text-[#2F3B2A]">
                {s.label}
              </span>
            </span>

            <span className="shrink-0 whitespace-nowrap text-[12px] font-semibold leading-snug text-[#1F2A1A]">
              {s.value}
              <span className="ml-1.5 text-[11px] font-medium text-[#5E6B58]">
                ({(s.frac * 100).toFixed(2)}%)
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   TABEL DATA (cari, urutkan, halaman)
========================================================= */

type Col<T> = {
  key: string;
  header: string;
  value: (row: T) => string | number;
  render?: (row: T) => ReactNode;
  align?: "left" | "right";
  bold?: boolean;
};

function pageList(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const nums = Array.from(
    new Set([1, total, current - 1, current, current + 1])
  )
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);

  const out: (number | "…")[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

function DataTable<T>({
  rows,
  columns,
  minWidth = 560,
  controls = true,
  defaultSort,
  footer,
}: {
  rows: T[];
  columns: Col<T>[];
  minWidth?: number;
  controls?: boolean;
  defaultSort?: { key: string; dir: "asc" | "desc" };
  footer?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(
    defaultSort ?? null
  );

  const processed = useMemo(() => {
    const q = query.trim().toLowerCase();

    const out = q
      ? rows.filter((row) =>
          columns.some((col) =>
            String(col.value(row)).toLowerCase().includes(q)
          )
        )
      : rows.slice();

    const col = sort && columns.find((c) => c.key === sort.key);
    if (sort && col) {
      out.sort((a, b) => {
        const va = col.value(a);
        const vb = col.value(b);
        const cmp =
          typeof va === "number" && typeof vb === "number"
            ? va - vb
            : String(va).localeCompare(String(vb), "id");
        return sort.dir === "asc" ? cmp : -cmp;
      });
    }

    return out;
  }, [rows, columns, query, sort]);

  const total = processed.length;
  const pages = controls ? Math.max(1, Math.ceil(total / pageSize)) : 1;
  const safePage = Math.min(page, pages);
  const start = controls ? (safePage - 1) * pageSize : 0;
  const visible = controls
    ? processed.slice(start, start + pageSize)
    : processed;

  const toggleSort = (key: string) =>
    setSort((current) =>
      current?.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" }
    );

  return (
    <div>
      {controls && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-[12px] text-[#5E6B58]">
            Tampilkan
            <span className="w-[88px]">
              <SelectField
                ariaLabel="Jumlah data per halaman"
                value={String(pageSize)}
                options={["10", "25", "50"]}
                onChange={(v) => {
                  setPageSize(Number(v));
                  setPage(1);
                }}
              />
            </span>
          </label>

          <label className="flex items-center gap-2 text-[12px] text-[#5E6B58]">
            Cari:
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              className={`h-10 w-[180px] px-3 text-[13.5px] sm:w-[220px] ${fieldCls}`}
            />
          </label>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#D9E2D3]">
        <table className="w-full" style={{ minWidth }}>
          <thead className="bg-[#31551F]">
            <tr>
              <th className={`${th} w-14 text-left`}>No</th>

              {columns.map((col) => {
                const active = sort?.key === col.key;
                const SortIcon = !active
                  ? ChevronsUpDown
                  : sort?.dir === "asc"
                    ? ChevronUp
                    : ChevronDown;
                const right = col.align === "right";

                return (
                  <th
                    key={col.key}
                    aria-sort={
                      active
                        ? sort?.dir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                    className={`${th} ${right ? "text-right" : "text-left"}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1.5 uppercase tracking-[0.06em] transition-colors duration-300 hover:text-[#CDEBB5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                        right ? "flex-row-reverse" : ""
                      }`}
                    >
                      {col.header}
                      <SortIcon
                        size={13}
                        strokeWidth={2}
                        aria-hidden
                        className={active ? "text-[#CDEBB5]" : "text-white/50"}
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {visible.map((row, index) => (
              <tr
                key={start + index}
                className="border-t border-[#E7EDE3] transition-colors duration-300 hover:bg-[#F6F9F3]"
              >
                <td className={td}>{start + index + 1}</td>

                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`${td} ${
                      col.align === "right" ? "text-right" : "text-left"
                    } ${col.bold ? "font-semibold" : ""}`}
                  >
                    {col.render ? col.render(row) : col.value(row)}
                  </td>
                ))}
              </tr>
            ))}

            {visible.length === 0 && (
              <tr className="border-t border-[#E7EDE3]">
                <td
                  colSpan={columns.length + 1}
                  className="px-4 py-10 text-center text-[12.5px] text-[#5E6B58]"
                >
                  Data tidak ditemukan.
                </td>
              </tr>
            )}
          </tbody>

          {footer && <tfoot>{footer}</tfoot>}
        </table>
      </div>

      {controls && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#5E6B58]">
          <p>
            Menampilkan {total === 0 ? 0 : start + 1} sampai{" "}
            {Math.min(start + pageSize, total)} dari {total} data
          </p>

          {pages > 1 && (
            <nav aria-label="Halaman tabel" className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-label="Halaman sebelumnya"
                disabled={safePage === 1}
                onClick={() => setPage(safePage - 1)}
                className={pageBtn}
              >
                <ChevronLeft size={16} aria-hidden />
              </button>

              {pageList(safePage, pages).map((item, i) =>
                item === "…" ? (
                  <span key={`gap-${i}`} className="px-1 text-[#A3AE9E]">
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    aria-current={item === safePage ? "page" : undefined}
                    onClick={() => setPage(item)}
                    className={`h-10 w-10 rounded-xl text-[12.5px] font-semibold transition-all duration-300 ${
                      item === safePage
                        ? "border border-[#31551F] bg-[#31551F] text-white"
                        : "border border-[#D9E2D3] bg-white text-[#4A5646] hover:border-[#31551F] hover:text-[#31551F]"
                    }`}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                type="button"
                aria-label="Halaman berikutnya"
                disabled={safePage === pages}
                onClick={() => setPage(safePage + 1)}
                className={pageBtn}
              >
                <ChevronRight size={16} aria-hidden />
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   PAGINASI GRAFIK (jendela CHART_PAGE_WINDOW nomor; di HP
   "Sebelumnya"/"Berikutnya" jadi panah)
========================================================= */

function ChartPagination({
  current,
  total,
  onChange,
}: {
  current: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const count = Math.min(CHART_PAGE_WINDOW, total);
  const first = Math.max(1, Math.min(current - Math.floor(count / 2), total - count + 1));
  const numbers = Array.from({ length: count }, (_, i) => first + i);

  const edgeClass =
    "flex h-9 items-center justify-center px-3 text-[12px] font-medium text-[#31551F] transition-colors duration-300 hover:bg-[#E3EEDC] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#31551F] disabled:pointer-events-none disabled:text-[#A3AE9E] sm:px-4";

  return (
    <nav aria-label="Halaman grafik" className="flex justify-center">
      <div className="inline-flex items-stretch overflow-hidden rounded-xl border border-[#D9E2D3] bg-white">
        <button
          type="button"
          onClick={() => onChange(current - 1)}
          disabled={current === 1}
          aria-label="Halaman sebelumnya"
          className={edgeClass}
        >
          <ChevronLeft size={15} strokeWidth={2} aria-hidden className="sm:hidden" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        {numbers.map((number) => (
          <button
            key={number}
            type="button"
            onClick={() => onChange(number)}
            aria-label={`Halaman ${number}`}
            aria-current={number === current ? "page" : undefined}
            className="flex h-9 min-w-[38px] items-center justify-center border-l border-[#D9E2D3] p-1 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#31551F]"
          >
            <span
              className={`flex h-full w-full items-center justify-center rounded-lg px-2 text-[12px] font-semibold transition-colors duration-300 ${
                number === current
                  ? "bg-[#31551F] text-white"
                  : "text-[#4A5646] hover:bg-[#E3EEDC] hover:text-[#31551F]"
              }`}
            >
              {number}
            </span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => onChange(current + 1)}
          disabled={current === total}
          aria-label="Halaman berikutnya"
          className={`${edgeClass} border-l border-[#D9E2D3]`}
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight size={15} strokeWidth={2} aria-hidden className="sm:hidden" />
        </button>
      </div>
    </nav>
  );
}

/* =========================================================
   UNDUHAN (CSV dan PNG)
   PNG: SVG grafik disalin lalu digambar ke canvas bersama judul panel,
   keterangan filter, legenda, dan (untuk donat) daftar nilainya.
========================================================= */

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);

  /* link dipasang ke halaman dulu supaya jalan di Firefox; URL dilepas
     setelah jeda supaya unduhan tidak terbatalkan */
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCsv(
  fileName: string,
  header: string[],
  rows: (string | number)[][]
) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");

  saveBlob(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    `${fileName}.csv`
  );
}

/* font cadangan untuk teks di dalam SVG yang dijadikan gambar */
const EXPORT_FONT_STACK = "Poppins, 'Segoe UI', Arial, sans-serif";

/* bungkus teks jadi beberapa baris sesuai lebar (font sudah diatur di ctx) */
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) {
  const lines: string[] = [];
  let current = "";

  text.split(" ").forEach((word) => {
    const next = current ? `${current} ${word}` : word;

    if (!current || ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  });

  if (current) lines.push(current);

  return lines;
}

/* potong teks dengan "…" kalau melebihi lebar */
function fitCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) {
  if (ctx.measureText(text).width <= maxWidth) return text;

  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }

  return `${out.trimEnd()}…`;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gambar grafik tidak dapat dibuat."));
    img.src = src;
  });
}

async function downloadChartPng({
  fileName,
  title,
  svg,
  legend = [],
  pieItems,
  caption = "",
}: {
  fileName: string;
  title: string;
  svg: SVGSVGElement;
  legend?: LegendItem[];
  /** diisi untuk donat: daftar nilai di sisi kanan */
  pieItems?: { label: string; value: number }[];
  /** keterangan filter aktif, tampil di bawah judul */
  caption?: string;
}) {
  const font = poppins.style.fontFamily;

  /* pastikan Poppins termuat sebelum menggambar teks di canvas */
  try {
    await Promise.all([
      document.fonts.load(`600 17px ${font}`),
      document.fonts.load(`500 12px ${font}`),
    ]);
  } catch {
    /* kalau gagal, canvas memakai font cadangan */
  }

  const rect = svg.getBoundingClientRect();
  const svgW = Math.round(Number(svg.getAttribute("width")) || rect.width);
  const svgH = Math.round(Number(svg.getAttribute("height")) || rect.height);

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(svgW));
  clone.setAttribute("height", String(svgH));
  clone.setAttribute("font-family", EXPORT_FONT_STACK);

  const img = await loadImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      new XMLSerializer().serializeToString(clone)
    )}`
  );

  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("Canvas tidak tersedia.");

  /* ---------- ukuran dan tata letak ---------- */

  const SCALE = 2;
  const PAD = 24;
  const GAP = 32;
  const LIST_W = 340;
  const ROW_H = 30;
  const LEGEND_ROW_H = 24;
  const LEGEND_GAP = 20;

  const width = Math.max((pieItems ? svgW + GAP + LIST_W : svgW) + PAD * 2, 560);
  const innerW = width - PAD * 2;

  measure.font = `600 17px ${font}`;
  const titleLines = wrapCanvasText(measure, title, width - 48);
  const titleH = titleLines.length * 24 + 28;

  measure.font = `500 12px ${font}`;
  const itemWidth = (item: LegendItem) =>
    18 + measure.measureText(item.label).width;

  const legendRows: LegendItem[][] = [];
  let currentRow: LegendItem[] = [];
  let currentW = 0;

  legend.forEach((item) => {
    const w = itemWidth(item);

    if (currentRow.length && currentW + LEGEND_GAP + w > innerW) {
      legendRows.push(currentRow);
      currentRow = [];
      currentW = 0;
    }

    currentW += (currentRow.length ? LEGEND_GAP : 0) + w;
    currentRow.push(item);
  });

  if (currentRow.length) legendRows.push(currentRow);

  const legendH = legendRows.length ? legendRows.length * LEGEND_ROW_H + 12 : 0;
  const listH = pieItems ? pieItems.length * ROW_H : 0;
  const areaH = Math.max(svgH, listH);

  measure.font = `500 13px ${font}`;
  const captionLines = caption
    ? wrapCanvasText(measure, caption, width - PAD * 2)
    : [];
  const captionH = captionLines.length ? captionLines.length * 20 + 12 : 0;

  const captionTop = titleH + 18;
  const legendTop = titleH + PAD + captionH;
  const chartTop = legendTop + legendH;
  const height = chartTop + areaH + PAD;

  /* ---------- gambar ke canvas ---------- */

  const canvas = document.createElement("canvas");
  canvas.width = width * SCALE;
  canvas.height = height * SCALE;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");

  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  /* judul (bar hijau) */
  ctx.fillStyle = "#31551F";
  ctx.fillRect(0, 0, width, titleH);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `600 17px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  titleLines.forEach((line, i) => ctx.fillText(line, width / 2, 26 + i * 24));

  /* keterangan filter */
  ctx.font = `500 13px ${font}`;
  ctx.fillStyle = "#4A5646";
  captionLines.forEach((line, i) =>
    ctx.fillText(line, width / 2, captionTop + i * 20 + 10)
  );

  /* legenda */
  ctx.font = `500 12px ${font}`;
  ctx.textAlign = "left";

  legendRows.forEach((legendRow, rowIndex) => {
    const rowW = legendRow.reduce(
      (sum, item, i) => sum + itemWidth(item) + (i ? LEGEND_GAP : 0),
      0
    );
    const cy = legendTop + rowIndex * LEGEND_ROW_H + LEGEND_ROW_H / 2;
    let x = (width - rowW) / 2;

    legendRow.forEach((item) => {
      ctx.fillStyle = item.color;
      ctx.fillRect(x, cy - 5, 10, 10);

      ctx.fillStyle = "#4A5646";
      ctx.fillText(item.label, x + 18, cy + 0.5);

      x += itemWidth(item) + LEGEND_GAP;
    });
  });

  /* grafik */
  const chartX = pieItems ? PAD : (width - svgW) / 2;
  ctx.drawImage(img, chartX, chartTop + (areaH - svgH) / 2, svgW, svgH);

  /* daftar nilai donat */
  if (pieItems) {
    const total = pieItems.reduce((sum, item) => sum + item.value, 0);
    const listX = PAD + svgW + GAP;
    const listW = width - PAD - listX;
    const listTop = chartTop + (areaH - listH) / 2;

    pieItems.forEach((item, i) => {
      const cy = listTop + i * ROW_H + ROW_H / 2;
      const frac = total > 0 ? item.value / total : 0;
      const value = `${item.value} (${(frac * 100).toFixed(2)}%)`;

      /* nilai (rata kanan) */
      ctx.font = `600 12px ${font}`;
      ctx.textAlign = "right";
      ctx.fillStyle = "#1F2A1A";
      ctx.fillText(value, listX + listW, cy);
      const valueW = ctx.measureText(value).width;

      /* kotak warna + nama */
      ctx.fillStyle = PIE_COLORS[i % PIE_COLORS.length];
      ctx.fillRect(listX, cy - 5, 10, 10);

      ctx.font = `500 12px ${font}`;
      ctx.textAlign = "left";
      ctx.fillStyle = "#2F3B2A";
      ctx.fillText(
        fitCanvasText(ctx, item.label, listW - valueW - 34),
        listX + 20,
        cy + 0.5
      );

      /* garis pemisah */
      if (i < pieItems.length - 1) {
        const lineY = listTop + (i + 1) * ROW_H + 0.5;
        ctx.strokeStyle = "#E7EDE3";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(listX, lineY);
        ctx.lineTo(listX + listW, lineY);
        ctx.stroke();
      }
    });
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );

  if (!blob) throw new Error("File PNG gagal dibuat.");

  saveBlob(blob, `${fileName}.png`);
}

/* =========================================================
   PANEL GRAFIK
   Satu data, beberapa tampilan: garis, batang, lingkaran, tabel.
   Tombol: ganti tampilan, kembalikan ke awal, unduh PNG, unduh CSV.
========================================================= */

type Mode = "line" | "bar" | "pie" | "table";

const MODE_META: Record<Mode, { label: string; icon: ElementType }> = {
  line: { label: "Grafik garis", icon: LineChart },
  bar: { label: "Grafik batang", icon: BarChart3 },
  pie: { label: "Diagram lingkaran", icon: PieChart },
  table: { label: "Lihat data", icon: Table },
};

const MODE_ORDER: Mode[] = ["line", "bar", "pie", "table"];

function ChartPanel({
  title,
  icon,
  tone,
  labels,
  fullLabels,
  labelHeader = "Kategori",
  series,
  modes,
  defaultMode,
  percent = false,
  vary = false,
  yTitle,
  note,
  fileName,
  fileTag = "",
  updatedAt: updatedAtProp,
  filters,
  filterSummary = "",
  pageSize,
}: {
  title: string;
  /** ikon dan warna kartu (gaya halaman Penelitian) */
  icon?: LucideIcon;
  tone?: Tone;
  labels: string[];
  /** nama lengkap untuk tabel dan donat (label grafik bisa singkatan) */
  fullLabels?: string[];
  labelHeader?: string;
  series: Series[];
  modes: Mode[];
  defaultMode: Mode;
  percent?: boolean;
  /** satu seri, tiap batang beda warna */
  vary?: boolean;
  yTitle?: string;
  note?: string;
  fileName: string;
  /** tambahan nama file unduhan, mis. "-2026-teknik-informatika" */
  fileTag?: string;
  filters?: ReactNode;
  /** ringkasan filter aktif, ikut dicetak di PNG */
  filterSummary?: string;
  /** tanggal pembaruan ("YYYY-MM-DD"); dipakai untuk nama file */
  updatedAt?: string;
  /** jumlah data per halaman pada tampilan grafik. Kosong = semua.
      Tabel dan CSV tetap memuat semua data. */
  pageSize?: number;
}) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [pngState, setPngState] = useState<"idle" | "busy" | "error">("idle");
  const [page, setPage] = useState(1);
  const chartRef = useRef<HTMLDivElement>(null);
  const updatedFromContext = useContext(UpdatedAtContext);
  const updatedAt = updatedAtProp ?? updatedFromContext;

  /* kembali ke halaman 1 setiap filter berubah */
  useEffect(() => {
    setPage(1);
  }, [fileTag]);

  const names = fullLabels ?? labels;

  /* ---------- paginasi (hanya untuk tampilan grafik) ---------- */
  const size = pageSize ?? 0;
  const paged = size > 0 && labels.length > size;
  const totalPages = paged ? Math.ceil(labels.length / size) : 1;
  const safePage = Math.min(page, totalPages);
  const from = paged ? (safePage - 1) * size : 0;
  const to = paged ? Math.min(from + size, labels.length) : labels.length;

  const chartLabels = labels.slice(from, to);
  const chartNames = names.slice(from, to);
  const chartSeries: Series[] = series.map((s) => ({
    ...s,
    data: s.data.slice(from, to),
  }));

  /* tabel dan CSV selalu memakai SEMUA data */
  const tableRows = labels.map((_, i) => ({
    label: names[i],
    values: series.map((s) => s.data[i]),
  }));

  const tableCols: Col<(typeof tableRows)[number]>[] = [
    { key: "label", header: labelHeader, value: (r) => r.label, bold: true },
    ...series.map((s, si) => ({
      key: `s${si}`,
      header: s.name,
      align: "right" as const,
      value: (r: (typeof tableRows)[number]) => r.values[si],
      render: (r: (typeof tableRows)[number]) =>
        percent ? `${r.values[si].toFixed(2)}%` : r.values[si],
    })),
  ];

  const legendItems: LegendItem[] = series.map((s) => ({
    label: s.name,
    color: s.color,
  }));
  const showLegend = !(vary && series.length === 1);

  const baseName = [`${fileName}${fileTag}`, updatedAt]
    .filter(Boolean)
    .join("-");

  /* donat: hanya data pada halaman yang sedang dibuka */
  const pieItems = chartLabels.map((_, i) => ({
    label: chartNames[i],
    value: chartSeries[0].data[i],
  }));

  const handlePng = async () => {
    const svg = chartRef.current?.querySelector("svg");
    if (!svg || pngState === "busy") return;

    setPngState("busy");

    try {
      /* PNG memuat halaman yang sedang dibuka, jadi keterangannya ikut dicetak */
      const pageCaption = paged
        ? `${labelHeader} ${from + 1}-${to} ${isEnglish() ? "of" : "dari"} ${labels.length}`
        : "";

      await downloadChartPng({
        fileName: baseName,
        title,
        svg,
        legend: mode === "pie" || !showLegend ? [] : legendItems,
        pieItems: mode === "pie" ? pieItems : undefined,
        caption: [filterSummary, pageCaption].filter(Boolean).join("  |  "),
      });
      setPngState("idle");
    } catch {
      setPngState("error");
      window.setTimeout(() => setPngState("idle"), 3500);
    }
  };

  return (
    <PanelShell
      title={title}
      icon={icon}
      tone={tone}
      note={note}
      updatedAt={updatedAt}
      filters={filters}
    >
      {/* TOOLBAR */}
      <div className="mb-4 flex justify-end">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E7EDE3] bg-[#F8FAF6] p-1">
          {MODE_ORDER.filter((m) => modes.includes(m)).map((m) => {
            const Icon = MODE_META[m].icon;

            return (
              <button
                key={m}
                type="button"
                title={MODE_META[m].label}
                aria-label={MODE_META[m].label}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-300 ${focusRing} ${
                  mode === m
                    ? "bg-[#31551F] text-white"
                    : "text-[#31551F] hover:bg-[#E3EEDC]"
                }`}
              >
                <Icon size={16} strokeWidth={1.9} aria-hidden />
              </button>
            );
          })}

          <span aria-hidden className="mx-1 h-4 w-px bg-[#D9E2D3]" />

          <button
            type="button"
            title="Kembalikan tampilan awal"
            aria-label="Kembalikan tampilan awal"
            onClick={() => {
              setMode(defaultMode);
              setPage(1);
            }}
            className={toolbarButton}
          >
            <RotateCcw size={16} strokeWidth={1.9} aria-hidden />
          </button>

          <button
            type="button"
            title={
              mode === "table"
                ? "Pilih tampilan grafik untuk mengunduh gambar"
                : pngState === "busy"
                  ? "Membuat gambar..."
                  : "Unduh grafik (PNG)"
            }
            aria-label="Unduh grafik (PNG)"
            disabled={mode === "table" || pngState === "busy"}
            onClick={handlePng}
            className={toolbarButton}
          >
            <ImageIcon size={16} strokeWidth={1.9} aria-hidden />
          </button>

          <button
            type="button"
            title="Unduh data (CSV)"
            aria-label="Unduh data (CSV)"
            onClick={() =>
              downloadCsv(
                baseName,
                [labelHeader, ...series.map((s) => s.name)],
                tableRows.map((r) => [r.label, ...r.values])
              )
            }
            className={toolbarButton}
          >
            <Download size={16} strokeWidth={1.9} aria-hidden />
          </button>
        </div>
      </div>

      {pngState === "error" && (
        <p
          role="alert"
          className="mb-3 text-right text-[11.5px] font-medium text-[#B91C1C]"
        >
          Gagal membuat gambar. Coba lagi.
        </p>
      )}

      {/* ISI */}
      {mode !== "table" && (
        <>
          <div ref={chartRef}>
            {(mode === "bar" || mode === "line") && (
              <>
                {showLegend && <Legend items={legendItems} />}
                <XYChart
                  labels={chartLabels}
                  series={chartSeries}
                  kind={mode}
                  percent={percent}
                  vary={vary && mode === "bar"}
                  yTitle={yTitle}
                  ariaLabel={title}
                />
              </>
            )}

            {mode === "pie" && <PieView ariaLabel={title} items={pieItems} />}
          </div>

          {paged && (
            <div className="mt-4 flex flex-col items-center gap-2">
              <ChartPagination
                current={safePage}
                total={totalPages}
                onChange={setPage}
              />

              <p
                className="text-center text-[11.5px] leading-5 text-[#5E6B58]"
                aria-live="polite"
              >
                Menampilkan {from + 1}-{to} dari {labels.length}{" "}
                {labelHeader.toLowerCase()}
                {mode === "pie" &&
                  ". Persentase dihitung dari data pada halaman ini."}
              </p>
            </div>
          )}
        </>
      )}

      {mode === "table" && (
        <DataTable
          rows={tableRows}
          columns={tableCols}
          controls={paged}
          minWidth={420}
        />
      )}
    </PanelShell>
  );
}

type ChartProps = Omit<ComponentProps<typeof ChartPanel>, "filters" | "fileTag">;

/* =========================================================
   KOLOM TABEL
   Di luar komponen halaman supaya tidak dibuat ulang tiap render.
   Kolom NIP tidak ada: data peneliti dari SINTA tidak punya NIP.
========================================================= */

const partCol = (
  key: string,
  header: string,
  part: "partPenelitian" | "partPengabdian" | "partPublikasi"
): Col<YearRow> => ({
  key,
  header,
  value: (r) => pct2(r[part], r.dosen),
  render: (r) => `${pct2(r[part], r.dosen).toFixed(2)}%`,
});

const yearCols: Col<YearRow>[] = [
  { key: "year", header: "Tahun", value: (r) => r.year, bold: true },
  partCol("pPen", "Partisipasi Penelitian", "partPenelitian"),
  partCol("pPeng", "Partisipasi Pengabdian", "partPengabdian"),
  partCol("pPub", "Partisipasi Publikasi", "partPublikasi"),
  { key: "tPen", header: "Total Penelitian", value: (r) => r.penelitian },
  { key: "tPeng", header: "Total Pengabdian", value: (r) => r.pengabdian },
  { key: "tPub", header: "Total Publikasi", value: (r) => r.publikasi },
  { key: "lInt", header: "Publikasi Internal", value: (r) => r.pubInternal },
  { key: "lNas", header: "Publikasi Nasional", value: (r) => r.pubNasional },
  {
    key: "lIntl",
    header: "Publikasi Internasional",
    value: (r) => r.pubInternasional,
  },
  { key: "jur", header: "Jurnal", value: (r) => r.jurnal },
  { key: "pros", header: "Prosiding", value: (r) => r.prosiding },
  { key: "buku", header: "Buku", value: (r) => r.buku },
];

const dosenCols: Col<DosenItem>[] = [
  { key: "name", header: "Nama", value: (r) => r.name, bold: true },
  { key: "prodi", header: "Prodi", value: (r) => r.prodi },
  {
    key: "all",
    header: "Semua",
    value: (r) => r.penelitian + r.pengabdian + r.publikasi,
  },
  { key: "pen", header: "Penelitian", value: (r) => r.penelitian },
  { key: "peng", header: "Pengabdian", value: (r) => r.pengabdian },
  { key: "pub", header: "Publikasi", value: (r) => r.publikasi },
];

const programCols: Col<{ label: string; value: number }>[] = [
  { key: "label", header: "Jenis Program", value: (r) => r.label },
  {
    key: "value",
    header: "Total",
    align: "right",
    value: (r) => r.value,
    bold: true,
  },
];

/* =========================================================
   FILTER PER PANEL
   Tiap grafik/tabel punya filter sendiri (hanya yang masuk akal
   untuknya). Unduhan PNG dan CSV mengikuti filter panel itu.
========================================================= */

type PanelContext = {
  /** baris data setelah difilter */
  rows: Row[];
  filters: PanelFilterState;
  /** prodi yang tampil menurut filter jurusan panel */
  visibleProdi: ProdiInfo[];
  data: InfografisData;
};

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function usePanelFilters(data: InfografisData, dims: FilterDim[], wide = false) {
  const [filters, setFilters] = useState<PanelFilterState>({ ...ALL });
  const dict = useContext(TranslationsContext);

  const setFilter = (key: FilterDim, value: string) =>
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === "jurusan" ? { prodi: ALL.prodi } : {}),
    }));

  const visibleProdi = useMemo(
    () =>
      data.prodi.filter(
        (p) => filters.jurusan === ALL.jurusan || p.jurusan === filters.jurusan
      ),
    [data.prodi, filters.jurusan]
  );

  const rows = useMemo(
    () => filterRows(data.rows, filters),
    [data.rows, filters]
  );

  /* nama file unduhan: hanya filter yang dipakai, diterjemahkan sesuai bahasa */
  const fileTag = dims
    .filter((dim) => filters[dim] !== ALL[dim])
    .map((dim) => `-${slug(tr(filters[dim], dict))}`)
    .join("");

  const bar = (
    <PanelFilterBar
      data={data}
      dims={dims}
      filters={filters}
      visibleProdi={visibleProdi}
      onChange={setFilter}
      onReset={() => setFilters({ ...ALL })}
      active={dims.some((dim) => filters[dim] !== ALL[dim])}
      wide={wide}
    />
  );

  const ctx: PanelContext = { rows, filters, visibleProdi, data };

  return { ctx, bar, fileTag };
}

function PanelFilterBar({
  data,
  dims,
  filters,
  visibleProdi,
  onChange,
  onReset,
  active,
  wide,
}: {
  data: InfografisData;
  dims: FilterDim[];
  filters: PanelFilterState;
  visibleProdi: ProdiInfo[];
  onChange: (key: FilterDim, value: string) => void;
  onReset: () => void;
  active: boolean;
  /** kartu selebar penuh: semua filter sebaris. Kartu setengah lebar:
      dua filter pertama sebaris, filter ketiga di baris bawah. */
  wide: boolean;
}) {
  const uid = useId();

  if (dims.length === 0) return null;

  const fields: { dim: FilterDim; options: string[] }[] = [
    { dim: "year", options: data.years.map(String) },
    { dim: "jurusan", options: data.jurusan },
    { dim: "prodi", options: visibleProdi.map((p) => p.name) },
  ];

  const columns = wide
    ? ["sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3"][dims.length - 1]
    : dims.length === 1
      ? "grid-cols-1"
      : "grid-cols-2";

  return (
    <div className="rounded-xl border border-[#D9E2D3] bg-[#F8FAF6] p-3">
      <div className={`grid gap-3 ${wide ? "grid-cols-1" : ""} ${columns}`}>
        {fields
          .filter((f) => dims.includes(f.dim))
          .map(({ dim, options }) => (
            <div
              key={dim}
              className={
                dim === "prodi" && !wide && dims.length === 3 ? "col-span-2" : ""
              }
            >
              <label
                htmlFor={`${uid}-${dim}`}
                className="mb-1.5 block text-[11.5px] font-semibold text-[#31551F]"
              >
                {FILTER_LABEL[dim]}
              </label>
              <SelectField
                id={`${uid}-${dim}`}
                compact
                value={filters[dim]}
                options={[ALL[dim], ...options]}
                onChange={(v) => onChange(dim, v)}
              />
            </div>
          ))}
      </div>

      {active && (
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#3F6B28] transition-colors duration-300 hover:text-[#31551F]"
          >
            <RotateCcw size={13} strokeWidth={2} aria-hidden />
            Reset Filter
          </button>
        </div>
      )}
    </div>
  );
}

/* grafik dengan filter sendiri; `build` menerima data yang sudah difilter */
function FilteredChart({
  data,
  dims,
  build,
  wide = false,
}: {
  data: InfografisData;
  dims: FilterDim[];
  wide?: boolean;
  build: (ctx: PanelContext) => ChartProps;
}) {
  const { ctx, bar, fileTag } = usePanelFilters(data, dims, wide);
  const dict = useContext(TranslationsContext);

  const summary = dims
    .filter((dim) => ctx.filters[dim] !== ALL[dim])
    .map((dim) => `${tr(FILTER_LABEL[dim], dict)}: ${tr(ctx.filters[dim], dict)}`)
    .join("  |  ");

  return (
    <ChartPanel
      {...translateChartProps(build(ctx), dict)}
      filters={bar}
      fileTag={fileTag}
      filterSummary={summary}
    />
  );
}

/* kartu (tabel) dengan filter sendiri */
function FilteredShell({
  data,
  dims,
  title,
  icon,
  tone,
  children,
  wide = false,
}: {
  data: InfografisData;
  dims: FilterDim[];
  wide?: boolean;
  title: string;
  icon?: LucideIcon;
  tone?: Tone;
  children: (ctx: PanelContext) => ReactNode;
}) {
  const { ctx, bar } = usePanelFilters(data, dims, wide);

  return (
    <PanelShell title={title} icon={icon} tone={tone} filters={bar}>
      {children(ctx)}
    </PanelShell>
  );
}

/* =========================================================
   PEMBUAT DATA GRAFIK
========================================================= */

const mk = (name: string, color: string, data: number[]): Series => ({
  name,
  color,
  data,
});

type Build = (ctx: PanelContext) => ChartProps;
type PerKey = "penelitian" | "publikasi";
type Look = { icon: LucideIcon; tone: Tone };

/* donat/batang per tahun untuk satu jenis data */
const yearPie =
  (
    title: string,
    fileName: string,
    name: string,
    key: PerKey,
    color: string,
    look: Look
  ): Build =>
  ({ rows, data }) => {
    const stats = perYear(rows, data.years);

    return {
      ...look,
      title,
      fileName,
      labelHeader: "Tahun",
      labels: stats.map((y) => String(y.year)),
      series: [mk(name, color, stats.map((y) => y[key]))],
      vary: true,
      modes: ["pie", "bar", "line", "table"],
      defaultMode: "pie",
    };
  };

/* donat/batang per program studi, dibagi per halaman */
const prodiPie =
  (
    title: string,
    fileName: string,
    name: string,
    key: PerKey,
    color: string,
    look: Look
  ): Build =>
  ({ rows, visibleProdi }) => {
    const stats = visibleProdi.map((p) => ({
      ...p,
      ...aggregate(rows.filter((r) => r.prodi === p.name)),
    }));

    return {
      ...look,
      title,
      fileName,
      labelHeader: "Program Studi",
      labels: stats.map((p) => p.short),
      fullLabels: stats.map((p) => p.name),
      series: [mk(name, color, stats.map((p) => p[key]))],
      vary: true,
      modes: ["pie", "bar", "line", "table"],
      defaultMode: "pie",
      pageSize: PRODI_PAGE_SIZE,
    };
  };

/* garis/batang per tahun untuk beberapa seri */
const yearLines =
  (
    title: string,
    fileName: string,
    value: (y: YearRow) => number[],
    names: string[],
    extra: Partial<ChartProps> = {}
  ): Build =>
  ({ rows, data }) => {
    const stats = perYear(rows, data.years);

    return {
      title,
      fileName,
      labelHeader: "Tahun",
      labels: stats.map((y) => String(y.year)),
      series: names.map((name, i) =>
        mk(name, SERIES[i], stats.map((y) => value(y)[i]))
      ),
      modes: ["line", "bar", "table"],
      defaultMode: "line",
      ...extra,
    };
  };

const buildTotal: Build = ({ rows }) => {
  const t = aggregate(rows);

  return {
    icon: BarChart3,
    tone: tones.emerald,
    title: "Total Penelitian, Pengabdian, Publikasi dan HKI",
    fileName: "total-p3m",
    labelHeader: "Kegiatan",
    labels: ["Penelitian", "Pengabdian", "Publikasi", "HKI"],
    series: [mk("Total", SERIES[0], [t.penelitian, t.pengabdian, t.publikasi, t.hki])],
    vary: true,
    modes: ["bar", "line", "pie", "table"],
    defaultMode: "bar",
  };
};

const buildJurusan: Build = ({ rows, data }) => {
  const stats = data.jurusan.map((name) => ({
    name,
    ...aggregate(rows.filter((r) => r.jurusan === name)),
  }));

  return {
    icon: Building2,
    tone: tones.sky,
    title: "Penelitian, Pengabdian, Publikasi dan HKI Jurusan",
    fileName: "p3m-per-jurusan",
    labelHeader: "Jurusan",
    labels: stats.map((j) => j.name),
    series: [
      mk("Penelitian", SERIES[0], stats.map((j) => j.penelitian)),
      mk("Pengabdian", SERIES[1], stats.map((j) => j.pengabdian)),
      mk("Publikasi", SERIES[2], stats.map((j) => j.publikasi)),
      mk("HKI", SERIES[3], stats.map((j) => j.hki)),
    ],
    modes: ["bar", "line", "table"],
    defaultMode: "bar",
  };
};

const buildPartisipasi = yearLines(
  "Grafik Persentase Partisipasi Dosen",
  "partisipasi-dosen",
  (y) => [
    pct2(y.partPenelitian, y.dosen),
    pct2(y.partPengabdian, y.dosen),
    pct2(y.partPublikasi, y.dosen),
  ],
  ["Penelitian", "Pengabdian", "Publikasi"],
  {
    icon: Users,
    tone: tones.amber,
    percent: true,
    yTitle: "Persen (%)",
    modes: ["line", "bar", "table"],
    note: "Dihitung dari dosen yang terdaftar di Profil Peneliti.",
  }
);

const buildTotalPerTahun = yearLines(
  "Total Penelitian, Pengabdian, Publikasi Per Tahun",
  "total-per-tahun",
  (y) => [y.penelitian, y.pengabdian, y.publikasi],
  ["Penelitian", "Pengabdian", "Publikasi"],
  { icon: TrendingUp, tone: tones.blue, yTitle: "Total Data" }
);

const buildJenisPengabdian: Build = ({ rows }) => {
  const jenis = sumMap(rows, "jenisPengabdian");

  return {
    icon: Handshake,
    tone: tones.fuchsia,
    title: "Perbandingan Pengabdian Per Jenis",
    fileName: "pengabdian-per-jenis",
    labelHeader: "Jenis",
    labels: jenis.map((j) => j.label),
    series: [mk("Pengabdian", SERIES[1], jenis.map((j) => j.value))],
    vary: true,
    modes: ["pie", "bar", "line", "table"],
    defaultMode: "pie",
  };
};

/* grafik dalam Reveal; `delay` untuk kartu kedua dalam satu baris */
function Cell({
  delay,
  ...props
}: ComponentProps<typeof FilteredChart> & { delay?: number }) {
  return (
    <Reveal delay={delay} className="h-full">
      <FilteredChart {...props} />
    </Reveal>
  );
}

const TWO_COLS = "grid grid-cols-1 gap-5 lg:grid-cols-2";

/* =========================================================
   HALAMAN INFOGRAFIS
========================================================= */

export default function InfografisPage() {
  const [data, setData] = useState<InfografisData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reduceMotion = usePrefersReducedMotion();
  const heroRef = useHeroScroll<HTMLElement>(reduceMotion);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/infografis`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (!res.ok) throw new Error(`Terjadi kesalahan (kode ${res.status}).`);

        const json = await res.json();

        if (!cancelled) {
          setData(sanitizeData({ ...EMPTY_DATA, ...(json.data ?? {}) }));
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat data infografis."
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

  return (
    <UpdatedAtContext.Provider value={data.updated_at}>
      <TranslationsContext.Provider value={data.translations}>
        <main
          className={`${poppins.className} -mt-[72px] overflow-x-hidden bg-white text-[#1F2A1A] antialiased`}
        >
          <ScrollProgress />

          {/* HERO */}
          <section
            ref={heroRef}
            className="hero-bg relative overflow-hidden pt-[72px] text-white"
            style={{ backgroundImage: HERO_GRADIENT }}
          >
            <div className="hero-content relative z-10 mx-auto max-w-[1120px] px-5 pb-16 pt-14 text-center md:px-7 md:pb-24 md:pt-20">
              <div className="mx-auto max-w-[720px]">
                <h1 className="text-[36px] font-semibold uppercase leading-[1.15] tracking-[0.04em] [text-wrap:balance] sm:text-[44px] md:text-[52px]">
                  <span className="kata text-[#CDEBB5]" style={delayStyle(120)}>
                    Infografis
                  </span>{" "}
                </h1>

                <p
                  className="timbul mx-auto mt-5 max-w-[850px] text-[14px] font-normal leading-[1.8] text-white/90 [text-shadow:0_1px_12px_rgba(12,32,6,0.35)] sm:text-[15px]"
                  style={delayStyle(320)}
                >
                  Informasi visual mengenai perkembangan penelitian, pengabdian,
                  publikasi, HKI, dan bidang fokus penelitian Politeknik Negeri
                  Batam.
                </p>
              </div>
            </div>
          </section>

          {error && (
            <section className="bg-white pt-10">
              <div className="mx-auto max-w-[1120px] px-5 md:px-7">
                <p
                  role="alert"
                  className="rounded-xl border border-[#F3C9C9] bg-[#FFF1F1] px-4 py-3 text-[13px] text-[#B91C1C]"
                >
                  {error}
                </p>
              </div>
            </section>
          )}

          {loading ? (
            <section className="bg-white py-20 md:py-28">
              <p className="flex items-center justify-center gap-2.5 text-[13px] text-[#5E6B58]">
                <Loader2
                  size={18}
                  strokeWidth={1.8}
                  aria-hidden
                  className="animate-spin"
                />
                Memuat data infografis...
              </p>
            </section>
          ) : (
            <>
              {/* 1. RINGKASAN KESELURUHAN */}
              <section id="ringkasan" className="scroll-mt-20 bg-white py-16 md:py-20">
                <div className="mx-auto max-w-[1120px] px-5 md:px-7">
                  <SectionTitle
                    icon={BarChart3}
                    tone={tones.emerald}
                    title="Ringkasan Keseluruhan P3M"
                    accentWords={2}
                    description="Total penelitian, pengabdian, publikasi, dan HKI Politeknik Negeri Batam. Setiap grafik punya filter sendiri, bisa diganti tampilannya (garis, batang, atau data), dan diunduh sebagai gambar (PNG) atau data (CSV) sesuai filternya."
                    extra={
                      data.updated_at ? <UpdatedAt date={data.updated_at} /> : null
                    }
                  />

                  <div className={TWO_COLS}>
                    <Cell data={data} dims={["year", "jurusan", "prodi"]} build={buildTotal} />
                    <Cell delay={110} data={data} dims={["year"]} build={buildJurusan} />
                  </div>
                </div>
              </section>

              {/* 2. PERKEMBANGAN PER TAHUN */}
              <section
                id="perkembangan"
                className="scroll-mt-20 bg-[#EEF5E8] py-16 md:py-20"
              >
                <div className="mx-auto max-w-[1120px] px-5 md:px-7">
                  <SectionTitle
                    icon={TrendingUp}
                    tone={tones.blue}
                    title="Perkembangan Per Tahun"
                    description="Partisipasi dosen serta jumlah penelitian, pengabdian, dan publikasi dari tahun ke tahun."
                  />

                  <div className="space-y-5">
                    <Reveal>
                      <FilteredChart wide data={data} dims={["jurusan", "prodi"]} build={buildPartisipasi} />
                    </Reveal>

                    <Reveal>
                      <FilteredChart wide data={data} dims={["jurusan", "prodi"]} build={buildTotalPerTahun} />
                    </Reveal>

                    <div className={TWO_COLS}>
                      <Cell
                        data={data}
                        dims={["jurusan", "prodi"]}
                        build={yearPie(
                          "Perbandingan Penelitian Per Tahun",
                          "penelitian-per-tahun",
                          "Penelitian",
                          "penelitian",
                          SERIES[0],
                          { icon: FlaskConical, tone: tones.rose }
                        )}
                      />
                      <Cell
                        delay={110}
                        data={data}
                        dims={["jurusan", "prodi"]}
                        build={yearPie(
                          "Perbandingan Publikasi Ilmiah Per Tahun",
                          "publikasi-per-tahun",
                          "Publikasi",
                          "publikasi",
                          SERIES[2],
                          { icon: BookOpen, tone: tones.violet }
                        )}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. PERBANDINGAN PER PRODI DAN PROGRAM */}
              <section
                id="prodi-program"
                className="scroll-mt-20 bg-white py-16 md:py-20"
              >
                <div className="mx-auto max-w-[1120px] px-5 md:px-7">
                  <SectionTitle
                    icon={Layers}
                    tone={tones.sky}
                    title="Perbandingan Prodi dan Program"
                    accentWords={2}
                    description="Perbandingan penelitian dan publikasi per program studi, serta penelitian dan pengabdian berdasarkan jenisnya."
                  />

                  <div className="space-y-5">
                    <div className={TWO_COLS}>
                      <Cell
                        data={data}
                        dims={["year", "jurusan"]}
                        build={prodiPie(
                          "Perbandingan Penelitian Per Prodi",
                          "penelitian-per-prodi",
                          "Penelitian",
                          "penelitian",
                          SERIES[0],
                          { icon: FlaskConical, tone: tones.orange }
                        )}
                      />
                      <Cell
                        delay={110}
                        data={data}
                        dims={["year", "jurusan"]}
                        build={prodiPie(
                          "Perbandingan Publikasi Ilmiah Per Prodi",
                          "publikasi-per-prodi",
                          "Publikasi",
                          "publikasi",
                          SERIES[2],
                          { icon: BookOpen, tone: tones.cyan }
                        )}
                      />
                    </div>

                    <div className={TWO_COLS}>
                      <Reveal className="h-full">
                        <FilteredShell
                          data={data}
                          dims={["year", "jurusan", "prodi"]}
                          title="Penelitian Berdasarkan Jenis Program"
                          icon={ListChecks}
                          tone={tones.lime}
                        >
                          {({ rows }) => (
                            <DataTable
                              rows={sumMap(rows, "programPenelitian")}
                              columns={programCols}
                              controls={false}
                              minWidth={320}
                              footer={
                                <tr className="border-t border-[#D9E2D3] bg-[#F6F9F3]">
                                  <td className={td} />
                                  <td className={`${td} font-semibold`}>Total</td>
                                  <td className={`${td} text-right font-semibold text-[#31551F]`}>
                                    {aggregate(rows).penelitian}
                                  </td>
                                </tr>
                              }
                            />
                          )}
                        </FilteredShell>
                      </Reveal>

                      <Cell delay={110} data={data} dims={["year", "jurusan", "prodi"]} build={buildJenisPengabdian} />
                    </div>
                  </div>
                </div>
              </section>

              {/* 4. DATA RINCI */}
              <section
                id="data-rinci"
                className="scroll-mt-20 bg-[#EEF5E8] py-16 md:py-20"
              >
                <div className="mx-auto max-w-[1120px] px-5 md:px-7">
                  <SectionTitle
                    icon={Table}
                    tone={tones.violet}
                    title="Data Rinci"
                    description="Tabel lengkap per tahun dan per dosen. Bisa dicari, diurutkan, dan difilter."
                  />

                  <div className="space-y-5">
                    <Reveal>
                      <FilteredShell
                        data={data}
                        wide
                        dims={["jurusan", "prodi"]}
                        title="Data Statistik Keseluruhan Penelitian, Pengabdian, dan Publikasi Per Tahun"
                        icon={CalendarDays}
                        tone={tones.emerald}
                      >
                        {({ rows }) => (
                          <DataTable
                            rows={perYear(rows, data.years)}
                            columns={yearCols}
                            minWidth={1200}
                            defaultSort={{ key: "year", dir: "desc" }}
                          />
                        )}
                      </FilteredShell>
                    </Reveal>

                    <Reveal>
                      <FilteredShell
                        data={data}
                        wide
                        dims={["jurusan", "prodi"]}
                        title="Data Kinerja Penelitian, Pengabdian, dan Publikasi Seluruh Dosen"
                        icon={Users}
                        tone={tones.sky}
                      >
                        {({ filters }) => {
                          const short = data.prodi.find(
                            (p) => p.name === filters.prodi
                          )?.short;

                          const dosenRows = data.dosen.filter(
                            (d) =>
                              (filters.jurusan === ALL.jurusan ||
                                d.jurusan === filters.jurusan) &&
                              (filters.prodi === ALL.prodi || short === d.prodi)
                          );

                          return (
                            <>
                              <p className="mb-3 text-[12px] text-[#5E6B58]">
                                Total data:{" "}
                                <span className="font-semibold text-[#2F3B2A]">
                                  {dosenRows.length}
                                </span>
                              </p>
                              <DataTable rows={dosenRows} columns={dosenCols} minWidth={640} />
                            </>
                          );
                        }}
                      </FilteredShell>
                    </Reveal>
                  </div>
                </div>
              </section>
            </>
          )}

          <style>{`
            html { scroll-behavior: smooth; }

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
      </TranslationsContext.Provider>
    </UpdatedAtContext.Provider>
  );
}