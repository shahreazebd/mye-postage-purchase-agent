"use client";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { BatchDownloadsProps } from "../../../../agent/lib/ui-catalog";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "batch";
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates and downloads a Sales Report CSV aligned with mye-postage-service's
 * generateSalesReport output.
 */
export function downloadSalesReportCsv(batch: BatchDownloadsProps) {
  const headers = [
    "Order ID",
    "SKU",
    "Quantity",
    "Buyer",
    "Carrier",
    "Tracking Number",
    "Status",
    "Cost",
  ];

  const rows = batch.salesReportRows.map((row) => [
    row.orderId,
    row.sku,
    row.quantity,
    row.buyer,
    row.carrier,
    row.trackingNumber,
    row.status,
    row.cost.toFixed(2),
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((cells) => cells.map(escapeCsvCell).join(",")),
  ];

  const blob = new Blob([csvLines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const dateTag = batch.purchasedAt.slice(0, 10) || "today";
  const filename = `sales-report-${slugify(batch.storeName)}-${dateTag}.csv`;
  triggerBrowserDownload(blob, filename);
}

/**
 * Generates and downloads a multi-page 4x6" shipping label PDF containing one
 * label page per purchased order in the batch.
 */
export async function downloadMergedPostagesPdf(batch: BatchDownloadsProps) {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  // Standard 4x6 inch thermal shipping label (288 x 432 pt)
  const PAGE_W = 288;
  const PAGE_H = 432;
  const MARGIN = 14;

  for (let i = 0; i < batch.orders.length; i += 1) {
    const order = batch.orders[i]!;
    const page = pdfDoc.addPage([PAGE_W, PAGE_H]);

    // Outer label border
    page.drawRectangle({
      x: MARGIN,
      y: MARGIN,
      width: PAGE_W - MARGIN * 2,
      height: PAGE_H - MARGIN * 2,
      borderColor: rgb(0.15, 0.15, 0.15),
      borderWidth: 1.2,
    });

    // Header band
    page.drawRectangle({
      x: MARGIN,
      y: PAGE_H - MARGIN - 44,
      width: PAGE_W - MARGIN * 2,
      height: 44,
      color: rgb(0.1, 0.1, 0.12),
    });

    page.drawText(batch.carrier.replace("_", " "), {
      x: MARGIN + 10,
      y: PAGE_H - MARGIN - 27,
      size: 16,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    const badgeText = order.isInternational ? "INTL PRIORITY" : "STANDARD";
    page.drawText(badgeText, {
      x: PAGE_W - MARGIN - 10 - fontBold.widthOfTextAtSize(badgeText, 8.5),
      y: PAGE_H - MARGIN - 25,
      size: 8.5,
      font: fontBold,
      color: rgb(0.85, 0.85, 0.88),
    });

    // FROM section
    let cursorY = PAGE_H - MARGIN - 62;
    page.drawText("FROM:", {
      x: MARGIN + 10,
      y: cursorY,
      size: 7.5,
      font: fontBold,
      color: rgb(0.45, 0.45, 0.45),
    });
    cursorY -= 11;
    page.drawText(`${batch.storeName} (${batch.marketplace})`, {
      x: MARGIN + 10,
      y: cursorY,
      size: 8.5,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.1),
    });
    cursorY -= 10;
    page.drawText("MYE Fulfillment Hub, Unit 4, London E1 6AN, GB", {
      x: MARGIN + 10,
      y: cursorY,
      size: 8,
      font: fontRegular,
      color: rgb(0.25, 0.25, 0.25),
    });

    // Divider
    cursorY -= 10;
    page.drawLine({
      start: { x: MARGIN, y: cursorY },
      end: { x: PAGE_W - MARGIN, y: cursorY },
      thickness: 0.8,
      color: rgb(0.3, 0.3, 0.3),
    });

    // SHIP TO section
    cursorY -= 16;
    page.drawText("SHIP TO:", {
      x: MARGIN + 10,
      y: cursorY,
      size: 8,
      font: fontBold,
      color: rgb(0.45, 0.45, 0.45),
    });
    cursorY -= 15;
    page.drawText(order.buyerName.toUpperCase(), {
      x: MARGIN + 10,
      y: cursorY,
      size: 11.5,
      font: fontBold,
      color: rgb(0.05, 0.05, 0.05),
    });
    cursorY -= 13;
    page.drawText(order.addressLine1.slice(0, 40), {
      x: MARGIN + 10,
      y: cursorY,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.15, 0.15, 0.15),
    });
    cursorY -= 12;
    page.drawText(`${order.city}, ${order.postCode}`, {
      x: MARGIN + 10,
      y: cursorY,
      size: 9.5,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.1),
    });
    cursorY -= 12;
    page.drawText(`COUNTRY: ${order.countryCode}`, {
      x: MARGIN + 10,
      y: cursorY,
      size: 9.5,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.1),
    });

    // Divider
    cursorY -= 14;
    page.drawLine({
      start: { x: MARGIN, y: cursorY },
      end: { x: PAGE_W - MARGIN, y: cursorY },
      thickness: 0.8,
      color: rgb(0.3, 0.3, 0.3),
    });

    // Order & SKU metadata
    cursorY -= 16;
    page.drawText(`ORDER: ${order.marketplaceOrderId}`, {
      x: MARGIN + 10,
      y: cursorY,
      size: 8.5,
      font: fontBold,
      color: rgb(0.15, 0.15, 0.15),
    });
    cursorY -= 12;
    page.drawText(`SKU: ${order.modifiedSku.slice(0, 36)}`, {
      x: MARGIN + 10,
      y: cursorY,
      size: 8,
      font: fontRegular,
      color: rgb(0.25, 0.25, 0.25),
    });
    cursorY -= 12;
    page.drawText(
      `QTY: ${order.totalItems}   WEIGHT: ${order.totalWeightGrams}g   COST: ${order.currency} ${order.cost.toFixed(2)}`,
      {
        x: MARGIN + 10,
        y: cursorY,
        size: 8,
        font: fontRegular,
        color: rgb(0.25, 0.25, 0.25),
      },
    );

    // Tracking & deterministic barcode stripes at bottom
    const barcodeBaseY = MARGIN + 48;
    page.drawLine({
      start: { x: MARGIN, y: barcodeBaseY + 56 },
      end: { x: PAGE_W - MARGIN, y: barcodeBaseY + 56 },
      thickness: 0.8,
      color: rgb(0.3, 0.3, 0.3),
    });

    const trackingText = order.trackingNumber;
    const barStartX = MARGIN + 26;
    const barMaxX = PAGE_W - MARGIN - 26;
    let barX = barStartX;
    for (let k = 0; barX < barMaxX; k += 1) {
      const charCode = trackingText.charCodeAt(k % trackingText.length);
      const barWidth = ((charCode + k) % 3) + 1;
      const gap = ((charCode * 3 + k) % 3) + 1.5;
      if (barX + barWidth <= barMaxX) {
        page.drawRectangle({
          x: barX,
          y: barcodeBaseY + 8,
          width: barWidth,
          height: 36,
          color: rgb(0.08, 0.08, 0.08),
        });
      }
      barX += barWidth + gap;
    }

    const trackingWidth = fontMono.widthOfTextAtSize(trackingText, 10);
    page.drawText(trackingText, {
      x: (PAGE_W - trackingWidth) / 2,
      y: MARGIN + 30,
      size: 10,
      font: fontMono,
      color: rgb(0.08, 0.08, 0.08),
    });

    const footer = `Batch ${batch.batchId} • Label ${i + 1} of ${batch.orders.length}`;
    page.drawText(footer, {
      x: MARGIN + 10,
      y: MARGIN + 10,
      size: 7,
      font: fontRegular,
      color: rgb(0.45, 0.45, 0.45),
    });
  }

  const pdfBytes = await pdfDoc.save();
  const arrayBuffer = new ArrayBuffer(pdfBytes.byteLength);
  new Uint8Array(arrayBuffer).set(pdfBytes);

  const blob = new Blob([arrayBuffer], { type: "application/pdf" });
  const dateTag = batch.purchasedAt.slice(0, 10) || "today";
  const filename = `postages-${slugify(batch.storeName)}-${batch.orders.length}labels-${dateTag}.pdf`;
  triggerBrowserDownload(blob, filename);
}
