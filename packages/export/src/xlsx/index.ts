import { getLimits, getStatus, overallStatus, type Characteristic } from "@qia/core";
import writeXlsxFile, { type SheetData } from "write-excel-file/universal";

export function createInspectionWorkbook(
  drawingName: string,
  rows: readonly Characteristic[],
  sampleCount: number,
): Promise<Blob> {
  const sampleIndices = Array.from({ length: sampleCount }, (_, index) => index);
  const headers = [
    "Balloon", "Page", "Nominal", "Tolerance", "Unit", "Lower limit", "Upper limit",
    ...sampleIndices.map((index) => `Sample ${index + 1}`), "Status",
  ];
  const statuses = rows.map((row) => getStatus(row, sampleCount));
  const data: SheetData = [
    ["Drawing", drawingName],
    ["Drawing verdict", overallStatus(rows, sampleCount)],
    ["Open characteristics", statuses.filter((status) => status === "OPEN").length],
    [],
    headers.map((value) => ({ value, fontWeight: "bold", backgroundColor: "#E8EDF1" })),
    ...rows.map((row, index) => {
      const { lsl, usl } = getLimits(row);
      return [row.balloonNo, row.page, workbookValue(row.nominal), workbookValue(row.tolerance),
        workbookValue(row.unit), workbookValue(lsl), workbookValue(usl),
        ...sampleIndices.map((sample) => workbookValue(row.samples[sample])), statuses[index]];
    }),
  ];
  const widths = [21, 12, 15, 20, 9, 15, 15, ...sampleIndices.map(() => 15), 12];
  return writeXlsxFile(data, {
    sheet: "Inspection",
    columns: widths.map((width) => ({ width })),
    stickyRowsCount: 5,
  }).toBlob();
}

function workbookValue(value: string | number | null | undefined): string | number | null {
  return value === "" ? null : value ?? null;
}
