"use client";

import Link from "next/link";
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
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copyright,
  Search,
} from "lucide-react";

/* =========================================================
   FONT (sama dengan Beranda)
========================================================= */

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* gradasi hero (sama dengan Beranda dan Profil): halus dan satu arah,
   hijau tua di kiri atas makin terang ke kanan bawah. Lapisan kedua
   hanya menggelapkan bagian atas sedikit supaya teks putih navbar tetap
   terbaca.

   HERO: gaya sama dengan halaman Profil. Navbar (setinggi 72px)
   transparan di atas hero, jadi <main> diberi -mt-[72px] dan hero diberi
   pt-[72px]. Itu hanya berlaku di tampilan DAFTAR. Tampilan DETAIL dan
   tampilan "memuat" tidak punya hero, jadi di sana main tidak digeser dan
   navbar putih biasa. Halaman ini harus terdaftar di HERO_PATHS dan
   DETAIL_PATHS pada Navbar.tsx ("/hki/hki"). */
const HERO_GRADIENT = [
  "linear-gradient(180deg, rgba(10,28,5,0.35) 0%, rgba(10,28,5,0) 45%)",
  "linear-gradient(135deg,#1B4010 0%,#2F5F1F 38%,#4C8E32 72%,#78B35A 100%)",
].join(", ");

/* set CSS variable --d (delay animasi) tanpa error TypeScript */
const delayStyle = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/* =========================================================
   PALET WARNA (sama dengan Beranda)
   teks utama   : #1F2A1A
   hijau utama  : #31551F
   hijau gelap  : #213B14
   hijau medium : #3F6B28
   hijau aksen  : #8DC26F
   hijau muda   : #EEF4EA
   teks muted   : #667360
   garis        : #D9E2D3
   latar sage   : #EEF5E8
   emas         : #F5C96B (judul hero, tombol utama di blok hijau)
   emas tua     : #8A5A12 (teks di latar terang)
========================================================= */

/* =========================================================
   DATA & API
========================================================= */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

const simp3mLogin = "https://simp3m.polibatam.ac.id/index.php?page=login";

/* jumlah baris per halaman DI TIAP TABEL TAHUN */
const PER_PAGE = 10;

/* jumlah nama inventor yang tampil sebelum tombol "+N lainnya" */
const VISIBLE_INVENTORS = 3;

/* Bentuk data yang dipakai komponen.
   `image` opsional: kalau ada, foto tampil di halaman detail (16:9).
   UBAH: alamat detail sekarang memakai `id` dari database, bukan nomor
   permohonan, karena nomor permohonan boleh kosong:
   /hki/hki#detail-<id> */
type HkiItem = {
  id: string; // UBAH: pengenal tetap untuk detail dan key React
  type: string;
  category: string;
  title: string;
  inventors: string; // dipisah titik koma
  applicationNumber: string; // UBAH: "" kalau tidak ada nomor
  year: string;
  image?: string;
};

/* Bentuk data dari API Laravel (/api/hki) */
type HkiApi = {
  id: number;
  jenis: string;
  kategori: string | null;
  judul: string;
  inventor: string[];
  nomor_permohonan: string | null; // UBAH: boleh null
  tahun: number | string;
  gambar: string | null;
};

const toItem = (row: HkiApi): HkiItem => ({
  id: String(row.id), // UBAH
  type: row.jenis,
  category: row.kategori ?? "",
  title: row.judul,
  inventors: row.inventor.join("; "),
  applicationNumber: row.nomor_permohonan ?? "", // UBAH
  year: String(row.tahun),
  image: row.gambar ?? undefined,
});

const DETAIL_HASH = "#detail-";

/* UBAH: pakai id, bukan nomor permohonan */
const detailHref = (item: HkiItem) =>
  `${DETAIL_HASH}${encodeURIComponent(item.id)}`;

/* "A; B; C" -> ["A", "B", "C"] */
function splitInventors(value: string) {
  return value
    .split(";")
    .map((name) => name.trim())
    .filter(Boolean);
}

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

/* Nomor halaman dengan titik-titik: 1 … 4 5 6 … 18 */
function getPageList(total: number, current: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("…");
  for (let n = start; n <= end; n++) pages.push(n);
  if (end < total - 1) pages.push("…");

  pages.push(total);
  return pages;
}

const hkiTypes = [
  "Semua Jenis",
  "Hak Cipta",
  "Paten",
  "Paten Sederhana",
  "Desain Industri",
  "Merek",
];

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
   `disabled` = true saat hero tidak tampil (tampilan detail) atau saat
   pengguna mematikan animasi. */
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

/* =========================================================
   ANIMASI MUNCUL (disamakan dengan Beranda)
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
   KOMPONEN KECIL
========================================================= */

function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  const words = title.split(" ");
  const last = words.pop();

  return (
    <Reveal className="mb-9 md:mb-12">
      {eyebrow && (
        <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#8A5A12]">
          {eyebrow}
        </p>
      )}

      <h2 className="max-w-[720px] text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1F2A1A] sm:text-[30px] md:text-[34px]">
        {words.join(" ")} <span className="text-[#8A5A12]">{last}</span>
      </h2>

      {description && (
        <p className="mt-3 max-w-[620px] text-[14px] leading-[1.75] text-[#667360]">
          {description}
        </p>
      )}
    </Reveal>
  );
}

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#31551F]"
    >
      {children}
    </label>
  );
}

function SelectField({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full appearance-none rounded-xl border border-[#D9E2D3] bg-white px-4 pr-10 text-[13.5px] text-[#1F2A1A] outline-none transition-all duration-300 hover:border-[#8DC26F] focus:border-[#31551F] focus:ring-2 focus:ring-[#EEF4EA]"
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
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#667360]"
      />
    </div>
  );
}

/* =========================================================
   PAGINASI (dipakai di tiap tabel tahun)
========================================================= */

function Pagination({
  page,
  totalPages,
  label,
  onChange,
}: {
  page: number;
  totalPages: number;
  label: string;
  onChange: (page: number) => void;
}) {
  return (
    <nav
      aria-label={label}
      className="mt-6 flex items-center justify-center gap-2"
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        aria-label="Halaman sebelumnya"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9E2D3] bg-white text-[#31551F] transition-all duration-300 hover:border-[#31551F] hover:bg-[#31551F] hover:text-white disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronLeft size={16} strokeWidth={2} />
      </button>

      {getPageList(totalPages, page).map((number, i) => {
        if (number === "…") {
          return (
            <span
              key={`gap-${i}`}
              aria-hidden
              className="flex h-10 w-6 items-center justify-center text-[#667360]"
            >
              …
            </span>
          );
        }

        const isActive = number === page;

        return (
          <button
            key={number}
            type="button"
            onClick={() => onChange(number)}
            aria-label={`Halaman ${number}`}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border text-[12.5px] font-semibold transition-all duration-300 ${
              isActive
                ? "border-[#31551F] bg-[#31551F] text-white"
                : "border-[#D9E2D3] bg-white text-[#4A5646] hover:border-[#31551F] hover:text-[#31551F]"
            }`}
          >
            {number}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        aria-label="Halaman berikutnya"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9E2D3] bg-white text-[#31551F] transition-all duration-300 hover:border-[#31551F] hover:bg-[#31551F] hover:text-white disabled:pointer-events-none disabled:opacity-40"
      >
        <ChevronRight size={16} strokeWidth={2} />
      </button>
    </nav>
  );
}

/* =========================================================
   BARIS TABEL HKI
========================================================= */

function HKIRow({ item, number }: { item: HkiItem; number: number }) {
  const [expanded, setExpanded] = useState(false);

  const inventors = splitInventors(item.inventors);
  const hiddenCount = Math.max(0, inventors.length - VISIBLE_INVENTORS);
  const shownInventors = expanded
    ? inventors
    : inventors.slice(0, VISIBLE_INVENTORS);

  return (
    <tr className="border-t border-[#E7EDE3] align-top text-[13.5px] font-normal leading-[1.65] text-[#2F3B2A] transition-colors duration-300 hover:bg-[#F7FAF5]">
      <td className="px-5 py-5">{number}</td>

      <td className="px-5 py-5">
        <a
          href={detailHref(item)}
          className="text-[#2F3B2A] underline-offset-2 transition-colors duration-300 hover:text-[#31551F] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
        >
          {item.title}
        </a>
      </td>

      <td className="px-5 py-5">
        <span className="block">{item.type}</span>
        {item.category && (
          <span className="block text-[12.5px] text-[#667360]">
            {item.category}
          </span>
        )}
      </td>

      <td className="px-5 py-5 text-center">{item.year}</td>

      <td className="px-5 py-5 text-center">
        {shownInventors.map((name, i) => (
          <span key={`${name}-${i}`} className="block">
            {name}
          </span>
        ))}

        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="mt-0.5 rounded text-[12.5px] font-medium text-[#31551F] underline-offset-2 transition-colors duration-300 hover:text-[#3F6B28] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
          >
            {expanded ? "Tampilkan lebih sedikit" : `+${hiddenCount} lainnya`}
          </button>
        )}
      </td>

      {/* UBAH: tampilkan "-" kalau tidak ada nomor permohonan */}
      <td className="break-all px-5 py-5 text-center">
        {item.applicationNumber || "-"}
      </td>
    </tr>
  );
}

/* =========================================================
   TABEL PER TAHUN
   Satu tahun = satu tabel. Nomor urut mulai dari 1 di tiap tabel,
   dan paginasi (PER_PAGE baris) berlaku per tabel.
   `resetKey` berubah saat filter/pencarian berubah, supaya halaman
   tabel kembali ke 1.
========================================================= */

function YearTable({
  year,
  items,
  resetKey,
}: {
  year: string;
  items: HkiItem[];
  resetKey: string;
}) {
  const [page, setPage] = useState(1);
  const headingRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  const totalPages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageItems = items.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  /* filter berubah -> kembali ke halaman 1 */
  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  /* pindah halaman -> naik ke judul tabel ini (bukan di render pertama) */
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    jumpTo(headingRef.current);
  }, [safePage]);

  return (
    <Reveal>
      <section aria-label={`Data HKI tahun ${year}`}>
        {/* JUDUL TABEL */}
        <div
          ref={headingRef}
          className="mb-4 flex scroll-mt-24 flex-wrap items-center gap-3"
        >
          <h3 className="text-[20px] font-bold leading-[1.3] tracking-[-0.015em] text-[#31551F] md:text-[22px]">
            Tahun {year}
          </h3>

          <span className="rounded-full bg-[#EEF4EA] px-3 py-1 text-[12px] font-semibold text-[#3F6B28]">
            {items.length} data
          </span>
        </div>

        {/* TABEL */}
        <div className="overflow-x-auto rounded-2xl border border-[#D9E2D3] bg-white shadow-[0_8px_30px_rgba(31,42,26,0.05)]">
          <table className="w-full min-w-[900px] table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[6%]" />
              <col className="w-[31%]" />
              <col className="w-[15%]" />
              <col className="w-[8%]" />
              <col className="w-[20%]" />
              <col className="w-[20%]" />
            </colgroup>

            <thead>
              <tr className="bg-[#31551F] text-[13px] font-semibold text-white">
                <th scope="col" className="px-5 py-4">
                  No
                </th>
                <th scope="col" className="px-5 py-4">
                  Judul
                </th>
                <th scope="col" className="px-5 py-4">
                  Jenis HKI
                </th>
                <th scope="col" className="px-5 py-4 text-center">
                  Tahun
                </th>
                <th scope="col" className="px-5 py-4 text-center">
                  Inventor / Pencipta
                </th>
                <th scope="col" className="px-5 py-4 text-center">
                  No. Permohonan
                </th>
              </tr>
            </thead>

            <tbody>
              {pageItems.map((item, index) => (
                <HKIRow
                  key={item.id} /* UBAH: key pakai id */
                  item={item}
                  number={(safePage - 1) * PER_PAGE + index + 1}
                />
              ))}
            </tbody>
          </table>
        </div>

        {/* PAGINASI TABEL INI (hanya jika lebih dari satu halaman) */}
        {totalPages > 1 && (
          <Pagination
            page={safePage}
            totalPages={totalPages}
            label={`Halaman data HKI tahun ${year}`}
            onChange={setPage}
          />
        )}
      </section>
    </Reveal>
  );
}

/* =========================================================
   TAMPILAN DETAIL HKI
   Dibuka dari tabel di daftar: /hki/hki#detail-<id>

   Seluruh detail (foto, judul, informasi, dan inventor) berada di
   SATU kartu, tidak dipisah per bagian.
========================================================= */

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 py-3.5 sm:grid-cols-[190px_1fr] sm:gap-4">
      <dt className="font-medium text-[#667360]">{label}</dt>
      <dd className="break-words font-medium leading-[1.7] text-[#1F2A1A]">
        {value}
      </dd>
    </div>
  );
}

function HKIDetail({
  item,
  all,
  onBack,
}: {
  item: HkiItem;
  all: HkiItem[];
  onBack: () => void;
}) {
  const inventors = splitInventors(item.inventors);

  /* HKI lain: jenis yang sama dulu. UBAH: dibandingkan lewat id */
  const others = all
    .filter((other) => other.id !== item.id)
    .sort((a, b) => Number(b.type === item.type) - Number(a.type === item.type))
    .slice(0, 3);

  return (
    <section className="bg-white pb-14 pt-8 md:pb-20 md:pt-10">
      <div className="mx-auto max-w-[1120px] px-5 md:px-7">
        {/* TOMBOL KEMBALI */}
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 rounded-lg text-[13px] font-semibold text-[#31551F] transition-colors duration-300 hover:text-[#3F6B28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#31551F]"
        >
          <ArrowLeft
            size={15}
            strokeWidth={2}
            aria-hidden
            className="transition-transform duration-300 group-hover:-translate-x-1"
          />
          Kembali ke Daftar HKI
        </button>

        {/* SATU KARTU: foto, judul, informasi, inventor */}
        <Reveal className="mt-5">
          <article className="overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white shadow-[0_8px_30px_rgba(31,42,26,0.05)]">
            {/* FOTO (16:9), hanya jika ada */}
            {item.image && (
              <div className="relative aspect-[16/9] max-h-[420px] w-full overflow-hidden bg-[#EEF4EA]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.title}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
            )}

            <div className="p-6 md:p-8">
              {/* LABEL + JUDUL */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-lg bg-[#31551F] px-3 py-1 text-[11.5px] font-semibold text-white">
                  {item.type}
                </span>

                {item.category && (
                  <span className="rounded-lg bg-[#EEF4EA] px-3 py-1 text-[11.5px] font-semibold text-[#3F6B28]">
                    {item.category}
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#667360]">
                  <CalendarDays size={14} strokeWidth={2} aria-hidden />
                  {item.year}
                </span>
              </div>

              <h1 className="mt-4 max-w-[900px] text-[19px] font-semibold leading-[1.4] tracking-[-0.015em] text-[#1F2A1A] sm:text-[21px] md:text-[24px]">
                {item.title}
              </h1>

              {/* DETAIL (teks biasa, satu baris per keterangan) */}
              <dl className="mt-6 divide-y divide-[#E7EDE3] border-t border-[#E7EDE3] text-[13.5px]">
                <DetailRow label="Jenis HKI" value={item.type} />

                {item.category && (
                  <DetailRow label="Kategori" value={item.category} />
                )}

                <DetailRow label="Tahun" value={item.year} />

                {/* UBAH: hanya tampil kalau ada nomor permohonan */}
                {item.applicationNumber && (
                  <DetailRow
                    label="No. Permohonan"
                    value={item.applicationNumber}
                  />
                )}

                <DetailRow
                  label="Inventor / Pencipta"
                  value={inventors.join(", ")}
                />
              </dl>
            </div>
          </article>
        </Reveal>

        {/* HKI LAINNYA */}
        {others.length > 0 && (
          <div className="mt-14 border-t border-[#D9E2D3] pt-10 md:mt-16 md:pt-12">
            <Reveal>
              <h2 className="text-[21px] font-bold leading-[1.3] tracking-[-0.02em] text-[#31551F] sm:text-[24px]">
                HKI <span className="text-[#8A5A12]">Lainnya</span>
              </h2>
            </Reveal>

            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {others.map((other, index) => (
                <li key={other.id} /* UBAH: key pakai id */>
                  <Reveal delay={index * 90} className="h-full">
                    <a
                      href={detailHref(other)}
                      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E0A93A] hover:shadow-[0_14px_32px_rgba(49,85,31,0.10)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31551F]"
                    >
                      {/* garis emas menyapu saat hover */}
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[#E0A93A] to-[#F5C96B] transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none"
                      />

                      <span className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#EEF4EA] px-2 py-0.5 text-[11px] font-semibold text-[#3F6B28]">
                          {other.type}
                        </span>
                        <span className="text-[11.5px] font-medium text-[#667360]">
                          {other.year}
                        </span>
                      </span>

                      <span className="mt-3 line-clamp-3 block text-[14px] font-semibold leading-[1.55] text-[#1F2A1A] transition-colors duration-300 group-hover:text-[#31551F]">
                        {other.title}
                      </span>

                      <span className="mt-auto flex items-center justify-between gap-3 pt-4">
                        {/* UBAH: kalau tidak ada nomor, tampilkan kategori */}
                        <span className="truncate text-[12.5px] text-[#667360]">
                          {other.applicationNumber || other.category || "-"}
                        </span>
                        <ChevronRight
                          size={16}
                          strokeWidth={2.2}
                          aria-hidden
                          className="shrink-0 text-[#31551F] transition-transform duration-300 group-hover:translate-x-1"
                        />
                      </span>
                    </a>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/* =========================================================
   HALAMAN HKI
   - tampilan daftar  : /hki/hki
   - tampilan detail  : /hki/hki#detail-<id>
========================================================= */

export default function HKIPage() {
  const [hkiData, setHkiData] = useState<HkiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("Semua Jenis");
  const [year, setYear] = useState("Semua Tahun");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const prevSelected = useRef<string | null>(null);

  /* animasi hero (hanya di tampilan daftar, yang punya hero) */
  const reduceMotion = usePrefersReducedMotion();
  const heroRef = useHeroScroll<HTMLElement>(reduceMotion || selectedId !== null);

  /* ambil data dari API */
  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/hki`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat data HKI");
        return res.json();
      })
      .then((json) => setHkiData((json.data as HkiApi[]).map(toItem)))
      .catch((err) => {
        if (err.name !== "AbortError") setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  /* pilihan tahun dibuat otomatis dari data (terbaru di atas) */
  const hkiYears = useMemo(
    () => [
      "Semua Tahun",
      ...Array.from(new Set(hkiData.map((item) => item.year))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    ],
    [hkiData]
  );

  /* baca id detail dari hash URL (juga untuk tombol back/forward browser) */
  useEffect(() => {
    const readHash = () => {
      const hash = window.location.hash;
      setSelectedId(
        hash.startsWith(DETAIL_HASH)
          ? decodeURIComponent(hash.slice(DETAIL_HASH.length))
          : null
      );
    };

    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  /* atur posisi scroll saat pindah daftar <-> detail */
  useEffect(() => {
    if (selectedId) {
      jumpTo(null);
    } else if (prevSelected.current) {
      jumpTo(document.getElementById("data-hki"));
    }
    prevSelected.current = selectedId;
  }, [selectedId]);

  const closeDetail = () => {
    window.location.hash = "data-hki";
  };

  /* UBAH: dicari lewat id */
  const selected = hkiData.find((item) => item.id === selectedId);

  const filteredHKI = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return hkiData.filter((item) => {
      const fullType = item.category
        ? `${item.type} - ${item.category}`
        : item.type;

      const matchSearch =
        keyword === "" ||
        item.title.toLowerCase().includes(keyword) ||
        item.inventors.toLowerCase().includes(keyword) ||
        item.applicationNumber.toLowerCase().includes(keyword) ||
        fullType.toLowerCase().includes(keyword);

      const matchType = type === "Semua Jenis" || item.type === type;
      const matchYear = year === "Semua Tahun" || item.year === year;

      return matchSearch && matchType && matchYear;
    });
  }, [hkiData, search, type, year]);

  /* kelompokkan hasil filter per tahun: satu tahun = satu tabel.
     Tahun terbaru di atas. */
  const yearGroups = useMemo(() => {
    const groups = new Map<string, HkiItem[]>();

    filteredHKI.forEach((item) => {
      const list = groups.get(item.year);
      if (list) list.push(item);
      else groups.set(item.year, [item]);
    });

    return Array.from(groups.entries())
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([groupYear, items]) => ({ year: groupYear, items }));
  }, [filteredHKI]);

  /* jumlah per jenis dari hasil filter, untuk ringkasan di atas tabel */
  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filteredHKI.forEach((item) =>
      counts.set(item.type, (counts.get(item.type) ?? 0) + 1)
    );
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [filteredHKI]);

  /* berubah saat filter/pencarian berubah, dipakai untuk mengembalikan
     tiap tabel tahun ke halaman 1 */
  const resetKey = `${search}|${type}|${year}`;

  /* hero hanya ada di tampilan daftar (bukan "memuat" dan bukan detail) */
  const showHero = !(selectedId && loading) && !selected;

  return (
    <main
      className={`${poppins.className} ${
        showHero ? "-mt-[72px]" : ""
      } overflow-x-hidden bg-white text-[#1F2A1A] antialiased`}
    >
      <ScrollProgress />

      {selectedId && loading ? (
        <p className="py-32 text-center text-[13.5px] text-[#667360]">
          Memuat data HKI...
        </p>
      ) : selected ? (
        <HKIDetail
          key={selected.id} /* UBAH: key pakai id */
          item={selected}
          all={hkiData}
          onBack={closeDetail}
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
                <h1 className="text-[36px] font-bold leading-[1.15] tracking-[0.02em] [text-wrap:balance] sm:text-[44px] md:text-[52px]">
                  {"HKI".split(" ").map((word, index) => (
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
                  className="timbul mx-auto mt-5 max-w-[850px] text-[14px] font-normal leading-[1.8] text-white/90 [text-shadow:0_1px_12px_rgba(12,32,6,0.35)] sm:text-[15px]"
                  style={delayStyle(320)}
                >
                  Informasi dan data Hak Kekayaan Intelektual yang dikelola oleh
                  P3M Politeknik Negeri Batam.
                </p>
              </div>
            </div>
          </section>

          {/* =====================================================
              DATA HKI
          ===================================================== */}
          <section id="data-hki" className="scroll-mt-20 bg-white py-16 md:py-20">
            <div className="mx-auto max-w-[1120px] px-5 md:px-7">
              <SectionTitle
                eyebrow="Data HKI"
                title="Hak Kekayaan Intelektual"
                description="Daftar Hak Kekayaan Intelektual Politeknik Negeri Batam."
              />

              {/* ---------- FILTER ---------- */}
              <Reveal>
                <div className="rounded-2xl border border-[#D9E2D3] bg-white p-4 shadow-[0_8px_30px_rgba(31,42,26,0.05)] md:p-5">
                  <div className="grid gap-4 md:grid-cols-[200px_160px_1fr]">
                    <div>
                      <FieldLabel htmlFor="filter-jenis">Jenis HKI</FieldLabel>

                      <SelectField
                        id="filter-jenis"
                        value={type}
                        options={hkiTypes}
                        onChange={setType}
                      />
                    </div>

                    <div>
                      <FieldLabel htmlFor="filter-tahun">Tahun</FieldLabel>

                      <SelectField
                        id="filter-tahun"
                        value={year}
                        options={hkiYears}
                        onChange={setYear}
                      />
                    </div>

                    <div>
                      <FieldLabel htmlFor="filter-cari">Pencarian</FieldLabel>

                      <div className="relative">
                        <Search
                          size={16}
                          strokeWidth={1.8}
                          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#667360]"
                        />

                        <input
                          id="filter-cari"
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Cari judul, inventor, atau nomor permohonan..."
                          className="h-10 w-full rounded-xl border border-[#D9E2D3] bg-white pl-11 pr-4 text-[13.5px] text-[#1F2A1A] outline-none transition-all duration-300 placeholder:text-[#A3AE9E] hover:border-[#8DC26F] focus:border-[#31551F] focus:ring-2 focus:ring-[#EEF4EA]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>

              {/* ---------- JUMLAH DATA ---------- */}
              <Reveal delay={80}>
                <div className="mb-6 mt-6 flex items-center justify-between gap-4">
                  <p className="text-[13px] text-[#667360]">
                    Menampilkan{" "}
                    <span className="font-semibold text-[#1F2A1A]">
                      {filteredHKI.length}
                    </span>{" "}
                    data HKI
                    {yearGroups.length > 1 && (
                      <>
                        {" "}
                        dalam{" "}
                        <span className="font-semibold text-[#1F2A1A]">
                          {yearGroups.length}
                        </span>{" "}
                        tahun
                      </>
                    )}
                  </p>

                  {typeCounts.length > 0 && (
                    <p className="hidden text-right text-[12.5px] text-[#667360] md:block">
                      {typeCounts
                        .map(([name, count]) => `${count} ${name}`)
                        .join(" · ")}
                    </p>
                  )}
                </div>
              </Reveal>

              {/* ---------- TABEL PER TAHUN ---------- */}
              <div className="grid gap-12">
                {yearGroups.map((group) => (
                  <YearTable
                    key={group.year}
                    year={group.year}
                    items={group.items}
                    resetKey={resetKey}
                  />
                ))}

                {/* MEMUAT */}
                {loading && (
                  <p className="py-10 text-center text-[13.5px] text-[#667360]">
                    Memuat data HKI...
                  </p>
                )}

                {/* GAGAL MEMUAT */}
                {loadError && (
                  <p className="py-10 text-center text-[13.5px] text-[#B42323]">
                    Data HKI gagal dimuat. Coba muat ulang halaman.
                  </p>
                )}

                {/* DATA KOSONG */}
                {!loading && !loadError && filteredHKI.length === 0 && (
                  <Reveal>
                    <div className="rounded-2xl border border-[#D9E2D3] bg-white px-6 py-14 text-center">
                      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#EEF4EA] text-[#31551F]">
                        <Copyright size={26} strokeWidth={1.6} />
                      </span>

                      <p className="mt-5 text-[16px] font-semibold text-[#1F2A1A]">
                        {hkiData.length === 0
                          ? "Belum ada data HKI"
                          : "Data HKI tidak ditemukan"}
                      </p>

                      <p className="mt-2 text-[13.5px] leading-[1.75] text-[#667360]">
                        {hkiData.length === 0
                          ? "Data HKI akan tampil di sini setelah ditambahkan."
                          : "Coba ubah kata kunci, jenis HKI, atau tahun."}
                      </p>
                    </div>
                  </Reveal>
                )}
              </div>
            </div>
          </section>

          {/* =====================================================
              AJAKAN PENDAFTARAN
          ===================================================== */}
          <section className="bg-[#EEF5E8] py-12 md:py-14">
            <div className="mx-auto max-w-[1120px] px-5 md:px-7">
              <Reveal>
                <div
                  className="relative overflow-hidden rounded-2xl bg-[#31551F] px-6 py-8 text-white md:px-8 md:py-9"
                  style={{
                    backgroundImage:
                      "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
                    backgroundSize: "22px 22px",
                  }}
                >
                  <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#8DC26F]/15 blur-3xl" />

                  <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-8">
                    <div className="max-w-[560px]">
                      <h2 className="text-[20px] font-bold leading-[1.25] tracking-[-0.02em] md:text-[22px]">
                        Ingin mendaftarkan HKI?
                      </h2>

                      <p className="mt-2 text-[13px] leading-[1.7] text-white/80">
                        Akses sistem informasi P3M untuk memperoleh informasi dan
                        melakukan proses pendaftaran Hak Kekayaan Intelektual.
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                      <a
                        href={simp3mLogin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-2 rounded-md bg-[#F5C96B] px-4 py-2.5 text-[12.5px] font-semibold text-[#2B2108] shadow-lg shadow-black/10 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FFD985] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        Buka SIMP3M
                        <ArrowRight
                          size={14}
                          strokeWidth={1.8}
                          className="transition-transform duration-300 group-hover:translate-x-1"
                        />
                      </a>

                      <Link
                        href="/hki/pendaftaran"
                        className="group inline-flex items-center gap-2 rounded-md border border-white/40 px-4 py-2.5 text-[12.5px] font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        Info Pendaftaran
                        <ArrowRight
                          size={14}
                          strokeWidth={1.8}
                          className="transition-transform duration-300 group-hover:translate-x-1"
                        />
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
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

        /* ANIMASI HERO (sama dengan Beranda dan Profil) */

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