import assert from "node:assert/strict";
import { readFile, readdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeRotationFixture, readInspectionWorkbook, verifyBalloonedPdf } from "./verify-inspection-artifacts.mjs";

const { chromium } = await import(process.env.QIA_PLAYWRIGHT_MODULE ?? "playwright");
const requireFromWeb = createRequire(new URL("../apps/web/package.json", import.meta.url));
const { zipSync, unzipSync } = requireFromWeb("fflate");
const fixture = await readFile(new URL("../fixtures/synthetic/inspection-plate.pdf", import.meta.url));
const dist = new URL("../apps/web/dist/", import.meta.url);
const assets = new Map([["/", "index.html"], ["/index.html", "index.html"], ["/offline-worker.js", "offline-worker.js"]]);
for (const asset of await readdir(new URL("assets/", dist))) assets.set(`/assets/${asset}`, `assets/${asset}`);
const contentTypes = { html: "text/html", js: "text/javascript", css: "text/css" };
const server = createServer(async (request, response) => {
  const asset = assets.get(new URL(request.url, "http://localhost").pathname);
  if (!asset) return response.writeHead(404).end();
  try {
    const data = await readFile(new URL(asset, dist));
    response.writeHead(200, { "Content-Type": contentTypes[asset.split(".").pop()], "Cache-Control": "no-store" });
    response.end(data);
  } catch {
    response.writeHead(500).end();
  }
});
const profiles = await mkdtemp(join(tmpdir(), "qia-project-browser-"));
const errors = [];
const network = [];
const contexts = [];
const features = [[468 / 588, 188 / 408], [294 / 588, 318 / 408]];

async function launch(profile, offline = false) {
  const context = await chromium.launchPersistentContext(join(profiles, profile), {
    viewport: { width: 1360, height: 940 }, offline, acceptDownloads: true,
  });
  contexts.push(context);
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.protocol === "http:" && url.hostname === "127.0.0.1" ? route.continue() : route.abort();
  });
  const page = context.pages()[0];
  page.setDefaultTimeout(5_000);
  page.on("pageerror", (error) => errors.push(error.message));
  return { context, page };
}

const button = (page, name) => page.getByRole("button", { name, exact: true });
const field = (page, name, label) => page.getByLabel(`${name} for balloon ${label}`, { exact: true });

async function downloadPath(page, name, filename) {
  const [download] = await Promise.all([page.waitForEvent("download"), button(page, name).click()]);
  assert.equal(download.suggestedFilename(), filename);
  const path = await download.path();
  assert.ok(path);
  return path;
}

async function savedSnapshot(page) {
  return await page.evaluate(async () => {
    const project = await new Promise((resolve, reject) => {
      const open = indexedDB.open("qia-inspections", 1);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const database = open.result;
        const request = database.transaction("projects").objectStore("projects").get("current");
        request.onsuccess = () => { database.close(); resolve(request.result); };
        request.onerror = () => { database.close(); reject(request.error); };
      };
    });
    return project && { manifest: project.manifest, bytes: Array.from(new Uint8Array(await project.pdf.arrayBuffer())) };
  });
}

async function clickFeature(page, [x, y]) {
  const canvas = page.getByLabel("Drawing page", { exact: true });
  const sheet = await canvas.boundingBox();
  assert.ok(sheet);
  await page.mouse.click(sheet.x + x * sheet.width, sheet.y + y * sheet.height);
}

async function verifyInspection(page) {
  await page.getByText("Page 2 of 2", { exact: true }).waitFor();
  await page.getByText("inspection-plate.pdf", { exact: true }).waitFor();
  await page.getByText("Drawing verdict OPEN", { exact: true }).waitFor();
  assert.equal(await page.getByRole("rowheader").count(), 2);
  assert.equal(await field(page, "Sample 1", 1).inputValue(), "25.10");
  assert.equal(await field(page, "Sample 2", 1).inputValue(), "24.9");
  assert.equal(await field(page, "Sample 1", 2).inputValue(), "80.00");
  assert.equal(await field(page, "Sample 2", 2).inputValue(), "");
  assert.equal(await field(page, "Status", 1).locator("span").textContent(), "OK");
  assert.equal(await field(page, "Status", 2).locator("span").textContent(), "OPEN");

  const canvas = page.getByLabel("Drawing page", { exact: true });
  const sheet = await canvas.boundingBox();
  assert.ok(sheet && sheet.width > sheet.height, "The cropped page should restore its 180-degree view");
  for (const [index, [x, y]] of features.entries()) {
    const marker = page.getByLabel(`Balloon ${index + 1}`, { exact: true });
    assert.equal(await marker.count(), 1);
    const box = await marker.boundingBox();
    assert.ok(box);
    const dx = box.x + box.width / 2 - sheet.x - x * sheet.width;
    const dy = box.y + box.height / 2 - sheet.y - y * sheet.height;
    assert.ok(Math.hypot(dx, dy) <= 2, `Balloon ${index + 1} should stay within 2 CSS pixels of its feature`);
  }
}

async function trackProjectRequests(context) {
  context.on("request", (request) => {
    if (/^https?:/.test(request.url())) network.push(request.url());
  });
  await context.route("**/*", (route) => route.abort());
}

async function verifyDownloads(page, committed) {
  const pdfButton = "Download ballooned PDF";
  const workbookButton = "Download workbook";
  const openNote = "1 characteristic is OPEN. Exports include all characteristics.";
  await page.getByText(openNote, { exact: true }).waitFor();
  for (const name of [pdfButton, workbookButton]) {
    const description = await button(page, name).getAttribute("aria-describedby");
    assert.equal(await page.locator(`#${description}`).textContent(), openNote);
  }

  await page.evaluate(() => {
    const read = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = function () {
      Blob.prototype.arrayBuffer = read;
      return new Promise((resolve, reject) => {
        window.releaseExportRead = () => read.call(this).then(resolve, reject);
      });
    };
  });
  const unexpectedDownloads = [];
  const trackDownload = (download) => unexpectedDownloads.push(download.suggestedFilename());
  page.on("download", trackDownload);
  try {
    await button(page, pdfButton).click();
    await page.getByText("Preparing ballooned PDF…", { exact: true }).waitFor();
    await button(page, "Cancel download").click();
    await page.evaluate(() => window.releaseExportRead());
    await page.getByText("Download cancelled.", { exact: true }).waitFor();

    await page.evaluate(() => {
      const read = Blob.prototype.arrayBuffer;
      Blob.prototype.arrayBuffer = function () {
        Blob.prototype.arrayBuffer = read;
        return Promise.reject(new Error("Synthetic export read failure"));
      };
    });
    await button(page, pdfButton).click();
    await page.getByRole("alert").filter({ hasText: "Could not export the ballooned PDF." }).waitFor();
    assert.deepEqual(unexpectedDownloads, []);
  } finally {
    page.off("download", trackDownload);
  }
  await verifyInspection(page);
  assert.deepEqual(await savedSnapshot(page), committed);

  const pdf = await downloadPath(page, pdfButton, "inspection-plate-ballooned.pdf");
  const workbook = await downloadPath(page, workbookButton, "inspection-plate-inspection.xlsx");
  await verifyBalloonedPdf(pdf, fixture, committed.manifest.rows);
  const cells = readInspectionWorkbook(workbook);
  assert.deepEqual([cells.A1, cells.B1, cells.A2, cells.B2, cells.A3, cells.B3],
    ["Drawing", "inspection-plate.pdf", "Drawing verdict", "OPEN", "Open characteristics", 1]);
  const row = (number) => Array.from("ABCDEFGHIJ", (column) => cells[`${column}${number}`] ?? null);
  assert.deepEqual(row(5), ["Balloon", "Page", "Nominal", "Tolerance", "Unit", "Lower limit", "Upper limit", "Sample 1", "Sample 2", "Status"]);
  assert.deepEqual(row(6), ["1", 2, "25", "±0.1", "MM", 24.9, 25.1, "25.10", "24.9", "OK"]);
  assert.deepEqual(row(7), ["2", 2, "80", "±0.1", "MM", 79.9, 80.1, "80.00", null, "OPEN"]);
  assert.deepEqual(await savedSnapshot(page), committed);
}

try {
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  const appUrl = `http://127.0.0.1:${server.address().port}/`;
  const original = await launch("original");
  const clean = await launch("fresh");
  for (const { page, context } of [original, clean]) {
    await page.goto(appUrl);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 10_000 });
    await context.setOffline(true);
    await trackProjectRequests(context);
  }
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));

  const { page } = original;
  await button(page, "Open sample drawing").click();
  await button(page, "Next page").click();
  await page.getByText("Page 2 of 2", { exact: true }).waitFor();
  await button(page, "Rotate clockwise").click();
  await button(page, "Place balloons").click();
  for (const feature of features) await clickFeature(page, feature);
  await page.keyboard.press("Escape");
  await field(page, "Nominal", 1).fill("25");
  await field(page, "Tolerance", 1).fill("±0.1");
  await field(page, "Sample 1", 1).fill("25.10");
  await field(page, "Nominal", 2).fill("80");
  await field(page, "Tolerance", 2).fill("±0.1");
  await field(page, "Sample 1", 2).fill("80.00");
  await button(page, "Add sample").click();
  await field(page, "Sample 2", 1).fill("24.9");
  await verifyInspection(page);

  await button(page, "Save inspection").click();
  await page.getByText("Inspection saved on this browser.", { exact: true }).waitFor();
  const committed = await savedSnapshot(page);
  assert.deepEqual(Buffer.from(committed.bytes), fixture, "Browser storage retains the original PDF");
  assert.match(committed.manifest.drawingId, /^[0-9a-f]{32}$/);
  assert.deepEqual(committed.manifest.rows.map((row) => [row.id, row.balloonNo]), [["balloon-1", "1"], ["balloon-2", "2"]]);
  assert.equal(committed.manifest.sampleCount, 2);
  assert.equal(committed.manifest.rotation, 90);
  for (const [index, row] of committed.manifest.rows.entries()) {
    assert.equal(row.page, 2);
    assert.equal(row.targetX, row.x);
    assert.equal(row.targetY, row.y);
    assert.ok(Math.abs(row.x - (1 - features[index][0])) < 0.005);
    assert.ok(Math.abs(row.y - (1 - features[index][1])) < 0.005);
  }

  const portable = await readFile(await downloadPath(page, "Download project file", "inspection-plate.qiproj"));
  const entries = unzipSync(portable);
  assert.deepEqual(Object.keys(entries).sort(), ["drawing.pdf", "manifest.json"]);
  assert.deepEqual(Buffer.from(entries["drawing.pdf"]), fixture);
  assert.deepEqual(JSON.parse(Buffer.from(entries["manifest.json"]).toString("utf8")), committed.manifest);

  await field(page, "Sample 1", 1).fill("25.11");
  await page.getByText("Drawing verdict FAIL", { exact: true }).waitFor();
  // Abort a real transaction after its write succeeds but before IndexedDB commits it.
  await page.evaluate(() => {
    const originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (this.name === "projects") {
        IDBObjectStore.prototype.put = originalPut;
        request.addEventListener("success", () => this.transaction.abort(), { once: true });
      }
      return request;
    };
  });
  await button(page, "Save inspection").click();
  await page.getByRole("alert").filter({ hasText: "Could not save the inspection." }).waitFor();
  assert.equal(await field(page, "Sample 1", 1).inputValue(), "25.11");
  assert.deepEqual(await savedSnapshot(page), committed);
  await original.context.close();

  const relaunched = await launch("original", true);
  const reload = await relaunched.page.goto(appUrl);
  assert.equal(reload.fromServiceWorker(), true, "A fresh navigation must receive the app shell while the server is down");
  await trackProjectRequests(relaunched.context);
  await button(relaunched.page, "Reopen saved inspection").click();
  await relaunched.page.getByText("Saved inspection reopened.", { exact: true }).waitFor();
  await verifyInspection(relaunched.page);
  await button(relaunched.page, "Save inspection").click();
  await relaunched.page.getByText("Inspection saved on this browser.", { exact: true }).waitFor();
  assert.deepEqual(await savedSnapshot(relaunched.page), committed);
  await verifyDownloads(relaunched.page, committed);

  await button(clean.page, "Reopen saved inspection").click();
  await clean.page.getByText("There is no saved inspection on this browser.", { exact: true }).waitFor();
  assert.equal(await savedSnapshot(clean.page), undefined);
  const projectFile = clean.page.getByLabel("Open project file", { exact: true });
  const importFile = (buffer) => projectFile.setInputFiles({ name: "inspection-plate.qiproj", mimeType: "application/zip", buffer });
  await importFile(portable);
  await clean.page.getByText("Project opened.", { exact: true }).waitFor();
  await verifyInspection(clean.page);
  assert.equal(await savedSnapshot(clean.page), undefined, "Opening a portable file should not silently replace browser storage");
  await button(clean.page, "Save inspection").click();
  await clean.page.getByText("Inspection saved on this browser.", { exact: true }).waitFor();
  assert.deepEqual(await savedSnapshot(clean.page), committed);

  const archiveWith = (manifest, pdf = fixture) => Buffer.from(zipSync({
    "manifest.json": Buffer.from(JSON.stringify(manifest)), "drawing.pdf": pdf,
  }, { level: 0 }));
  const damagedArchive = Buffer.from(portable);
  const storedReading = '"25.10"';
  const reading = damagedArchive.indexOf(storedReading);
  assert.ok(reading >= 0);
  damagedArchive[reading + storedReading.length - 2] ^= 1;
  await importFile(damagedArchive);
  await clean.page.getByRole("alert").filter({ hasText: "An entry checksum does not match." }).waitFor();
  await verifyInspection(clean.page);
  assert.deepEqual(await savedSnapshot(clean.page), committed);

  for (const invalid of [
    Buffer.from("not a ZIP"),
    archiveWith({ ...committed.manifest, version: 2 }),
    archiveWith({ ...committed.manifest, pageNumber: 3 }),
    archiveWith(committed.manifest, Buffer.from("%PDF-1.7\nIncomplete file")),
  ]) {
    await importFile(invalid);
    await clean.page.getByRole("alert").filter({ hasText: "Could not open the project." }).waitFor();
    await verifyInspection(clean.page);
    assert.deepEqual(await savedSnapshot(clean.page), committed);
  }

  const rotationFixture = await makeRotationFixture();
  const rotatedRows = ["01", "2.1", "3", "4"].map((balloonNo, index) => {
    const x = index === 3 ? 0 : 0.2 + index / 5;
    const y = index === 3 ? 1 : 0.7 - index / 5;
    return {
      ...committed.manifest.rows[0], id: `rotation-${index}`, balloonNo, page: index + 1,
      x, y, targetX: index === 1 ? x + 0.1 : x, targetY: y,
      samples: { 0: 0, 1: "=1+2" }, tolerance: "",
    };
  });
  clean.page.once("dialog", (dialog) => dialog.accept());
  await importFile(archiveWith({ ...committed.manifest, drawingName: "rotation-check.pdf", pageNumber: 1,
    rotation: 0, rows: rotatedRows }, rotationFixture));
  await clean.page.getByText("Page 1 of 4", { exact: true }).waitFor();
  await clean.page.getByText("4 characteristics are OPEN. Exports include all characteristics.", { exact: true }).waitFor();
  const rotatedPdf = await downloadPath(clean.page, "Download ballooned PDF", "rotation-check-ballooned.pdf");
  const rotatedWorkbook = await downloadPath(clean.page, "Download workbook", "rotation-check-inspection.xlsx");
  await verifyBalloonedPdf(rotatedPdf, rotationFixture, rotatedRows);
  const rotatedCells = readInspectionWorkbook(rotatedWorkbook);
  assert.deepEqual([rotatedCells.B2, rotatedCells.B3], ["OPEN", 4]);
  for (const [index, balloon] of rotatedRows.entries()) {
    const row = index + 6;
    assert.deepEqual([rotatedCells[`A${row}`], rotatedCells[`B${row}`], rotatedCells[`F${row}`] ?? null,
      rotatedCells[`G${row}`] ?? null, rotatedCells[`H${row}`], rotatedCells[`I${row}`], rotatedCells[`J${row}`]],
    [balloon.balloonNo, balloon.page, null, null, 0, "=1+2", "OPEN"]);
  }

  await field(relaunched.page, "Sample 1", 1).fill("25.11");
  const updatedWorkbook = await downloadPath(relaunched.page, "Download workbook", "inspection-plate-inspection.xlsx");
  const updatedCells = readInspectionWorkbook(updatedWorkbook);
  assert.deepEqual([updatedCells.B2, updatedCells.H6, updatedCells.J6], ["FAIL", "25.11", "NG"]);
  assert.deepEqual(await savedSnapshot(relaunched.page), committed);
  await button(relaunched.page, "Save inspection").click();
  await relaunched.page.getByText("Inspection saved on this browser.", { exact: true }).waitFor();
  const expectedRetry = structuredClone(committed);
  expectedRetry.manifest.rows[0].samples[0] = "25.11";
  assert.deepEqual(await savedSnapshot(relaunched.page), expectedRetry);
  assert.deepEqual(errors, [], "Unexpected browser errors");
  assert.deepEqual(network, [], "Offline project actions attempted network requests");
  console.log(`Chromium ${await relaunched.page.evaluate(() => navigator.userAgent)}`);
  console.log("Atomic save, offline relaunch, portable project import, rotated PDF and workbook readback, export cancellation and retry, and zero project HTTP requests passed.");
} finally {
  await Promise.allSettled(contexts.map((context) => context.close()));
  if (server.listening) await new Promise((resolve) => server.close(resolve));
  await rm(profiles, { recursive: true, force: true });
}
