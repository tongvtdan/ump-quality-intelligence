import { CHARACTERISTIC_SCHEMA_VERSION, type Characteristic } from "@qia/core";
import { unzipSync, zipSync } from "fflate";

const projectVersion = 1;
const manifestEntry = "manifest.json";
const pdfEntry = "drawing.pdf";
const zipDirectoryEnd = 0x06054b50;
const zipDirectoryEntry = 0x02014b50;
const zipDirectoryEndSize = 22;
const zipDirectoryEntrySize = 46;
const zipMaximumCommentSize = 0xffff;
const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let remainder = index;
  for (let bit = 0; bit < 8; bit += 1) {
    remainder = (remainder >>> 1) ^ (remainder & 1 ? 0xedb88320 : 0);
  }
  return remainder;
});
export const maxProjectSamples = 1000;

export interface ProjectManifest {
  version: typeof projectVersion;
  drawingId: string;
  drawingName: string;
  pageNumber: number;
  rotation: number;
  sampleCount: number;
  rows: Characteristic[];
}

export interface InspectionProject {
  manifest: ProjectManifest;
  pdf: Blob;
}

export function createInspectionProject(manifest: Omit<ProjectManifest, "version">, pdf: Blob): InspectionProject {
  return { manifest: { version: projectVersion, ...manifest }, pdf };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isCoordinate(value: unknown): boolean {
  return typeof value === "number" && value >= 0 && value <= 1;
}

function isReading(value: unknown): boolean {
  return value === null || typeof value === "string" || (typeof value === "number" && Number.isFinite(value));
}

function isDimensionSpec(value: unknown): boolean {
  return isRecord(value) && (value.nominal === undefined || isReading(value.nominal)) &&
    (value.tolerance === undefined || isReading(value.tolerance)) &&
    (value.unit === undefined || typeof value.unit === "string");
}

function isCharacteristic(row: unknown, sampleCount: number): row is Characteristic {
  return isRecord(row) && row.schemaVersion === CHARACTERISTIC_SCHEMA_VERSION &&
    isText(row.id) && isText(row.balloonNo) && isText(row.groupId) && isPositiveInteger(row.page) &&
    isPositiveInteger(row.quantity) && typeof row.instancesExpanded === "boolean" &&
    (row.occurrenceIndex === undefined || isPositiveInteger(row.occurrenceIndex)) && row.isPlaced === true &&
    [row.x, row.y, row.targetX, row.targetY].every(isCoordinate) &&
    (row.type === "dimension" || row.type === "gdt" || row.type === "note" || row.type === "visual") &&
    typeof row.unit === "string" && typeof row.method === "string" && typeof row.notes === "string" &&
    isDimensionSpec(row) && (row.dual == null || isDimensionSpec(row.dual)) &&
    isRecord(row.samples) && Object.entries(row.samples).every(([key, reading]) => {
      const index = Number(key);
      return Number.isInteger(index) && index >= 0 && index < sampleCount && String(index) === key && isReading(reading);
    });
}

function readManifest(value: unknown): ProjectManifest {
  if (!isRecord(value)) throw new TypeError("The project manifest is missing or invalid.");
  if (value.version !== projectVersion) throw new TypeError("This project version is unsupported.");
  const { drawingId, drawingName, pageNumber, rotation, sampleCount, rows } = value;
  if (!isText(drawingId) || !isText(drawingName) || !isPositiveInteger(pageNumber) ||
      (rotation !== 0 && rotation !== 90 && rotation !== 180 && rotation !== 270) ||
      !isPositiveInteger(sampleCount) || sampleCount > maxProjectSamples || !Array.isArray(rows)) {
    throw new TypeError("The project drawing or sample settings are invalid.");
  }
  const ids = new Set<string>();
  const labels = new Set<string>();
  for (const row of rows as unknown[]) {
    if (!isCharacteristic(row, sampleCount) || ids.has(row.id) || labels.has(row.balloonNo)) {
      throw new TypeError("The project has an invalid or duplicate balloon.");
    }
    ids.add(row.id);
    labels.add(row.balloonNo);
  }
  return { version: projectVersion, drawingId, drawingName, pageNumber, rotation, sampleCount, rows };
}

export function readInspectionProject(value: unknown): InspectionProject {
  if (!isRecord(value) || !(value.pdf instanceof Blob) || value.pdf.size === 0) {
    throw new TypeError("The project drawing PDF is missing.");
  }
  return { manifest: readManifest(value.manifest), pdf: value.pdf };
}

export async function encodeProjectFile(project: InspectionProject): Promise<Blob> {
  const data = zipSync({
    [manifestEntry]: new TextEncoder().encode(JSON.stringify(project.manifest)),
    [pdfEntry]: new Uint8Array(await project.pdf.arrayBuffer()),
  }, { level: 0 });
  return new Blob([data], { type: "application/zip" });
}

function zipCrc32(bytes: Uint8Array): number {
  let remainder = 0xffffffff;
  for (const byte of bytes) {
    remainder = (remainder >>> 8) ^ crcTable[(remainder ^ byte) & 0xff];
  }
  return (remainder ^ 0xffffffff) >>> 0;
}

function verifyProjectChecksums(bytes: Uint8Array, files: ReturnType<typeof unzipSync>): boolean {
  // fflate extracts stored entries without checking their ZIP CRC-32 values.
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const last = bytes.length - zipDirectoryEndSize;
  const first = Math.max(0, last - zipMaximumCommentSize);
  let end = last;
  while (end >= first && (view.getUint32(end, true) !== zipDirectoryEnd ||
      view.getUint16(end + 20, true) !== last - end)) end -= 1;
  if (end < first || view.getUint16(end + 10, true) !== 2) return false;

  let entry = view.getUint32(end + 16, true);
  if (entry + view.getUint32(end + 12, true) !== end) return false;
  const verified = new Set<string>();
  const decoder = new TextDecoder();
  while (entry + zipDirectoryEntrySize <= end) {
    if (view.getUint32(entry, true) !== zipDirectoryEntry) return false;
    const nameStart = entry + zipDirectoryEntrySize;
    const nameEnd = nameStart + view.getUint16(entry + 28, true);
    const next = nameEnd + view.getUint16(entry + 30, true) + view.getUint16(entry + 32, true);
    if (next > end) return false;
    const name = decoder.decode(bytes.subarray(nameStart, nameEnd));
    if ((name !== manifestEntry && name !== pdfEntry) || verified.has(name) ||
        zipCrc32(files[name]) !== view.getUint32(entry + 16, true)) return false;
    verified.add(name);
    entry = next;
  }
  return entry === end && verified.size === 2;
}

export async function decodeProjectFile(file: Blob): Promise<InspectionProject> {
  const sizes = new Map<string, number>();
  let bytes: Uint8Array;
  let files: ReturnType<typeof unzipSync>;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
    files = unzipSync(bytes, {
      filter({ name, compression, size, originalSize }) {
        if ((name !== manifestEntry && name !== pdfEntry) || sizes.has(name) ||
            compression !== 0 || size !== originalSize || size <= 0 || size > file.size) {
          throw new TypeError("Unexpected archive entry.");
        }
        sizes.set(name, size);
        return true;
      },
    });
  } catch {
    throw new TypeError("The file is unreadable or is not a QIA project archive.");
  }
  if (!files[manifestEntry]?.length || files[manifestEntry].length !== sizes.get(manifestEntry) ||
      !files[pdfEntry]?.length || files[pdfEntry].length !== sizes.get(pdfEntry)) {
    throw new TypeError("The project must contain a manifest and drawing PDF.");
  }
  if (!verifyProjectChecksums(bytes, files)) {
    throw new TypeError("The project archive is damaged. An entry checksum does not match.");
  }
  let manifest: unknown;
  try {
    manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(files[manifestEntry]));
  } catch {
    throw new TypeError("The project manifest is unreadable.");
  }
  return { manifest: readManifest(manifest), pdf: new Blob([files[pdfEntry]], { type: "application/pdf" }) };
}
