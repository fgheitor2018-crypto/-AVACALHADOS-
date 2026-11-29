// CSV para Excel brasileiro (separador ;, BOM UTF-8). Neutraliza injeção de fórmulas.
export function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[";\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}
export const toCsv = (rows: unknown[][]) => "\uFEFF" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n");
export const centsToStr = (c: number) => (c / 100).toFixed(2).replace(".", ",");
