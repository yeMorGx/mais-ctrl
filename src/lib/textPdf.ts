/** PDF A4 só de texto, em Helvetica. Dá para selecionar e copiar os valores. */
export type PdfRow = { text: string; /** Texto alinhado à direita, na mesma linha. */ right?: string; size?: number; bold?: boolean; /** Linha fina embaixo. */ rule?: boolean; /** Espaço antes. */ gap?: number };

const W = 595, H = 842, MARGIN = 56;
/** Larguras da Helvetica, dos caracteres 32 a 126, em milésimos do tamanho. */
const WIDTHS = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const EXTRA: Record<string, number> = { "€": 128, "…": 133, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "−": 45, "\u202f": 32, "\u00a0": 32 };

const bytesOf = (text: string) => [...text].map((c) => EXTRA[c] ?? (c.charCodeAt(0) < 32 ? 32 : c.length === 1 && c.charCodeAt(0) <= 255 ? c.charCodeAt(0) : 63));
const widthOf = (text: string, size: number) =>
  [...text.normalize("NFD").replace(/[\u0300-\u036f]/g, "")].reduce((t, c) => t + (WIDTHS[c.charCodeAt(0) - 32] ?? 556), 0) * size / 1000;
const fit = (text: string, size: number, max: number) => {
  if (widthOf(text, size) <= max) return text;
  const chars = [...text];
  while (chars.length && widthOf(`${chars.join("")}...`, size) > max) chars.pop();
  return `${chars.join("")}...`;
};
const literal = (text: string) => bytesOf(text).map((b) => (b === 40 || b === 41 || b === 92 ? `\\${String.fromCharCode(b)}` : String.fromCharCode(b))).join("");

export const textPdf = (rows: PdfRow[]): Uint8Array => {
  const pages: string[] = [];
  let page = "", y = H - MARGIN;
  for (const { text, right = "", size = 11, bold, rule, gap = 0 } of rows) {
    const height = size * 1.6;
    if (page) y -= gap;
    if (y - height < MARGIN) { pages.push(page); page = ""; y = H - MARGIN; }
    y -= height;
    const rightWidth = right ? widthOf(right, size) : 0, base = (y + size * 0.45).toFixed(1), font = bold ? "F2" : "F1";
    const put = (s: string, x: number) => `BT /${font} ${size} Tf ${x.toFixed(1)} ${base} Td (${literal(s)}) Tj ET\n`;
    page += put(fit(text, size, W - 2 * MARGIN - (right ? rightWidth + 12 : 0)), MARGIN);
    if (right) page += put(right, W - MARGIN - rightWidth);
    if (rule) page += `0.8 G 0.6 w ${MARGIN} ${y.toFixed(1)} m ${W - MARGIN} ${y.toFixed(1)} l S\n`;
  }
  pages.push(page);

  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`,
    font("Helvetica"), font("Helvetica-Bold"),
    ...pages.flatMap((content, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}endstream`,
    ]),
  ];
  let out = "%PDF-1.4\n";
  const at = objects.map((o, i) => { const start = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return start; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Uint8Array.from(out, (c) => c.charCodeAt(0));
};
