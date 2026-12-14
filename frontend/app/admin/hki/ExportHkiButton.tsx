"use client";

import { useState } from "react";
import { Download } from "lucide-react";

type HkiRow = {
  jenis: string;
  kategori: string | null;
  judul: string;
  inventor: string[];
  nomor_permohonan: string;
  tahun: number | string;
  gambar: string | null;
};

export default function ExportHkiButton({
  items,
  disabled = false,
}: {
  items: HkiRow[];
  disabled?: boolean;
}) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);

    try {
      const XLSX = await import("xlsx");

      const rows = items.map((item, index) => ({
        No: index + 1,
        "Jenis HKI": item.jenis,
        Kategori: item.kategori ?? "",
        "Judul HKI": item.judul,
        "Inventor / Pencipta": item.inventor.join("; "),
        "Nomor Permohonan": item.nomor_permohonan,
        Tahun: Number(item.tahun),
        Gambar: item.gambar ?? "",
      }));

      const sheet = XLSX.utils.json_to_sheet(rows);
      sheet["!cols"] = [5, 18, 36, 60, 50, 22, 8, 40].map((wch) => ({ wch }));

      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, sheet, "Data HKI");
      XLSX.writeFile(book, `data-hki-${new Date().toISOString().slice(0, 10)}.xlsx`);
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