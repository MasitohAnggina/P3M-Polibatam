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
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Download,
  FileText,
  FolderOpen,
  RotateCcw,
  Search,
} from "lucide-react";

/* =========================================================
   HALAMAN DOKUMEN & PANDUAN
   Alamat  : /dokumen-dan-panduan  (submenu Informasi di navbar)
   Isi     : buku panduan, template, formulir, SK / surat edaran
             yang bisa diunduh. Tidak ada halaman detail; setiap
             kartu langsung membuka / mengunduh file.
   Data    : diambil dari API Laravel (/api/dokumen), diisi lewat
             halaman admin Dokumen & Panduan.

   Font, warna, dan animasi sama dengan halaman lain.
   teks utama #1F2A1A | hijau #31551F | hijau gelap #213B14
   hijau medium #3F6B28 | aksen #8DC26F | hijau muda #EEF4EA
   muted #5E6B58 | garis #D9E2D3 | latar lembut #F6F9F3
========================================================= */

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* Gradien hero (sama dengan hero halaman Penelitian) */
const HERO_GRADIENT = [
  "linear-gradient(180deg, rgba(10,28,5,0.35) 0%, rgba(10,28,5,0) 45%)",
  "linear-gradient(135deg,#1B4010 0%,#2F5F1F 38%,#4C8E32 72%,#78B35A 100%)",
].join(", ");

const delayStyle = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/* =========================================================
   KONSTANTA & TIPE
========================================================= */

const ALL_CATEGORIES = "Semua Dokumen";
const ALL_YEARS = "Semua Tahun";

const documentCategories = [
  ALL_CATEGORIES,
  "Panduan",
  "Template",
  "Formulir",
  "SK & Surat Edaran",
] as const;

type DocumentCategory = Exclude<
  (typeof documentCategories)[number],
  typeof ALL_CATEGORIES
>;

type DocumentItem = {
  /* id unik, dipakai sebagai key React */
  id: string;
  title: string;
  category: DocumentCategory;
  year: string;
  /* tanggal tampil di kartu, contoh: "1 April 2026".
     Kalau kosong, yang tampil hanya tahun. */
  date?: string;
  /* "YYYY-MM-DD" untuk mengurutkan */
  dateValue: string;
  /* keterangan singkat; ikut dicari di kolom pencarian
     (belum tampil di kartu) */
  description?: string;
  /* format file, contoh: "PDF", "DOCX", "XLSX" */
  format?: string;
  /* ukuran file, contoh: "2,4 MB" */
  size?: string;
  /* link file (SharePoint, Google Drive, atau "/dokumen/nama.pdf"
     bila ditaruh di folder public). Dibuka di tab baru.
     "#" berarti file belum tersedia. */
  href: string;
};

/* Bentuk data dari API Laravel */
type ApiDokumen = {
  id: number;
  judul: string;
  kategori: string;
  tahun: string | number;
  tanggal: string | null;
  keterangan: string | null;
  format: string | null;
  ukuran: string | null;
  link_file: string;
};

/* Atur NEXT_PUBLIC_API_URL di .env.local, contoh:
   NEXT_PUBLIC_API_URL=http://localhost:8000/api */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/* "2026-04-29" -> "29 April 2026" */
function formatDate(value: string) {
  const [year, month, day] = value.split("-");

  if (!year || !month || !day) return "";

  return `${Number(day)} ${MONTH_NAMES[Number(month) - 1] ?? ""} ${year}`;
}

/* hanya http(s), "www.", atau path "/..." yang boleh jadi link file.
   Selain itu (mis. javascript:) dianggap belum tersedia. */
function safeHref(url: string | null): string {
  const value = (url ?? "").trim();
  if (/^https?:\/\//i.test(value)) return value;
  if (/^www\./i.test(value)) return `https://${value}`;
  if (/^\/(?![\/\\])/.test(value)) return value;
  return "#";
}

function fromApi(item: ApiDokumen): DocumentItem {
  /* Laravel bisa mengirim "2026-04-29T00:00:00.000000Z" */
  const dateValue = (item.tanggal ?? "").slice(0, 10);

  return {
    id: String(item.id),
    title: item.judul,
    category: item.kategori as DocumentCategory,
    year: String(item.tahun),
    date: formatDate(dateValue) || undefined,
    dateValue,
    description: item.keterangan ?? undefined,
    format: item.format ?? undefined,
    size: item.ukuran ?? undefined,
    href: safeHref(item.link_file),
  };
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

/* =========================================================
   ANIMASI MUNCUL (disamakan persis dengan Beranda)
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

/* Judul bagian (sama dengan halaman Penelitian) */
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
    <Reveal className="mb-8 md:mb-10">
      <div className="flex items-center gap-3.5 md:gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EAF3E4] text-[#4C7A34] md:h-14 md:w-14">
          <FolderOpen size={26} strokeWidth={1.8} aria-hidden />
        </span>

        <h2 className="max-w-[640px] text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1F2A1A] sm:text-[30px] md:text-[34px]">
          {words.join(" ")} <span className="text-[#4C8E32]">{last}</span>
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

/* Dropdown filter (sama dengan halaman Penelitian) */
function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <span className="relative block">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-xl border border-[#D9E2D3] bg-white pl-4 pr-10 text-[13px] outline-none focus:border-[#31551F]"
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
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#5E6B58]"
      />
    </span>
  );
}

/* Tampilan saat daftar kosong (memuat, gagal, belum ada data,
   atau hasil filter kosong). Tombol reset hanya bila ada filter aktif. */
function EmptyState({
  title,
  description,
  onReset,
}: {
  title: string;
  description?: string;
  onReset?: () => void;
}) {
  return (
    <Reveal>
      <div className="rounded-2xl border border-[#D9E2D3] bg-white px-6 py-16 text-center md:py-20">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#EEF4EA] text-[#31551F]">
          <Search size={26} strokeWidth={1.6} aria-hidden />
        </span>

        <p className="mt-6 text-[16px] font-semibold text-[#1F2A1A]">
          {title}
        </p>

        {description && (
          <p className="mx-auto mt-3 max-w-[420px] text-[13.5px] leading-[1.85] text-[#5E6B58]">
            {description}
          </p>
        )}

        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="group mt-8 inline-flex items-center gap-2 rounded-md bg-[#31551F] px-6 py-3.5 text-[13px] font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#3F6B28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
          >
            Reset Filter
            <ArrowRight
              size={15}
              strokeWidth={1.8}
              aria-hidden
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </button>
        )}
      </div>
    </Reveal>
  );
}

/* =========================================================
   KARTU DOKUMEN
   Seluruh kartu adalah link ke file (tab baru).
   Susunan: tanggal + format + ikon unduh, judul, lalu
   jenis dokumen dan ajakan "Unduh".
   (Di layar sentuh ajakan "Unduh" selalu tampil; di desktop
   muncul saat hover / fokus keyboard.)
========================================================= */

function DocumentCard({ item }: { item: DocumentItem }) {
  /* selama link masih "#", jangan buka tab baru / lompat ke atas */
  const isPlaceholder = item.href === "#";

  const label = isPlaceholder
    ? `${item.title} (file belum tersedia)`
    : `Unduh ${item.title}${item.format ? ` (${item.format})` : ""}`;

  /* tanpa file: bukan link, tanpa efek hover */
  const Card = isPlaceholder ? "div" : "a";

  return (
    <Card
      {...(isPlaceholder
        ? {}
        : {
            href: item.href,
            target: "_blank",
            rel: "noopener noreferrer",
            "aria-label": label,
          })}
      className={`relative flex h-full flex-col overflow-hidden rounded-xl border border-[#D9E2D3] bg-white p-6 ${
        isPlaceholder
          ? ""
          : "group transition-all duration-300 hover:-translate-y-0.5 hover:border-[#8DC26F] hover:shadow-[0_12px_28px_rgba(49,85,31,0.10)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
      }`}
    >
      {/* garis aksen kiri saat hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-[#31551F] transition-transform duration-300 group-hover:scale-y-100"
      />

      {/* BARIS ATAS: tanggal, format, unduh */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-medium text-[#5E6B58]">
          <span className="inline-flex items-center gap-2">
            <CalendarDays
              size={13}
              strokeWidth={1.8}
              aria-hidden
              className="text-[#3F6B28]"
            />
            {item.date ?? item.year}
          </span>

          {item.format && (
            <span className="inline-flex items-center gap-2">
              <FileText
                size={13}
                strokeWidth={1.8}
                aria-hidden
                className="text-[#3F6B28]"
              />
              {item.format}
              {item.size ? ` · ${item.size}` : ""}
            </span>
          )}
        </div>

        {!isPlaceholder && (
          <Download
            size={17}
            strokeWidth={1.9}
            aria-hidden
            className="shrink-0 text-[#1F2A1A] transition-colors duration-300 group-hover:text-[#31551F]"
          />
        )}
      </div>

      {/* JUDUL */}
      <h3 className="mt-6 line-clamp-3 text-[15px] font-semibold leading-[1.6] tracking-[-0.005em] text-[#1F2A1A] transition-colors duration-300 group-hover:text-[#31551F] md:text-[16px]">
        {item.title}
      </h3>

      {/* BARIS BAWAH */}
      <div className="mt-auto flex items-center justify-between gap-4 pt-8">
        <span className="rounded-full bg-[#EEF4EA] px-3 py-1.5 text-[10.5px] font-semibold leading-none text-[#31551F]">
          {item.category}
        </span>

        {isPlaceholder ? (
          <span className="text-[11px] font-medium text-[#5E6B58]">
            Belum tersedia
          </span>
        ) : (
          <span
            aria-hidden
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#31551F] transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100"
          >
            Unduh
            <ArrowRight size={13} strokeWidth={2} />
          </span>
        )}
      </div>
    </Card>
  );
}

/* =========================================================
   HALAMAN
========================================================= */

export default function DokumenPanduanPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  const [year, setYear] = useState<string>(ALL_YEARS);

  const reduceMotion = usePrefersReducedMotion();
  const heroRef = useHeroScroll<HTMLElement>(reduceMotion);

  /* data dokumen dari API */
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/dokumen`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (!res.ok) throw new Error(`Kode ${res.status}`);

        const json = await res.json();

        if (!cancelled) {
          setDocuments(((json.data ?? []) as ApiDokumen[]).map(fromApi));
          setLoadError("");
        }
      } catch {
        if (!cancelled) setLoadError("Data dokumen gagal dimuat.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  /* tahun diambil otomatis dari data, terbaru di atas */
  const years = useMemo(
    () => [
      ALL_YEARS,
      ...Array.from(new Set(documents.map((d) => d.year))).sort((a, b) =>
        b.localeCompare(a)
      ),
    ],
    [documents]
  );

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return documents
      .filter((d) => {
        const matchCategory =
          category === ALL_CATEGORIES || d.category === category;
        const matchYear = year === ALL_YEARS || d.year === year;
        const matchSearch =
          keyword === "" ||
          d.title.toLowerCase().includes(keyword) ||
          (d.description ?? "").toLowerCase().includes(keyword);

        return matchCategory && matchYear && matchSearch;
      })
      /* tahun terbaru, lalu tanggal terbaru, lalu data terbaru */
      .sort(
        (a, b) =>
          b.year.localeCompare(a.year) ||
          b.dateValue.localeCompare(a.dateValue) ||
          Number(b.id) - Number(a.id)
      );
  }, [documents, search, category, year]);

  const hasActiveFilter =
    search !== "" || category !== ALL_CATEGORIES || year !== ALL_YEARS;

  const resetFilters = () => {
    setSearch("");
    setCategory(ALL_CATEGORIES);
    setYear(ALL_YEARS);
  };

  /* teks keadaan kosong */
  const emptyTitle = loading
    ? "Memuat dokumen..."
    : loadError
      ? loadError
      : documents.length === 0
        ? "Belum ada dokumen"
        : "Dokumen tidak ditemukan";

  const emptyDescription =
    loading || loadError
      ? undefined
      : documents.length === 0
        ? "Dokumen akan tampil di sini setelah ditambahkan oleh admin."
        : "Tidak ada dokumen yang sesuai dengan jenis, tahun, atau kata kunci yang dipilih.";

  return (
    <main
      className={`${poppins.className} -mt-[72px] overflow-x-hidden bg-white text-[#1F2A1A] antialiased`}
    >
      <ScrollProgress />

      {/* =====================================================
          HERO (sama dengan hero halaman Penelitian)
      ====================================================== */}
      <section
        ref={heroRef}
        className="hero-bg relative overflow-hidden pt-[72px] text-white"
        style={{ backgroundImage: HERO_GRADIENT }}
      >
        <div className="hero-content relative z-10 mx-auto max-w-[1120px] px-5 pb-16 pt-14 text-center md:px-7 md:pb-24 md:pt-20">
          <div className="mx-auto max-w-[720px]">
            <h1 className="text-[36px] font-semibold uppercase leading-[1.15] tracking-[0.04em] [text-wrap:balance] sm:text-[44px] md:text-[52px]">
              {"Dokumen & Panduan".split(" ").map((word, index) => (
                <span key={`${word}-${index}`}>
                  <span className="kata text-[#CDEBB5]" style={delayStyle(120 + index * 80)}>
                    {word}
                  </span>{" "}
                </span>
              ))}
            </h1>

            <p
              className="timbul mx-auto mt-5 max-w-[560px] text-[14px] font-normal leading-[1.8] text-white/90 [text-shadow:0_1px_12px_rgba(12,32,6,0.35)] sm:text-[15px]"
              style={delayStyle(320)}
            >
              Buku panduan, template, formulir, dan dokumen resmi P3M yang
              dapat diunduh untuk mendukung kegiatan penelitian dan pengabdian.
            </p>
          </div>
        </div>
      </section>

      {/* =====================================================
          DAFTAR DOKUMEN
      ====================================================== */}
      <section id="dokumen" className="scroll-mt-20 bg-white py-16 md:py-20">
        <div className="mx-auto max-w-[1120px] px-5 md:px-7">
          <SectionTitle
            title="Daftar dokumen"
            description={
              loading || loadError
                ? "Buku panduan, template, formulir, dan dokumen resmi P3M."
                : `Temukan ${filtered.length} dokumen untuk penelitian dan pengabdian.`
            }
          />

          {/* ---------- FILTER ---------- */}
          <div className="mb-8 rounded-2xl border border-[#D9E2D3] bg-[#F8FAF6] p-4">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_240px_170px]">
              <label className="relative block md:col-span-2 lg:col-span-1">
                <Search
                  size={16}
                  aria-hidden
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5E6B58]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama dokumen..."
                  aria-label="Cari dokumen"
                  autoComplete="off"
                  className="h-11 w-full rounded-xl border border-[#D9E2D3] bg-white pl-11 pr-4 text-[13px] outline-none focus:border-[#31551F]"
                />
              </label>

              <FilterSelect
                label="Jenis dokumen"
                value={category}
                options={documentCategories}
                onChange={setCategory}
              />

              <FilterSelect
                label="Tahun"
                value={year}
                options={years}
                onChange={setYear}
              />
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#3F6B28]"
              >
                <RotateCcw size={14} aria-hidden />
                Reset filter
              </button>
            )}
          </div>

          {/* ---------- DAFTAR ---------- */}
          {filtered.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
              {filtered.map((item, index) => (
                <Reveal
                  key={item.id}
                  delay={(index % 3) * 80}
                  className="h-full"
                >
                  <DocumentCard item={item} />
                </Reveal>
              ))}
            </div>
          ) : (
            <EmptyState
              title={emptyTitle}
              description={emptyDescription}
              onReset={
                hasActiveFilter && !loading && !loadError
                  ? resetFilters
                  : undefined
              }
            />
          )}
        </div>
      </section>

      {/* =====================================================
          ANIMASI (sama dengan Beranda dan Penelitian)
      ====================================================== */}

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