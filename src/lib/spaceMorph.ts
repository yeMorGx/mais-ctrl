/**
 * Formas da passagem entre Meu espaço e Couple: as 4 pétalas da logo (public/assets/logo.svg) e o coração cortado
 * nos mesmos 4 pedaços. Os dois têm a mesma sequência de curvas, então dá para ir de um ao outro ponto a ponto.
 * Coordenadas a partir do centro da marca, em unidades da logo (metade = 26,5).
 */
export const HALF = 26.555;

// Um quadrante: ponto inicial + 7 curvas (3 pontos cada). u = para fora na horizontal, v = para fora na vertical.
const PETAL = [
  26.555, 9.975,
  26.555, 19.13, 19.13, 26.555, 9.975, 26.555,
  8.66, 26.555, 7.345, 26.555, 6.03, 26.555,
  2.7, 26.555, 0, 23.855, 0, 20.525,
  0, 14.86, 2.3, 9.73, 6.01, 6.01,
  9.73, 2.3, 14.86, 0, 20.525, 0,
  23.855, 0, 26.555, 2.7, 26.555, 6.03,
  26.555, 7.345, 26.555, 8.66, 26.555, 9.975,
];
const HEART_TOP = [
  27, 10.5,
  27, 18, 21, 24, 13.5, 24,
  10.5, 24, 8, 23, 5.8, 21.2,
  3.4, 19.3, 1.4, 16.9, 0, 14,
  0, 9.33, 0, 4.67, 0, 0,
  6.67, 0, 13.33, 0, 20, 0,
  21.77, 0, 23.53, 0, 25.3, 0,
  26.4, 3.2, 27, 6.8, 27, 10.5,
];
const HEART_BOTTOM = [
  20.5, 7.2,
  17.3, 11, 13, 14.6, 9, 17.9,
  7.53, 19.17, 6.07, 20.43, 4.6, 21.7,
  2.6, 23.5, 1.3, 24.4, 0, 24.4,
  0, 16.27, 0, 8.13, 0, 0,
  6.67, 0, 13.33, 0, 20, 0,
  21.77, 0, 23.53, 0, 25.3, 0,
  24.1, 2.6, 22.4, 5, 20.5, 7.2,
];

/** Os 4 pedaços: lado (x) e se é em cima (-1) ou embaixo (1). */
export const PIECES = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

/** Desenho de um pedaço: p = 0 é a pétala da logo, p = 1 é o pedaço do coração. */
export const piecePath = ([sx, sy]: readonly [number, number], p: number) => {
  const heart = sy < 0 ? HEART_TOP : HEART_BOTTOM;
  const n = PETAL.map((a, i) => ((a + (heart[i] - a) * p) * (i % 2 ? sy : sx)).toFixed(2));
  let d = `M${n[0]} ${n[1]}`;
  for (let i = 2; i < n.length; i += 6) d += `C${n.slice(i, i + 6).join(" ")}`;
  return `${d}Z`;
};

const HEART = "M0,-14C1.4,-16.9 3.4,-19.3 5.8,-21.2C8,-23 10.5,-24 13.5,-24C21,-24 27,-18 27,-10.5C27,-6.8 26.4,-3.2 25.3,0C24.1,2.6 22.4,5 20.5,7.2C17.3,11 13,14.6 9,17.9L4.6,21.7C2.6,23.5 1.3,24.4 0,24.4C-1.3,24.4 -2.6,23.5 -4.6,21.7L-9,17.9C-13,14.6 -17.3,11 -20.5,7.2C-22.4,5 -24.1,2.6 -25.3,0C-26.4,-3.2 -27,-6.8 -27,-10.5C-27,-18 -21,-24 -13.5,-24C-10.5,-24 -8,-23 -5.8,-21.2C-3.4,-19.3 -1.4,-16.9 0,-14Z";
// A estrela de 4 pontas que sobra no meio da logo.
const STAR = "M0,-20.53C0,-9.19 9.19,0 20.53,0C9.19,0 0,9.19 0,20.53C0,9.19 -9.19,0 -20.53,0C-9.19,0 0,-9.19 0,-20.53Z";

/** Do centro até a borda mais próxima de cada forma: define até onde o buraco cresce para abrir a tela toda. */
const INNER = { heart: 13.5, star: 8.4 };
export const holeScale = (shape: "heart" | "star", w: number, h: number) => (Math.hypot(w, h) / 2 / INNER[shape]) * 1.05;

const placed = (shape: "heart" | "star", scale: number, w: number, h: number) =>
  (shape === "heart" ? HEART : STAR).replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${(w / 2 + x * scale).toFixed(1)} ${(h / 2 + y * scale).toFixed(1)}`);

/** Recorte da tela inteira com um buraco (coração ou estrela) no meio. */
export const holeClip = (shape: "heart" | "star", scale: number, w: number, h: number) => `path(evenodd, "M0 0H${w}V${h}H0Z${placed(shape, scale, w, h)}")`;
/** O contrário: só o que está dentro da forma aparece. */
export const shapeClip = (shape: "heart" | "star", scale: number, w: number, h: number) => `path("${placed(shape, scale, w, h)}")`;
