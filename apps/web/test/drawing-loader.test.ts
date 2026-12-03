import { expect, test, vi } from "vitest";
import { createDrawingLoader } from "../src/drawing/drawing-loader";
import type { LocalPdf } from "../src/drawing/pdf-file";

const recognizablePdf = (name: string) => new File(["%PDF-1.7\nSynthetic parser input"], name);

test("keeps the selected source available with its opened document", async () => {
  const open = vi.fn(async (source: LocalPdf, signal: AbortSignal) => {
    expect(signal.aborted).toBe(false);
    expect(await source.pdf.text()).toMatch(/^%PDF-1\.7/);
    return { pages: 2 };
  });
  const dispose = vi.fn();
  const loader = createDrawingLoader(open, dispose);

  const result = await loader.load(recognizablePdf("drawing.pdf"));

  expect(result).toMatchObject({ status: "ready", source: { name: "drawing.pdf" }, document: { pages: 2 } });
  expect(dispose).not.toHaveBeenCalled();
});

test("releases a superseded document when its open finishes late", async () => {
  let finishSlow!: (drawing: { pages: number }) => void;
  const slow = new Promise<{ pages: number }>((resolve) => { finishSlow = resolve; });
  const open = vi.fn((source: LocalPdf, _signal: AbortSignal) =>
    source.name === "slow.pdf" ? slow : Promise.resolve({ pages: 2 }),
  );
  const dispose = vi.fn(async (_document: { pages: number }) => {});
  const loader = createDrawingLoader(open, dispose);

  const first = loader.load(recognizablePdf("slow.pdf"));
  await vi.waitFor(() => expect(open).toHaveBeenCalledTimes(1));
  const second = await loader.load(recognizablePdf("replacement.pdf"));
  finishSlow({ pages: 1 });

  expect(open.mock.calls[0][1].aborted).toBe(true);
  expect(await first).toEqual({ status: "cancelled" });
  expect(second).toMatchObject({ status: "ready", source: { name: "replacement.pdf" }, document: { pages: 2 } });
  expect(dispose).toHaveBeenCalledExactlyOnceWith({ pages: 1 });
});

test("cancels an in-flight open without surfacing its cancellation as a file error", async () => {
  const open = vi.fn((_source: LocalPdf, signal: AbortSignal) => new Promise<never>((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new Error("Open cancelled")), { once: true });
  }));
  const dispose = vi.fn();
  const loader = createDrawingLoader(open, dispose);
  const pending = loader.load(recognizablePdf("drawing.pdf"));
  await vi.waitFor(() => expect(open).toHaveBeenCalledTimes(1));

  loader.cancel();

  expect(await pending).toEqual({ status: "cancelled" });
  expect(dispose).not.toHaveBeenCalled();
});

test("reports intake and parser failures without returning a replacement document", async () => {
  const open = vi.fn(async () => { throw new Error("The PDF page tree is damaged."); });
  const dispose = vi.fn();
  const loader = createDrawingLoader(open, dispose);

  await expect(loader.load(new File(["not a PDF"], "wrong.pdf"))).resolves.toEqual({
    status: "failed", message: "The selected file does not have a PDF header.",
  });
  expect(open).not.toHaveBeenCalled();
  await expect(loader.load(recognizablePdf("damaged.pdf"))).resolves.toEqual({
    status: "failed", message: "The PDF page tree is damaged.",
  });
  expect(dispose).not.toHaveBeenCalled();
});
