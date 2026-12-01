import "server-only";

import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";

import type { MeasurementOverview, ShopSettings } from "@/lib/data/types";
import { customerCode, formatDate, formatLongDate, formatPhone, todayISO } from "@/lib/format";
import { formatMeasurement, garmentLabel, parseMeasurementEntries, UNIT_LABELS, type MeasurementUnit } from "@/lib/garments";

const A4 = { w: 595.28, h: 841.89 };
const M = 48; // page margin
const INK = rgb(0.125, 0.145, 0.133); // #202522
const MUTED = rgb(0.29, 0.318, 0.298); // #4a514c
const FAINT = rgb(0.54, 0.569, 0.549); // #8a918c
const RULE = rgb(0.85, 0.863, 0.847); // #d9dcd8
const ACCENT = rgb(0.192, 0.361, 0.286); // #315c49

/** Standard PDF fonts only cover WinAnsi; replace anything else so rendering never throws. */
function safe(text: string | null | undefined): string {
  return (text ?? "").replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "?");
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of safe(text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) line = candidate;
      else {
        if (line) lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

async function loadLogo(pdf: PDFDocument, url: string | null): Promise<PDFImage | null> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Only ever fetch our own storage bucket.
  if (!url || !base || !url.startsWith(`${base}/storage/v1/object/public/shop-assets/`)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    const type = res.headers.get("content-type") ?? "";
    if (type.includes("png")) return await pdf.embedPng(bytes);
    if (type.includes("jpeg") || type.includes("jpg")) return await pdf.embedJpg(bytes);
    return null; // WebP is not supported by PDF; the slip simply omits the logo.
  } catch {
    return null;
  }
}

interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
}

function drawSlip(
  page: PDFPage,
  fonts: Fonts,
  record: MeasurementOverview,
  shop: ShopSettings | null,
  logo: PDFImage | null,
  customerAddress: string | null,
) {
  const { regular, bold } = fonts;
  const right = A4.w - M;
  let y = A4.h - M;

  // Letterhead
  let textX = M;
  if (logo) {
    const s = 44 / Math.max(logo.width, logo.height);
    page.drawImage(logo, { x: M, y: y - logo.height * s, width: logo.width * s, height: logo.height * s });
    textX = M + 56;
  }
  page.drawText(safe(shop?.shop_name ?? "Tailoring Shop"), { x: textX, y: y - 16, size: 17, font: bold, color: INK });
  let hy = y - 31;
  for (const line of wrap(shop?.address ?? "", regular, 9, 280).filter(Boolean).slice(0, 3)) {
    page.drawText(line, { x: textX, y: hy, size: 9, font: regular, color: MUTED });
    hy -= 11.5;
  }
  if (shop?.phone) {
    page.drawText(`Phone: ${safe(shop.phone)}`, { x: textX, y: hy, size: 9, font: regular, color: MUTED });
    hy -= 11.5;
  }

  const label = "MEASUREMENT SLIP";
  page.drawText(label, { x: right - bold.widthOfTextAtSize(label, 8) - 8, y: y - 12, size: 8, font: bold, color: ACCENT });
  const ref = `Ref. ${customerCode(record.customer_number)}/${(record.garment_type ?? "").slice(0, 2).toUpperCase()}-V${record.version_number}`;
  page.drawText(ref, { x: right - regular.widthOfTextAtSize(ref, 9), y: y - 26, size: 9, font: regular, color: MUTED });

  y = Math.min(hy, y - 46) - 8;
  page.drawLine({ start: { x: M, y }, end: { x: right, y }, thickness: 1.6, color: INK });

  // Customer & garment
  const unit = (record.measurement_unit ?? "in") as MeasurementUnit;
  const leftRows: [string, string, boolean?][] = [
    ["Customer", record.customer_name ?? "", true],
    ["Mobile", formatPhone(record.customer_phone)],
    ["Customer ID", customerCode(record.customer_number)],
  ];
  if (customerAddress) leftRows.push(["Address", customerAddress]);
  const rightRows: [string, string, boolean?][] = [
    ["Garment", garmentLabel(record.garment_type ?? "", record.custom_garment_name), true],
    ["Measured on", formatLongDate(record.created_at)],
    ["Version", `${record.version_number}${record.is_latest ? " (latest)" : ""}`],
    ["Unit", UNIT_LABELS[unit]?.long ?? unit],
  ];
  const colW = (right - M - 30) / 2;
  const drawRows = (rows: [string, string, boolean?][], x: number) => {
    let ry = y - 20;
    for (const [k, v, strong] of rows) {
      page.drawText(k, { x, y: ry, size: 9.5, font: regular, color: FAINT });
      const lines = wrap(v, strong ? bold : regular, 9.5, colW - 78).slice(0, 2);
      lines.forEach((ln, i) => page.drawText(ln, { x: x + 78, y: ry - i * 12, size: 9.5, font: strong ? bold : regular, color: INK }));
      ry -= 15 + (lines.length - 1) * 12;
    }
    return ry;
  };
  const endL = drawRows(leftRows, M);
  const endR = drawRows(rightRows, M + colW + 30);
  y = Math.min(endL, endR) - 4;
  page.drawLine({ start: { x: M, y }, end: { x: right, y }, thickness: 0.6, color: RULE });

  // Measurements, two ruled columns
  y -= 22;
  page.drawText("MEASUREMENTS", { x: M, y, size: 8, font: bold, color: MUTED });
  y -= 8;
  const entries = parseMeasurementEntries(record.measurements);
  const half = Math.ceil(entries.length / 2);
  const tableW = (right - M - 24) / 2;
  const rowH = 21;
  const unitShort = UNIT_LABELS[unit]?.short ?? unit;
  [entries.slice(0, half), entries.slice(half)].forEach((col, ci) => {
    const x = M + ci * (tableW + 24);
    col.forEach((e, i) => {
      const rowTop = y - i * rowH;
      const base = rowTop - 14;
      page.drawText(`${ci * half + i + 1}.`, { x, y: base, size: 8, font: regular, color: FAINT });
      page.drawText(wrap(e.label, regular, 10, tableW - 90)[0] ?? "", { x: x + 18, y: base, size: 10, font: regular, color: INK });
      const value = formatMeasurement(e.value);
      const unitW = regular.widthOfTextAtSize(unitShort, 8);
      page.drawText(unitShort, { x: x + tableW - unitW, y: base, size: 8, font: regular, color: FAINT });
      page.drawText(value, { x: x + tableW - unitW - 4 - bold.widthOfTextAtSize(value, 11.5), y: base, size: 11.5, font: bold, color: INK });
      page.drawLine({ start: { x, y: rowTop - rowH }, end: { x: x + tableW, y: rowTop - rowH }, thickness: 0.5, color: RULE });
    });
  });
  if (entries.length === 0) page.drawText("No values recorded.", { x: M, y: y - 14, size: 10, font: regular, color: MUTED });
  y -= Math.max(half, 1) * rowH + 26;

  // Notes
  page.drawText("TAILORING NOTES", { x: M, y, size: 8, font: bold, color: MUTED });
  y -= 8;
  const noteLines = wrap(record.notes || "-", regular, 10, right - M - 20).slice(0, 8);
  const boxH = Math.max(56, noteLines.length * 13 + 16);
  page.drawRectangle({ x: M, y: y - boxH, width: right - M, height: boxH, borderColor: RULE, borderWidth: 0.8 });
  noteLines.forEach((ln, i) => page.drawText(ln, { x: M + 10, y: y - 16 - i * 13, size: 10, font: regular, color: INK }));

  // Footer
  const fy = M + 6;
  page.drawText(`Printed ${formatDate(todayISO())} - TailorDesk`, { x: M, y: fy, size: 8, font: regular, color: FAINT });
  page.drawLine({ start: { x: right - 140, y: fy + 12 }, end: { x: right, y: fy + 12 }, thickness: 0.8, color: INK });
  const sig = "Measured by";
  page.drawText(sig, { x: right - 70 - regular.widthOfTextAtSize(sig, 8) / 2, y: fy, size: 8, font: regular, color: MUTED });
}

export async function renderMeasurementPdf(
  records: MeasurementOverview[],
  shop: ShopSettings | null,
  customerAddress: string | null,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(safe(`${records[0]?.customer_name ?? "Customer"} - measurements`));
  pdf.setCreator("TailorDesk");
  pdf.setProducer("TailorDesk");

  const fonts: Fonts = {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
  };
  const logo = await loadLogo(pdf, shop?.logo_url ?? null);

  for (const record of records) {
    const page = pdf.addPage([A4.w, A4.h]);
    drawSlip(page, fonts, record, shop, logo, customerAddress);
  }
  return pdf.save();
}

export function pdfFilename(parts: (string | number | null | undefined)[]): string {
  return (
    parts
      .filter((p) => p !== null && p !== undefined && p !== "")
      .join("-")
      .replace(/[^a-zA-Z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() + ".pdf"
  );
}
