import { joinReadings, pairCounts, readText, type Piece } from "./printText";

/** Lê prints no próprio aparelho. O motor (Tesseract) fica em public/ocr e só é baixado no primeiro uso. */
type Box = { bbox: { x0: number; x1: number; y0: number; y1: number } };
type OcrLine = Box & { text: string; words: (Box & { text: string })[] };
type Worker = {
  setParameters: (p: Record<string, string>) => Promise<unknown>;
  recognize: (image: HTMLCanvasElement, options: object, output: object) => Promise<{ data: { blocks: { paragraphs: { lines: OcrLine[] }[] }[] | null } }>;
  terminate: () => Promise<unknown>;
};
type Engine = { createWorker: (lang: string, oem: number, options: object) => Promise<Worker> };

export const MAX_PRINTS = 4;
/** O arquivo não abriu como imagem. */
export class BadImage extends Error {}

const WIDTH = 1200, MAX_HEIGHT = 5200, TIME = 60_000;

/** Deixa o print em cinza, no tamanho que o OCR lê melhor e com letra escura em fundo claro. */
const prepare = async (file: File) => {
  const img = await createImageBitmap(file).catch(() => { throw new BadImage(); });
  const scale = Math.min(WIDTH / img.width, MAX_HEIGHT / img.height), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height); img.close();
  const px = g.getImageData(0, 0, c.width, c.height), d = px.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; sum += d[i]; }
  if (sum / (d.length / 4) < 110) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
  g.putImageData(px, 0, 0);
  return c;
};

/** Celular antigo não tem SIMD e usa o motor comum. */
const simd = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

const start = async () => {
  const at = new URL(`${import.meta.env.BASE_URL}ocr/`, window.location.origin).href;
  const engine = ((await import(/* @vite-ignore */ `${at}tesseract.esm.min.js`)) as { default: Engine }).default;
  const worker = await engine.createWorker("por", 1, {
    workerPath: `${at}worker.min.js`, workerBlobURL: false, langPath: at.replace(/\/$/, ""),
    corePath: `${at}tesseract-core-${simd() ? "simd-" : ""}lstm.wasm.js`, errorHandler: () => undefined,
  });
  // Texto solto pela tela, sem formar parágrafos.
  await worker.setParameters({ tessedit_pageseg_mode: "11" });
  return worker;
};

const height = (b: Box) => b.bbox.y1 - b.bbox.y0;
/** A altura é a dos números da linha, quando há: é ela que mostra qual é o total. */
const toPieces = (lines: OcrLine[]): Piece[] => lines
  .map((l) => ({ text: l.text.trim(), height: Math.max(0, ...l.words.filter((w) => /\d/.test(w.text)).map(height)) || height(l), y: (l.bbox.y0 + l.bbox.y1) / 2, x0: l.bbox.x0, x1: l.bbox.x1 }));

export const readPrints = async (files: File[], today: string) => {
  const pages = await Promise.all(files.slice(0, MAX_PRINTS).map(prepare));
  let worker: Worker | null = null, timer = 0;
  const slow = new Promise<never>((_, no) => { timer = window.setTimeout(() => no(new Error("demorou")), TIME); });
  const starting = start().then((w) => (worker = w));
  try {
    await Promise.race([starting, slow]);
    const all = [];
    for (const page of pages) {
      const { data } = await Promise.race([worker!.recognize(page, {}, { blocks: true, text: false }), slow]);
      all.push(readText(pairCounts(toPieces((data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)))), today));
    }
    return joinReadings(all);
  } finally {
    clearTimeout(timer);
    starting.then((w) => w.terminate()).catch(() => undefined);
  }
};
