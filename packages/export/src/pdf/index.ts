import { mapRelativeCoordinatesToPdf, orthogonalRotation, type Characteristic } from "@qia/core";
import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "@cantoo/pdf-lib";

const balloonColor = rgb(0.60, 0.16, 0.16);
const labelColor = rgb(1, 1, 1);

export async function createBalloonedPdf(source: ArrayBuffer, rows: readonly Characteristic[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(source, { updateMetadata: false });
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pages = pdf.getPages();
  for (const row of rows) {
    const page = pages[row.page - 1];
    if (!page || !row.isPlaced) throw new Error(`Balloon ${row.balloonNo} is not on a drawing page.`);
    drawBalloon(page, font, row);
  }
  return pdf.save({ updateFieldAppearances: false });
}

function visiblePageBox(page: PDFPage) {
  const media = page.getMediaBox();
  const crop = page.getCropBox();
  const x = Math.max(media.x, crop.x);
  const y = Math.max(media.y, crop.y);
  const width = Math.min(media.x + media.width, crop.x + crop.width) - x;
  const height = Math.min(media.y + media.height, crop.y + crop.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : media;
}

function drawBalloon(page: PDFPage, font: PDFFont, row: Characteristic) {
  const { x, y, width, height } = visiblePageBox(page);
  const frame = { originX: x, originY: y, width, height };
  const anchor = mapRelativeCoordinatesToPdf({ ...frame, x: row.x, y: row.y });
  const target = mapRelativeCoordinatesToPdf({ ...frame, x: row.targetX, y: row.targetY });
  const maxRadius = Math.min(width, height) / 8;
  const minRadius = Math.min(8, maxRadius);
  const defaultSize = Math.min(10, minRadius * 1.25);
  const label = row.balloonNo;
  let labelWidth: number;
  try {
    if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(label)) throw new Error("Label is not one line.");
    labelWidth = font.widthOfTextAtSize(label, defaultSize);
  } catch {
    throw new Error(`The PDF font cannot render balloon label ${JSON.stringify(label)}.`);
  }
  const labelHeight = font.heightAtSize(defaultSize, { descender: false });
  const labelRadius = Math.hypot(labelWidth, labelHeight) / 2;
  const padding = minRadius / 4;
  const radius = Math.min(maxRadius, Math.max(minRadius, labelRadius + padding));
  const scale = Math.min(1, (radius - padding) / labelRadius);
  const center = {
    x: Math.max(x + radius, Math.min(x + width - radius, anchor.x)),
    y: Math.max(y + radius, Math.min(y + height - radius, anchor.y)),
  };

  if (center.x !== target.x || center.y !== target.y) {
    page.drawLine({ start: center, end: target, thickness: radius / 7, color: balloonColor });
  }
  page.drawCircle({ ...center, size: radius, color: balloonColor });

  // The page applies its rotation clockwise. PDF text uses counterclockwise degrees.
  const rotation = orthogonalRotation(page.getRotation().angle);
  const angle = rotation * Math.PI / 180;
  const horizontal = -labelWidth * scale / 2;
  const vertical = -labelHeight * scale / 2;
  page.drawText(label, {
    x: center.x + horizontal * Math.cos(angle) - vertical * Math.sin(angle),
    y: center.y + horizontal * Math.sin(angle) + vertical * Math.cos(angle),
    size: defaultSize * scale,
    rotate: degrees(rotation),
    font,
    color: labelColor,
  });
}
