/** Imagem 1080x1920 do recap, desenhada em canvas. Sem valores em reais, a menos que a pessoa peça. */
import { BONE, Cap, CORAL, DEEP, GREEN, INK, MINT, money, monthName } from "@/components/recap/parts";
import type { Recap } from "./recap";
import { HALF, PIECES, piecePath } from "./spaceMorph";

const W = 1080, H = 1920, M = 56, GAP = 20;
type Tile = { bg: string; fg: string; label: string; big: string; note?: string; draw?: "bars" | "heart" };

const tilesOf = (r: Recap, values: boolean): Tile[] => {
  const t: Tile[] = [];
  const { most } = r.spent;
  if (most) t.push({ bg: INK, fg: BONE, label: values ? "Gastos do ano" : "Mês mais caro", big: values ? money(r.spent.total) : Cap(monthName(most.month)), note: values ? `Mês mais caro: ${monthName(most.month)}` : undefined, draw: "bars" });
  if (r.saved && r.saved.total > 0) t.push({ bg: BONE, fg: INK, label: "Sobrou", big: values ? money(r.saved.total) : `${r.saved.pct}%`, note: values ? `${r.saved.pct}% da renda` : "da renda" });
  if (r.subs.count) t.push({ bg: DEEP, fg: BONE, label: "Assinaturas", big: values ? money(r.subs.total) : String(r.subs.count), note: `Maior: ${r.subs.top[0].name}` });
  if (r.invested && r.invested.total > 0) {
    const grew = r.invested.from > 0 ? Math.round((r.invested.to / r.invested.from - 1) * 100) : null;
    if (values) t.push({ bg: MINT, fg: INK, label: "Investiu", big: money(r.invested.total), note: grew && grew > 0 ? `Carteira ${grew}% maior` : undefined });
    else if (grew && grew > 0) t.push({ bg: MINT, fg: INK, label: "Carteira", big: `+${grew}%`, note: "no ano" });
  }
  if (r.dreams) t.push({ bg: CORAL, fg: INK, label: "Sonhos do Couple", big: values ? money(r.dreams.total) : String(r.dreams.list.length), note: values ? "guardados a dois" : r.dreams.list.length === 1 ? "sonho com dinheiro guardado" : "sonhos com dinheiro guardado", draw: "heart" });
  else if (r.purchases) t.push({ bg: BONE, fg: INK, label: "Compras online", big: values ? money(r.purchases.total) : String(r.purchases.count), note: `Mais em ${r.purchases.stores[0].store}` });
  return t.slice(0, 5);
};

export const mark = (c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, p: 0 | 1 = 0) => {
  c.save(); c.translate(x, y); c.scale(size / (HALF * 2), size / (HALF * 2));
  c.fillStyle = c.strokeStyle = color; c.lineWidth = 0.8;
  for (const k of PIECES) { const d = new Path2D(piecePath(k, p)); c.fill(d); if (p) c.stroke(d); }
  c.restore();
};
/** Escreve em uma linha, diminuindo a letra até caber. */
export const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, weight: number, width: number, spacing = -0.02) => {
  let px = size;
  const set = () => { c.font = `${weight} ${px}px Outfit, Figtree, sans-serif`; c.letterSpacing = `${(px * spacing).toFixed(2)}px`; };
  set();
  while (px > 18 && c.measureText(s).width > width) { px -= 2; set(); }
  c.fillText(s, x, y);
  return px;
};

export const drawPoster = async (r: Recap, name: string, values: boolean, host: string): Promise<Blob> => {
  // O canvas não espera a fonte: sem isso a primeira imagem sai com a letra errada.
  await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px Outfit`, "2027 +Ctrl").catch(() => [])));
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.textBaseline = "alphabetic";
  c.fillStyle = GREEN; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, 520); c.rotate(Math.PI / 9); mark(c, 0, 0, 1500, "#17B577"); c.restore();

  mark(c, M + 30, 112, 60, INK);
  c.fillStyle = INK;
  text(c, "MaisCtrl", M + 78, 130, 50, 700, 400);
  c.textAlign = "right"; text(c, name ? `O ano de ${name}` : "Meu ano", W - M, 128, 40, 600, 480); c.textAlign = "left";

  // O ano ocupa a largura toda.
  const year = String(r.year);
  const ink = (px: number) => { c.font = `800 ${px}px Outfit, sans-serif`; c.letterSpacing = `${-px * 0.06}px`; const m = c.measureText(year); return { left: m.actualBoundingBoxLeft, width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, cap: m.actualBoundingBoxAscent }; };
  const { left, cap } = ink((400 * (W - M * 2)) / ink(400).width);
  c.fillText(year, M + left, 200 + cap);

  const tiles = tilesOf(r, values);
  const top = 200 + cap + 56, bottom = H - 128;
  const pairs = Math.ceil((tiles.length - 1) / 2);
  const first = pairs ? (bottom - top - GAP * pairs) * (pairs === 1 ? 0.56 : 0.4) : bottom - top;
  const rest = pairs ? (bottom - top - first - GAP * pairs) / pairs : 0;
  const half = (W - M * 2 - GAP) / 2;

  tiles.forEach((t, i) => {
    const row = Math.floor((i - 1) / 2);
    const alone = i > 0 && i === tiles.length - 1 && (i - 1) % 2 === 0;
    const w = i === 0 || alone ? W - M * 2 : half;
    const h = i === 0 ? first : rest;
    const x = i === 0 || (i - 1) % 2 === 0 ? M : M + half + GAP;
    const y = i === 0 ? top : top + first + GAP + row * (rest + GAP);
    c.save();
    c.beginPath(); c.roundRect(x, y, w, h, [76, 22, 76, 22]); c.fillStyle = t.bg; c.fill(); c.clip();
    if (t.draw === "bars") {
      const max = Math.max(...r.months.map((m) => m.spent), 1), n = r.months.length, bw = (w - 88 - (n - 1) * 12) / n;
      r.months.forEach((m, k) => {
        const bh = Math.max(10, (m.spent / max) * h * (t.note ? 0.36 : 0.44));
        c.fillStyle = m.month === r.spent.most?.month ? GREEN : "#2B2B2B";
        c.beginPath(); c.roundRect(x + 44 + k * (bw + 12), y + h - bh, bw, bh + 30, [bw * 0.42, bw * 0.14, 0, 0]); c.fill();
      });
    }
    if (t.draw === "heart") mark(c, x + w - 60, y + h - 40, Math.min(h, 330) * 0.95, "#FF7A61", 1);
    c.fillStyle = t.fg;
    text(c, t.label, x + 44, y + 76, 38, 600, w - 88);
    if (i === 0) {
      const size = text(c, t.big, x + 40, y + 76 + 130, 150, 800, w - 88, -0.045);
      if (t.note) { c.globalAlpha = 0.7; text(c, t.note, x + 44, y + 76 + 130 + Math.min(58, size * 0.5), 34, 600, w - 88); }
    } else {
      if (t.note) { c.globalAlpha = 0.78; text(c, t.note, x + 44, y + h - 44, 33, 600, w - 88); c.globalAlpha = 1; }
      text(c, t.big, x + 40, y + h - (t.note ? 100 : 50), Math.min(150, h * 0.46), 800, w - 84, -0.045);
    }
    c.restore();
  });

  c.fillStyle = INK; c.textAlign = "center";
  text(c, host, W / 2, H - 54, 38, 600, W - M * 2, 0);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("imagem"))), "image/png"));
};
