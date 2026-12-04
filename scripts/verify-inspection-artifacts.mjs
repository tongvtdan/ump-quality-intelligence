import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";

const fromWeb = createRequire(new URL("../apps/web/package.json", import.meta.url));
const fromExport = createRequire(new URL("../packages/export/package.json", import.meta.url));
const { getDocument } = await import(fromWeb.resolve("pdfjs-dist/legacy/build/pdf.mjs"));
const { PDFDocument, degrees } = fromExport("@cantoo/pdf-lib");
const standardFontDataUrl = `${join(dirname(fromWeb.resolve("pdfjs-dist/package.json")), "standard_fonts")}/`;

export async function verifyBalloonedPdf(path, source, rows) {
  const original = getDocument({ data: Uint8Array.from(source), standardFontDataUrl });
  const exported = getDocument({ data: Uint8Array.from(await readFile(path)), standardFontDataUrl });
  try {
    const [before, after] = await Promise.all([original.promise, exported.promise]);
    assert.equal(after.numPages, before.numPages);
    for (let number = 1; number <= after.numPages; number += 1) {
      const [sourcePage, page] = await Promise.all([before.getPage(number), after.getPage(number)]);
      assert.deepEqual(page.view, sourcePage.view, `Page ${number} keeps its visible bounds`);
      assert.equal(page.rotate, sourcePage.rotate, `Page ${number} keeps its embedded rotation`);
      const viewport = page.getViewport({ scale: 1 });
      const text = (await page.getTextContent()).items.filter((item) => "str" in item && item.str.trim());
      const originalText = (await sourcePage.getTextContent()).items.filter((item) => "str" in item && item.str.trim());
      assert.deepEqual(text.slice(0, originalText.length).map(({ str }) => str), originalText.map(({ str }) => str));
      const placed = rows.filter((row) => row.page === number);
      const labels = text.slice(originalText.length);
      assert.deepEqual(labels.map(({ str }) => str).sort(), placed.map(({ balloonNo }) => balloonNo).sort());
      const raster = after.canvasFactory.create(viewport.width, viewport.height);
      await page.render({ canvasContext: raster.context, viewport }).promise;

      for (const row of placed) {
        const label = labels.find(({ str }) => str === row.balloonNo);
        const [a, b, c, d] = viewport.transform;
        const [tx, ty, , , x, y] = label.transform;
        assert.ok(a * tx + c * ty > 0 && Math.abs(b * tx + d * ty) < 0.001,
          `Balloon ${row.balloonNo} must read upright at ${page.rotate} degrees`);
        const [cx, cy] = viewport.convertToViewportPoint(x, y);
        const labelCenter = [cx + label.width / 2, cy - label.height / 2];
        const [left, bottom, right, top] = page.view;
        const feature = viewport.convertToViewportPoint(left + (right - left) * row.x, top - (top - bottom) * row.y);
        const nearEdge = Math.min(feature[0], feature[1], viewport.width - feature[0], viewport.height - feature[1]) < 8;
        const distance = Math.hypot(labelCenter[0] - feature[0], labelCenter[1] - feature[1]);
        assert.ok(distance < (nearEdge ? 15 : 3), `Balloon ${row.balloonNo} is ${distance.toFixed(2)} pt from its feature`);
        assert.ok(cx >= 0 && cx + label.width <= viewport.width && cy >= 0 && cy - label.height >= 0 && cy <= viewport.height,
          `Balloon ${row.balloonNo} is fully readable inside the visible page`);
        assertBalloonInk(raster.context, labelCenter, row.balloonNo);
        if (row.targetX !== row.x || row.targetY !== row.y) {
          const target = viewport.convertToViewportPoint(left + (right - left) * row.targetX, top - (top - bottom) * row.targetY);
          const leaderPoint = feature.map((coordinate, index) => (coordinate + target[index]) / 2);
          assertBalloonInk(raster.context, leaderPoint, row.balloonNo);
        }
      }
      after.canvasFactory.destroy(raster);
    }
  } finally {
    await Promise.allSettled([original.destroy(), exported.destroy()]);
  }
}

function assertBalloonInk(context, [x, y], label) {
  const { data } = context.getImageData(Math.round(x) - 3, Math.round(y) - 3, 7, 7);
  let redPixels = 0;
  for (let offset = 0; offset < data.length; offset += 4) {
    const [red, green, blue] = data.subarray(offset, offset + 3);
    if (red > 110 && red - Math.max(green, blue) > 50) redPixels += 1;
  }
  assert.ok(redPixels >= 3, `Red balloon ink for ${label} is visible near (${x.toFixed(1)}, ${y.toFixed(1)})`);
}

export function readInspectionWorkbook(path) {
  const result = execFileSync("python3", ["-c", String.raw`
import json, sys, zipfile, xml.etree.ElementTree as ET

ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
with zipfile.ZipFile(sys.argv[1]) as archive:
    assert archive.testzip() is None, 'XLSX entry checksum failed'
    book = ET.fromstring(archive.read('xl/workbook.xml'))
    assert [sheet.attrib['name'] for sheet in book.findall('s:sheets/s:sheet', ns)] == ['Inspection']
    strings = []
    if 'xl/sharedStrings.xml' in archive.namelist():
        shared = ET.fromstring(archive.read('xl/sharedStrings.xml'))
        strings = [''.join(t.text or '' for t in item.findall('.//s:t', ns)) for item in shared]
    sheet = ET.fromstring(archive.read('xl/worksheets/sheet1.xml'))
    cells = {}
    for cell in sheet.findall('s:sheetData/s:row/s:c', ns):
        assert cell.find('s:f', ns) is None, 'No inspection field should be a formula'
        kind = cell.get('t')
        value = cell.findtext('s:v', None, ns)
        if kind == 's':
            value = strings[int(value)]
        elif kind == 'inlineStr':
            value = ''.join(t.text or '' for t in cell.findall('.//s:t', ns))
        elif kind in (None, 'n') and value is not None:
            value = float(value)
        cells[cell.attrib['r']] = value
    print(json.dumps(cells))
`, path], { encoding: "utf8" });
  return JSON.parse(result);
}

export async function makeRotationFixture() {
  const pdf = await PDFDocument.create();
  const sizes = [[160, 105], [320, 210], [840, 540], [320, 170]];
  for (const [index, [width, height]] of sizes.entries()) {
    const page = pdf.addPage([width, height]);
    page.setMediaBox(-25, -12, width, height);
    page.setCropBox(-11, 15, width - 5, height - 35);
    page.setRotation(degrees(index * 90));
  }
  return Buffer.from(await pdf.save());
}
