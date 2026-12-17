/**
 * CSV building for the subscriber export.
 *
 * Cells that start with =, +, -, @, a tab or a carriage return run as a
 * formula when the file is opened in a spreadsheet, so they are prefixed
 * with an apostrophe to keep them plain text.
 */
const FORMULA_LEAD = /^[=+\-@\t\r]/;

export function csvCell(value: unknown): string {
  const text = String(value ?? "");
  const safe = FORMULA_LEAD.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  return [columns.join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(","))].join("\n");
}
