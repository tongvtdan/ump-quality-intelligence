import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { createCharacteristic, getStatus, overallStatus, rotateNormalizedPoint, type Characteristic, type Point } from "@qia/core";
import { createBalloonedPdf } from "@qia/export/pdf";
import { createInspectionWorkbook } from "@qia/export/xlsx";
import sampleUrl from "../../../../fixtures/synthetic/inspection-plate.pdf?url&inline";
import { createPdfLoader, renderDrawingView, type DrawingView, type OpenPdf } from "./pdf-preview";
import type { LocalPdf } from "./pdf-file";
import { InspectionTable } from "./inspection-table";
import { createInspectionProject, decodeProjectFile, encodeProjectFile, maxProjectSamples, type ProjectManifest } from "./inspection-project";
import { reopenInspection, saveInspection } from "./inspection-storage";

interface LoadedDrawing {
  id: string;
  source: LocalPdf;
  document: OpenPdf;
}

const projectActions = {
  opening: { progress: "Opening drawing…", failure: "Could not open the drawing." },
  importing: { progress: "Opening project…", failure: "Could not open the project." },
  reopening: { progress: "Reopening inspection…", failure: "Could not reopen the saved inspection." },
  saving: { progress: "Saving inspection…", failure: "Could not save the inspection." },
  downloading: { progress: "Preparing project file…", failure: "Could not download the project." },
  exportingPdf: { progress: "Preparing ballooned PDF…", failure: "Could not export the ballooned PDF." },
  exportingWorkbook: { progress: "Preparing workbook…", failure: "Could not export the workbook." },
};

type ProjectAction = keyof typeof projectActions;
const cursorStart: Point = { x: 0.5, y: 0.5 };
const arrowDirections: Readonly<Record<string, Point | undefined>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export function DrawingWorkspace() {
  const [loader] = useState(createPdfLoader);
  const [drawing, setDrawing] = useState<LoadedDrawing>();
  const [view, setView] = useState<DrawingView>();
  const [action, setAction] = useState<ProjectAction>();
  const [notice, setNotice] = useState("");
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Characteristic[]>([]);
  const [sampleCount, setSampleCount] = useState(1);
  const [cursor, setCursor] = useState<Point | null>(null);
  const busy = useRef(false);
  const pendingView = useRef<AbortController>(null);
  const replacementView = useRef<AbortController>(null);
  const pendingExport = useRef<AbortController>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawingPage = useRef<HTMLDivElement>(null);
  const placementButton = useRef<HTMLButtonElement>(null);

  useEffect(() => () => loader.cancel(), [loader]);
  useEffect(() => () => pendingView.current?.abort(), []);
  useEffect(() => () => replacementView.current?.abort(), []);
  useEffect(() => () => pendingExport.current?.abort(), []);
  useEffect(() => () => {
    if (drawing) void drawing.document.dispose().catch(console.error);
  }, [drawing]);

  useLayoutEffect(() => {
    if (!view || !canvas.current) return;
    const display = canvas.current;
    display.width = view.canvas.width;
    display.height = view.canvas.height;
    display.getContext("2d")?.drawImage(view.canvas, 0, 0);
  }, [view]);

  async function runProjectAction(kind: ProjectAction, work: () => Promise<string | void>) {
    if (busy.current) return;
    busy.current = true;
    setAction(kind);
    setError("");
    setNotice("");
    try {
      setNotice(await work() ?? "");
    } catch (error) {
      const detail = error instanceof Error ? ` ${error.message}` : "";
      setError(`${projectActions[kind].failure}${detail}`);
    } finally {
      busy.current = false;
      setAction(undefined);
    }
  }

  async function replaceDrawing(file: File, manifest?: ProjectManifest): Promise<boolean> {
    const result = await loader.load(file);
    if (result.status === "cancelled") return false;
    if (result.status === "failed") throw new Error(result.message);
    const { document } = result.document;
    let nextView = result.document.view;
    let installed = false;
    try {
      const pageCount = document.pdf.numPages;
      if (manifest && (manifest.pageNumber > pageCount || manifest.rows.some((row) => row.page > pageCount))) {
        throw new Error("The project refers to a page outside the drawing.");
      }
      if (manifest && (manifest.pageNumber !== 1 || manifest.rotation !== 0)) {
        const request = new AbortController();
        replacementView.current = request;
        try {
          nextView = await renderDrawingView(document.pdf, manifest.pageNumber, manifest.rotation, request.signal);
          request.signal.throwIfAborted();
        } finally {
          replacementView.current = null;
        }
      }
      if (rows.length > 0 && !window.confirm("Replace the current inspection? Any unsaved changes will be discarded.")) {
        return false;
      }
      pendingView.current?.abort();
      pendingView.current = null;
      setRendering(false);
      setDrawing({ id: manifest?.drawingId ?? newDrawingId(), source: result.source, document });
      setView(nextView);
      setRows(manifest?.rows ?? []);
      setSampleCount(manifest?.sampleCount ?? 1);
      setCursor(null);
      installed = true;
      return true;
    } finally {
      if (!installed) await document.dispose();
    }
  }

  function openDrawing(file: File) {
    return runProjectAction("opening", async () => { await replaceDrawing(file); });
  }

  function importProject(file: File) {
    return runProjectAction("importing", async () => {
      const { manifest, pdf } = await decodeProjectFile(file);
      if (await replaceDrawing(new File([pdf], manifest.drawingName), manifest)) return "Project opened.";
    });
  }

  function reopenProject() {
    return runProjectAction("reopening", async () => {
      const project = await reopenInspection();
      if (!project) return "There is no saved inspection on this browser.";
      const { manifest, pdf } = project;
      if (await replaceDrawing(new File([pdf], manifest.drawingName), manifest)) return "Saved inspection reopened.";
    });
  }

  function writeProject(kind: "saving" | "downloading") {
    if (!drawing || !view || rendering) return;
    const project = createInspectionProject({
      drawingId: drawing.id,
      drawingName: drawing.source.name,
      pageNumber: view.pageNumber,
      rotation: view.rotation,
      sampleCount,
      rows,
    }, drawing.source.pdf);
    return runProjectAction(kind, async () => {
      if (kind === "saving") {
        await saveInspection(project);
        return "Inspection saved on this browser.";
      }
      const archive = await encodeProjectFile(project);
      downloadFile(archive, `${drawingBaseName(project.manifest.drawingName)}.qiproj`);
      return "Project download started.";
    });
  }

  function exportInspection(kind: "exportingPdf" | "exportingWorkbook") {
    if (!drawing || rendering || rows.length === 0) return;
    return runProjectAction(kind, async () => {
      const request = new AbortController();
      pendingExport.current = request;
      const baseName = drawingBaseName(drawing.source.name);
      const fileName = kind === "exportingPdf" ? `${baseName}-ballooned.pdf` : `${baseName}-inspection.xlsx`;
      try {
        let file: Blob;
        if (kind === "exportingPdf") {
          const source = await drawing.source.pdf.arrayBuffer();
          request.signal.throwIfAborted();
          const bytes = await createBalloonedPdf(source, rows);
          file = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
        } else {
          file = await createInspectionWorkbook(drawing.source.name, rows, sampleCount);
        }
        if (request.signal.aborted) return "Download cancelled.";
        downloadFile(file, fileName);
        return `Download started for ${fileName}. Drawing verdict ${overallStatus(rows, sampleCount)}.`;
      } catch (error) {
        if (request.signal.aborted) return "Download cancelled.";
        throw error;
      } finally {
        pendingExport.current = null;
      }
    });
  }

  async function showPage(pageNumber: number, rotation: number) {
    if (!drawing || busy.current) return;
    pendingView.current?.abort();
    const request = new AbortController();
    pendingView.current = request;
    setRendering(true);
    setCursor(null);
    setError("");
    try {
      const nextView = await renderDrawingView(drawing.document.pdf, pageNumber, rotation, request.signal);
      if (!request.signal.aborted) setView(nextView);
    } catch {
      if (!request.signal.aborted) setError("Could not render that page.");
    } finally {
      if (pendingView.current === request) {
        pendingView.current = null;
        setRendering(false);
      }
    }
  }

  function placeBalloon(point: Point) {
    if (!view || busy.current || rendering) return;
    const anchor = rotateNormalizedPoint(point, -view.effectiveRotation);
    setRows((current) => {
      const used = new Set(current.flatMap((row) => [row.id, row.balloonNo]));
      let balloonNo = current.length + 1;
      while (used.has(String(balloonNo)) || used.has(`balloon-${balloonNo}`)) balloonNo += 1;
      const row = createCharacteristic({ id: `balloon-${balloonNo}`, balloonNo, page: view.pageNumber, ...anchor });
      return [...current, row];
    });
  }

  function placeFromPointer(event: MouseEvent<HTMLDivElement>) {
    if (!cursor || busy.current || rendering) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    if (!width || !height) return;
    const point = { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
    setCursor(rotateNormalizedPoint(point, 0));
    placeBalloon(point);
  }

  function startPlacement() {
    setCursor(cursorStart);
    drawingPage.current?.focus();
  }

  function handlePlacementKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && cursor) {
      event.preventDefault();
      setCursor(null);
      placementButton.current?.focus();
      return;
    }
    if (busy.current || rendering || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key.toLowerCase() === "b" && !event.repeat) {
      startPlacement();
      return;
    }
    if (!cursor || event.target !== drawingPage.current) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!event.repeat) placeBalloon(cursor);
      return;
    }
    const direction = arrowDirections[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.05 : 0.01;
    setCursor((current) => current && rotateNormalizedPoint({
      x: current.x + direction.x * step,
      y: current.y + direction.y * step,
    }, 0));
  }

  function removeLastSample() {
    const last = sampleCount - 1;
    if (last < 1) return;
    const hasReadings = rows.some((row) => String(row.samples[last] ?? "").trim());
    if (hasReadings && !window.confirm(`Remove sample ${sampleCount} and its readings?`)) return;
    setRows((current) => current.map((row) => {
      const samples = { ...row.samples };
      delete samples[last];
      return { ...row, samples };
    }));
    setSampleCount(last);
  }

  const pageCount = drawing?.document.pdf.numPages ?? 0;
  const openCount = rows.filter((row) => getStatus(row, sampleCount) === "OPEN").length;
  const openDescription = openCount > 0 ? "open-export-note" : undefined;
  const exporting = action === "exportingPdf" || action === "exportingWorkbook";

  return (
    <main className="drawing-workspace">
      <h1>Quality Intelligence Assistant</h1>
      <div className="drawing-actions">
        <label>
          Open drawing PDF
          <input type="file" accept="application/pdf,.pdf" disabled={Boolean(action)} onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void openDrawing(file);
          }} />
        </label>
        <button type="button" disabled={Boolean(action)} onClick={() => {
          const bytes = Uint8Array.from(atob(sampleUrl.slice(sampleUrl.indexOf(",") + 1)), (char) => char.charCodeAt(0));
          void openDrawing(new File([bytes], "inspection-plate.pdf", { type: "application/pdf" }));
        }}>Open sample drawing</button>
        <label>
          Open project file
          <input type="file" accept=".qiproj" disabled={Boolean(action)} onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void importProject(file);
          }} />
        </label>
        <button type="button" disabled={Boolean(action)} onClick={() => void reopenProject()}>Reopen saved inspection</button>
      </div>
      {drawing && <div className="drawing-actions project-actions">
        <button type="button" disabled={Boolean(action) || rendering} onClick={() => void writeProject("saving")}>Save inspection</button>
        <button type="button" disabled={Boolean(action) || rendering} onClick={() => void writeProject("downloading")}>Download project file</button>
      </div>}
      {drawing && rows.length > 0 && (
        <section className="inspection-exports" aria-label="Inspection exports">
          {openDescription && <p id={openDescription}>
            {openCount === 1 ? "1 characteristic is OPEN" : `${openCount} characteristics are OPEN`}. Exports include all characteristics.
          </p>}
          <div className="drawing-actions">
            <button type="button" disabled={Boolean(action) || rendering} aria-describedby={openDescription}
              onClick={() => void exportInspection("exportingPdf")}>Download ballooned PDF</button>
            <button type="button" disabled={Boolean(action) || rendering} aria-describedby={openDescription}
              onClick={() => void exportInspection("exportingWorkbook")}>Download workbook</button>
            {exporting && <button type="button" onClick={() => pendingExport.current?.abort()}>Cancel download</button>}
          </div>
        </section>
      )}
      {action && <p role="status">{projectActions[action].progress}</p>}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {!drawing && !action && <p>Open a drawing PDF to start.</p>}
      {drawing && view && (
        <div className="inspection-workspace">
          <section className="drawing-preview" aria-label="Drawing preview" onKeyDown={handlePlacementKeys}>
            <div className="drawing-toolbar">
              <span className="drawing-name">{drawing.source.name}</span>
              <button type="button" disabled={Boolean(action) || rendering || view.pageNumber === 1}
                onClick={() => void showPage(view.pageNumber - 1, view.rotation)}>Previous page</button>
              <span role="status">Page {view.pageNumber} of {pageCount}</span>
              <button type="button" disabled={Boolean(action) || rendering || view.pageNumber === pageCount}
                onClick={() => void showPage(view.pageNumber + 1, view.rotation)}>Next page</button>
              <button type="button" disabled={Boolean(action) || rendering}
                onClick={() => void showPage(view.pageNumber, (view.rotation + 90) % 360)}>Rotate clockwise</button>
              <button type="button" ref={placementButton} disabled={Boolean(action) || rendering}
                aria-pressed={Boolean(cursor)} aria-keyshortcuts="B"
                onClick={() => cursor ? setCursor(null) : startPlacement()}>Place balloons</button>
            </div>
            {cursor && <p className="placement-help" id="placement-help">
              Click a feature or use the arrow keys and Enter. Shift moves faster. Esc finishes placement.
            </p>}
            <div className="drawing-sheet" aria-busy={rendering}>
              <div className="drawing-page" ref={drawingPage} tabIndex={0} role="group"
                aria-label="Balloon placement" aria-describedby={cursor ? "placement-help" : undefined}
                data-placing={Boolean(cursor) && !action && !rendering}
                onClick={placeFromPointer}>
                <canvas ref={canvas} aria-label="Drawing page" />
                <ol className="drawing-markers" aria-label="Balloons on this page">
                  {rows.filter((row) => row.page === view.pageNumber).map((row) => {
                    const { x, y } = rotateNormalizedPoint(row, view.effectiveRotation);
                    return <li key={row.id} className="drawing-balloon" aria-label={`Balloon ${row.balloonNo}`}
                      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>{row.balloonNo}</li>;
                  })}
                </ol>
                {cursor && <span className="drawing-cursor" aria-hidden="true"
                  style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }} />}
              </div>
            </div>
          </section>
          <InspectionTable rows={rows} sampleCount={sampleCount} canAddSample={sampleCount < maxProjectSamples}
            onChange={(edited) => setRows((current) => current.map((row) => row.id === edited.id ? edited : row))}
            onAddSample={() => setSampleCount((count) => count + 1)} onRemoveSample={removeLastSample} />
        </div>
      )}
    </main>
  );
}

function newDrawingId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function drawingBaseName(drawingName: string) {
  return drawingName.replace(/\.pdf$/i, "") || "Inspection";
}

function downloadFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
