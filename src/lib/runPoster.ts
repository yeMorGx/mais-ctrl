/** Imagem 1080x1920 do dia de trabalho, para postar. Desenhada no aparelho: a foto da pessoa não é enviada para lugar nenhum. */
import { mark, text } from "./recapPoster";
import type { RunDay } from "./runs";
import { dayResult } from "./runs";

const W = 1080, H = 1920, M = 84;
const GREEN = "#1FD18A", AMBER = "#E8C173", BONE = "#F5F3EE", INK = "#0B0B0B";
const ROAD = "M-90 1440C300 1440 430 1350 400 1200S250 960 560 930S930 850 830 700S880 520 1170 540";

export type RunBackground = "escuro" | "foto" | "transparente";
export type RunPosterOptions = { background: RunBackground; photo: HTMLImageElement | null; values: boolean; date: string; host: string };

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const number = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const time = (minutes: number) => { const h = Math.floor(minutes / 60), m = minutes % 60; return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m}min`; };

/** O que vai na imagem. Sem `values`, nada em reais aparece. */
export const posterFacts = (day: RunDay, values: boolean) => {
  const r = dayResult(day), money = values && r.net > 0;
  const facts = [
    r.km && { value: `${number(r.km)} km`, label: "rodados" },
    r.units && { value: String(r.units), label: r.units === 1 ? "entrega" : "entregas" },
    r.minutes && { value: time(r.minutes), label: "na rua" },
  ].filter((f): f is { value: string; label: string } => !!f);
  if (!money) return { hero: facts[0] ?? null, rest: facts.slice(1), r };
  const hero = { value: brl(r.net), label: r.fuelKnown ? "sobraram, já sem o combustível" : "ganhos no dia" };
  return { hero, rest: [...facts, ...(r.perHour ? [{ value: brl(r.perHour), label: "por hora" }] : [])].slice(0, 3), r };
};

const pointsOf = (from: number, to: number) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  el.setAttribute("d", ROAD);
  const length = el.getTotalLength(), at = (part: number) => el.getPointAtLength(100 + (length - 200) * part);
  const n = Math.max(2, Math.round((to - from) * 260));
  return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n));
};

export const drawRun = async (day: RunDay, o: RunPosterOptions): Promise<Blob> => {
  await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px Outfit`, "R$ 0123 +Ctrl").catch(() => [])));
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  const photo = o.background === "foto" ? o.photo : null, clear = o.background === "transparente";
  if (!clear) { c.fillStyle = INK; c.fillRect(0, 0, W, H); }
  if (photo) {
    const k = Math.max(W / photo.naturalWidth, H / photo.naturalHeight), w = photo.naturalWidth * k, h = photo.naturalHeight * k;
    c.drawImage(photo, (W - w) / 2, (H - h) / 2, w, h);
    // Escurece onde vai o texto, para dar leitura em qualquer foto.
    const g = c.createLinearGradient(0, 0, 0, H);
    [[0, 0.72], [0.32, 0.38], [0.6, 0.34], [1, 0.82]].forEach(([at, a]) => g.addColorStop(at, `rgba(0,0,0,${a})`));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  if (clear) { c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 18; }

  const { hero, rest, r } = posterFacts(day, o.values);
  c.textBaseline = "alphabetic"; c.fillStyle = BONE;
  mark(c, M + 30, 142, 60, BONE);
  text(c, "MaisCtrl", M + 78, 160, 50, 700, 400);
  c.textAlign = "right"; text(c, o.date, W - M, 158, 40, 600, 460); c.textAlign = "left";
  if (hero) {
    text(c, hero.value, M - 8, 420, 230, 800, W - M * 2, -0.05);
    c.globalAlpha = 0.78; text(c, hero.label, M, 496, 46, 600, W - M * 2); c.globalAlpha = 1;
  }

  if (r.km) {
    // Bicicleta ou dia sem preço de combustível: estrada toda verde. Dia que não pagou o combustível: toda amarela.
    const part = !r.fuelKnown ? 0 : r.paidKm === null ? 1 : r.paidKm / r.km;
    const line = (from: number, to: number, color: string, width: number, dash: number[] = []) => {
      c.beginPath(); pointsOf(from, to).forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash); c.stroke(); c.setLineDash([]);
    };
    c.lineJoin = "round";
    c.save(); c.shadowColor = "transparent"; line(-0.06, 1.06, clear || photo ? "rgba(0,0,0,.42)" : "#1D1D1D", 150); c.restore();
    if (part < 1) line(part, 1.06, GREEN, 22, [52, 34]);
    if (part > 0) line(-0.06, part, AMBER, 22);
    if (part > 0 && part < 1) {
      const [p] = pointsOf(part, part);
      c.beginPath(); c.arc(p.x, p.y, 36, 0, Math.PI * 2); c.fillStyle = INK; c.fill(); c.strokeStyle = AMBER; c.lineWidth = 16; c.stroke();
      c.fillStyle = AMBER; text(c, `Até o km ${r.paidKm}`, M, 1576, 46, 700, 430);
      c.textAlign = "right"; c.fillStyle = GREEN; text(c, `${number(r.km - r.paidKm!)} km seguintes`, W - M, 1576, 46, 700, 450);
      c.fillStyle = BONE; c.globalAlpha = 0.78; text(c, "o que entrou é meu", W - M, 1626, 36, 600, 450);
      c.textAlign = "left"; text(c, "pagou o combustível", M, 1626, 36, 600, 430); c.globalAlpha = 1;
    }
  }

  const slot = (W - M * 2) / Math.max(rest.length, 2);
  rest.forEach((f, i) => {
    c.fillStyle = BONE; text(c, f.value, M + slot * i, 1764, 66, 700, slot - 28, -0.03);
    c.globalAlpha = 0.78; text(c, f.label, M + slot * i, 1810, 34, 600, slot - 28); c.globalAlpha = 1;
  });
  c.textAlign = "center"; c.fillStyle = BONE; c.globalAlpha = 0.78; text(c, o.host, W / 2, H - 40, 32, 600, W - M * 2, 0); c.globalAlpha = 1;
  // toBlob espera o navegador ficar ocioso e chega a levar 2 segundos; toDataURL sai na hora.
  const raw = atob(canvas.toDataURL("image/png").split(",")[1]);
  return new Blob([Uint8Array.from(raw, (ch) => ch.charCodeAt(0))], { type: "image/png" });
};
