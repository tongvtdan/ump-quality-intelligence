import { readFileSync } from "node:fs";
import { createCharacteristic } from "@qia/core";
import { zipSync } from "fflate";
import { expect, test } from "vitest";
import { createInspectionProject, decodeProjectFile, encodeProjectFile, readInspectionProject } from "../src/drawing/inspection-project";

const pdfBytes = readFileSync(new URL("../../../fixtures/synthetic/inspection-plate.pdf", import.meta.url));
const project = createInspectionProject({
  drawingId: "inspection-plate",
  drawingName: "inspection-plate.pdf",
  pageNumber: 2,
  rotation: 270,
  sampleCount: 2,
  rows: [createCharacteristic({
    id: "characteristic-7", balloonNo: "7", page: 2,
    x: 0.125, y: 0.625, targetX: 0.25, targetY: 0.75,
    nominal: "25", tolerance: "±0.1", samples: { 0: "25.10", 1: null },
  })],
}, new Blob([pdfBytes], { type: "application/pdf" }));

test("a portable inspection retains its drawing identity, metadata, and exact PDF bytes", async () => {
  const restored = await decodeProjectFile(await encodeProjectFile(project));
  expect(restored.manifest).toEqual(project.manifest);
  expect(Buffer.from(await restored.pdf.arrayBuffer())).toEqual(pdfBytes);
  expect(readInspectionProject(structuredClone(project)).manifest).toEqual(project.manifest);
});

test("an inspection with no balloons remains a valid project", async () => {
  const empty = { ...project, manifest: { ...project.manifest, rows: [] } };
  expect((await decodeProjectFile(await encodeProjectFile(empty))).manifest).toEqual(empty.manifest);
});

test.each(["manifest.json", "drawing.pdf"])("rejects a byte change in %s with the original ZIP checksum", async (name) => {
  const archive = Buffer.from(await (await encodeProjectFile(project)).arrayBuffer());
  const content = name === "manifest.json" ? Buffer.from('"25.10"') : pdfBytes;
  const start = archive.indexOf(content);
  expect(start).toBeGreaterThanOrEqual(0);
  const offset = name === "manifest.json" ? content.length - 2 : Math.floor(content.length / 2);
  archive[start + offset] ^= 1;
  await expect(decodeProjectFile(new Blob([archive]))).rejects.toThrow("checksum");
});

test.each([
  ["future project version", { version: 2 }, "version is unsupported"],
  ["negative view rotation", { rotation: -90 }, "settings are invalid"],
  ["unbounded sample columns", { sampleCount: 1_000_000 }, "settings are invalid"],
  ["duplicate characteristic ID", { rows: [project.manifest.rows[0], { ...project.manifest.rows[0], balloonNo: "8" }] }, "invalid or duplicate balloon"],
  ["duplicate characteristic label", { rows: [project.manifest.rows[0], { ...project.manifest.rows[0], id: "characteristic-8" }] }, "invalid or duplicate balloon"],
  ["unnormalized anchor", { rows: [{ ...project.manifest.rows[0], x: 1.1 }] }, "invalid or duplicate balloon"],
  ["unnormalized target", { rows: [{ ...project.manifest.rows[0], targetX: -0.1 }] }, "invalid or duplicate balloon"],
  ["sample outside the saved range", { rows: [{ ...project.manifest.rows[0], samples: { 2: "25" } }] }, "invalid or duplicate balloon"],
])("rejects %s at the storage and project-file boundaries", async (_, change, message) => {
  const manifest = { ...project.manifest, ...change };
  const archive = zipSync({
    "manifest.json": new TextEncoder().encode(JSON.stringify(manifest)),
    "drawing.pdf": pdfBytes,
  }, { level: 0 });
  expect(() => readInspectionProject({ ...project, manifest })).toThrow(message);
  await expect(decodeProjectFile(new Blob([archive]))).rejects.toThrow(message);
});

test("rejects unexpected ZIP members and a ZIP that uses unsupported compression", async () => {
  const entries = {
    "manifest.json": new TextEncoder().encode(JSON.stringify(project.manifest)),
    "drawing.pdf": pdfBytes,
  };
  const extra = zipSync({ ...entries, "other.txt": new Uint8Array([1]) }, { level: 0 });
  const compressed = zipSync(entries);
  await expect(decodeProjectFile(new Blob([extra]))).rejects.toThrow("not a QIA project archive");
  await expect(decodeProjectFile(new Blob([compressed]))).rejects.toThrow("not a QIA project archive");
  await expect(decodeProjectFile(new Blob([extra.slice(0, 30)]))).rejects.toThrow("not a QIA project archive");
});
