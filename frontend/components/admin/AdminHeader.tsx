"use client";

import { Poppins } from "next/font/google";
import { UserCircle } from "lucide-react";
import { usePathname } from "next/navigation";

import { useEffect, useState } from "react";

import { useSidebar } from "@/components/admin/SidebarContext";


const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const pageInfo: Record<
  string,
  {
    title: string;
    subtitle: string;
  }
> = {
  "/admin": {
    title: "DASHBOARD",
    subtitle: "Ringkasan dan informasi sistem P3M Polibatam.",
  },

  "/admin/penelitian": {
    title: "DATA PENELITIAN",
    subtitle: "Data penelitian diisi lewat impor Excel dan langsung tampil di halaman pengguna.",
  },

  "/admin/pengabdian": {
    title: "DATA PENGABDIAN",
    subtitle: "Tambah, kelola, dan atur data pengabdian yang ada.",
  },

  "/admin/publikasi": {
    title: "PUBLIKASI",
    subtitle: "Tambah, kelola, dan atur data publikasi yang ada.",
  },

  "/admin/hki": {
    title: "HKI",
    subtitle: "Tambah, kelola, dan atur data HKI yang ada.",
  },

  "/admin/informasi": {
    title: "INFORMASI",
    subtitle: "Tambah, kelola, dan atur informasi yang ditampilkan.",
  },

  "/admin/dokumen-panduan": {
    title: "DOKUMEN & PANDUAN",
    subtitle: "Kelola dokumen dan panduan yang ditampilkan.",
  },

  "/admin/profil/struktur-organisasi": {
    title: "STRUKTUR ORGANISASI",
    subtitle: "Kelola anggota dan jabatan yang tampil di halaman Profil.",
  },

  "/admin/profil": {
    title: "PROFIL PENELITI",
    subtitle: "Kelola daftar dosen peneliti di halaman Profil Peneliti. Klik kartu di situs publik membuka tautan profil SINTA",
  },

  "/admin/pengaturan": {
    title: "PENGATURAN",
    subtitle: "Kelola pengaturan akun dan sistem P3M.",
  },
};

export default function AdminHeader() {
  const pathname = usePathname();
  const { open, toggle } = useSidebar();

  const matchedPath =
    Object.keys(pageInfo)
      .sort((a, b) => b.length - a.length)
      .find(
        (path) =>
          pathname === path || pathname.startsWith(`${path}/`)
      ) ?? "/admin";

  const currentPage = pageInfo[matchedPath];

  /* di dashboard, subjudul diganti tanggal hari ini (diisi di browser) */
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  const isDashboard = pathname === "/admin" || pathname === "/admin/dashboard";
  const subtitle = isDashboard ? today : currentPage.subtitle;

  return (
    <header
      className={`${poppins.className} fixed left-0 right-0 top-0 z-[100] flex h-[84px] shrink-0 border-b border-[#E6ECE7] bg-white`}
    >
      {/* =====================================================
          LEFT BRAND AREA — SAMA DENGAN LEBAR SIDEBAR
          ===================================================== */}
      <div
        className={`relative flex h-full shrink-0 items-center ${
          open ? "w-[210px]" : "w-[64px] justify-center"
        }`}
      >
        {/* Logo: tepat di tengah area kiri saat sidebar terbuka,
            hilang saat sidebar ditutup (tinggal hamburger di kiri) */}
        {open && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <img
              src="/img/logo-polibatam3.png"
              alt="Politeknik Negeri Batam"
              className="h-auto w-[120px] translate-y-[1px] object-contain"
            />
          </div>
        )}

        {/* Hamburger */}
        <button
          type="button"
          onClick={toggle}
          aria-label={open ? "Tutup menu samping" : "Buka menu samping"}
          aria-expanded={open}
          className={`relative z-10 flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[8px] border-0 bg-transparent p-0 transition-colors hover:bg-[#F1F8F2] ${
            open ? "ml-auto mr-[10px]" : ""
          }`}
        >
          <div className="flex flex-col gap-[4px]">
            <span className="block h-[2px] w-[17px] rounded-full bg-[#4A5568]" />
            <span className="block h-[2px] w-[17px] rounded-full bg-[#4A5568]" />
            <span className="block h-[2px] w-[17px] rounded-full bg-[#4A5568]" />
          </div>
        </button>
      </div>

      {/* =====================================================
          PAGE TITLE
          ===================================================== */}
      <div className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 sm:px-[28px]">
        {/* Title + Subtitle */}
        <div className="min-w-0">
          <h1 className="m-0 truncate text-[18px] font-bold leading-[1.3] text-[#111827] sm:text-[22px]">
            {currentPage.title}
          </h1>

          <p className="m-0 mt-[2px] truncate text-[11.5px] leading-[1.4] text-[#8A94A6] sm:text-[12.5px]">
            {subtitle || "\u00A0"}
          </p>
        </div>

        {/* =====================================================
            RIGHT AREA
            ===================================================== */}
        <div className="flex shrink-0 items-center gap-[10px]">
          {/* Admin */}
          <button
            type="button"
            aria-label="Admin"
            className="flex items-center gap-[7px] border-0 bg-transparent p-0 text-[#2E7D32]"
          >
            <UserCircle
              size={27}
              strokeWidth={1.8}
            />

            <span className="hidden text-[13px] font-semibold sm:inline">
              Admin
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}