import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const app = new URL(process.env.QIA_APP_URL ?? "http://127.0.0.1:5173/");
if (app.hostname !== "127.0.0.1" && app.hostname !== "localhost") {
  throw new Error("Run the inspection acceptance check against a local server.");
}

const { chromium } = await import(process.env.QIA_PLAYWRIGHT_MODULE ?? "playwright");
const fixture = fileURLToPath(new URL("../fixtures/synthetic/inspection-plate.pdf", import.meta.url));
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1360, height: 940 }, serviceWorkers: "block" });
  const blockedRequests = [];
  const runtimeErrors = [];
  let appLoaded = false;
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if ((url.protocol === "http:" || url.protocol === "https:") && (appLoaded || url.origin !== app.origin)) {
      blockedRequests.push(url.href);
      await route.abort();
    } else {
      await route.continue();
    }
  });

  const page = await context.newPage();
  page.setDefaultTimeout(5_000);
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  await page.goto(app.href);
  appLoaded = true;

  async function verifyDrawing(label, { width, height, edgeX, edgeY }) {
    await page.getByText(label, { exact: true }).waitFor();
    await page.waitForFunction(({ width, height, edgeX, edgeY }) => {
      const canvas = document.querySelector('canvas[aria-label="Drawing page"]');
      if (!(canvas instanceof HTMLCanvasElement) || canvas.width === 0 || canvas.height === 0) return false;
      if (Math.abs((canvas.width / canvas.height) / (width / height) - 1) > 0.02) return false;
      const ink = canvas.getContext("2d")?.getImageData(
        Math.round(edgeX * canvas.width) - 2, Math.round(edgeY * canvas.height) - 2, 5, 5,
      ).data;
      // The fixture has a dark vertical drawing edge through PDF point (132, 200).
      for (let index = 0; ink && index < ink.length; index += 4) {
        if (ink[index + 3] > 192 && ink[index] < 220 && ink[index + 1] < 220 && ink[index + 2] < 220) return true;
      }
      return false;
    }, { width, height, edgeX, edgeY }, { timeout: 5_000 });
  }

  const file = page.getByLabel("Open drawing PDF", { exact: true });
  const firstPage = { width: 600, height: 420, edgeX: 132 / 600, edgeY: 220 / 420 };
  const secondPage = { width: 408, height: 588, edgeX: 188 / 408, edgeY: 120 / 588 };
  const rotatedPage = { width: 588, height: 408, edgeX: 468 / 588, edgeY: 188 / 408 };
  const localDrawing = { name: "local-test.pdf", mimeType: "application/pdf", buffer: await readFile(fixture) };
  await page.getByRole("button", { name: "Open sample drawing", exact: true }).press("Enter");
  await verifyDrawing("Page 1 of 2", firstPage);
  assert.match(page.workers()[0]?.url() ?? "", /^blob:/, "The renderer should use a bundled PDF worker");
  await file.setInputFiles(localDrawing);
  await page.getByText(localDrawing.name, { exact: true }).waitFor();
  await verifyDrawing("Page 1 of 2", firstPage);
  const previous = page.getByRole("button", { name: "Previous page", exact: true });
  assert.equal(await previous.isDisabled(), true);
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await verifyDrawing("Page 2 of 2", secondPage);
  assert.equal(await page.getByRole("button", { name: "Next page", exact: true }).isDisabled(), true);
  await previous.press("Enter");
  await verifyDrawing("Page 1 of 2", firstPage);
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await verifyDrawing("Page 2 of 2", secondPage);
  const rotate = page.getByRole("button", { name: "Rotate clockwise", exact: true });
  await rotate.click();
  await verifyDrawing("Page 2 of 2", rotatedPage);

  await file.setInputFiles({ name: "invalid.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nIncomplete file") });
  await page.getByRole("alert").filter({ hasText: /(?:could not|unable to) open/i }).waitFor();
  await verifyDrawing("Page 2 of 2", rotatedPage);

  await rotate.press("Enter");
  await verifyDrawing("Page 2 of 2", { width: 408, height: 588, edgeX: 220 / 408, edgeY: 468 / 588 });
  await rotate.click();
  await verifyDrawing("Page 2 of 2", { width: 588, height: 408, edgeX: 120 / 588, edgeY: 220 / 408 });
  await rotate.click();
  await verifyDrawing("Page 2 of 2", secondPage);
  await file.setInputFiles(localDrawing);
  await verifyDrawing("Page 1 of 2", firstPage);
  assert.equal(await page.getByRole("alert").count(), 0);

  assert.deepEqual(runtimeErrors, [], "Browser errors during drawing preview");
  assert.deepEqual(blockedRequests, [], "The drawing preview attempted HTTP requests after app startup");
  console.log("Sample and local PDF opening, CropBox rendering, keyboard and pointer navigation, rotation, corrupt-file recovery, and zero HTTP requests after startup passed.");

  const drawingPage = page.getByRole("group", { name: "Balloon placement" });
  const canvas = page.getByLabel("Drawing page", { exact: true });
  const table = page.getByRole("table", { name: "Characteristics" });
  const drawingVerdict = (verdict) => page.getByText(`Drawing verdict ${verdict}`, { exact: true }).waitFor();
  const place = page.getByRole("button", { name: "Place balloons" });
  const next = page.getByRole("button", { name: "Next page", exact: true });

  await drawingVerdict("OPEN");
  await next.click();
  await verifyDrawing("Page 2 of 2", secondPage);

  async function verifyBalloon(label, x, y) {
    const marker = drawingPage.getByLabel(`Balloon ${label}`, { exact: true });
    const rowHeader = table.getByRole("rowheader", { name: String(label), exact: true });
    await marker.waitFor();
    await rowHeader.waitFor();
    assert.equal(await marker.count(), 1);
    assert.equal(await rowHeader.count(), 1);
    assert.equal(await marker.textContent(), await rowHeader.textContent());
    const sheet = await canvas.boundingBox();
    const badge = await marker.boundingBox();
    assert.ok(sheet && badge, `Balloon ${label} and the page must be visible`);
    const dx = badge.x + badge.width / 2 - sheet.x - x * sheet.width;
    const dy = badge.y + badge.height / 2 - sheet.y - y * sheet.height;
    assert.ok(Math.hypot(dx, dy) <= 2, `Balloon ${label} is ${Math.hypot(dx, dy)} CSS pixels off its feature`);
  }

  await place.click();
  const sheet = await canvas.boundingBox();
  assert.ok(sheet);
  await page.mouse.click(sheet.x + secondPage.edgeX * sheet.width, sheet.y + secondPage.edgeY * sheet.height);
  await verifyBalloon(1, secondPage.edgeX, secondPage.edgeY);
  await page.keyboard.press("Escape");
  assert.equal(await place.getAttribute("aria-pressed"), "false");

  const field = (name, label) => table.getByLabel(`${name} for balloon ${label}`, { exact: true });
  async function verifyVerdict(label, rowVerdict, verdict, reason = "") {
    const rowStatus = field("Status", label);
    await rowStatus.getByText(rowVerdict, { exact: true }).waitFor();
    await drawingVerdict(verdict);
    if (reason) await rowStatus.getByText(reason, { exact: true }).waitFor();
  }
  await verifyVerdict(1, "OPEN", "OPEN", "Enter valid limits");
  await field("Nominal", 1).fill("25");
  await field("Tolerance", 1).fill("±0.1");
  assert.equal(await field("Unit", 1).inputValue(), "MM");
  await field("Lower limit", 1).getByText("24.9", { exact: true }).waitFor();
  await field("Upper limit", 1).getByText("25.1", { exact: true }).waitFor();
  await verifyVerdict(1, "OPEN", "OPEN", "Enter remaining samples");

  for (const [reading, rowVerdict, verdict] of [
    ["25.1", "OK", "PASS"], ["24.9", "OK", "PASS"], ["25.11", "NG", "FAIL"], ["24.89", "NG", "FAIL"],
  ]) {
    await field("Sample 1", 1).fill(reading);
    await verifyVerdict(1, rowVerdict, verdict);
  }
  for (const tolerance of ["", "unparseable"]) {
    await field("Tolerance", 1).fill(tolerance);
    await verifyVerdict(1, "OPEN", "OPEN", "Enter valid limits");
    assert.equal(await field("Lower limit", 1).textContent(), "—");
    assert.equal(await field("Upper limit", 1).textContent(), "—");
  }
  await field("Tolerance", 1).fill("±0.1");
  await field("Nominal", 1).fill("unparseable");
  await verifyVerdict(1, "OPEN", "OPEN", "Enter valid limits");
  await field("Nominal", 1).fill("25");
  await field("Sample 1", 1).fill("25.1");
  await verifyVerdict(1, "OK", "PASS");

  await page.getByRole("button", { name: "Add sample", exact: true }).press("Enter");
  await verifyVerdict(1, "OPEN", "OPEN", "Enter remaining samples");
  await field("Sample 2", 1).fill("24.9");
  await verifyVerdict(1, "OK", "PASS");
  const removeSample = page.getByRole("button", { name: "Remove last sample", exact: true });
  page.once("dialog", (dialog) => dialog.dismiss());
  await removeSample.click();
  assert.equal(await field("Sample 2", 1).inputValue(), "24.9");
  page.once("dialog", (dialog) => dialog.accept());
  await removeSample.click();
  await field("Sample 2", 1).waitFor({ state: "detached" });

  await place.focus();
  await page.keyboard.press("b");
  assert.equal(await drawingPage.evaluate((element) => element === document.activeElement), true);
  for (let jump = 0; jump < 5; jump += 1) await page.keyboard.press("Shift+ArrowRight");
  for (let step = 0; step < 3; step += 1) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  // The horizontal dimension line at PDF y=330 crosses the center on the embedded 90° page.
  const keyboardFeature = { edgeX: 318 / 408, edgeY: 0.5 };
  await verifyDrawing("Page 2 of 2", { ...secondPage, ...keyboardFeature });
  await verifyBalloon(2, keyboardFeature.edgeX, keyboardFeature.edgeY);
  await verifyVerdict(2, "OPEN", "OPEN", "Enter valid limits");
  await field("Nominal", 1).press("ArrowDown");
  assert.equal(await field("Nominal", 2).evaluate((element) => element === document.activeElement), true);
  await field("Nominal", 2).press("ArrowUp");
  assert.equal(await field("Nominal", 1).evaluate((element) => element === document.activeElement), true);

  const positions = [
    [rotatedPage, { edgeX: 0.5, edgeY: 318 / 408 }],
    [{ width: 408, height: 588, edgeX: 220 / 408, edgeY: 468 / 588 }, { edgeX: 90 / 408, edgeY: 0.5 }],
    [{ width: 588, height: 408, edgeX: 120 / 588, edgeY: 220 / 408 }, { edgeX: 0.5, edgeY: 90 / 408 }],
    [secondPage, keyboardFeature],
  ];
  for (const [pointer, keyboard] of positions) {
    await rotate.press("Enter");
    await verifyDrawing("Page 2 of 2", pointer);
    await verifyDrawing("Page 2 of 2", { ...pointer, ...keyboard });
    await verifyBalloon(1, pointer.edgeX, pointer.edgeY);
    await verifyBalloon(2, keyboard.edgeX, keyboard.edgeY);
  }

  await previous.press("Enter");
  await verifyDrawing("Page 1 of 2", firstPage);
  assert.equal(await drawingPage.getByRole("listitem").count(), 0);
  assert.equal(await table.getByRole("rowheader").count(), 2);
  await next.press("Enter");
  await verifyDrawing("Page 2 of 2", secondPage);

  await file.setInputFiles({ name: "corrupt.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nIncomplete file") });
  await page.getByRole("alert").filter({ hasText: /could not open/i }).waitFor();
  assert.equal(await field("Nominal", 1).inputValue(), "25");
  assert.equal(await field("Tolerance", 1).inputValue(), "±0.1");
  assert.equal(await field("Sample 1", 1).inputValue(), "25.1");
  await verifyBalloon(1, secondPage.edgeX, secondPage.edgeY);
  await verifyBalloon(2, keyboardFeature.edgeX, keyboardFeature.edgeY);

  await page.setViewportSize({ width: 820, height: 1050 });
  await verifyBalloon(1, secondPage.edgeX, secondPage.edgeY);
  await verifyBalloon(2, keyboardFeature.edgeX, keyboardFeature.edgeY);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

  page.once("dialog", (dialog) => dialog.dismiss());
  await file.setInputFiles(localDrawing);
  await page.getByText("Opening drawing…", { exact: true }).waitFor({ state: "detached" });
  await verifyBalloon(1, secondPage.edgeX, secondPage.edgeY);
  assert.equal(await table.getByRole("rowheader").count(), 2);
  page.once("dialog", (dialog) => dialog.accept());
  await file.setInputFiles(localDrawing);
  await verifyDrawing("Page 1 of 2", firstPage);
  assert.equal(await table.count(), 0);
  await drawingVerdict("OPEN");

  assert.deepEqual(runtimeErrors, [], "Browser errors during inspection");
  assert.deepEqual(blockedRequests, [], "The inspection workflow attempted HTTP requests after app startup");
  console.log("Pointer and keyboard balloons, stable labels and features through rotation, inclusive limits, row and drawing verdicts, multiple samples, replacement recovery, tablet layout, and zero HTTP requests passed.");
} finally {
  await browser.close();
}
