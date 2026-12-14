"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Poppins } from "next/font/google";
import {
  CalendarDays,
  ChevronDown,
  Eye,
  LayoutDashboard,
  PieChart,
  Table,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

/* ================= KONFIGURASI ================= */

/* Warna (grafik & label), halaman admin, dan gaya pill tiap kategori */
const CATEGORIES = {
  Penelitian: { color: "#1B5E20", href: "/admin/penelitian", pill: "bg-[#1B5E20] text-white" },
  Pengabdian: { color: "#388E3C", href: "/admin/pengabdian", pill: "bg-[#388E3C] text-white" },
  Publikasi: { color: "#66BB6A", href: "/admin/publikasi", pill: "bg-[#66BB6A] text-[#0F3D14]" },
  HKI: { color: "#A5D6A7", href: "/admin/hki", pill: "bg-[#A5D6A7] text-[#0F3D14]" },
  Informasi: { color: "#D3EBD5", href: "/admin/informasi", pill: "bg-[#D3EBD5] text-[#0F3D14]" },
};

type CategoryName = keyof typeof CATEGORIES;
type CategoryKey = Lowercase<CategoryName>;

const CATEGORY_NAMES = Object.keys(CATEGORIES) as CategoryName[];
const toKey = (name: CategoryName) => name.toLowerCase() as CategoryKey;

/* Grafik tren tidak menyertakan Informasi */
const TREND_SERIES = (["Penelitian", "Pengabdian", "Publikasi", "HKI"] as const).map(
  (label) => ({
    key: label.toLowerCase() as Lowercase<typeof label>,
    label,
    color: CATEGORIES[label].color,
  })
);

const TREND_RANGES = [
  { value: "5", label: "5 Tahun Terakhir" },
  { value: "3", label: "3 Tahun Terakhir" },
];

/* Data Terbaru hanya tampil selama 7 hari */
const LATEST_DAYS = 7;

/* ================= TIPE ================= */

type CategoryCount = { name: CategoryName; value: number };
type LatestData = { id: number; title: string; category: CategoryName; date: string };
type TrendPoint = Record<Exclude<CategoryKey, "informasi">, number> & {
  year: string;
  informasi?: number;
};

type DashboardData = {
  kategori: CategoryCount[];
  tren: TrendPoint[];
  pertumbuhan_total: string | null; // contoh "+11%"
  terbaru: LatestData[]; // date: "YYYY-MM-DD"
  diperbarui: string | null; // "YYYY-MM-DD"
};

/* ================= API (GET /api/admin/dashboard) ================= */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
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

async function readError(res: Response): Promise<string> {
  if (res.status === 401) {
    return getToken()
      ? "Sesi login habis atau token tidak valid. Silakan login ulang."
      : "Token login tidak ditemukan di browser. Silakan login ulang.";
  }

  try {
    const json = await res.json();
    if (json?.message) return json.message;
  } catch {
    /* response bukan JSON */
  }

  return `Terjadi kesalahan (kode ${res.status}).`;
}

async function fetchDashboard(): Promise<DashboardData> {
  const token = getToken();
  const res = await fetch(`${API_URL}/admin/dashboard`, {
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: "no-store",
  });

  if (!res.ok) throw new Error(await readError(res));

  const json = await res.json();
  return json?.data ?? json;
}

function useDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await fetchDashboard();
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat data dashboard.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [reload]);

  return { data, loading, error, retry: () => setReload((n) => n + 1) };
}

/* ================= HELPER ================= */

/* Tanggal dibuat manual (tanpa Intl) agar tidak memicu hydration error */
const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const pad = (n: number) => String(n).padStart(2, "0");
const dateParts = (iso: string) => iso.split("-").map(Number);

/* "20 September 2026", atau "20 Sep 2026" jika short */
function formatDate(iso: string, short = false) {
  const [year, month, day] = dateParts(short ? iso.slice(0, 10) : iso);
  const name = MONTH_NAMES[month - 1];
  if (!year || !day || !name) return iso;

  return `${pad(day)} ${short ? name.slice(0, 3) : name} ${year}`;
}

/* Tanggal yang tidak terbaca tetap ditampilkan */
function isWithinLastDays(iso: string, days: number) {
  const [year, month, day] = dateParts(iso.slice(0, 10));
  if (!year || !month || !day) return true;

  const today = new Date().setHours(0, 0, 0, 0);
  const date = new Date(year, month - 1, day).getTime();

  return Math.round((today - date) / 86_400_000) < days;
}

/* Diisi setelah tampil di browser agar tidak beda dengan hasil server */
function useToday() {
  const [today, setToday] = useState("");

  useEffect(() => {
    const now = new Date();
    setToday(
      `${DAY_NAMES[now.getDay()]}, ${pad(now.getDate())} ${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`
    );
  }, []);

  return today;
}

/* Pertumbuhan terhadap tahun sebelumnya, contoh "+9%" */
function growth(current: number, previous: number) {
  if (previous <= 0) return null;
  const percent = Math.round(((current - previous) / previous) * 100);
  return `${percent >= 0 ? "+" : ""}${percent}%`;
}

/* ================= HALAMAN ================= */

export default function DashboardPage() {
  const today = useToday();
  const { data, loading, error, retry } = useDashboard();

  return (
    <main
      className={`${poppins.className} min-h-[calc(100vh-78px)] overflow-x-hidden bg-[linear-gradient(135deg,#F3F7F3_0%,#EDF5EE_50%,#E2F0E4_100%)] px-3 py-4 text-[#26352D] sm:px-5 sm:py-6 md:px-8 md:py-8`}
    >
      <div className="mx-auto w-full min-w-0 max-w-[1320px]">
        <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white shadow-[0_2px_10px_rgba(38,53,45,0.06)] sm:h-10 sm:w-10">
                <LayoutDashboard size={18} strokeWidth={1.8} className="text-[#2E7D32]" />
              </div>
              <h1 className="min-w-0 truncate text-[22px] font-medium tracking-[-0.02em] sm:text-[32px]">
                Dashboard
              </h1>
            </div>
            <p className="mt-2 text-[12.5px] leading-5 text-[#7A867F] sm:ml-[52px] sm:text-[13px] sm:leading-6">
              Ringkasan data pengelolaan P3M Politeknik Negeri Batam.
            </p>
          </div>

          <p className="inline-flex min-h-9 w-fit max-w-full items-center gap-2 self-start rounded-full bg-white px-3.5 py-2 text-[12px] font-medium leading-tight text-[#59655E] shadow-[0_1px_4px_rgba(38,53,45,0.05)] sm:h-10 sm:shrink-0 sm:self-auto sm:px-4 sm:py-0">
            <CalendarDays size={14} strokeWidth={1.8} aria-hidden className="shrink-0 text-[#2E7D32]" />
            <span>{today || "\u00A0"}</span>
          </p>
        </div>

        {data ? (
          <DashboardContent data={data} />
        ) : (
          <StatusPanel loading={loading} error={error} onRetry={retry} />
        )}
      </div>
    </main>
  );
}

function DashboardContent({ data }: { data: DashboardData }) {
  const [range, setRange] = useState("5");

  const categories = data.kategori ?? [];
  const trend = data.tren ?? [];
  const visibleTrend = trend.slice(-Number(range));
  const latest = trend[trend.length - 1];
  const previous = trend[trend.length - 2];
  const total = categories.reduce((sum, c) => sum + c.value, 0);

  const countOf = (name: CategoryName) =>
    categories.find((c) => c.name === name)?.value ?? 0;

  const growthOf = (key: CategoryKey) =>
    latest && previous ? growth(latest[key] ?? 0, previous[key] ?? 0) : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-x-3 gap-y-4 min-[480px]:grid-cols-2 sm:grid-cols-3 sm:gap-y-5">
        <SummaryPill
          label="Total Data"
          value={total}
          growth={data.pertumbuhan_total ?? null}
          className="bg-[#33423A] text-white"
        />
        {CATEGORY_NAMES.map((name) => (
          <SummaryPill
            key={name}
            label={name}
            value={countOf(name)}
            growth={growthOf(toKey(name))}
            className={CATEGORIES[name].pill}
          />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Panel
          icon={<TrendingUp size={16} strokeWidth={1.8} />}
          title={`Tren Data ${visibleTrend.length} Tahun Terakhir`}
          description="Perkembangan jumlah penelitian, pengabdian, publikasi, dan HKI."
          action={<RangeSelect value={range} onChange={setRange} />}
        >
          <TrendChart data={visibleTrend} />
        </Panel>

        <Panel
          icon={<PieChart size={16} strokeWidth={1.8} />}
          title="Distribusi Data"
          description="Persentase data berdasarkan kategori."
        >
          <DistributionChart categories={data.kategori} total={total} />
        </Panel>
      </div>

      <div className="mt-4">
        <LatestDataCard items={data.terbaru} />
      </div>

      {data.diperbarui && (
        <div className="mt-4 flex justify-end">
          <UpdatedAt date={data.diperbarui} />
        </div>
      )}
    </>
  );
}

/* ================= KOMPONEN UMUM ================= */

function StatusPanel({
  loading,
  error,
  onRetry,
}: {
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-[28px] bg-white/70 px-4 py-14 text-center shadow-[0_8px_30px_rgba(38,53,45,0.06)] backdrop-blur sm:px-6 sm:py-16">
      <p
        role={loading ? "status" : "alert"}
        className={`text-[13px] font-medium ${loading ? "text-[#7A867F]" : "text-[#B91C1C]"}`}
      >
        {loading ? "Memuat data dashboard..." : error}
      </p>

      {!loading && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-9 items-center rounded-full border border-[#DCE4DE] bg-white px-4 text-[12px] font-medium text-[#2E7D32] transition hover:bg-[#F1F8F2]"
        >
          Coba Lagi
        </button>
      )}
    </div>
  );
}

function Panel({
  icon,
  title,
  description,
  action,
  flush = false,
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  flush?: boolean; // isi tanpa padding
  children: ReactNode;
}) {
  return (
    <section className="flex h-full min-w-0 flex-col rounded-[28px] bg-white/70 p-3 shadow-[0_8px_30px_rgba(38,53,45,0.06)] backdrop-blur sm:p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white text-[#2E7D32] shadow-[0_2px_10px_rgba(38,53,45,0.06)]">
            {icon}
          </div>
          <div className="min-w-0">
            <h2 className="text-[14px] font-medium leading-5 text-[#33423A]">{title}</h2>
            {description && (
              <p className="mt-0.5 text-[12px] leading-5 text-[#8A948E]">{description}</p>
            )}
          </div>
        </div>
        {action}
      </div>

      <div
        className={`mt-4 min-w-0 flex-1 rounded-[22px] bg-white ${flush ? "overflow-hidden" : "p-3 sm:p-5"}`}
      >
        {children}
      </div>
    </section>
  );
}

function RangeSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative w-full sm:w-[190px]">
      <select
        aria-label="Rentang tahun grafik"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full appearance-none rounded-full border border-transparent bg-white pl-4 pr-10 text-[12px] font-medium text-[#59655E] shadow-[0_1px_4px_rgba(38,53,45,0.05)] outline-none transition focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10"
      >
        {TREND_RANGES.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        strokeWidth={1.8}
        aria-hidden
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8A948E]"
      />
    </div>
  );
}

function SummaryPill({
  label,
  value,
  growth,
  className,
}: {
  label: string;
  value: number;
  growth: string | null;
  className: string;
}) {
  const TrendIcon = growth?.startsWith("-") ? TrendingDown : TrendingUp;

  return (
    <div className="min-w-0">
      <p className="mb-1.5 truncate pl-1 text-[12px] text-[#7A867F]">{label}</p>
      <div
        className={`flex h-11 items-center justify-between gap-2 rounded-full px-4 text-[14px] font-medium tabular-nums sm:gap-3 sm:px-5 ${className}`}
      >
        <span className="min-w-0 truncate">{value}</span>
        {growth && (
          <span
            title="Dibandingkan tahun sebelumnya"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/30 px-2 py-1 text-[10.5px] font-medium leading-none sm:px-2.5 sm:text-[11px]"
          >
            <TrendIcon size={12} strokeWidth={2} aria-hidden />
            {growth}
          </span>
        )}
      </div>
    </div>
  );
}

/* ================= GRAFIK TREN ================= */

const MIN_AXIS = 3;
const AXIS_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500];

function TrendChart({ data }: { data: TrendPoint[] }) {
  const highest = Math.max(0, ...data.flatMap((d) => TREND_SERIES.map((s) => d[s.key])));
  const step = AXIS_STEPS.find((n) => highest / n <= 4) ?? 1000;
  const max = Math.max(MIN_AXIS, step, Math.ceil(highest / step) * step);
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const columns = { gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` };

  const summary = `Grafik batang tren data. ${data
    .map((d) => `${d.year}: ${TREND_SERIES.map((s) => `${s.label} ${d[s.key]}`).join(", ")}`)
    .join("; ")}.`;

  return (
    <div>
      <ul className="mb-5 grid grid-cols-2 gap-x-4 gap-y-2 min-[480px]:flex min-[480px]:flex-wrap min-[480px]:items-center min-[480px]:gap-x-5 sm:mb-6">
        {TREND_SERIES.map((s) => (
          <li key={s.key} className="inline-flex items-center gap-2 text-[12px] text-[#59655E]">
            <span
              aria-hidden
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            {s.label}
          </li>
        ))}
      </ul>

      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div
          role="img"
          aria-label={summary}
          className="relative h-[250px] sm:h-[270px]"
          style={{ minWidth: `${52 + data.length * 96}px` }}
        >
          <div className="absolute bottom-9 left-9 right-2 top-14 sm:left-10">
            {/* garis bantu + angka sumbu Y */}
            {ticks.map((tick) => (
              <div
                key={tick}
                aria-hidden
                className="absolute inset-x-0"
                style={{ bottom: `${(tick / max) * 100}%` }}
              >
                <div
                  className={
                    tick === 0
                      ? "border-t border-[#C9D7CB]"
                      : "border-t border-dashed border-[#DCE4DE]"
                  }
                />
                <span className="absolute right-full top-0 -translate-y-1/2 pr-2 text-[11px] tabular-nums text-[#8A948E] sm:pr-2.5">
                  {tick}
                </span>
              </div>
            ))}

            {/* batang */}
            <div className="absolute inset-0 grid" style={columns}>
              {data.map((item, yearIndex) => (
                <div
                  key={item.year}
                  className={`flex h-full min-w-0 items-end justify-center gap-0.5 px-1.5 sm:gap-1.5 sm:px-2 ${
                    yearIndex > 0 ? "border-l border-[#D5DFD7]" : ""
                  }`}
                >
                  {TREND_SERIES.map((s) => (
                    <TrendBar
                      key={s.key}
                      label={s.label}
                      color={s.color}
                      value={item[s.key]}
                      max={max}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div aria-hidden className="absolute bottom-1 left-9 right-2 grid sm:left-10" style={columns}>
            {data.map((item) => (
              <span key={item.year} className="text-center text-[11px] font-medium text-[#7A867F]">
                {item.year}
              </span>
            ))}
          </div>
        </div>
      </div>

      {data.length > 3 && (
        <p className="mt-2 text-center text-[11px] text-[#9AA49F] sm:hidden">
          Geser grafik ke samping untuk melihat semua tahun
        </p>
      )}
    </div>
  );
}

function TrendBar({
  label,
  color,
  value,
  max,
}: {
  label: string;
  color: string;
  value: number;
  max: number;
}) {
  return (
    <div className="group relative flex h-full min-w-0 max-w-7 flex-1 items-end hover:z-20">
      <div
        className="relative w-full rounded-t-[5px] transition-opacity duration-300 group-hover:opacity-80"
        style={{
          height: value > 0 ? `max(${(value / max) * 100}%, 4px)` : "0px",
          backgroundColor: color,
        }}
      >
        {value > 0 && (
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-[10px] font-medium tabular-nums text-[#52665A] sm:text-[10.5px]"
            >
              {value}
            </span>
            <span className="pointer-events-none absolute bottom-full left-1/2 mb-6 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#26352D] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100">
              {label}: {value}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/* ================= DIAGRAM DONAT ================= */

const OUTER_R = 88;
const INNER_R = 58;
const CENTER = 100;

/* dibulatkan agar hasil server dan browser sama */
const point = (radius: number, angle: number) =>
  `${(CENTER + radius * Math.cos(angle)).toFixed(3)} ${(CENTER + radius * Math.sin(angle)).toFixed(3)}`;

function DistributionChart({ categories, total }: { categories: CategoryCount[]; total: number }) {
  let angle = -Math.PI / 2;

  const slices = categories.map((category) => {
    const frac = total > 0 ? category.value / total : 0;
    const start = angle;
    /* irisan 100% tidak bisa digambar sebagai busur */
    const end = start + Math.min(frac, 0.9999) * 2 * Math.PI;
    angle = end;

    const large = frac > 0.5 ? 1 : 0;
    const d = `M ${point(OUTER_R, start)} A ${OUTER_R} ${OUTER_R} 0 ${large} 1 ${point(OUTER_R, end)} L ${point(INNER_R, end)} A ${INNER_R} ${INNER_R} 0 ${large} 0 ${point(INNER_R, start)} Z`;

    return {
      ...category,
      d,
      percent: `${(frac * 100).toFixed(1)}%`,
      color: CATEGORIES[category.name]?.color,
    };
  });

  const summary = `Diagram donat distribusi data. ${slices
    .map((s) => `${s.name} ${s.value} (${s.percent})`)
    .join(", ")}.`;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-8 xl:flex-col xl:gap-6 2xl:flex-row 2xl:gap-8">
      <svg
        viewBox="0 0 200 200"
        className="h-[170px] w-[170px] shrink-0 sm:h-[190px] sm:w-[190px]"
        role="img"
        aria-label={summary}
      >
        {slices.map((s) => (
          <path
            key={s.name}
            d={s.d}
            fill={s.color}
            stroke="#fff"
            strokeWidth={2}
            className="transition-opacity duration-300 hover:opacity-75"
          >
            <title>{`${s.name}: ${s.value} (${s.percent})`}</title>
          </path>
        ))}
        <text x={CENTER} y={CENTER + 2} textAnchor="middle" fontSize="24" fontWeight="500" fill="#26352D">
          {total}
        </text>
        <text x={CENTER} y={CENTER + 20} textAnchor="middle" fontSize="10.5" fill="#7A867F">
          Total Data
        </text>
      </svg>

      <ul className="w-full min-w-0">
        {slices.map((s) => (
          <li
            key={s.name}
            className="flex items-center justify-between gap-3 border-b border-dashed border-[#DCE4DE] py-2.5 last:border-b-0 sm:gap-4"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-inset ring-[#26352D]/10"
                style={{ backgroundColor: s.color }}
              />
              <span className="truncate text-[12px] text-[#52665A]">{s.name}</span>
            </span>
            <span className="shrink-0 text-[12px] font-medium tabular-nums text-[#34423A]">
              {s.value}
              <span className="ml-1.5 text-[11px] font-normal text-[#8A948E]">({s.percent})</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ================= DATA TERBARU ================= */

const TH_CLASS =
  "whitespace-nowrap border-b border-dashed border-[#DCE4DE] px-3 py-4 text-[12px] font-medium text-[#7A867F]";
const CELL_CLASS = "align-middle transition-colors bg-white group-hover:bg-[#F2F8F2]";

function LatestDataCard({ items }: { items: LatestData[] }) {
  const recentItems = items.filter((item) => isWithinLastDays(item.date, LATEST_DAYS));
  const emptyText = `Tidak ada data baru dalam ${LATEST_DAYS} hari terakhir.`;

  return (
    <Panel
      icon={<Table size={16} strokeWidth={1.8} />}
      title="Data Terbaru"
      description={`Data yang ditambahkan atau diperbarui dalam ${LATEST_DAYS} hari terakhir.`}
      flush
    >
      {/* Mobile: daftar kartu */}
      <ul className="space-y-2 p-2 sm:hidden">
        {recentItems.length === 0 && (
          <li className="px-3 py-8 text-center text-[13px] leading-5 text-[#8A948E]">{emptyText}</li>
        )}

        {recentItems.map((item, index) => (
          <li
            key={`${item.category}-${item.id}`}
            className="flex items-start gap-3 rounded-2xl border border-[#EEF2EF] bg-white p-3"
          >
            <span className="mt-0.5 shrink-0 text-[12px] tabular-nums text-[#8A948E]">
              {pad(index + 1)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 break-words text-[13px] font-medium leading-5 text-[#26352C]">
                {item.title}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <CategoryChip name={item.category} />
                <span className="whitespace-nowrap text-[11px] text-[#7A867F]">
                  {formatDate(item.date, true)}
                </span>
              </div>
            </div>
            <ViewLink category={item.category} className="-mr-1 -mt-1 shrink-0" />
          </li>
        ))}
      </ul>

      {/* Tablet/desktop: tabel */}
      <div className="hidden w-full overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] border-separate border-spacing-y-1 px-2 text-left">
          <thead>
            <tr>
              <th scope="col" className={`${TH_CLASS} w-[60px] pl-5`}>No</th>
              <th scope="col" className={TH_CLASS}>Judul</th>
              <th scope="col" className={`${TH_CLASS} w-[150px]`}>Kategori</th>
              <th scope="col" className={`${TH_CLASS} w-[110px]`}>Tanggal</th>
              <th scope="col" className={`${TH_CLASS} w-[70px] pr-5 text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {recentItems.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-[13px] text-[#8A948E]">
                  {emptyText}
                </td>
              </tr>
            )}

            {recentItems.map((item, index) => (
              <tr key={`${item.category}-${item.id}`} className="group">
                <td className={`${CELL_CLASS} rounded-l-2xl py-3.5 pl-5 pr-3 text-[12px] tabular-nums text-[#8A948E]`}>
                  {pad(index + 1)}
                </td>
                <td className={`${CELL_CLASS} px-3 py-3.5`}>
                  <p className="line-clamp-2 max-w-[340px] text-[13px] font-medium leading-[20px] text-[#26352C]">
                    {item.title}
                  </p>
                </td>
                <td className={`${CELL_CLASS} px-3 py-3.5`}>
                  <CategoryChip name={item.category} />
                </td>
                <td className={`${CELL_CLASS} whitespace-nowrap px-3 py-3.5 text-[12px] text-[#5D6861]`}>
                  {formatDate(item.date, true)}
                </td>
                <td className={`${CELL_CLASS} rounded-r-2xl py-3.5 pl-3 pr-5`}>
                  <div className="flex items-center justify-end">
                    <ViewLink category={item.category} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ViewLink({ category, className = "" }: { category: CategoryName; className?: string }) {
  return (
    <Link
      href={CATEGORIES[category]?.href ?? "/admin/dashboard"}
      aria-label={`Lihat data ${category}`}
      title="Lihat"
      className={`flex h-8 w-8 items-center justify-center rounded-full text-[#6F7B74] transition hover:bg-[#EEF3EF] hover:text-[#26352D] ${className}`}
    >
      <Eye size={16} strokeWidth={1.8} />
    </Link>
  );
}

function CategoryChip({ name }: { name: CategoryName }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E3F1E4] px-3 py-1.5 text-[11px] font-medium leading-[15px] text-[#2E7D32]">
      <span
        aria-hidden
        className="h-1.5 w-1.5 shrink-0 rounded-full ring-1 ring-inset ring-[#26352D]/10"
        style={{ backgroundColor: CATEGORIES[name]?.color }}
      />
      {name}
    </span>
  );
}

/* ================= TANGGAL PEMBARUAN ================= */

function UpdatedAt({ date }: { date: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-[#7A867F]">
      <CalendarDays size={13} strokeWidth={1.8} aria-hidden className="shrink-0 text-[#2E7D32]" />
      Diperbarui:
      <time dateTime={date} className="font-medium text-[#2E7D32]">
        {formatDate(date)}
      </time>
    </span>
  );
}