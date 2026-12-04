import { readFile } from "node:fs/promises";
import { expect, test } from "vitest";
import { readLocalPdf } from "../src/drawing/pdf-file";

test("takes a local PDF snapshot whose bytes survive transfer to a renderer", async () => {
  const bytes = Uint8Array.from(await readFile(new URL("../../../fixtures/synthetic/inspection-plate.pdf", import.meta.url)));
  const drawing = await readLocalPdf(new File([bytes], "inspection-plate.pdf", { type: "application/octet-stream" }));
  const copy = await drawing.pdf.arrayBuffer();
  structuredClone(copy, { transfer: [copy] });

  expect(drawing.name).toBe("inspection-plate.pdf");
  expect(drawing.pdf.type).toBe("application/pdf");
  expect(copy.byteLength).toBe(0);
  expect(new Uint8Array(await drawing.pdf.arrayBuffer())).toEqual(bytes);
});

test("accepts a PDF header within the first 1024 bytes", async () => {
  const drawing = await readLocalPdf(new File([" ".repeat(1016), "%PDF-1.4\n"], "drawing.dat"));
  expect(drawing.pdf.size).toBe(1025);
});

test.each(["", "No PDF header", `${" ".repeat(1024)}%PDF-1.4\n`, "%PDF-not-a-version"])(
  "rejects empty or non-PDF bytes despite a PDF extension and MIME type",
  async (contents) => {
    await expect(readLocalPdf(new File([contents], "drawing.pdf", { type: "application/pdf" })))
      .rejects.toThrow("The selected file does not have a PDF header.");
  },
);
