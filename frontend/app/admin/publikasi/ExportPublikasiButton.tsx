"use client";

import { useState } from "react";
import { Download } from "lucide-react";

type PublicationRow = {
  title: string;
  category: string;
  year: number;
  authors: string;
  source_name: string;
  source_detail: string | null;
  indeks: string | null;
  description: string | null;
  href: string | null;
  cover_url: string | null;
};

export default function ExportPublikasiButton({
  items,
  disabled = false,
}: {
  items: PublicationRow[];
  disabled?: boolean;
}) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);

    try {
      const XLSX = await import("xlsx");

      const rows = items.map((item, index) => ({
        No: index + 1,
        "Judul Publikasi": item.title,
        "Jenis Publikasi": item.category,
        "Tahun Terbit": item.year,
        Penulis: item.authors,
        "Nama Jurnal / Prosiding": item.category === "E-Book" ? "" : item.source_name,
        "Rincian Terbitan": item.source_detail ?? "",
        Indeks: item.indeks ?? "",
        "Link / DOI": item.href ?? "",
        "Ringkasan / Deskripsi": item.description ?? "",
        Sampul: item.cover_url ?? "",
      }));

      const sheet = XLSX.utils.json_to_sheet(rows);
      sheet["!cols"] = [5, 60, 30, 13, 50, 40, 40, 12, 40, 60, 40].map((wch) => ({ wch }));

      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, sheet, "Publikasi");
      XLSX.writeFile(book, `data-publikasi-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch {
      window.alert("Gagal membuat file Excel.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={disabled || exporting || items.length === 0}
      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#DCE4DE] bg-white px-5 text-[13px] font-medium text-[#5B675F] transition hover:bg-[#F4F7F4] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
    >
      <Download size={16} strokeWidth={1.8} />
      {exporting ? "Mengunduh..." : "Unduh Excel"}
    </button>
  );
}