/**
 * Small CSV helpers shared by bulk registration and the admin export centre.
 *
 * Parsing follows RFC 4180 closely enough for spreadsheet exports: quoted
 * fields may contain commas, quotes (doubled) and line breaks. Writing always
 * quotes fields and neutralises values that a spreadsheet could interpret as a
 * formula, so an exported name or note cannot execute in Excel.
 */

export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const text = input.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else if (char === "\r") {
      // Handle CRLF without pushing an extra empty row.
      if (text[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  }

  return rows;
}

function escapeCell(value: string) {
  // Spreadsheet formula injection guard: a leading =, +, - or @ (optionally
  // after whitespace) is treated as text by prefixing an apostrophe.
  const guarded = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function toCsv(headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  const lines = [
    headers.map((header) => escapeCell(String(header))).join(","),
    ...rows.map((row) =>
      row
        .map((cell) => {
          if (cell === null || cell === undefined) return escapeCell("");
          if (typeof cell === "number" || typeof cell === "boolean") {
            return escapeCell(String(cell));
          }
          return escapeCell(String(cell));
        })
        .join(","),
    ),
  ];
  return `${lines.join("\r\n")}\r\n`;
}
