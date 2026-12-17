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
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Hash,
  RotateCcw,
  Search,
  UserRound,
} from "lucide-react";

/* Halaman /profil-peneliti (harus terdaftar di HERO_PATHS pada Navbar.tsx).
   Data: GET /api/peneliti -> { data: ApiResearcher[] }
   Peneliti yang punya "urutan" tampil di bagian skor tertinggi. */

const FEATURED_TITLE = "Peneliti dengan Skor SINTA Tertinggi";
const FEATURED_NOTE = "Diurutkan dari skor tertinggi. Data SINTA per Desember 2026";
const OTHERS_TITLE = "Peneliti Lainnya";
const FIRST_PAGE_SIZE = 4; // peneliti lainnya di halaman 1
const PAGE_SIZE = 10; // halaman 2 dan seterusnya
const PAGE_WINDOW = 5;

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* Warna: hijau #31551F, latar daftar #EEF5E8.
   Aksen: #CDEBB5 (judul hero), #3F6B28 dan #4C8E32 (teks di latar terang),
   #76AA58 (aksen kartu). */
const HERO_GRADIENT = [
  "linear-gradient(180deg, rgba(10,28,5,0.35) 0%, rgba(10,28,5,0) 45%)",
  "linear-gradient(135deg,#1B4010 0%,#2F5F1F 38%,#4C8E32 72%,#78B35A 100%)",
].join(", ");

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]";

const delayStyle = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const BASE_URL = API_URL.replace(/\/api\/?$/, "");
const ENDPOINT = `${API_URL}/peneliti`;

/* ---------- data ---------- */

type Researcher = {
  id: number;
  name: string;
  prodi: string;
  photo: string;
  profileUrl: string;
  sintaId: string;
  order: number | null;
};

type ApiResearcher = {
  id: number;
  nama: string;
  prodi: string;
  foto: string | null;
  tautan: { label: string; url: string }[] | null;
  urutan: number | null;
};

function photoUrl(path: string | null): string {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return `${BASE_URL}/storage/${path.replace(/^\/?(storage\/)?/, "")}`;
}

/* utamakan tautan SINTA, hanya http(s) */
function pickProfileUrl(links: ApiResearcher["tautan"]): string {
  const valid = (links ?? [])
    .map((row) => (row.url ?? "").trim())
    .filter((url) => /^https?:\/\//i.test(url));
  return valid.find((url) => /sinta/i.test(url)) ?? valid[0] ?? "";
}

function fromApi(item: ApiResearcher): Researcher {
  const profileUrl = pickProfileUrl(item.tautan);
  return {
    id: item.id,
    name: item.nama,
    prodi: item.prodi,
    photo: photoUrl(item.foto),
    profileUrl,
    sintaId: profileUrl.match(/\/authors\/profile\/(\d+)/i)?.[1] ?? "",
    order: item.urutan ?? null,
  };
}

/* nama tanpa gelar, untuk urut abjad */
function coreName(name: string) {
  return name.replace(/^(Dr\.|Prof\.|Ir\.)\s*/i, "").split(",")[0].trim();
}

function compareResearchers(a: Researcher, b: Researcher) {
  if (a.order !== null && b.order !== null) return a.order - b.order;
  if (a.order !== null) return -1;
  if (b.order !== null) return 1;
  return coreName(a.name).localeCompare(coreName(b.name), "id");
}

/* ---------- animasi ---------- */

/* animasi hero mengikuti scroll; dimatikan oleh CSS reduced motion */
function useHeroScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const height = Math.max(el.offsetTop + el.offsetHeight, 1);
      const progress = Math.min(Math.max(window.scrollY / height, 0), 1);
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
  }, []);

  return ref;
}

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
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
      { threshold: 0.15, rootMargin: "0px 0px -50px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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

function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${max > 0 ? el.scrollTop / max : 0})`;
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pointer-events-none fixed left-0 top-0 z-[60] h-[3px] w-full">
      <div ref={barRef} className="h-full origin-left scale-x-0 bg-[#31551F]" />
    </div>
  );
}

/* ---------- komponen ---------- */

function Avatar({ name, photo }: { name: string; photo: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[#EEF4EA]">
      {photo && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={`Foto ${name}`}
          onError={() => setFailed(true)}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <UserRound size={48} strokeWidth={1.5} aria-hidden className="text-[#31551F]/70" />
      )}
    </span>
  );
}

function GroupTitle({
  title,
  note,
  accentWords = 1,
}: {
  title: string;
  note?: string;
  /** jumlah kata terakhir judul yang berwarna hijau muda */
  accentWords?: number;
}) {
  const words = title.split(" ");
  const accent = words.splice(-accentWords).join(" ");

  return (
    <div className="mb-4 flex flex-col gap-1 border-b border-[#CFDDC6] pb-3 lg:flex-row lg:items-end lg:justify-between lg:gap-4">
      <h3 className="text-[18px] font-semibold leading-[1.35] text-[#31551F] md:text-[21px]">
        {words.join(" ")} <span className="text-[#4C8E32]">{accent}</span>
      </h3>
      {note && <p className="text-[12px] text-[#667360]">{note}</p>}
    </div>
  );
}

function Notice({
  title,
  text,
  actionLabel,
  onAction,
  loading = false,
}: {
  title: string;
  text?: string;
  actionLabel?: string;
  onAction?: () => void;
  loading?: boolean;
}) {
  return (
    <div
      role={loading ? "status" : undefined}
      className="rounded-2xl border border-[#D9E2D3] bg-white px-6 py-14 text-center"
    >
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#31551F] to-[#76AA58] text-white">
        {loading ? (
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/30 border-t-white motion-reduce:animate-none" />
        ) : (
          <Search size={26} strokeWidth={1.6} />
        )}
      </span>
      <p className="mt-5 text-[16px] font-semibold">{title}</p>
      {text && (
        <p className="mx-auto mt-2 max-w-[420px] text-[13.5px] leading-[1.75] text-[#667360]">
          {text}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`mt-6 inline-flex items-center gap-2 rounded-md bg-[#31551F] px-5 py-3 text-[13px] font-semibold text-white hover:bg-[#3F6B28] ${FOCUS}`}
        >
          {actionLabel}
          <ArrowRight size={15} strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}

function Pagination({
  current,
  total,
  onChange,
}: {
  current: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const count = Math.min(PAGE_WINDOW, total);
  const start = Math.max(1, Math.min(current - Math.floor(count / 2), total - count + 1));
  const numbers = Array.from({ length: count }, (_, i) => start + i);

  const edgeClass = `flex h-11 items-center justify-center px-3 text-[13px] font-medium text-[#31551F] hover:bg-[#EEF4EA] disabled:pointer-events-none disabled:text-[#A3AE9E] sm:px-5 ${FOCUS}`;

  return (
    <nav aria-label="Halaman daftar peneliti" className="mt-8 flex justify-center md:mt-10">
      <div className="inline-flex items-stretch rounded-xl border border-[#D9E2D3] bg-white">
        <button
          type="button"
          onClick={() => onChange(current - 1)}
          disabled={current === 1}
          aria-label="Halaman sebelumnya"
          className={edgeClass}
        >
          <ChevronLeft size={16} aria-hidden className="sm:hidden" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        {numbers.map((number) => (
          <button
            key={number}
            type="button"
            onClick={() => onChange(number)}
            aria-label={`Halaman ${number}`}
            aria-current={number === current ? "page" : undefined}
            className={`h-11 min-w-[44px] border-l border-[#D9E2D3] text-[13px] font-semibold ${FOCUS} ${
              number === current
                ? "bg-[#31551F] text-white"
                : "text-[#4A5646] hover:bg-[#EEF4EA]"
            }`}
          >
            {number}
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
          <ChevronRight size={16} aria-hidden className="sm:hidden" />
        </button>
      </div>
    </nav>
  );
}

/* Kartu landscape: foto di kiri, nama, prodi, SINTA, dan ikon tautan di kanan.
   rank hanya dibacakan pembaca layar. */
function ResearcherCard({ researcher, rank }: { researcher: Researcher; rank?: number }) {
  const hasLink = researcher.profileUrl !== "";
  const baseClass =
    "group relative flex h-full min-h-[140px] sm:min-h-[180px] overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white transition-all duration-300";

  const content = (
    <>
      <span className="relative block w-[105px] shrink-0 sm:w-[135px]">
        {/* key: status gagal foto direset kalau foto berganti */}
        <Avatar key={researcher.photo} name={researcher.name} photo={researcher.photo} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col justify-center gap-3 p-4 md:px-5">
        {rank !== undefined && <span className="sr-only">Peringkat {rank}. </span>}

        <span className="block min-w-0">
          <span className="block break-words text-[14px] font-semibold leading-[1.45] transition-colors duration-300 group-hover:text-[#31551F] md:text-[15.5px]">
            {researcher.name}
          </span>
          <span className="mt-1 block text-[12px] leading-[1.6] text-[#667360] md:text-[13px]">
            {researcher.prodi}
          </span>
        </span>

        {(researcher.sintaId || hasLink) && (
          <span className="flex items-center justify-between gap-3">
            {researcher.sintaId && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EEF4EA] px-3 py-1.5 text-[12px] font-semibold tabular-nums text-[#31551F]">
                <Hash size={13} aria-hidden />
                ID SINTA: {researcher.sintaId}
              </span>
            )}
            {hasLink && (
              <span
                aria-hidden
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D9E2D3] text-[#31551F] transition-colors duration-300 group-hover:border-[#31551F] group-hover:bg-[#31551F] group-hover:text-white"
              >
                <ExternalLink size={15} />
              </span>
            )}
          </span>
        )}
      </span>
    </>
  );

  if (!hasLink) return <div className={baseClass}>{content}</div>;

  return (
    <a
      href={researcher.profileUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`${baseClass} hover:border-[#76AA58] hover:shadow-[0_14px_32px_rgba(49,85,31,0.12)] ${FOCUS}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[#31551F] to-[#76AA58] transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none"
      />
      {content}
      <span className="sr-only"> (buka profil di tab baru)</span>
    </a>
  );
}

/* HP 1 kolom, layar lebar 2 kolom; urutan dari kiri ke kanan */
function ResearcherGrid({
  items,
  ranks,
}: {
  items: Researcher[];
  ranks?: Map<number, number>;
}) {
  return (
    <ol className="grid gap-3 md:grid-cols-2 md:gap-4">
      {items.map((researcher) => (
        <li key={researcher.id} className="min-w-0">
          <Reveal className="h-full">
            <ResearcherCard researcher={researcher} rank={ranks?.get(researcher.id)} />
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

/* ---------- halaman ---------- */

export default function ProfilPenelitiPage() {
  const heroRef = useHeroScroll<HTMLElement>();

  const [researchers, setResearchers] = useState<Researcher[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const res = await fetch(ENDPOINT, {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Kode ${res.status}`);
        const json = await res.json();
        setResearchers(
          ((json.data ?? []) as ApiResearcher[]).map(fromApi).sort(compareResearchers)
        );
      } catch {
        if (controller.signal.aborted) return;
        setLoadError("Data peneliti belum dapat dimuat. Periksa koneksi Anda lalu coba lagi.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [reloadKey]);

  const resetFilters = () => {
    setSearch("");
    setPage(1);
  };

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return researchers;
    return researchers.filter((r) => `${r.name} ${r.prodi}`.toLowerCase().includes(q));
  }, [researchers, search]);

  /* dihitung dari semua data, tidak berubah saat mencari */
  const ranks = useMemo(
    () => new Map(researchers.filter((r) => r.order !== null).map((r, i) => [r.id, i + 1])),
    [researchers]
  );

  const featured = results.filter((r) => r.order !== null);
  const others = results.filter((r) => r.order === null);
  /* halaman 1 berisi 4 kalau ada peneliti teratas, selain itu 10 */
  const firstSize = featured.length > 0 ? FIRST_PAGE_SIZE : PAGE_SIZE;
  const totalPages = 1 + Math.ceil(Math.max(0, others.length - firstSize) / PAGE_SIZE);
  const currentPage = Math.min(page, totalPages);
  const startIndex = currentPage === 1 ? 0 : firstSize + (currentPage - 2) * PAGE_SIZE;
  const pageResults = others.slice(
    startIndex,
    startIndex + (currentPage === 1 ? firstSize : PAGE_SIZE)
  );

  const goToPage = (number: number) => {
    setPage(Math.min(Math.max(1, number), totalPages));
    document.getElementById("daftar-hasil")?.scrollIntoView({ block: "start" });
  };

  return (
    <main
      className={`${poppins.className} -mt-[72px] overflow-x-hidden bg-white text-[#1F2A1A] antialiased`}
    >
      <ScrollProgress />

      <section
        ref={heroRef}
        className="relative overflow-hidden pt-[72px] text-white"
        style={{ backgroundImage: HERO_GRADIENT }}
      >
        <div className="hero-content relative z-10 mx-auto max-w-[1120px] px-5 pb-16 pt-14 text-center md:px-7 md:pb-24 md:pt-20">
          <div className="mx-auto max-w-[720px]">
            <h1 className="text-[36px] font-bold uppercase leading-[1.15] tracking-[0.04em] sm:text-[44px] md:text-[52px]">
              {["Profil", "Peneliti"].map((word, index) => (
                <span key={word}>
                  <span
                    className={`kata ${index === 1 ? "text-[#CDEBB5]" : ""}`}
                    style={delayStyle(120 + index * 80)}
                  >
                    {word}
                  </span>{" "}
                </span>
              ))}
            </h1>
            <p
              className="timbul mx-auto mt-5 text-[14px] leading-[1.8] text-white/90 sm:text-[15px]"
              style={delayStyle(320)}
            >
              Daftar dosen peneliti Politeknik Negeri Batam beserta tautan profil SINTA
              masing-masing.
            </p>
          </div>
        </div>
      </section>

      <section id="daftar-peneliti" className="scroll-mt-24 bg-[#EEF5E8] py-14 md:py-20">
        <div className="mx-auto max-w-[1120px] px-5 md:px-7">
          <Reveal className="mb-9 md:mb-12">
            <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#3F6B28]">
              Peneliti
            </p>
            <h2 className="text-[26px] font-bold leading-[1.2] tracking-[-0.02em] sm:text-[30px] md:text-[34px]">
              Dosen Peneliti <span className="text-[#3F6B28]">Politeknik Negeri Batam</span>
            </h2>
            <p className="mt-3 max-w-[620px] text-[14px] leading-[1.75] text-[#667360]">
              Cari peneliti berdasarkan nama atau program studi. Pilih peneliti untuk membuka
              profil lengkapnya.
            </p>
          </Reveal>

          <Reveal>
            <div className="rounded-2xl border border-[#D9E2D3] bg-white p-4 shadow-[0_8px_30px_rgba(31,42,26,0.05)] md:p-5">
              <label
                htmlFor="filter-cari"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#31551F]"
              >
                Pencarian
              </label>
              <div className="relative">
                <Search
                  size={16}
                  aria-hidden
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#667360]"
                />
                <input
                  id="filter-cari"
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari nama atau program studi..."
                  className="h-11 w-full rounded-xl border border-[#D9E2D3] bg-[#F6F9F3] pl-11 pr-4 text-[13.5px] outline-none placeholder:text-[#8A9684] hover:border-[#8DC26F] focus:border-[#31551F] focus:bg-white focus:ring-2 focus:ring-[#EEF4EA]"
                />
              </div>

              {!loading && !loadError && (
                <div className="mt-3 flex items-center justify-between gap-4">
                  <p className="text-[13px] text-[#667360]" aria-live="polite">
                    Menampilkan{" "}
                    <span className="font-semibold text-[#3F6B28]">{results.length}</span> peneliti
                  </p>
                  {search.trim() !== "" && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className={`inline-flex items-center gap-1.5 rounded text-[12.5px] font-semibold text-[#3F6B28] ${FOCUS}`}
                    >
                      <RotateCcw size={14} aria-hidden />
                      Reset Pencarian
                    </button>
                  )}
                </div>
              )}
            </div>
          </Reveal>

          <div id="daftar-hasil" className="mt-8 scroll-mt-24">
            {loading ? (
              <Notice loading title="Memuat data peneliti..." />
            ) : loadError ? (
              <Notice
                title="Data gagal dimuat"
                text={loadError}
                actionLabel="Coba Lagi"
                onAction={() => setReloadKey((key) => key + 1)}
              />
            ) : researchers.length === 0 ? (
              <Notice
                title="Belum ada data peneliti"
                text="Data peneliti akan tampil di sini setelah ditambahkan oleh admin."
              />
            ) : results.length === 0 ? (
              <Notice
                title="Peneliti tidak ditemukan"
                text="Coba ubah kata kunci pencarian."
                actionLabel="Reset Pencarian"
                onAction={resetFilters}
              />
            ) : (
              <div className="space-y-12">
                {featured.length > 0 && currentPage === 1 && (
                  <div>
                    <GroupTitle
                      title={FEATURED_TITLE}
                      note={FEATURED_NOTE}
                      accentWords={3}
                    />
                    <ResearcherGrid items={featured} ranks={ranks} />
                  </div>
                )}
                {others.length > 0 && (
                  <div id="peneliti-lainnya" className="scroll-mt-24">
                    {ranks.size > 0 && <GroupTitle title={OTHERS_TITLE} />}
                    <ResearcherGrid items={pageResults} />
                    {totalPages > 1 && (
                      <Pagination current={currentPage} total={totalPages} onChange={goToPage} />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <style>{`
        html { scroll-behavior: smooth; }
        .timbul, .kata {
          animation: timbul 700ms cubic-bezier(.22,1,.36,1) both;
          animation-delay: var(--d, 0ms);
        }
        .kata { display: inline-block; }
        @keyframes timbul {
          from { opacity: 0; transform: translateY(18px); filter: blur(6px); }
          to { opacity: 1; transform: translateY(0); filter: blur(0); }
        }
        .hero-content {
          transform: translate3d(0, calc(var(--p, 0) * 70px), 0);
          opacity: max(0, calc(1 - var(--p, 0) * 1.25));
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