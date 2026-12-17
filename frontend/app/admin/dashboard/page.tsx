"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Poppins } from "next/font/google";
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  HandHeart,
  Megaphone,
  type LucideIcon,
} from "lucide-react";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* ================= KONFIGURASI ================= */

/* Warna desain: serba hijau */
const CATEGORIES = {
  Penelitian: { color: "#1B5E20", href: "/admin/penelitian", icon: FlaskConical },
  Pengabdian: { color: "#43A047", href: "/admin/pengabdian", icon: HandHeart },
  Publikasi: { color: "#81C784", href: "/admin/publikasi", icon: BookOpen },
  HKI: { color: "#C5E1A5", href: "/admin/hki", icon: Award },
  Informasi: { color: "#D7DFD8", href: "/admin/informasi", icon: Megaphone },
} satisfies Record<string, { color: string; href: string; icon: LucideIcon }>;

type CategoryName = keyof typeof CATEGORIES;
type TrendKey = "penelitian" | "pengabdian" | "publikasi" | "hki";

/* kartu angka dan grafik tidak menyertakan Informasi */
const MAIN: CategoryName[] = ["Penelitian", "Pengabdian", "Publikasi", "HKI"];
const keyOf = (name: CategoryName) => name.toLowerCase() as TrendKey;

/* Data Terbaru hanya tampil selama 7 hari */
const LATEST_DAYS = 7;

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/* ================= TIPE ================= */

type CategoryCount = { name: CategoryName; value: number };
type LatestData = { id: number; title: string; category: CategoryName; date: string };
type TrendPoint = Record<TrendKey, number> & { year: string };

type DashboardData = {
  kategori: CategoryCount[];
  tren: TrendPoint[];
  pertumbuhan_total: string | null;
  terbaru: LatestData[]; // date: "YYYY-MM-DD"
  diperbarui: string | null;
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

/* ================= HELPER ================= */

/* "2026-09-20" -> "20 Sep 2026" */
function formatDate(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return year && month && day ? `${day} ${MONTHS[month - 1].slice(0, 3)} ${year}` : iso;
}

function isRecent(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return true;

  const today = new Date().setHours(0, 0, 0, 0);
  return Math.round((today - new Date(year, month - 1, day).getTime()) / 86_400_000) < LATEST_DAYS;
}

/* skala sumbu Y yang bulat */
function niceMax(highest: number) {
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((n) => highest / n <= 4) ?? 1000;
  return Math.max(4, Math.ceil(highest / step) * step);
}

/* ================= KOMPONEN UMUM ================= */

function Card({
  title,
  action,
  className = "",
  children,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`min-w-0 rounded-xl border border-[#E6ECE7] bg-white p-4 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[14px] font-semibold text-[#111827]">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-[12.5px] text-[#8A94A6]">{children}</p>;
}

/* ================= KARTU ANGKA ================= */

function StatCard({ name, value, growth }: { name: CategoryName; value: number; growth: string | null }) {
  return (
    <Card>
      <p className="text-[12px] text-[#8A94A6]">{name}</p>
      <div className="mt-1 flex items-end justify-between gap-2">
        <p className="text-[24px] font-bold leading-none text-[#111827] tabular-nums">
          {value.toLocaleString("id-ID")}
        </p>
        <Link
          href={CATEGORIES[name].href}
          aria-label={`Lihat data ${name}`}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF5EC] text-[#2E7D32] transition-colors hover:bg-[#2E7D32] hover:text-white"
        >
          <ArrowRight size={16} />
        </Link>
      </div>
      <p className={`mt-2 text-[11px] ${growth?.startsWith("-") ? "text-[#DC2626]" : "text-[#43A047]"}`}>
        {growth ? `${growth} dari tahun lalu` : "\u00A0"}
      </p>
    </Card>
  );
}

/* ================= GRAFIK ================= */

/* garis: total data per tahun */
function TotalChart({ trend }: { trend: TrendPoint[] }) {
  if (trend.length === 0) return <Empty>Belum ada data tren.</Empty>;

  const totals = trend.map((t) => MAIN.reduce((sum, n) => sum + (t[keyOf(n)] ?? 0), 0));
  const max = niceMax(Math.max(...totals));
  const x = (i: number) => (trend.length === 1 ? 210 : 44 + (i * 340) / (trend.length - 1));
  const y = (v: number) => 160 - (v / max) * 135;
  const line = totals.map((v, i) => `${x(i)},${y(v)}`).join(" ");

  return (
    <svg
      viewBox="0 0 400 190"
      className="w-full"
      role="img"
      aria-label={`Total data per tahun: ${trend.map((t, i) => `${t.year} ${totals[i]}`).join(", ")}`}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1="32" x2="396" y1={y(max * f)} y2={y(max * f)} stroke="#EDF2EE" />
          <text x="26" y={y(max * f) + 3} textAnchor="end" fontSize="9" fill="#8A94A6">
            {Math.round(max * f)}
          </text>
        </g>
      ))}
      <polygon points={`${x(0)},160 ${line} ${x(trend.length - 1)},160`} fill="#43A047" opacity="0.1" />
      <polyline points={line} fill="none" stroke="#43A047" strokeWidth="2" strokeLinejoin="round" />
      {trend.map((t, i) => (
        <g key={t.year}>
          <circle cx={x(i)} cy={y(totals[i])} r="4" fill="#fff" stroke="#43A047" strokeWidth="2" />
          <text x={x(i)} y={y(totals[i]) - 9} textAnchor="middle" fontSize="10" fontWeight="600" fill="#111827">
            {totals[i]}
          </text>
          <text x={x(i)} y="180" textAnchor="middle" fontSize="10" fill="#8A94A6">
            {t.year}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* batang: tiap kategori per tahun */
function CategoryChart({ trend }: { trend: TrendPoint[] }) {
  if (trend.length === 0) return <Empty>Belum ada data tren.</Empty>;

  const max = niceMax(Math.max(0, ...trend.flatMap((t) => MAIN.map((n) => t[keyOf(n)] ?? 0))));

  return (
    <>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1">
        {MAIN.map((n) => (
          <li key={n} className="flex items-center gap-1.5 text-[11px] text-[#5B6474]">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORIES[n].color }} />
            {n}
          </li>
        ))}
      </ul>
      <div className="flex h-[150px] items-end gap-3 border-b border-[#E6ECE7]">
        {trend.map((t) => (
          <div key={t.year} className="flex h-full flex-1 items-end justify-center gap-[3px]">
            {MAIN.map((n) => (
              <div
                key={n}
                title={`${n} ${t.year}: ${t[keyOf(n)]}`}
                className="w-full max-w-[9px] rounded-t-sm transition-opacity hover:opacity-70"
                style={{ height: `${((t[keyOf(n)] ?? 0) / max) * 100}%`, backgroundColor: CATEGORIES[n].color }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3">
        {trend.map((t) => (
          <span key={t.year} className="flex-1 text-center text-[10.5px] text-[#8A94A6]">
            {t.year}
          </span>
        ))}
      </div>
    </>
  );
}

/* cincin distribusi (keliling lingkaran r=15.915 = 100) */
function Donut({ categories }: { categories: CategoryCount[] }) {
  const total = categories.reduce((sum, c) => sum + c.value, 0);
  let used = 0;

  return (
    <>
      <svg viewBox="0 0 40 40" className="mx-auto h-[160px] w-[160px]" role="img" aria-label={`Total ${total} data`}>
        <circle cx="20" cy="20" r="15.915" fill="none" stroke="#EDF2EE" strokeWidth="3.5" />
        {categories.map((c) => {
          const percent = total ? (c.value / total) * 100 : 0;
          const offset = 25 - used;
          used += percent;
          return (
            percent > 0 && (
              <circle
                key={c.name}
                cx="20"
                cy="20"
                r="15.915"
                fill="none"
                stroke={CATEGORIES[c.name]?.color}
                strokeWidth="3.5"
                strokeDasharray={`${Math.max(percent - 1, 0.5)} ${100 - Math.max(percent - 1, 0.5)}`}
                strokeDashoffset={offset}
              />
            )
          );
        })}
        <text x="20" y="20.5" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#111827">
          {total}
        </text>
        <text x="20" y="25" textAnchor="middle" fontSize="2.8" fill="#8A94A6">
          Total Data
        </text>
      </svg>

      <ul className="mt-4 space-y-2">
        {categories.map((c) => (
          <li key={c.name} className="flex items-center justify-between text-[12px] text-[#5B6474]">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORIES[c.name]?.color }} />
              {c.name}
              <span className="text-[11px] text-[#8A94A6]">
                ({total ? ((c.value / total) * 100).toFixed(1) : 0}%)
              </span>
            </span>
            <span className="font-medium text-[#111827] tabular-nums">{c.value} data</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ================= DATA TERBARU ================= */

function Latest({ items }: { items: LatestData[] }) {
  const recent = items.filter((item) => isRecent(item.date));
  if (recent.length === 0) return <Empty>Tidak ada data baru dalam {LATEST_DAYS} hari terakhir.</Empty>;

  return (
    <ul className="max-h-[380px] overflow-y-auto">
      {recent.map((item) => {
        const category = CATEGORIES[item.category] ?? CATEGORIES.Informasi;
        const Icon = category.icon;

        return (
          <li key={`${item.category}-${item.id}`} className="border-b border-[#EFF3F0] last:border-b-0">
            <Link href={category.href} className="flex items-start gap-3 rounded-lg py-3 hover:bg-[#F5F8F5]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EBF5EC] text-[#2E7D32]">
                <Icon size={17} strokeWidth={1.8} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 block text-[12.5px] font-medium leading-5 text-[#111827]">
                  {item.title}
                </span>
                <span className="text-[11px] text-[#43A047]">{item.category}</span>
              </span>
              <span className="shrink-0 text-[11px] text-[#8A94A6]">{formatDate(item.date)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/* ================= KALENDER ================= */

function Calendar() {
  const [today, setToday] = useState<Date | null>(null); // diisi di browser
  const [shift, setShift] = useState(0); // selisih bulan dari bulan ini

  useEffect(() => setToday(new Date()), []);

  if (!today) return null;

  const first = new Date(today.getFullYear(), today.getMonth() + shift, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const arrow = "flex h-7 w-7 items-center justify-center rounded-md text-[#5B6474] hover:bg-[#F1F8F2]";

  return (
    <Card
      title={`${MONTHS[first.getMonth()]} ${first.getFullYear()}`}
      action={
        <div className="flex">
          <button type="button" aria-label="Bulan sebelumnya" onClick={() => setShift(shift - 1)} className={arrow}>
            <ChevronLeft size={16} />
          </button>
          <button type="button" aria-label="Bulan berikutnya" onClick={() => setShift(shift + 1)} className={arrow}>
            <ChevronRight size={16} />
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-7 gap-y-1 text-center text-[11px]">
        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
          <span key={d} className="pb-1 text-[#8A94A6]">{d}</span>
        ))}
        {Array.from({ length: first.getDay() }, (_, i) => (
          <span key={`kosong-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span
            key={i}
            className={`mx-auto flex h-7 w-7 items-center justify-center rounded-md ${
              shift === 0 && i + 1 === today.getDate() ? "bg-[#2E7D32] font-semibold text-white" : "text-[#111827]"
            }`}
          >
            {i + 1}
          </span>
        ))}
      </div>
    </Card>
  );
}

/* ================= HALAMAN ================= */

export default function DashboardPage() {
  const { data, loading, error, retry } = useDashboard();

  return (
    <main className={`${poppins.className} min-h-[calc(100vh-84px)] bg-[#FAFCFA] p-4 md:p-6`}>
      {data ? (
        <Content data={data} />
      ) : (
        <Card className="py-14 text-center">
          <p role={loading ? "status" : "alert"} className={`text-[13px] ${loading ? "text-[#8A94A6]" : "text-[#DC2626]"}`}>
            {loading ? "Memuat data dashboard..." : error}
          </p>
          {!loading && (
            <button type="button" onClick={retry} className="mt-4 rounded-lg bg-[#2E7D32] px-4 py-2 text-[12px] font-medium text-white">
              Coba Lagi
            </button>
          )}
        </Card>
      )}
    </main>
  );
}

function Content({ data }: { data: DashboardData }) {
  const [range, setRange] = useState(5);
  const categories = data.kategori ?? [];
  const all = data.tren ?? [];
  const trend = all.slice(-range);
  const last = all[all.length - 1];
  const before = all[all.length - 2];

  const growth = (name: CategoryName) => {
    const previous = before?.[keyOf(name)] ?? 0;
    if (!last || previous <= 0) return null;
    const percent = Math.round((((last[keyOf(name)] ?? 0) - previous) / previous) * 100);
    return `${percent >= 0 ? "+" : ""}${percent}%`;
  };

  const rangeSelect = (
    <select
      aria-label="Rentang tahun grafik"
      value={range}
      onChange={(e) => setRange(Number(e.target.value))}
      className="rounded-lg border border-[#E6ECE7] bg-white px-2 py-1 text-[11px] text-[#5B6474]"
    >
      <option value={5}>5 Tahun</option>
      <option value={3}>3 Tahun</option>
    </select>
  );

  return (
    <div className="mx-auto grid max-w-[1400px] gap-4 xl:grid-cols-[minmax(0,1fr)_290px]">
      <div className="min-w-0 space-y-4">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {MAIN.map((name) => (
            <StatCard
              key={name}
              name={name}
              value={categories.find((c) => c.name === name)?.value ?? 0}
              growth={growth(name)}
            />
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Tren Total Data" action={rangeSelect}>
            <TotalChart trend={trend} />
          </Card>
          <Card title="Data per Kategori">
            <CategoryChart trend={trend} />
          </Card>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card title="Data Terbaru">
            <Latest items={data.terbaru ?? []} />
          </Card>
          <Card title="Distribusi Data">
            <Donut categories={categories} />
          </Card>
        </div>

        {data.diperbarui && (
          <p className="text-right text-[11px] text-[#8A94A6]">Diperbarui: {formatDate(data.diperbarui)}</p>
        )}
      </div>

      <aside className="content-start">
        <Calendar />
      </aside>
    </div>
  );
}