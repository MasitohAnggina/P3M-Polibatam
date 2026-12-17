"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Poppins } from "next/font/google";
import { ChevronDown, LogIn, Menu, Search, X } from "lucide-react";

/* Poppins bukan variable font, jadi weight harus ditulis */
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

type NavItem = { label: string; href: string };

/* Alamat halaman login admin. Ganti sesuai route yang kamu pakai. */
const ADMIN_LOGIN_HREF = "/admin/login";

const BEFORE_PROFIL: NavItem[] = [{ label: "Beranda", href: "/" }];

const PROFIL_SUBMENU: NavItem[] = [
  { label: "Profil P3M", href: "/profil" },
  { label: "Profil Peneliti", href: "/profil-peneliti" },
];

/* Penelitian dan Pengabdian digabung jadi satu menu supaya navbar tidak
   penuh setelah ada toggle bahasa dan tombol Login. */
const RISET_SUBMENU: NavItem[] = [
  { label: "Penelitian", href: "/penelitian" },
  { label: "Pengabdian", href: "/pengabdian" },
];

const HKI_SUBMENU: NavItem[] = [
  { label: "Pendaftaran HKI", href: "/hki/pendaftaran" },
  { label: "HKI", href: "/hki/hki" },
];

const AFTER_HKI: NavItem[] = [{ label: "Publikasi", href: "/publikasi" }];

/* Href harus sama dengan nama folder di src/app/ */
const INFORMASI_SUBMENU: NavItem[] = [
  { label: "Pengumuman & Berita", href: "/informasi" },
  { label: "Dokumen & Panduan", href: "/dokumen-dan-panduan" },
];

const AFTER_INFORMASI: NavItem[] = [
  { label: "Infografis", href: "/infografis" },
];

const SEARCH_HREF = "/pencarian";

const LANGUAGES = [
  { code: "ID", name: "Indonesia" },
  { code: "EN", name: "English" },
];

type Language = (typeof LANGUAGES)[number];

/* Halaman yang heronya berada di belakang navbar. Di halaman ini
   navbar transparan (teks dan logo putih) selama masih di paling atas,
   lalu jadi putih setelah di-scroll. Halaman yang ditambahkan di sini
   harus memakai -mt-[72px] pada <main> dan pt-[72px] pada heronya.
   Halaman lain memakai navbar putih biasa.

   /dokumen-dan-panduan didaftarkan dengan dua penulisan supaya navbar
   tetap transparan apa pun nama foldernya.

   Khusus DETAIL_PATHS: tampilan detail (#detail-<id>) tidak punya hero,
   jadi di sana navbar tetap putih. */
const HERO_PATHS = [
  "/",
  "/profil",
  "/profil-peneliti",
  "/penelitian",
  "/pengabdian",
  "/hki/pendaftaran",
  "/hki/hki",
  "/publikasi",
  "/informasi",
  "/dokumen-dan-panduan",
  "/dokumen-panduan",
  "/infografis",
  "/pencarian",
];

const DETAIL_PATHS = [
  "/penelitian",
  "/pengabdian",
  "/hki/hki",
  "/publikasi",
  "/informasi",
];

const DETAIL_HASH = "#detail-";

function normalizePath(path: string) {
  return path.replace(/\/+$/, "") || "/";
}

/* =========================================================
   TERJEMAHAN BAHASA (Google Website Translator)

   Seluruh teks situs ditulis dalam bahasa Indonesia, termasuk isi
   dari admin, jadi terjemahan ke Inggris memakai Google Translate.
   Pilihan bahasa disimpan di cookie "googtrans" ("/id/en" = Inggris),
   lalu halaman dimuat ulang. Script Google hanya dimuat saat bahasa
   Inggris dipakai.

   Teks yang tidak boleh diterjemahkan (nama orang, istilah resmi)
   bisa diberi atribut translate="no".
========================================================= */

const GT_COOKIE = "googtrans";
const GT_SCRIPT_ID = "google-translate-script";
const GT_ELEMENT_ID = "google_translate_element";

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate: {
        TranslateElement: new (
          options: Record<string, unknown>,
          elementId: string
        ) => unknown;
      };
    };
  }
}

function readLanguageCookie(): Language {
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${GT_COOKIE}=([^;]*)`)
  );

  return match && decodeURIComponent(match[1]) === "/id/en"
    ? LANGUAGES[1]
    : LANGUAGES[0];
}

function writeLanguageCookie(code: string) {
  const host = window.location.hostname;
  const expired = "Thu, 01 Jan 1970 00:00:00 GMT";

  const clear = (domain?: string) => {
    document.cookie = `${GT_COOKIE}=; expires=${expired}; path=/${
      domain ? `; domain=${domain}` : ""
    }`;
  };

  clear();
  clear(host);
  clear(`.${host}`);

  if (code === "EN") {
    document.cookie = `${GT_COOKIE}=/id/en; path=/`;
  }
}

/* Google Translate mengubah isi halaman, sehingga React bisa error
   "removeChild / insertBefore". Tambalan ini membuat dua fungsi itu aman. */
let domPatched = false;

function patchDomForTranslate() {
  if (domPatched || typeof Node !== "function") return;
  domPatched = true;

  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T) {
    if (child.parentNode !== this) return child;
    return originalRemoveChild.call(this, child) as T;
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(
    this: Node,
    newNode: T,
    referenceNode: Node | null
  ) {
    if (referenceNode && referenceNode.parentNode !== this) return newNode;
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };
}

function loadGoogleTranslate() {
  if (document.getElementById(GT_SCRIPT_ID)) return;

  window.googleTranslateElementInit = () => {
    if (!window.google) return;

    new window.google.translate.TranslateElement(
      {
        pageLanguage: "id",
        includedLanguages: "en,id",
        autoDisplay: false,
      },
      GT_ELEMENT_ID
    );
  };

  const script = document.createElement("script");
  script.id = GT_SCRIPT_ID;
  script.src =
    "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  script.async = true;
  document.body.appendChild(script);
}

/* =========================================================
   KOMPONEN KECIL
========================================================= */

/* gaya "pil" untuk menu aktif, dipakai link dan dropdown */
function itemClass(active: boolean, onDark: boolean) {
  const base =
    "relative flex items-center gap-1 whitespace-nowrap rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors";

  if (onDark) {
    return `${base} ${
      active
        ? "border-white/40 bg-white/15 text-white"
        : "border-transparent text-white/85 hover:bg-white/10 hover:text-white"
    }`;
  }

  return `${base} ${
    active
      ? "border-[#CFE3CF] bg-[#EEF5EE] text-[#2E7D32]"
      : "border-transparent text-[#4B554E] hover:bg-[#F3F7F3] hover:text-[#2E7D32]"
  }`;
}

function DesktopLink({
  item,
  active,
  onDark = false,
}: {
  item: NavItem;
  active: boolean;
  onDark?: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={itemClass(active, onDark)}
    >
      {item.label}
    </Link>
  );
}

/* Status buka/tutup dikendalikan oleh Navbar (state), bukan CSS hover,
   supaya sub menu langsung menutup setelah link diklik. */
function DesktopDropdown({
  label,
  items,
  pathname,
  open,
  onOpen,
  onClose,
  onToggle,
  align = "right",
  onDark = false,
}: {
  label: string;
  items: NavItem[];
  pathname: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
  align?: "left" | "right";
  onDark?: boolean;
}) {
  const active = items.some((item) => item.href === pathname);

  return (
    <div
      className="relative"
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          onClose();
        }
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="menu"
        className={itemClass(active || open, onDark)}
      >
        {label}

        <ChevronDown
          size={13}
          strokeWidth={1.8}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        className={`absolute top-full w-[205px] pt-3 transition-all duration-200 ${
          align === "right" ? "right-0" : "left-0"
        } ${
          open
            ? "visible translate-y-0 opacity-100"
            : "invisible translate-y-2 opacity-0"
        }`}
      >
        <div className="rounded-xl border border-[#E1E6E1] bg-white p-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.10)]">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`block rounded-lg px-3 py-2.5 text-[13px] transition-colors hover:bg-[#F0F5F0] hover:text-[#2E7D32] ${
                pathname === item.href
                  ? "bg-[#F0F5F0] font-medium text-[#2E7D32]"
                  : "text-[#59635C]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/* Toggle bahasa model segmented: [ ID | EN ] */
function LanguageToggle({
  selected,
  onChange,
  onDark = false,
  full = false,
}: {
  selected: Language;
  onChange: (language: Language) => void;
  onDark?: boolean;
  full?: boolean;
}) {
  return (
    <div
      translate="no"
      role="group"
      aria-label="Pilih bahasa"
      className={`flex items-center rounded-lg border p-0.5 ${
        full ? "w-full" : ""
      } ${
        onDark ? "border-white/45 bg-white/10" : "border-[#D9E2D3] bg-[#F6F8F6]"
      }`}
    >
      {LANGUAGES.map((language) => {
        const active = selected.code === language.code;

        return (
          <button
            key={language.code}
            type="button"
            onClick={() => onChange(language)}
            aria-pressed={active}
            aria-label={language.name}
            className={`h-8 rounded-md px-3 text-[12px] font-semibold transition-colors ${
              full ? "flex-1" : ""
            } ${
              active
                ? onDark
                  ? "bg-white text-[#2E7D32] shadow-sm"
                  : "bg-white text-[#2E7D32] shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
                : onDark
                  ? "text-white/80 hover:text-white"
                  : "text-[#6B756E] hover:text-[#2E7D32]"
            }`}
          >
            {language.code}
          </button>
        );
      })}
    </div>
  );
}

function MobileLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`border-b border-[#EDF0ED] py-3.5 text-[14px] font-medium ${
        active ? "text-[#2E7D32]" : "text-[#4B554E]"
      }`}
    >
      {item.label}
    </Link>
  );
}

function MobileGroup({
  label,
  items,
  pathname,
  onNavigate,
}: {
  label: string;
  items: NavItem[];
  pathname: string;
  onNavigate: () => void;
}) {
  const active = items.some((item) => item.href === pathname);

  return (
    <div className="border-b border-[#EDF0ED]">
      <p
        className={`py-3.5 text-[14px] font-medium ${
          active ? "text-[#2E7D32]" : "text-[#4B554E]"
        }`}
      >
        {label}
      </p>

      <div className="pb-2 pl-4">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`block py-2.5 text-[13px] ${
              pathname === item.href
                ? "font-medium text-[#2E7D32]"
                : "text-[#737C76]"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   NAVBAR (tinggi 72px)

   Kiri   : logo
   Tengah : menu
   Kanan  : ikon cari | toggle ID/EN | tombol Login (admin)

   Di halaman dalam HERO_PATHS navbar transparan di atas hero
   (teks putih, logo putih), lalu jadi putih setelah digulir.
   Di halaman lain navbar selalu putih.

   Menu desktop tampil mulai 1180px, di bawahnya memakai hamburger.
========================================================= */

export default function Navbar() {
  const pathname = normalizePath(usePathname() ?? "");

  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(
    LANGUAGES[0]
  );

  /* nama sub menu yang sedang terbuka di desktop */
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const navRef = useRef<HTMLElement>(null);

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* tampilan detail (#detail-<id>) tidak punya hero */
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    const readHash = () =>
      setDetailOpen(window.location.hash.startsWith(DETAIL_HASH));

    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [pathname]);

  const onHero =
    HERO_PATHS.includes(pathname) &&
    !(DETAIL_PATHS.includes(pathname) && detailOpen) &&
    !scrolled &&
    !mobileOpen;

  const closeMobile = () => setMobileOpen(false);

  /* =======================================================
     BAHASA
  ======================================================= */

  useEffect(() => {
    const saved = readLanguageCookie();

    if (saved.code === "EN") {
      setSelectedLanguage(saved);
      patchDomForTranslate();
      loadGoogleTranslate();
    }
  }, []);

  const handleLanguageChange = (language: Language) => {
    if (language.code === selectedLanguage.code) return;

    setSelectedLanguage(language);
    writeLanguageCookie(language.code);

    /* Google Translate menerapkan pilihan baru saat halaman dimuat ulang */
    window.location.reload();
  };

  const openDropdown = (name: string) => setOpenMenu(name);

  const closeDropdown = (name: string) =>
    setOpenMenu((current) => (current === name ? null : current));

  const toggleDropdown = (name: string) =>
    setOpenMenu((current) => (current === name ? null : name));

  /* tutup sub menu saat klik di luar navbar atau tekan Escape */
  useEffect(() => {
    if (!openMenu) return;

    const onPointerDown = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const iconButtonClass = `flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
    onHero
      ? "border-white/45 bg-white/10 text-white hover:border-white"
      : "border-[#D9E2D3] bg-white text-[#59635C] hover:border-[#2E7D32] hover:text-[#2E7D32]"
  }`;

  return (
    <header
      className={`${poppins.className} sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
        onHero
          ? "border-transparent bg-transparent"
          : `border-[#E5E7E5] bg-white/95 backdrop-blur-md ${
              scrolled ? "shadow-[0_6px_24px_rgba(31,42,26,0.06)]" : ""
            }`
      }`}
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="flex h-[72px] items-center pl-5 pr-3 md:pl-7 md:pr-3">
          {/* LOGO */}
          <Link href="/" className="shrink-0">
            <Image
              src="/img/logo-polibatam3.png"
              alt="Politeknik Negeri Batam"
              width={155}
              height={40}
              priority
              className={`h-[38px] w-auto object-contain transition-[filter] duration-300 ${
                onHero ? "brightness-0 invert" : ""
              }`}
            />
          </Link>

          {/* DESKTOP NAV (mulai 1180px) */}
          <nav
            ref={navRef}
            className="ml-auto hidden items-center gap-1 pl-6 min-[1180px]:flex"
          >
            {BEFORE_PROFIL.map((item) => (
              <DesktopLink
                key={item.href}
                item={item}
                active={pathname === item.href}
                onDark={onHero}
              />
            ))}

            <DesktopDropdown
              label="Profil"
              items={PROFIL_SUBMENU}
              pathname={pathname}
              onDark={onHero}
              open={openMenu === "Profil"}
              onOpen={() => openDropdown("Profil")}
              onClose={() => closeDropdown("Profil")}
              onToggle={() => toggleDropdown("Profil")}
              align="left"
            />

            <DesktopDropdown
              label="Riset & PkM"
              items={RISET_SUBMENU}
              pathname={pathname}
              onDark={onHero}
              open={openMenu === "Riset"}
              onOpen={() => openDropdown("Riset")}
              onClose={() => closeDropdown("Riset")}
              onToggle={() => toggleDropdown("Riset")}
              align="left"
            />

            <DesktopDropdown
              label="HKI"
              items={HKI_SUBMENU}
              pathname={pathname}
              onDark={onHero}
              open={openMenu === "HKI"}
              onOpen={() => openDropdown("HKI")}
              onClose={() => closeDropdown("HKI")}
              onToggle={() => toggleDropdown("HKI")}
            />

            {AFTER_HKI.map((item) => (
              <DesktopLink
                key={item.href}
                item={item}
                active={pathname === item.href}
                onDark={onHero}
              />
            ))}

            <DesktopDropdown
              label="Informasi"
              items={INFORMASI_SUBMENU}
              pathname={pathname}
              onDark={onHero}
              open={openMenu === "Informasi"}
              onOpen={() => openDropdown("Informasi")}
              onClose={() => closeDropdown("Informasi")}
              onToggle={() => toggleDropdown("Informasi")}
            />

            {AFTER_INFORMASI.map((item) => (
              <DesktopLink
                key={item.href}
                item={item}
                active={pathname === item.href}
                onDark={onHero}
              />
            ))}

            {/* pemisah menu | aksi */}
            <span
              aria-hidden
              className={`mx-3 h-6 w-px ${
                onHero ? "bg-white/30" : "bg-[#E1E6E1]"
              }`}
            />

            {/* CARI: cukup ikon, mengarah ke halaman pencarian */}
            <Link
              href={SEARCH_HREF}
              aria-label="Cari"
              title="Cari"
              className={iconButtonClass}
            >
              <Search size={16} strokeWidth={1.8} />
            </Link>

            {/* BAHASA */}
            <div className="ml-2">
              <LanguageToggle
                selected={selectedLanguage}
                onChange={handleLanguageChange}
                onDark={onHero}
              />
            </div>

            {/* LOGIN ADMIN */}
            <Link
              href={ADMIN_LOGIN_HREF}
              className={`ml-2 flex h-9 items-center gap-2 rounded-lg border px-3.5 text-[13px] font-medium transition-colors ${
                onHero
                  ? "border-white/45 bg-white/10 text-white hover:border-white hover:bg-white/20"
                  : "border-[#CFE3CF] bg-white text-[#2E7D32] hover:bg-[#EEF5EE]"
              }`}
            >
              <LogIn size={15} strokeWidth={1.8} />
              Login
            </Link>
          </nav>

          {/* MOBILE BUTTON (di bawah 1180px) */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`ml-auto flex h-10 w-10 items-center justify-center rounded-lg border min-[1180px]:hidden ${
              onHero
                ? "border-white/45 bg-white/10 text-white"
                : "border-[#D9E2D3] bg-white text-[#39433D]"
            }`}
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>

        {/* MOBILE MENU */}
        {mobileOpen && (
          <div className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-[#E5E7E5] bg-white px-5 py-5 min-[1180px]:hidden">
            <nav className="flex flex-col">
              {BEFORE_PROFIL.map((item) => (
                <MobileLink
                  key={item.href}
                  item={item}
                  active={pathname === item.href}
                  onNavigate={closeMobile}
                />
              ))}

              <MobileGroup
                label="Profil"
                items={PROFIL_SUBMENU}
                pathname={pathname}
                onNavigate={closeMobile}
              />

              <MobileGroup
                label="Riset & PkM"
                items={RISET_SUBMENU}
                pathname={pathname}
                onNavigate={closeMobile}
              />

              <MobileGroup
                label="HKI"
                items={HKI_SUBMENU}
                pathname={pathname}
                onNavigate={closeMobile}
              />

              {AFTER_HKI.map((item) => (
                <MobileLink
                  key={item.href}
                  item={item}
                  active={pathname === item.href}
                  onNavigate={closeMobile}
                />
              ))}

              <MobileGroup
                label="Informasi"
                items={INFORMASI_SUBMENU}
                pathname={pathname}
                onNavigate={closeMobile}
              />

              {AFTER_INFORMASI.map((item) => (
                <MobileLink
                  key={item.href}
                  item={item}
                  active={pathname === item.href}
                  onNavigate={closeMobile}
                />
              ))}

              <MobileLink
                item={{ label: "Pencarian", href: SEARCH_HREF }}
                active={pathname === SEARCH_HREF}
                onNavigate={closeMobile}
              />

              {/* MOBILE: bahasa + login */}
              <div className="mt-5 flex flex-col gap-3">
                <LanguageToggle
                  selected={selectedLanguage}
                  onChange={handleLanguageChange}
                  full
                />

                <Link
                  href={ADMIN_LOGIN_HREF}
                  onClick={closeMobile}
                  className="flex h-11 items-center justify-center gap-2 rounded-lg border border-[#CFE3CF] bg-[#EEF5EE] text-[14px] font-medium text-[#2E7D32]"
                >
                  <LogIn size={16} strokeWidth={1.8} />
                  Login
                </Link>
              </div>
            </nav>
          </div>
        )}
      </div>

      {/* wadah widget Google Translate (disembunyikan, hanya dipakai internal) */}
      <div
        id={GT_ELEMENT_ID}
        translate="no"
        aria-hidden
        className="pointer-events-none fixed -left-[9999px] top-0 h-0 w-0 overflow-hidden"
      />

      {/* sembunyikan spanduk dan efek bawaan Google Translate */}
      <style>{`
        body {
          top: 0 !important;
        }

        .skiptranslate iframe,
        .goog-te-banner-frame,
        #goog-gt-tt,
        .goog-te-balloon-frame {
          display: none !important;
        }

        .goog-text-highlight {
          background: none !important;
          box-shadow: none !important;
        }
      `}</style>
    </header>
  );
}