import { getLimits, getStatus, overallStatus, type Characteristic } from "@qia/core";
import type { KeyboardEvent } from "react";

interface InspectionTableProps {
  rows: readonly Characteristic[];
  sampleCount: number;
  canAddSample: boolean;
  onChange: (row: Characteristic) => void;
  onAddSample: () => void;
  onRemoveSample: () => void;
}

function focusAdjacentRow(event: KeyboardEvent<HTMLTableSectionElement>) {
  if (!(event.target instanceof HTMLInputElement) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  const cell = event.target.closest("td");
  if (!cell) return;
  const row = cell.parentElement;
  const adjacent = event.key === "ArrowUp" ? row?.previousElementSibling : row?.nextElementSibling;
  if (adjacent instanceof HTMLTableRowElement) {
    event.preventDefault();
    adjacent.cells[cell.cellIndex]?.querySelector("input")?.focus();
  }
}

export function InspectionTable({ rows, sampleCount, canAddSample, onChange, onAddSample, onRemoveSample }: InspectionTableProps) {
  const sampleIndices = Array.from({ length: sampleCount }, (_, index) => index);
  const verdict = overallStatus(rows, sampleCount);

  return (
    <section className="inspection-panel" aria-labelledby="inspection-heading">
      <div className="inspection-header">
        <h2 id="inspection-heading">Characteristics</h2>
        <span className="inspection-verdict" data-verdict={verdict} role="status">Drawing verdict {verdict}</span>
      </div>
      {rows.length === 0 ? <p>Place a balloon to add a characteristic.</p> : (
        <>
          <div className="sample-actions">
            <button type="button" disabled={!canAddSample} onClick={onAddSample}>Add sample</button>
            {sampleCount > 1 && <button type="button" onClick={onRemoveSample}>Remove last sample</button>}
          </div>
          <div className="inspection-scroll" tabIndex={0} role="region" aria-label="Inspection measurements">
            <table className="inspection-table" aria-labelledby="inspection-heading">
              <thead>
                <tr>
                  <th scope="col">Balloon</th>
                  <th scope="col">Page</th>
                  <th scope="col">Nominal</th>
                  <th scope="col">Tolerance</th>
                  <th scope="col">Unit</th>
                  <th scope="col">Lower</th>
                  <th scope="col">Upper</th>
                  {sampleIndices.map((index) => <th key={index} scope="col">Sample {index + 1}</th>)}
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody onKeyDown={focusAdjacentRow}>
                {rows.map((row) => {
                  const { lsl, usl } = getLimits(row);
                  const status = getStatus(row, sampleCount);
                  const label = `balloon ${row.balloonNo}`;
                  const openReason = lsl === "" && usl === "" ? "Enter valid limits" : "Enter remaining samples";

                  return (
                    <tr key={row.id}>
                      <th scope="row">{row.balloonNo}</th>
                      <td>{row.page}</td>
                      <td><input aria-label={`Nominal for ${label}`} value={row.nominal ?? ""}
                        onChange={(event) => onChange({ ...row, nominal: event.currentTarget.value })} /></td>
                      <td><input aria-label={`Tolerance for ${label}`} value={row.tolerance ?? ""}
                        onChange={(event) => onChange({ ...row, tolerance: event.currentTarget.value })} /></td>
                      <td>
                        <select aria-label={`Unit for ${label}`} value={row.unit}
                          onChange={(event) => onChange({ ...row, unit: event.currentTarget.value })}>
                          <option value="MM">mm</option>
                          <option value="IN">in</option>
                          <option value="DEG">°</option>
                        </select>
                      </td>
                      <td aria-label={`Lower limit for ${label}`}>{lsl === "" ? "—" : lsl}</td>
                      <td aria-label={`Upper limit for ${label}`}>{usl === "" ? "—" : usl}</td>
                      {sampleIndices.map((index) => (
                        <td key={index}>
                          <input aria-label={`Sample ${index + 1} for ${label}`} value={row.samples[index] ?? ""}
                            onChange={(event) => onChange({ ...row, samples: { ...row.samples, [index]: event.currentTarget.value } })} />
                        </td>
                      ))}
                      <td className="inspection-verdict" data-verdict={status}>
                        <span role="status" aria-label={`Status for ${label}`}>
                          <span>{status}</span>
                          {status === "OPEN" && <small>{openReason}</small>}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
