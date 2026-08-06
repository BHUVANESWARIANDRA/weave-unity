// Report export helpers: CSV, Excel (.xlsx) and PDF with society header,
// logo, title, date, tables, totals and a signature area.

export type ExportFormat = "csv" | "xlsx" | "pdf";

export interface ReportExportOptions {
  title: string;
  cols: string[];
  rows: (string | number)[][];
  society?: string;
  filename?: string;
  dateRange?: { from?: string; to?: string };
  /** Optional explicit totals row (same length as cols). Auto-computed when omitted. */
  totals?: (string | number)[] | null;
}

const BRAND: [number, number, number] = [29, 78, 216];
const ORANGE: [number, number, number] = [234, 88, 12];

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "report";
}

function parseNumber(v: string | number) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const cleaned = String(v ?? "").replace(/[₹,\s%]/g, "");
  if (!cleaned || !/^-?\d*\.?\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function isMoneyCol(rows: (string | number)[][], idx: number) {
  return rows.some((r) => typeof r[idx] === "string" && String(r[idx]).includes("₹"));
}

/** Auto totals: sum every column where most cells are numeric. */
export function computeTotals(cols: string[], rows: (string | number)[][]): (string | number)[] | null {
  if (rows.length === 0) return null;
  let any = false;
  const out = cols.map((_, i) => {
    if (i === 0) return "Total";
    const values = rows.map((r) => parseNumber(r[i]));
    const numeric = values.filter((v) => v !== null) as number[];
    if (numeric.length === 0 || numeric.length < rows.length * 0.6) return "";
    any = true;
    const sum = numeric.reduce((s, v) => s + v, 0);
    const hasDecimals = numeric.some((v) => !Number.isInteger(v));
    const formatted = hasDecimals ? sum.toFixed(2) : String(sum);
    return isMoneyCol(rows, i)
      ? `₹${sum.toLocaleString("en-IN", { maximumFractionDigits: hasDecimals ? 2 : 0 })}`
      : formatted;
  });
  return any ? out : null;
}

function meta(o: ReportExportOptions) {
  const society = o.society?.trim() || "Handloom Cooperative Society";
  const generated = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const range =
    o.dateRange?.from || o.dateRange?.to
      ? `Period: ${o.dateRange?.from || "—"} to ${o.dateRange?.to || "—"}`
      : "";
  return { society, generated, range };
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sheetMatrix(o: ReportExportOptions) {
  const { society, generated, range } = meta(o);
  const totals = o.totals === undefined ? computeTotals(o.cols, o.rows) : o.totals;
  const blank = o.cols.map(() => "");
  const m: (string | number)[][] = [
    [society],
    ["WeaveTrack — Handloom Management System"],
    [o.title],
    [`Generated: ${generated}`],
  ];
  if (range) m.push([range]);
  m.push(blank, o.cols, ...o.rows);
  if (totals) m.push(totals);
  m.push(blank, ["Prepared by: ____________________", "", "Verified by: ____________________", "", "Authorised Signatory: ____________________"]);
  return m;
}

function exportCsv(o: ReportExportOptions, filename: string) {
  const body = sheetMatrix(o)
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  download(new Blob(["\uFEFF" + body], { type: "text/csv;charset=utf-8" }), `${filename}.csv`);
}

async function exportXlsx(o: ReportExportOptions, filename: string) {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.aoa_to_sheet(sheetMatrix(o));
  ws["!cols"] = o.cols.map((c, i) => ({
    wch: Math.max(14, c.length + 2, ...o.rows.slice(0, 200).map((r) => String(r[i] ?? "").length + 2)),
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, o.title.slice(0, 28) || "Report");
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  download(
    new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `${filename}.xlsx`,
  );
}

async function exportPdf(o: ReportExportOptions, filename: string) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const { society, generated, range } = meta(o);
  const totals = o.totals === undefined ? computeTotals(o.cols, o.rows) : o.totals;

  const doc = new jsPDF({ orientation: o.cols.length > 6 ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 40;

  // Logo mark
  doc.setFillColor(...BRAND);
  doc.roundedRect(M, 34, 34, 34, 8, 8, "F");
  doc.setFillColor(...ORANGE);
  doc.roundedRect(M + 22, 56, 12, 12, 4, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("W", M + 10, 57);

  // Society + title
  doc.setTextColor(17, 24, 39);
  doc.setFontSize(14);
  doc.text(society, M + 48, 49);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  doc.text("WeaveTrack — Handloom Management System", M + 48, 63);

  doc.setDrawColor(226, 232, 240);
  doc.line(M, 80, W - M, 80);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(17, 24, 39);
  doc.text(o.title, M, 102);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  doc.text(`Date: ${generated}`, M, 116);
  if (range) doc.text(range, M, 129);

  const body = o.rows.map((r) => r.map((c) => String(c ?? "")));

  autoTable(doc, {
    startY: range ? 142 : 130,
    head: [o.cols],
    body: body.length ? body : [o.cols.map(() => "—")],
    foot: totals ? [totals.map((c) => String(c ?? ""))] : undefined,
    margin: { left: M, right: M, bottom: 90 },
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 5, textColor: [31, 41, 55] },
    headStyles: { fillColor: BRAND, textColor: [255, 255, 255], fontStyle: "bold" },
    footStyles: { fillColor: [241, 245, 249], textColor: [17, 24, 39], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  // Signature area + page footer on every page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    const H = doc.internal.pageSize.getHeight();
    if (p === pages) {
      const y = H - 70;
      const colW = (W - M * 2) / 3;
      doc.setDrawColor(148, 163, 184);
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(9);
      ["Prepared by", "Verified by", "Authorised Signatory"].forEach((label, i) => {
        const x = M + colW * i;
        doc.line(x, y, x + colW - 30, y);
        doc.text(label, x, y + 14);
      });
    }
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`${society} · ${o.title}`, M, H - 24);
    doc.text(`Page ${p} of ${pages}`, W - M, H - 24, { align: "right" });
  }

  download(doc.output("blob"), `${filename}.pdf`);
}

export async function exportReport(format: ExportFormat, o: ReportExportOptions) {
  const filename = o.filename || slug(o.title);
  if (format === "csv") return exportCsv(o, filename);
  if (format === "xlsx") return exportXlsx(o, filename);
  return exportPdf(o, filename);
}
