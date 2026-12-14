"use client";

import type { ChangeEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { Poppins } from "next/font/google";
import { Eye, Pencil, Plus, Search, Trash2, Upload, UserRound, Users, X } from "lucide-react";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* ================= TIPE ================= */

type OrganizationMember = {
  id: number;
  name: string;
  position: string;
  photo: string;
  order: number;
};

/* Bentuk data dari API Laravel */
type ApiMember = {
  id: number;
  jabatan: string;
  nama: string;
  foto: string | null;
  urutan: number;
};

type ModalType = "add" | "edit" | "detail" | "delete" | null;
type UpdateForm = (field: keyof OrganizationMember, value: string | number) => void;

const EMPTY_FORM: OrganizationMember = { id: 0, name: "", position: "", photo: "", order: 1 };

const fromApi = (item: ApiMember): OrganizationMember => ({
  id: item.id,
  name: item.nama,
  position: item.jabatan,
  photo: item.foto ?? "",
  order: item.urutan,
});

const isValid = (form: OrganizationMember) =>
  form.name.trim() !== "" && form.position.trim() !== "" && form.order >= 1;

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error ? err.message : fallback;

/* ================= API ================= */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const ENDPOINT = `${API_URL}/admin/struktur-organisasi`;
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

/* Pesan error dari Laravel (401, validasi 422, atau pesan umum) */
async function readError(res: Response): Promise<string> {
  if (res.status === 401) {
    return getToken()
      ? "Sesi login habis atau token tidak valid. Silakan login ulang."
      : "Token login tidak ditemukan di browser. Silakan login ulang.";
  }

  try {
    const json = await res.json();
    const first = json?.errors && (Object.values(json.errors)[0] as string[] | undefined);
    if (first?.[0]) return first[0];
    if (json?.message) return json.message;
  } catch {
    /* response bukan JSON */
  }

  return `Terjadi kesalahan (kode ${res.status}).`;
}

/* Jangan set Content-Type, browser mengaturnya untuk FormData */
async function request(url: string, init?: RequestInit) {
  const token = getToken();
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!res.ok) throw new Error(await readError(res));
  return res;
}

/* ================= STYLE ================= */

const inputClass =
  "h-10 w-full rounded-xl border border-[#D9E2D3] bg-white px-3.5 text-[13px] text-[#1F2A1A] outline-none transition placeholder:text-[#A3ADA7] focus:border-[#31551F] focus:ring-4 focus:ring-[#31551F]/10";

const btnBase =
  "inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40";
const btnPrimary = `${btnBase} gap-2 bg-[#31551F] text-white hover:bg-[#3F6B28]`;
const btnGhost = `${btnBase} border border-[#D9E2D3] bg-white text-[#5E6B58] hover:bg-[#EEF4EA]`;
const btnDanger = `${btnBase} bg-[#DC2626] text-white hover:bg-[#B91C1C]`;

const thClass =
  "border-b border-dashed border-[#D9E2D3] px-3 py-4 text-[12px] font-medium text-[#5E6B58]";
const cellClass = "align-middle transition-colors bg-white group-hover:bg-[#EEF4EA]";

/* ================= HALAMAN ================= */

export default function StrukturOrganisasiPage() {
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");

  const [modal, setModal] = useState<ModalType>(null);
  const [selected, setSelected] = useState<OrganizationMember | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false); // hapus foto lama saat disimpan
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const json = await (await request(ENDPOINT)).json();
        if (!cancelled) {
          setMembers((json.data as ApiMember[]).map(fromApi));
          setPageError("");
        }
      } catch (err) {
        if (!cancelled) setPageError(errorMessage(err, "Gagal memuat data anggota."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredMembers = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return members
      .filter(
        ({ name, position }) =>
          !keyword ||
          name.toLowerCase().includes(keyword) ||
          position.toLowerCase().includes(keyword)
      )
      .sort((a, b) => a.order - b.order);
  }, [members, search]);

  /* ---------- Modal ---------- */

  const openModal = (
    type: ModalType,
    member: OrganizationMember | null = null,
    values: OrganizationMember = EMPTY_FORM
  ) => {
    setModal(type);
    setSelected(member);
    setForm(values);
    setPhotoFile(null);
    setRemovePhoto(false);
    setSaveError("");
  };

  const closeModal = () => openModal(null);

  const openAddModal = () => {
    const order = members.length > 0 ? Math.max(...members.map((m) => m.order)) + 1 : 1;
    openModal("add", null, { ...EMPTY_FORM, order });
  };

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!modal) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) closeModal();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal, saving]);

  /* ---------- Form & foto ---------- */

  const updateForm: UpdateForm = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const handlePhotoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // agar file yang sama bisa dipilih ulang
    if (!file) return;

    setPhotoFile(file);
    setRemovePhoto(false);
    updateForm("photo", URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setRemovePhoto(true);
    updateForm("photo", "");
  };

  /* ---------- Simpan & hapus ---------- */

  const submit = async (task: () => Promise<void>, fallback: string) => {
    setSaving(true);
    setSaveError("");

    try {
      await task();
      closeModal();
    } catch (err) {
      setSaveError(errorMessage(err, fallback));
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    if (!isValid(form) || saving) return;

    const isEdit = modal === "edit";
    const body = new FormData();
    body.append("jabatan", form.position.trim());
    body.append("nama", form.name.trim());
    body.append("urutan", String(form.order));
    if (photoFile) body.append("foto", photoFile);

    if (isEdit) {
      if (removePhoto && !photoFile) body.append("hapus_foto", "1");
      body.append("_method", "PUT"); // Laravel tidak membaca multipart lewat PUT
    }

    submit(async () => {
      const url = isEdit ? `${ENDPOINT}/${form.id}` : ENDPOINT;
      const res = await request(url, { method: "POST", body });
      const saved = fromApi((await res.json()).data as ApiMember);

      setMembers((current) =>
        isEdit ? current.map((m) => (m.id === saved.id ? saved : m)) : [...current, saved]
      );
    }, "Gagal menyimpan data anggota.");
  };

  const handleDelete = () => {
    if (!selected || saving) return;

    submit(async () => {
      await request(`${ENDPOINT}/${selected.id}`, { method: "DELETE" });
      setMembers((current) => current.filter((m) => m.id !== selected.id));
    }, "Gagal menghapus data anggota.");
  };

  return (
    <div
      className={`${poppins.className} min-h-[calc(100vh-78px)] overflow-x-hidden bg-[linear-gradient(135deg,#F6F9F4_0%,#EEF4EA_50%,#E4EEDE_100%)] px-3 py-4 text-[#1F2A1A] sm:px-5 sm:py-6 md:px-8 md:py-8`}
    >
      <div className="mx-auto w-full max-w-[1320px]">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-[0_2px_10px_rgba(31,42,26,0.06)]">
                <Users size={18} strokeWidth={1.8} className="text-[#31551F]" />
              </div>
              <h1 className="text-[26px] font-semibold tracking-[-0.02em] sm:text-[32px]">
                Struktur Organisasi
              </h1>
            </div>
            <p className="mt-2 text-[13px] leading-6 text-[#5E6B58] sm:ml-[52px]">
              Kelola data anggota dan jabatan yang tampil pada bagian Struktur Organisasi di
              halaman Profil.
            </p>
          </div>

          <button type="button" onClick={openAddModal} className={`${btnPrimary} w-full sm:w-auto`}>
            <Plus size={16} strokeWidth={2} />
            Tambah Anggota
          </button>
        </div>

        {pageError && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-[#F3C9C9] bg-[#FFF1F1] px-4 py-3 text-[13px] text-[#B91C1C]"
          >
            {pageError}
          </div>
        )}

        <div className="w-full rounded-[28px] bg-white/70 p-3 shadow-[0_8px_30px_rgba(31,42,26,0.06)] backdrop-blur sm:p-4 md:p-5">
          <div className="relative mb-4">
            <Search
              size={16}
              strokeWidth={1.8}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8B9690]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau jabatan..."
              className="h-11 w-full rounded-full border border-transparent bg-white pl-11 pr-4 text-[13px] text-[#1F2A1A] shadow-[0_1px_4px_rgba(31,42,26,0.05)] outline-none transition placeholder:text-[#A3ADA7] focus:border-[#31551F] focus:ring-4 focus:ring-[#31551F]/10"
            />
          </div>

          <div className="w-full overflow-hidden rounded-[22px] bg-white">
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[720px] border-separate border-spacing-y-1 px-2 text-left">
                <thead>
                  <tr>
                    <th className={`${thClass} w-[100px] pl-5`}>Urutan</th>
                    <th className={`${thClass} min-w-[300px]`}>Foto dan Nama</th>
                    <th className={`${thClass} min-w-[200px] text-center`}>Jabatan</th>
                    <th className={`${thClass} w-[130px] text-center`}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((member) => (
                    <MemberRow
                      key={member.id}
                      member={member}
                      onDetail={() => openModal("detail", member)}
                      onEdit={() => openModal("edit", member, { ...member })}
                      onDelete={() => openModal("delete", member)}
                    />
                  ))}
                  {filteredMembers.length === 0 && (
                    <EmptyState loading={loading} hasMembers={members.length > 0} />
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#EEF2EF] px-5 py-3.5">
              <p className="text-[12px] text-[#5E6B58]">
                Menampilkan{" "}
                <span className="font-medium text-[#1F2A1A]">{filteredMembers.length}</span> dari{" "}
                {members.length} anggota
              </p>
            </div>
          </div>
        </div>
      </div>

      {(modal === "add" || modal === "edit") && (
        <MemberFormModal
          isAdd={modal === "add"}
          form={form}
          saving={saving}
          error={saveError}
          onChange={updateForm}
          onPhotoUpload={handlePhotoUpload}
          onRemovePhoto={handleRemovePhoto}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {modal === "detail" && selected && <DetailModal member={selected} onClose={closeModal} />}

      {modal === "delete" && selected && (
        <DeleteModal
          name={selected.name}
          loading={saving}
          error={saveError}
          onCancel={closeModal}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

/* ================= TABEL ================= */

function MemberRow({
  member,
  onDetail,
  onEdit,
  onDelete,
}: {
  member: OrganizationMember;
  onDetail: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <tr className="group">
      <td className={`${cellClass} rounded-l-2xl py-3.5 pl-5 pr-3`}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF4EA] text-[12px] font-medium text-[#31551F]">
          {member.order}
        </span>
      </td>
      <td className={`${cellClass} px-3 py-3.5`}>
        <div className="flex items-center gap-3.5">
          <PersonPhoto photo={member.photo} name={member.name} width={72} />
          <p className="max-w-[300px] text-[13px] font-semibold leading-[20px] text-[#1F2A1A]">
            {member.name}
          </p>
        </div>
      </td>
      <td className={`${cellClass} px-3 py-3.5 text-center`}>
        <span className="inline-flex items-center gap-1.5 rounded-2xl bg-[#EEF4EA] px-3 py-1.5 text-[11px] font-medium leading-[15px] text-[#31551F]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#31551F]" />
          {member.position}
        </span>
      </td>
      <td className={`${cellClass} rounded-r-2xl px-3 py-3.5`}>
        <div className="flex items-center justify-center gap-1">
          <IconButton label="Detail" onClick={onDetail}>
            <Eye size={16} strokeWidth={1.8} />
          </IconButton>
          <IconButton label="Edit" onClick={onEdit}>
            <Pencil size={16} strokeWidth={1.8} />
          </IconButton>
          <IconButton label="Hapus" danger onClick={onDelete}>
            <Trash2 size={16} strokeWidth={1.8} />
          </IconButton>
        </div>
      </td>
    </tr>
  );
}

function EmptyState({ loading, hasMembers }: { loading: boolean; hasMembers: boolean }) {
  const title = loading
    ? "Memuat data..."
    : hasMembers
      ? "Data struktur organisasi tidak ditemukan"
      : "Belum ada data anggota";

  return (
    <tr>
      <td colSpan={4} className="px-5 py-16 text-center">
        <div className="flex flex-col items-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4EA] text-[#5E6B58]">
            <Users size={20} strokeWidth={1.8} />
          </div>
          <p className="text-[14px] font-medium text-[#1F2A1A]">{title}</p>
          {!loading && (
            <p className="mt-1 text-[12px] text-[#5E6B58]">
              {hasMembers
                ? "Coba gunakan kata kunci lain."
                : "Klik Tambah Anggota untuk menambahkan data."}
            </p>
          )}
        </div>
      </td>
    </tr>
  );
}

/* ================= MODAL ================= */

function MemberFormModal({
  isAdd,
  form,
  saving,
  error,
  onChange,
  onPhotoUpload,
  onRemovePhoto,
  onClose,
  onSave,
}: {
  isAdd: boolean;
  form: OrganizationMember;
  saving: boolean;
  error: string;
  onChange: UpdateForm;
  onPhotoUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: () => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <ModalShell onClose={saving ? () => {} : onClose} maxWidth="max-w-[520px]">
      <div className="flex max-h-[92vh] flex-col">
        <ModalHeader
          title={isAdd ? "Tambah Anggota" : "Edit Anggota"}
          subtitle="Lengkapi data anggota struktur organisasi."
          onClose={onClose}
        />

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[#5E6B58]">Foto</label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <PersonPhoto photo={form.photo} name={form.name} width={160} />
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#D9E2D3] bg-white px-4 text-[12px] font-medium text-[#31551F] transition hover:bg-[#EEF4EA]">
                  <Upload size={14} strokeWidth={1.8} />
                  {form.photo ? "Ganti Foto" : "Pilih Foto"}
                  <input type="file" accept="image/*" onChange={onPhotoUpload} className="hidden" />
                </label>
                {form.photo && (
                  <button
                    type="button"
                    onClick={onRemovePhoto}
                    disabled={saving}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#F3C9C9] bg-white px-4 text-[12px] font-medium text-[#DC2626] transition hover:bg-[#FFF1F1] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>
          </div>

          <FormField label="Jabatan">
            <input
              type="text"
              value={form.position}
              onChange={(e) => onChange("position", e.target.value)}
              placeholder="Contoh: Ketua P3M"
              className={inputClass}
            />
          </FormField>

          <FormField label="Nama Lengkap">
            <input
              type="text"
              value={form.name}
              onChange={(e) => onChange("name", e.target.value)}
              placeholder="Masukkan nama lengkap beserta gelar"
              className={inputClass}
            />
          </FormField>

          <FormField label="Urutan Tampilan" hint="Angka kecil tampil lebih dulu">
            <input
              type="number"
              min={1}
              value={form.order || ""}
              onChange={(e) => onChange("order", Number(e.target.value))}
              className={inputClass}
            />
          </FormField>

          {error && <ErrorText>{error}</ErrorText>}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EEF2EF] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" onClick={onClose} disabled={saving} className={`${btnGhost} w-full sm:w-auto`}>
            Batal
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!isValid(form) || saving}
            className={`${btnPrimary} w-full sm:w-auto`}
          >
            {saving ? "Menyimpan..." : isAdd ? "Simpan Anggota" : "Simpan Perubahan"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* Pratinjau kartu seperti di halaman Profil */
function DetailModal({ member, onClose }: { member: OrganizationMember; onClose: () => void }) {
  return (
    <ModalShell onClose={onClose} maxWidth="max-w-[440px]">
      <ModalHeader title="Detail Anggota" subtitle="Tampilan kartu pada halaman Profil." onClose={onClose} />

      <div className="px-5 py-6 sm:px-6">
        <article className="overflow-hidden rounded-2xl border border-[#D9E2D3] bg-white">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EEF4EA]">
            {member.photo ? (
              <img src={member.photo} alt={member.name} className="h-full w-full object-cover object-center" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <UserRound size={44} strokeWidth={1.5} className="text-[#31551F]" />
              </div>
            )}
          </div>
          <div className="px-4 pb-5 pt-3.5 text-center">
            <p className="break-words text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#3F6B28]">
              {member.position}
            </p>
            <h3 className="mt-1.5 break-words text-[14.5px] font-semibold leading-[1.45] tracking-[-0.01em] text-[#1F2A1A]">
              {member.name}
            </h3>
          </div>
        </article>
      </div>
    </ModalShell>
  );
}

function DeleteModal({
  name,
  loading,
  error,
  onCancel,
  onConfirm,
}: {
  name: string;
  loading: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <ModalShell onClose={loading ? () => {} : onCancel} maxWidth="max-w-[420px]">
      <div className="px-6 py-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1F1]">
          <Trash2 size={21} strokeWidth={2} className="text-[#DC2626]" />
        </div>
        <h3 className="mt-5 text-[17px] font-semibold text-[#1F2A1A]">Hapus Anggota?</h3>
        <p className="mx-auto mt-2 max-w-[340px] break-words text-[13px] leading-[22px] text-[#5E6B58]">
          Data anggota <span className="font-medium text-[#1F2A1A]">{name}</span> akan dihapus
          secara permanen dan tidak dapat dipulihkan.
        </p>
        {error && <ErrorText className="mx-auto mt-3 max-w-[340px]">{error}</ErrorText>}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-[#EEF2EF] px-6 py-4 sm:flex-row sm:justify-center">
        <button type="button" onClick={onCancel} disabled={loading} className={`${btnGhost} w-full sm:w-auto`}>
          Batal
        </button>
        <button type="button" onClick={onConfirm} disabled={loading} className={`${btnDanger} w-full sm:w-auto`}>
          {loading ? "Menghapus..." : "Hapus"}
        </button>
      </div>
    </ModalShell>
  );
}

function ModalShell({
  children,
  onClose,
  maxWidth,
}: {
  children: ReactNode;
  onClose: () => void;
  maxWidth: string;
}) {
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-[#1A251F]/35 p-3 backdrop-blur-[2px] sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`my-auto w-full ${maxWidth} overflow-hidden rounded-[24px] bg-white shadow-[0_24px_70px_rgba(0,0,0,0.18)]`}
      >
        {children}
      </div>
    </div>
  );
}

function ModalHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
}) {
  return (
    <div className="flex shrink-0 items-start justify-between border-b border-[#EEF2EF] px-5 py-4 sm:px-6 sm:py-5">
      <div className="min-w-0 pr-3">
        <h2 className="text-[16px] font-semibold text-[#1F2A1A] sm:text-[18px]">{title}</h2>
        <p className="mt-1 text-[12px] leading-5 text-[#5E6B58]">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8B9690] transition hover:bg-[#EEF4EA]"
      >
        <X size={17} strokeWidth={1.8} />
      </button>
    </div>
  );
}

/* ================= KOMPONEN KECIL ================= */

/* Foto landscape 4:3, sama dengan kartu di Profil */
function PersonPhoto({ photo, name, width }: { photo: string; name: string; width: number }) {
  const style = { width, height: Math.round((width * 3) / 4) };

  return photo ? (
    <img
      src={photo}
      alt={name}
      style={style}
      className="shrink-0 rounded-xl border border-[#D9E2D3] object-cover object-center"
    />
  ) : (
    <div
      style={style}
      className="flex shrink-0 items-center justify-center rounded-xl border border-[#D9E2D3] bg-[#EEF4EA]"
    >
      <UserRound size={Math.round(width * 0.3)} strokeWidth={1.5} className="text-[#31551F]" />
    </div>
  );
}

function IconButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
        danger
          ? "text-[#D34B4B] hover:bg-[#FFF1F1]"
          : "text-[#5E6B58] hover:bg-[#EEF4EA] hover:text-[#1F2A1A]"
      }`}
    >
      {children}
    </button>
  );
}

/* Semua field di form ini wajib diisi */
function FormField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 flex items-baseline justify-between gap-2 text-[12px] font-medium text-[#5E6B58]">
        <span>
          {label}
          <span className="ml-0.5 text-[#D84A4A]">*</span>
        </span>
        {hint && <span className="text-[11px] font-normal text-[#8A948E]">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

function ErrorText({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p
      role="alert"
      className={`rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[12px] font-medium leading-5 text-[#B91C1C] ${className}`}
    >
      {children}
    </p>
  );
}