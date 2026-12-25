import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { Slider } from "@heroui/react";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { COUPLE_SECTIONS, SECTIONS, type Section } from "@/components/dashboard/shell/sections";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { Camera } from "@/components/news/parts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { MAX_STEPS, STEP_TEXT, type Chapter, type Step } from "@/lib/launches";
import { ImageDrop, TextField } from "./fields";

const TEAM = ["team", "site-management", "live-chat", "support-admin"];
const SCREENS: { value: string; label: string; button: string }[] = [
  ...Object.values(SECTIONS as Record<string, Section>).filter((s) => !TEAM.includes(s.key)).map((s) => ({ value: s.path, label: s.label, button: `Abrir ${s.label}` })),
  ...Object.values(COUPLE_SECTIONS as Record<string, Section>).map((s) => ({ value: s.path, label: `Couple: ${s.label}`, button: `Abrir ${s.label}` })),
  { value: "/pricing", label: "Planos", button: "Ver planos" }, { value: "/download", label: "Baixar para Android", button: "Baixar o app" },
];
const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10;
export const swap = <T,>(list: T[], a: number, b: number) => { const next = [...list]; if (b < 0 || b >= list.length) return next; [next[a], next[b]] = [next[b], next[a]]; return next; };

/** Uma parte do lançamento: textos, imagem, botão e os passos. Cada passo marca um ponto na imagem da parte ou em uma só dele. */
export const ChapterEditor = ({ chapter: c, english, busy, onChange, onImage }: { chapter: Chapter; english: boolean; busy: boolean; onChange: (c: Chapter) => void; onImage: (f: File, step?: number) => void }) => {
  const [on, setOn] = useState(0);
  // -1: a imagem da parte, sem nenhum passo aberto.
  const at = Math.min(on, c.steps.length - 1), step: Step | undefined = c.steps[at], shown = step?.image ?? c.image;
  const set = (p: Partial<Chapter>) => onChange({ ...c, ...p });
  const setStep = (i: number, p: Partial<Step>) => set({ steps: c.steps.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const spot = (e: { clientX: number; clientY: number }, el: HTMLElement) => { const b = el.getBoundingClientRect(); return { x: clamp(((e.clientX - b.left) / b.width) * 100), y: clamp(((e.clientY - b.top) / b.height) * 100) }; };
  const add = (p: { x: number; y: number }) => {
    if (c.steps.length >= MAX_STEPS) return;
    setOn(c.steps.length);
    set({ steps: [...c.steps, { title: "", text: "", z: 1.8, ...(step?.image && { image: step.image }), ...p }] });
    window.setTimeout(() => document.getElementById("ls-title")?.focus(), 60);
  };
  const drag = (e: PointerEvent<HTMLButtonElement>, i: number) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) setStep(i, spot(e, e.currentTarget.parentElement!)); };
  const nudge = (e: KeyboardEvent, i: number) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    setStep(i, { x: clamp(c.steps[i].x + d[0]), y: clamp(c.steps[i].y + d[1]) });
  };
  const screens = c.link && !SCREENS.some((s) => s.value === c.link) ? [{ value: c.link, label: c.link, button: "Abrir" }, ...SCREENS] : SCREENS;

  return (
    <div className="space-y-4">
      <TextField id="lc-title" label="Nome da parte" max={60} pt={c.title} en={c.en?.title} english={english} onPt={(title) => set({ title })} onEn={(title) => set({ en: { ...c.en, title } })} />
      <TextField id="lc-text" label="O que ela faz" area max={400} pt={c.text} en={c.en?.text} english={english} onPt={(text) => set({ text })} onEn={(text) => set({ en: { ...c.en, text } })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>O botão abre</Label>
          <HeroSelect aria-label="O botão abre" value={c.link ?? "none"} options={[{ value: "none", label: "Sem botão" }, ...screens]}
            onChange={(v) => { const s = screens.find((x) => x.value === v), old = screens.find((x) => x.value === c.link)?.button; set({ link: s ? v : null, cta: s && (!c.cta || c.cta === old) ? s.button : c.cta }); }} />
        </div>
        {c.link && <TextField id="lc-cta" label="Texto do botão" max={40} pt={c.cta} en={c.en?.cta} english={english} onPt={(cta) => set({ cta })} onEn={(cta) => set({ en: { ...c.en, cta } })} />}
      </div>

      {!c.image ? <ImageDrop label="Escolher a imagem da tela" busy={busy} onFile={(f) => onImage(f)} /> : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{c.steps.length >= MAX_STEPS ? `Já tem ${MAX_STEPS} passos, o máximo.` : `Toque na imagem para marcar o passo ${c.steps.length + 1}. Arraste o número para ajustar.`}</p>
            <ImageDrop small label="Trocar imagem da parte" busy={busy} onFile={(f) => onImage(f)} />
          </div>
          {c.steps.length > 0 && (
            <div role="group" aria-label="O que aparece na imagem" className="flex flex-wrap gap-2">
              {[-1, ...c.steps.keys()].map((i) => (
                <button key={i} type="button" aria-pressed={i === at} aria-label={i < 0 ? undefined : `Abrir o passo ${i + 1}`} onClick={() => setOn(i)}
                  className={cn("h-9 min-w-9 rounded-full px-3.5 text-sm font-medium transition-colors", i === at ? "bg-foreground text-background" : "bg-secondary hover:bg-secondary/70")}>{i < 0 ? "Imagem da parte" : i + 1}</button>
              ))}
            </div>
          )}
          <div className={cn("relative select-none overflow-hidden rounded-2xl", c.steps.length < MAX_STEPS && "cursor-crosshair")} onClick={(e) => { if (e.target instanceof HTMLImageElement) add(spot(e, e.currentTarget)); }}>
            <img src={shown!} alt="" draggable={false} className="block w-full" />
            {c.steps.map((s, i) => (s.image ?? c.image) === shown && (
              <button key={i} type="button" aria-label={`Passo ${i + 1}: ${s.title || "sem nome"}. Use as setas para mover.`} aria-pressed={i === at}
                className={cn("absolute -m-[15px] h-[30px] w-[30px] cursor-grab touch-none rounded-full text-sm font-bold shadow-lg outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-white active:cursor-grabbing", i === at ? "ring-4 ring-white/80" : "opacity-85")}
                style={{ left: `${s.x}%`, top: `${s.y}%`, background: "var(--a)", color: "var(--ai)" }}
                onPointerDown={(e) => { setOn(i); e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => drag(e, i)} onKeyDown={(e) => nudge(e, i)} onFocus={() => setOn(i)}>{i + 1}</button>
            ))}
          </div>
          {step && (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl bg-secondary/60 p-4 lg:grid-cols-[minmax(0,1fr)_240px] xl:grid-cols-1 2xl:grid-cols-[minmax(0,1fr)_240px]">
              <div className="space-y-4">
                <div className="flex items-center gap-1">
                  <p className="mr-auto font-semibold">{`Passo ${at + 1}`}</p>
                  <Button type="button" size="icon" variant="ghost" aria-label="Mover para antes" disabled={!at || busy} onClick={() => { set({ steps: swap(c.steps, at, at - 1) }); setOn(at - 1); }}><ChevronUp className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="ghost" aria-label="Mover para depois" disabled={at === c.steps.length - 1 || busy} onClick={() => { set({ steps: swap(c.steps, at, at + 1) }); setOn(at + 1); }}><ChevronDown className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="ghost" aria-label="Excluir passo" disabled={busy} onClick={() => { set({ steps: c.steps.filter((_, k) => k !== at) }); setOn(Math.max(0, at - 1)); }}><Trash2 className="h-4 w-4" /></Button>
                </div>
                <TextField id="ls-title" label="O que fazer" max={60} pt={step.title} en={step.en?.title} english={english} onPt={(title) => setStep(at, { title })} onEn={(title) => setStep(at, { en: { ...step.en, title } })} />
                <TextField id="ls-text" label="Explicação" area max={STEP_TEXT} pt={step.text} en={step.en?.text} english={english} onPt={(text) => setStep(at, { text })} onEn={(text) => setStep(at, { en: { ...step.en, text } })} />
              </div>
              <div className="space-y-3">
                <div className="nw overflow-hidden rounded-xl"><Camera key={shown} image={shown} alt="" x={step.x} y={step.y} z={step.z} pin={at + 1} /></div>
                <Label>Aproximação</Label>
                <Slider aria-label="Aproximação" minValue={1} maxValue={3} step={0.1} value={step.z} onChange={(v) => setStep(at, { z: Array.isArray(v) ? v[0] : v })}>
                  <Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track>
                </Slider>
                <ImageDrop small label={step.image ? "Trocar imagem do passo" : "Imagem só deste passo"} busy={busy} onFile={(f) => onImage(f, at)} />
                {step.image && <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={() => setStep(at, { image: undefined })}>Usar a imagem da parte</Button>}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
