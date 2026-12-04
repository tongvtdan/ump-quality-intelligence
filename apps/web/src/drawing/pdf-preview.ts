import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist";
import workerSource from "pdfjs-dist/build/pdf.worker.min.mjs?raw";
import { createDrawingLoader } from "./drawing-loader";

// Load the worker from app bytes so opening a file works with HTTP blocked.
GlobalWorkerOptions.workerSrc = URL.createObjectURL(
  new Blob([workerSource], { type: "text/javascript" }),
);

export interface DrawingView {
  pageNumber: number;
  rotation: number;
  effectiveRotation: number;
  canvas: HTMLCanvasElement;
}

export interface OpenPdf {
  pdf: PDFDocumentProxy;
  dispose: () => Promise<void>;
}

export function createPdfLoader() {
  return createDrawingLoader(async (source, signal) => {
    const data = await source.pdf.arrayBuffer();
    signal.throwIfAborted();
    const task = getDocument({ data, stopAtErrors: true });
    const abort = () => {
      void task.destroy().catch(console.error);
    };
    signal.addEventListener("abort", abort, { once: true });

    try {
      const pdf = await task.promise;
      const view = await renderDrawingView(pdf, 1, 0, signal);
      const document: OpenPdf = { pdf, dispose: () => task.destroy() };
      return { document, view };
    } catch (error) {
      if (!signal.aborted) await task.destroy();
      throw error;
    } finally {
      signal.removeEventListener("abort", abort);
    }
  }, ({ document }) => document.dispose());
}

export async function renderDrawingView(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  rotation: number,
  signal: AbortSignal,
): Promise<DrawingView> {
  const page = await pdf.getPage(pageNumber);
  signal.throwIfAborted();
  const angle = (page.rotate + rotation) % 360;
  const natural = page.getViewport({ scale: 1, rotation: angle });
  const scale = 1800 / Math.max(natural.width, natural.height);
  const viewport = page.getViewport({ scale, rotation: angle });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const render = page.render({ canvas, viewport });
  const cancel = () => render.cancel();
  signal.addEventListener("abort", cancel, { once: true });
  try {
    await render.promise;
    signal.throwIfAborted();
    return { pageNumber, rotation, effectiveRotation: angle, canvas };
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}
