/**
 * Excel and PDF export, generated in the browser (no server cost).
 * The libraries are imported on demand so they are not in the page bundle.
 */

export type ExportCell = string | number;
export type ExportColumn = { header: string; kind?: "text" | "number" | "money" | "percent" };
export type ExportTable = { title: string; columns: ExportColumn[]; rows: ExportCell[][] };
export type ExportDoc = {
  fileName: string; // without extension
  title: string; // "Ingresos"
  subtitle: string; // "Vico's Sport · 1 – 31 dic 2026 · por semana"
  tables: ExportTable[];
};

const MONEY = new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function display(cell: ExportCell, kind: ExportColumn["kind"]): string {
  if (typeof cell === "string") return cell;
  if (kind === "money") return `Bs ${MONEY.format(cell)}`;
  if (kind === "percent") return `${cell} %`;
  return String(cell);
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportExcel(doc: ExportDoc): Promise<void> {
  const { Workbook } = await import("exceljs");
  const wb = new Workbook();
  wb.creator = "Vico's Sport";
  for (const table of doc.tables) {
    const ws = wb.addWorksheet(table.title.slice(0, 31));
    ws.addRow([`${doc.title} · ${table.title}`]).font = { bold: true, size: 14 };
    ws.addRow([doc.subtitle]).font = { color: { argb: "FF6B7280" } };
    ws.addRow([]);
    const header = ws.addRow(table.columns.map((c) => c.header));
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF123A24" } };
    });
    for (const row of table.rows) {
      const r = ws.addRow(row.map((cell, i) => (table.columns[i]?.kind === "percent" && typeof cell === "number" ? cell / 100 : cell)));
      table.columns.forEach((c, i) => {
        const cell = r.getCell(i + 1);
        if (c.kind === "money") cell.numFmt = '"Bs" #,##0.00';
        if (c.kind === "percent") cell.numFmt = "0%";
      });
    }
    ws.columns.forEach((col, i) => {
      const longest = Math.max(table.columns[i]?.header.length ?? 8, ...table.rows.map((r) => display(r[i] ?? "", table.columns[i]?.kind).length));
      col.width = Math.min(40, Math.max(10, longest + 2));
    });
  }
  const buffer = await wb.xlsx.writeBuffer();
  download(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `${doc.fileName}.xlsx`,
  );
}

export async function exportPdf(doc: ExportDoc): Promise<void> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const clean = (s: string) => s.replace(/ /g, " ");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text(clean(doc.title), 40, 50);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(107, 114, 128);
  pdf.text(clean(doc.subtitle), 40, 68);
  let y = 90;
  for (const table of doc.tables) {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(17, 24, 39);
    pdf.text(clean(table.title), 40, y);
    autoTable(pdf, {
      startY: y + 8,
      head: [table.columns.map((c) => c.header)],
      body: table.rows.map((row) => row.map((cell, i) => clean(display(cell, table.columns[i]?.kind)))),
      styles: { fontSize: 9, cellPadding: 5 },
      headStyles: { fillColor: [18, 58, 36], textColor: 255 },
      alternateRowStyles: { fillColor: [244, 244, 240] },
      columnStyles: Object.fromEntries(
        table.columns.map((c, i) => [i, { halign: c.kind && c.kind !== "text" ? "right" : "left" }]),
      ),
      margin: { left: 40, right: 40 },
    });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 30;
  }
  const generated = `Generado el ${new Intl.DateTimeFormat("es-BO", { dateStyle: "short", timeStyle: "short", timeZone: "America/La_Paz" }).format(new Date())}`;
  const pages = pdf.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    pdf.setFontSize(8);
    pdf.setTextColor(107, 114, 128);
    pdf.text(`${generated} · Página ${p} de ${pages}`, 40, pdf.internal.pageSize.getHeight() - 24);
  }
  pdf.save(`${doc.fileName}.pdf`);
}
