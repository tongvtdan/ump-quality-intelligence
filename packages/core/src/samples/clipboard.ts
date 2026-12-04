// Adapted from parseClipboardGrid in src/lib/utils.js at e22fb30.
import { inspectionUnit, parseSampleMeasurement } from "../inspection/limits";

type Delimiter = "\t" | ",";

const quotedField = String.raw`[^\S\t\n]*"((?:[^"]|"")*)"(?!")[^\S\t\n]*`;
const quotedText = new RegExp(String.raw`(^|[\t,\n])${quotedField}`, "g");

function parseRecords(text: string, delimiter: Delimiter | ""): string[][] {
  const quotedCell = new RegExp(quotedField, "y");
  const plainCell = new RegExp(`[^${delimiter}\\n]*`, "y");
  const malformedQuote = /[^\S\t\n]*"[^\n]*/y;
  const rows: string[][] = [];
  let row: string[] = [];
  let start = 0;
  while (start <= text.length) {
    quotedCell.lastIndex = start;
    malformedQuote.lastIndex = start;
    const quoted = quotedCell.exec(text);
    let end = start + (quoted?.[0].length ?? 0);
    if (quoted && (end === text.length || text[end] === "\n" || text[end] === delimiter)) {
      row.push(quoted[1].replace(/""/g, '"').trim());
    } else {
      // Only an unclosed quote makes the rest of its physical record ambiguous.
      plainCell.lastIndex = end;
      const rest = (!quoted ? malformedQuote.exec(text) : null) ?? plainCell.exec(text);
      end += rest?.[0].length ?? 0;
      row.push(text.slice(start, end).trim());
    }
    if (end === text.length || text[end] === "\n") {
      rows.push(row);
      row = [];
    }
    start = end + 1;
  }
  return rows;
}

function inferDelimiter(text: string): Delimiter | "" {
  const unquoted = text.replace(quotedText, "$1");
  if (unquoted.includes("\t")) return "\t";
  const commaLines = unquoted.split("\n").filter((line) => line.includes(","));
  const hasMarkedDecimal = commaLines.some((line) => {
    const unit = inspectionUnit({ nominal: line });
    return unit !== undefined && parseSampleMeasurement(line, unit) !== null;
  });
  return !commaLines.length || hasMarkedDecimal ? "" : ",";
}

/** Pass an explicit delimiter, or an empty string for a known single-column paste. */
export function parseClipboardGrid(text: string | null | undefined, delimiter?: Delimiter | ""): string[][] {
  if (!text?.trim()) return [];
  const normalized = text.replace(/\r\n?/g, "\n");
  const rows = parseRecords(normalized, delimiter ?? inferDelimiter(normalized));
  while (rows.at(-1)?.every((cell) => cell === "")) rows.pop();
  return rows;
}
