import { readLocalPdf, type LocalPdf } from "./pdf-file";

type DrawingLoadResult<Document> =
  | { status: "ready"; source: LocalPdf; document: Document }
  | { status: "failed"; message: string }
  | { status: "cancelled" };

/** Load a candidate drawing. The caller replaces its active drawing only on a ready result. */
export function createDrawingLoader<Document>(
  open: (source: LocalPdf, signal: AbortSignal) => Promise<Document>,
  dispose: (document: Document) => void | Promise<void>,
) {
  let pending: AbortController | undefined;

  function cancel() {
    const cancelled = pending;
    pending = undefined;
    cancelled?.abort();
  }

  async function load(file: File): Promise<DrawingLoadResult<Document>> {
    const previous = pending;
    const request = new AbortController();
    const { signal } = request;
    pending = request;
    previous?.abort();

    try {
      const source = await readLocalPdf(file);
      if (signal.aborted) return { status: "cancelled" };

      const document = await open(source, signal);
      if (signal.aborted) {
        await dispose(document);
        return { status: "cancelled" };
      }
      return { status: "ready", source, document };
    } catch (error) {
      if (signal.aborted) return { status: "cancelled" };
      return { status: "failed", message: error instanceof Error ? error.message : "Could not open the selected PDF." };
    } finally {
      if (pending === request) pending = undefined;
    }
  }

  return { cancel, load };
}
