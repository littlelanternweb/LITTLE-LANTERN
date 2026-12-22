import type jsPDF from "jspdf";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Draws the My Lantern logo, report title, and metadata header on a landscape/portrait jsPDF page
 * and returns the recommended `startY` for the first table.
 */
export async function addMyLanternReportHeader(
  doc: jsPDF,
  title: string,
  metaLines: string[]
): Promise<number> {
  const pageWidth = doc.internal.pageSize.getWidth();
  const img = await loadImage("/logo.jpg");

  let textX = 14;
  let bottomY = 26;

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const targetHeight = 14;
    const aspect = img.naturalWidth / img.naturalHeight;
    const targetWidth = Math.min(52, targetHeight * aspect);
    doc.addImage(img, "JPEG", 14, 10, targetWidth, targetHeight);
    textX = 14 + targetWidth + 6;
    bottomY = 28;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(4, 120, 87);
  doc.text(title, textX, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);

  let currentY = 22;
  for (const line of metaLines) {
    doc.text(line, textX, currentY);
    currentY += 5;
  }

  const lineY = Math.max(bottomY, currentY) + 2;
  doc.setDrawColor(209, 250, 229);
  doc.setLineWidth(0.6);
  doc.line(14, lineY, pageWidth - 14, lineY);

  return lineY + 6;
}
