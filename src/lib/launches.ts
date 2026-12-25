/** Novidades: um lançamento por linha da tabela changelog. Contas puras, sem tela. */
export type Tone = "mint" | "salmon" | "cream" | "wine";
export type Audience = "all" | "free" | "premium" | "couple";
export type NoteKind = "new" | "improvement" | "fix";
type Words = { title?: string; text?: string; cta?: string };
/** x e y: ponto da imagem, em % (0 a 100). z: quanto a imagem se aproxima. image: foto só deste passo; sem ela, vale a da parte. */
export type Step = { title: string; text: string; x: number; y: number; z: number; image?: string; en?: Words };
export type Chapter = { id: string; title: string; text: string; image: string | null; link: string | null; cta: string; steps: Step[]; en?: Words };
export type Note = { kind: NoteKind; text: string; en?: string };
export type Launch = {
  id: string; version: string; title: string; description: string; titleEn: string; descriptionEn: string; tone: Tone; cover: string | null;
  chapters: Chapter[]; notes: Note[]; showModal: boolean; showPage: boolean; audience: Audience; published: boolean; at: string;
};

/** bg: cor cheia. ink: texto sobre ela. on: a mesma ideia, legível no fundo preto. */
export const TONES: Record<Tone, { bg: string; ink: string; on: string }> = {
  mint: { bg: "#1FD18A", ink: "#06251A", on: "#1FD18A" },
  salmon: { bg: "#FF8E78", ink: "#2B0B08", on: "#FF8E78" },
  cream: { bg: "#FBF0E1", ink: "#2B0B08", on: "#FBF0E1" },
  wine: { bg: "#8E2A2A", ink: "#FBF0E1", on: "#F2A08F" },
};
export const MAX_STEPS = 6;
export const MAX_CHAPTERS = 8;
export const STEP_TEXT = 300;

const text = (v: unknown, max = 400) => (typeof v === "string" ? v.slice(0, max) : "");
const list = (v: unknown) => (Array.isArray(v) ? v : []).filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
const between = (v: unknown, lo: number, hi: number, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
/** Botão de novidade só leva para dentro do site. */
export const safeLink = (v: unknown): string | null => (typeof v === "string" && v.length <= 200 && /^\/(?![/\\])[^\s\\]*$/.test(v) ? v : null);
/** Imagem do próprio site ou por https. */
export const safeImage = (v: unknown): string | null => (typeof v === "string" && v.length <= 500 && (/^https:\/\/[^\s"'()\\]+$/.test(v) || /^\/(?![/\\])[^\s"'()\\]+$/.test(v)) ? v : null);
const words = (v: unknown): Words | undefined => {
  if (!v || typeof v !== "object") return undefined;
  const w = v as Record<string, unknown>, out: Words = {};
  for (const k of ["title", "text", "cta"] as const) if (text(w[k])) out[k] = text(w[k]);
  return Object.keys(out).length ? out : undefined;
};

/** Linha do banco para lançamento. O que vier torto cai no padrão, nunca quebra a tela. */
export const toLaunch = (r: Record<string, unknown>): Launch => ({
  id: String(r.id ?? ""), version: text(r.version, 20), title: text(r.title, 60), description: text(r.description), titleEn: text(r.title_en, 60), descriptionEn: text(r.description_en),
  tone: typeof r.color === "string" && r.color in TONES ? (r.color as Tone) : "mint", cover: safeImage(r.cover_url),
  chapters: list(r.chapters).slice(0, MAX_CHAPTERS).map((c, i) => ({
    id: text(c.id, 60) || `parte-${i}`, title: text(c.title, 60), text: text(c.text), image: safeImage(c.image), link: safeLink(c.link), cta: text(c.cta, 40), en: words(c.en),
    steps: list(c.steps).slice(0, MAX_STEPS).map((s) => { const image = safeImage(s.image); return { title: text(s.title, 60), text: text(s.text, STEP_TEXT), x: between(s.x, 0, 100, 50), y: between(s.y, 0, 100, 50), z: between(s.z, 1, 3, 1.8), ...(image && { image }), en: words(s.en) }; }),
  })),
  notes: list(r.notes).slice(0, 40).filter((n) => text(n.text)).map((n) => ({ kind: n.kind === "fix" || n.kind === "improvement" ? n.kind : "new", text: text(n.text, 200), en: text(n.en, 200) || undefined })),
  showModal: r.show_modal === true, showPage: r.show_page !== false, audience: r.audience === "free" || r.audience === "premium" || r.audience === "couple" ? r.audience : "all",
  published: r.is_published === true, at: typeof r.published_at === "string" ? r.published_at : new Date(0).toISOString(),
});
export const toRow = (l: Launch) => ({
  version: l.version.trim(), title: l.title.trim(), description: l.description.trim(), title_en: l.titleEn.trim() || null, description_en: l.descriptionEn.trim() || null,
  type: "feature", color: l.tone, cover_url: l.cover, chapters: l.chapters, notes: l.notes.filter((n) => n.text.trim()), show_modal: l.showModal, show_page: l.showPage, audience: l.audience,
  is_published: l.published, published_at: l.at,
});

/** As fotos que vêm com o site existem nos dois idiomas (public/news/pt e /en). */
const shotIn = (src: string | null) => src && src.replace(/^\/news\/pt\//, "/news/en/");
/** Textos em inglês quando existem; o que falta continua em português. */
export const inLang = (l: Launch, en: boolean): Launch => !en ? l : {
  ...l, title: l.titleEn || l.title, description: l.descriptionEn || l.description, cover: shotIn(l.cover),
  chapters: l.chapters.map((c) => ({ ...c, image: shotIn(c.image), title: c.en?.title || c.title, text: c.en?.text || c.text, cta: c.en?.cta || c.cta, steps: c.steps.map((s) => ({ ...s, ...(s.image && { image: shotIn(s.image)! }), title: s.en?.title || s.title, text: s.en?.text || s.text })) })),
  notes: l.notes.map((n) => ({ ...n, text: n.en || n.text })),
};

/** Fim do endereço: /changelog#couple. Vem do nome em português, para o link não mudar com o idioma. */
export const slugOf = (l: Pick<Launch, "id" | "title">) => l.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || l.id;
export const statusOf = (l: Pick<Launch, "published" | "at">, now = Date.now()): "draft" | "scheduled" | "live" => (!l.published ? "draft" : Date.parse(l.at) > now ? "scheduled" : "live");
export const nextVersion = (versions: string[]) => {
  const all = versions.map((v) => /^(\d+)\.(\d+)/.exec(v)).filter((m): m is RegExpExecArray => !!m).map((m) => [Number(m[1]), Number(m[2])]);
  if (!all.length) return "1.0";
  const [a, b] = all.sort((x, y) => y[0] - x[0] || y[1] - x[1])[0];
  return `${a}.${b + 1}`;
};

export type Viewer = { premium: boolean; couple: boolean; since: string };
export const fits = (a: Audience, v: Pick<Viewer, "premium" | "couple">) => a === "all" || (a === "premium" ? v.premium : a === "free" ? !v.premium : v.couple);
/** O modal desta pessoa: só o lançamento mais novo que serve para ela, se ainda não viu e se já tinha conta. */
export const launchFor = (launches: Launch[], seen: string[], v: Viewer, now = Date.now()): Launch | null => {
  const top = launches.filter((l) => l.showModal && statusOf(l, now) === "live" && fits(l.audience, v)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
  return top && !seen.includes(top.id) && Date.parse(top.at) > Date.parse(v.since) ? top : null;
};

type Size = { w: number; h: number };
/** Enquadra a imagem cobrindo a caixa, com o ponto (x, y) o mais no centro possível, sem sobrar borda. */
export const frame = (box: Size, img: Size, x: number, y: number, z: number) => {
  const k = Math.max(box.w / img.w, box.h / img.h) * Math.max(1, z), w = img.w * k, h = img.h * k;
  const left = Math.min(0, Math.max(box.w - w, box.w / 2 - (x / 100) * w)), top = Math.min(0, Math.max(box.h - h, box.h / 2 - (y / 100) * h));
  return { w, h, left, top, pin: { x: left + (x / 100) * w, y: top + (y / 100) * h } };
};

/** O que falta para lançar. Lista vazia: pode. */
export const missing = (l: Launch): string[] => {
  const out: string[] = [];
  if (!l.title.trim()) out.push("Dê um nome ao lançamento.");
  if (!l.version.trim()) out.push("Escreva a versão.");
  if (!l.description.trim()) out.push("Escreva a frase da capa.");
  if (!l.chapters.length && !l.notes.some((n) => n.text.trim())) out.push("Adicione pelo menos uma parte ou uma mudança.");
  if (!l.showModal && !l.showPage) out.push("Escolha onde ele aparece: no modal, na página ou nos dois.");
  if (l.showModal && !l.chapters.length) out.push("O modal precisa de pelo menos uma parte.");
  l.chapters.forEach((c, i) => {
    const name = c.title.trim() || `Parte ${i + 1}`;
    if (!c.title.trim() || !c.text.trim()) out.push(`${name}: falta o nome ou o texto.`);
    if (!c.image) out.push(`${name}: falta a imagem.`);
    if (c.steps.some((s) => !s.title.trim())) out.push(`${name}: tem passo sem nome.`);
    if (c.link && !c.cta.trim()) out.push(`${name}: escreva o texto do botão.`);
  });
  return out;
};
/** Imagens usadas pelo lançamento. */
export const imagesOf = (l: Launch) => [l.cover, ...l.chapters.flatMap((c) => [c.image, ...c.steps.map((s) => s.image)])].filter((x): x is string => !!x);
