export interface LocalPdf {
  name: string;
  pdf: Blob;
}

const headerSearchBytes = 1024;
const signatureLength = 5;

/** Read a byte snapshot of a selected file. The renderer checks the complete PDF structure. */
export async function readLocalPdf(file: File): Promise<LocalPdf> {
  const bytes = await file.arrayBuffer();
  const prefix = new TextDecoder("latin1").decode(bytes.slice(0, headerSearchBytes + 4));
  const header = /%PDF-[1-9]\.\d(?=$|[\x00-\x20])/.exec(prefix);
  if (!header || header.index + signatureLength > headerSearchBytes) {
    throw new TypeError("The selected file does not have a PDF header.");
  }

  // A renderer may transfer and detach its ArrayBuffer. Keep the source in an immutable Blob.
  return { name: file.name || "Drawing.pdf", pdf: new Blob([bytes], { type: "application/pdf" }) };
}
