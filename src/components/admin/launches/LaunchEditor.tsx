import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { timeMask, timeOk } from "@/components/couple/parts";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { LaunchArticle } from "@/components/news/LaunchArticle";
import { LaunchDeck } from "@/components/news/LaunchDeck";
import { LaunchModal } from "@/components/news/LaunchModal";
import { NOTE, toneVars, when } from "@/components/news/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { clearNewsImages, saveLaunch, uploadNewsImage } from "@/hooks/useLaunches";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { imagesOf, inLang, MAX_CHAPTERS, missing, statusOf, TONES, type Audience, type Chapter, type Launch, type NoteKind, type Tone } from "@/lib/launches";
import { ChapterEditor, swap } from "./ChapterEditor";
import { Choice, ImageDrop, Panel, Scaled, TextField } from "./fields";

const TONE_NAME: Record<Tone, string> = { mint: "Verde", salmon: "Salmão", cream: "Creme", wine: "Vinho" };
const AUDIENCES: { value: Audience; label: string }[] = [{ value: "all", label: "Todos" }, { value: "couple", label: "Quem tem Couple" }, { value: "premium", label: "+Premium" }, { value: "free", label: "Quem não é +Premium" }];
const KINDS = (["new", "improvement", "fix"] as NoteKind[]).map((value) => ({ value, label: NOTE[value] }));
type View = "modal" | "page" | "phone";
const VIEWS: { value: View; label: string }[] = [{ value: "modal", label: "Modal" }, { value: "page", label: "Página" }, { value: "phone", label: "Celular" }];
const pad = (n: number) => String(n).padStart(2, "0");
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Editor de um lançamento. O rascunho se salva sozinho; o que já está no ar só muda no botão. */
export const LaunchEditor = ({ initial, onBack }: { initial: Launch; onBack: () => void }) => {
  const [l, setL] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const [on, setOn] = useState<number | null>(initial.chapters.length ? 0 : null);
  const [english, setEnglish] = useState(false);
  const [view, setView] = useState<View>("modal");
  const [slide, setSlide] = useState(0);
  const [uploading, setUploading] = useState<string | null>(null);
  const [testing, setTesting] = useState<Launch | null>(null);
  const [issues, setIssues] = useState<string[]>([]);
  const [plan, setPlan] = useState({ open: false, day: "", time: "09:00", error: "" });
  const confirm = useConfirm();
  const { toast } = useToast();
  const status = statusOf(l), dirty = JSON.stringify(l) !== saved, preview = inLang(l, english);
  const set = (p: Partial<Launch>) => { setL((x) => ({ ...x, ...p })); setIssues([]); };
  const setChapter = (id: string, change: (c: Chapter) => Chapter) => { setL((x) => ({ ...x, chapters: x.chapters.map((c) => (c.id === id ? change(c) : c)) })); setIssues([]); };

  // Um salvamento de cada vez, na ordem.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const save = useCallback((next: Launch) => {
    const run = queue.current.then(async () => {
      setState("saving");
      try { await saveLaunch(next); setSaved(JSON.stringify(next)); setState("idle"); return true; } catch { setState("error"); return false; }
    });
    queue.current = run;
    return run;
  }, []);
  useEffect(() => {
    if (!dirty || l.published) return;
    const t = window.setTimeout(() => void save(l), 900);
    return () => window.clearTimeout(t);
  }, [l, dirty, save]);
  // Trocar de aba do admin ou fechar a janela não perde o rascunho.
  const last = useRef({ l, dirty });
  last.current = { l, dirty };
  useEffect(() => {
    const stay = (e: BeforeUnloadEvent) => { if (last.current.dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", stay);
    return () => { window.removeEventListener("beforeunload", stay); if (last.current.dirty && !last.current.l.published) void saveLaunch(last.current.l).catch(() => undefined); };
  }, []);

  const failed = () => toast({ title: "Não salvou", description: "Confira a internet e tente de novo.", variant: "destructive" });
  const leave = async () => {
    if (dirty && l.published && !(await confirm({ title: "Sair sem salvar?", description: "As mudanças deste lançamento ainda não foram para o ar.", confirmLabel: "Sair sem salvar", cancelLabel: "Continuar editando" }))) return;
    if (dirty && !l.published && !(await save(l))) return failed();
    last.current.dirty = false;
    if (!uploading) void clearNewsImages(l.id, [...imagesOf(JSON.parse(l.published ? saved : JSON.stringify(l)) as Launch)]).catch(() => undefined);
    onBack();
  };
  const ready = () => { const list = uploading ? ["Espere a imagem terminar de enviar."] : missing(l); setIssues(list); return !list.length; };
  const put = async (next: Launch, done: string) => { if (!(await save(next))) return failed(); setL(next); toast({ title: done }); };
  const who = AUDIENCES.find((a) => a.value === l.audience)!.label;
  const launchNow = async () => {
    if (!ready()) return;
    const where = l.showModal ? `O modal abre na próxima visita de cada pessoa (${who}).${l.showPage ? " Ele também entra na página Novidades." : ""}` : "Ele entra na página Novidades, sem modal.";
    if (await confirm({ title: `Lançar ${l.title} agora?`, description: where, confirmLabel: "Lançar", danger: false })) await put({ ...l, published: true, at: new Date().toISOString() }, "Lançamento no ar");
  };
  const schedule = async () => {
    const at = new Date(`${plan.day}T${plan.time.padStart(5, "0")}:00`);
    if (!plan.day || !plan.time || !timeOk(plan.time) || Number.isNaN(at.getTime())) return setPlan((p) => ({ ...p, error: "Escolha o dia e a hora." }));
    if (at.getTime() < Date.now() + 60_000) return setPlan((p) => ({ ...p, error: "Escolha um horário que ainda não passou." }));
    setPlan((p) => ({ ...p, open: false, error: "" }));
    if (ready()) await put({ ...l, published: true, at: at.toISOString() }, `Agendado para ${when(at.toISOString())}`);
  };
  const pull = async () => {
    if (status === "live" && !(await confirm({ title: `Tirar ${l.title} do ar?`, description: "Ele sai da página e do modal e volta a ser rascunho.", confirmLabel: "Tirar do ar" }))) return;
    await put({ ...l, published: false }, status === "live" ? "Fora do ar" : "Agendamento cancelado");
  };

  const upload = async (key: string, file: File, done: (url: string) => void) => {
    setUploading(key);
    try { done(await uploadNewsImage(l.id, file)); } catch { toast({ title: "A imagem não foi enviada", description: "Use uma imagem PNG, JPG ou WebP e tente de novo.", variant: "destructive" }); }
    setUploading(null);
  };
  const addChapter = () => { const id = crypto.randomUUID(); set({ chapters: [...l.chapters, { id, title: "", text: "", image: null, link: null, cta: "", steps: [] }] }); setOn(l.chapters.length); setSlide(l.chapters.length + 1); };
  const move = (i: number, to: number) => { set({ chapters: swap(l.chapters, i, to) }); setOn(to); setSlide(to + 1); };

  const deck = <LaunchDeck launch={preview} slide={slide} onSlide={setSlide} onClose={() => setSlide(0)} onOpen={() => undefined} onAll={() => setView("page")} />;
  return (
    <div className="mx-auto max-w-[1340px] space-y-5 pb-10" style={toneVars(l.tone)}>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Voltar para a lista" onClick={() => void leave()}><ArrowLeft className="h-5 w-5" /></Button>
        <div className="mr-auto min-w-0">
          <h1 className="truncate text-[24px] font-semibold tracking-tight">{l.title || "Novo lançamento"}</h1>
          <p className="text-sm text-muted-foreground" role="status">
            {state === "saving" ? "Salvando" : state === "error" ? "Não salvou" : dirty ? (l.published ? "Mudanças ainda fora do ar" : "Salvando") : status === "draft" ? (l.title || l.chapters.length ? "Rascunho salvo" : "Rascunho novo") : status === "scheduled" ? `Agendado para ${when(l.at)}` : "No ar"}
            {state === "error" && <button type="button" className="ml-2 font-medium text-foreground underline underline-offset-4" onClick={() => void save(l)}>Tentar de novo</button>}
          </p>
        </div>
        <Button variant="secondary" onClick={() => setTesting(preview)}>Testar em mim</Button>
        {l.published ? (
          <>
            <Button variant="secondary" onClick={() => void pull()}>{status === "live" ? "Tirar do ar" : "Cancelar agendamento"}</Button>
            <Button disabled={!dirty || state === "saving"} onClick={() => { if (ready()) void put(l, "Mudanças no ar"); }}>Salvar mudanças</Button>
          </>
        ) : (
          <>
            <Popover open={plan.open} onOpenChange={(open) => setPlan((p) => ({ ...p, open, error: "", day: p.day || localDay(new Date(Date.now() + 86_400_000)) }))}>
              <PopoverTrigger asChild><Button variant="secondary">Agendar</Button></PopoverTrigger>
              <PopoverContent align="end" className="w-[300px] space-y-4 rounded-3xl p-5">
                <div className="space-y-2"><Label htmlFor="lp-day">Dia</Label><DateInput id="lp-day" aria-label="Dia do lançamento" min={localDay(new Date())} value={plan.day} onChange={(e) => setPlan((p) => ({ ...p, day: e.target.value, error: "" }))} /></div>
                <div className="space-y-2"><Label htmlFor="lp-time">Hora</Label><Input id="lp-time" inputMode="numeric" maxLength={5} placeholder="09:00" value={plan.time} onChange={(e) => setPlan((p) => ({ ...p, time: timeMask(e.target.value), error: "" }))} /></div>
                {plan.error && <p role="alert" className="text-sm text-destructive">{plan.error}</p>}
                <Button className="w-full" onClick={() => void schedule()}>Agendar</Button>
              </PopoverContent>
            </Popover>
            <Button onClick={() => void launchNow()}>Lançar</Button>
          </>
        )}
      </div>
      {issues.length > 0 && <div role="alert" className="rounded-3xl bg-destructive/15 p-5"><p className="font-semibold">Falta pouco para lançar</p><ul className="mt-1 text-sm">{issues.map((x) => <li key={x}>{x}</li>)}</ul></div>}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_480px]">
        <div className="space-y-4">
          <Choice label="Idioma dos textos" value={english ? "en" : "pt"} onChange={(v) => setEnglish(v === "en")} options={[{ value: "pt", label: "Português" }, { value: "en", label: "Inglês" }]} />
          {english && <p className="text-sm text-muted-foreground">Quem usa o site em inglês vê estes textos. O que ficar vazio aparece em português.</p>}
          <Panel title="Capa">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
              <TextField id="l-title" label="Nome" max={60} pt={l.title} en={l.titleEn} english={english} onPt={(title) => set({ title })} onEn={(titleEn) => set({ titleEn })} />
              <div className="space-y-2"><Label htmlFor="l-version">Versão</Label><Input id="l-version" maxLength={20} value={l.version} onChange={(e) => set({ version: e.target.value })} /></div>
            </div>
            <TextField id="l-text" label="Frase" area max={400} pt={l.description} en={l.descriptionEn} english={english} onPt={(description) => set({ description })} onEn={(descriptionEn) => set({ descriptionEn })} />
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-3">
                <Label>Cor</Label>
                <div role="radiogroup" aria-label="Cor" className="flex gap-3">
                  {(Object.keys(TONES) as Tone[]).map((t) => <button key={t} type="button" role="radio" aria-checked={l.tone === t} aria-label={TONE_NAME[t]} title={TONE_NAME[t]} onClick={() => set({ tone: t })} className={cn("h-10 w-10 rounded-full transition-shadow", l.tone === t && "ring-2 ring-foreground ring-offset-4 ring-offset-card")} style={{ background: TONES[t].bg }} />)}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {l.cover && <Button type="button" variant="ghost" onClick={() => set({ cover: null })}>Usar a da primeira parte</Button>}
                <ImageDrop small label={l.cover ? "Trocar imagem da capa" : "Imagem própria na capa"} busy={uploading === "cover"} onFile={(f) => void upload("cover", f, (cover) => set({ cover }))} />
              </div>
            </div>
          </Panel>

          <Panel title="O que chegou" hint="Cada parte vira uma tela do modal e um capítulo da página.">
            <ul className="grid gap-2">
              {l.chapters.map((c, i) => {
                const open = on === i;
                return (
                  <li key={c.id} className={cn("rounded-2xl transition-colors", open ? "bg-secondary/40" : "bg-secondary")}>
                    <div className="flex items-center gap-1 p-2">
                      <button type="button" aria-expanded={open} onClick={() => { setOn(open ? null : i); if (!open) setSlide(i + 1); }} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left">
                        {c.image ? <img src={c.image} alt="" className="h-14 w-[84px] shrink-0 rounded-xl object-cover object-left-top" /> : <span className="grid h-14 w-[84px] shrink-0 place-items-center rounded-xl bg-background/60"><ImageIcon className="h-5 w-5 text-muted-foreground" /></span>}
                        <span className="min-w-0"><span className="block truncate font-semibold">{c.title || "Parte sem nome"}</span><span className="block text-sm text-muted-foreground">{c.steps.length === 1 ? "1 passo" : `${c.steps.length} passos`}</span></span>
                      </button>
                      <Button type="button" size="icon" variant="ghost" aria-label={`Subir ${c.title || "parte"}`} disabled={!i} onClick={() => move(i, i - 1)}><ChevronUp className="h-4 w-4" /></Button>
                      <Button type="button" size="icon" variant="ghost" aria-label={`Descer ${c.title || "parte"}`} disabled={i === l.chapters.length - 1} onClick={() => move(i, i + 1)}><ChevronDown className="h-4 w-4" /></Button>
                      <Button type="button" size="icon" variant="ghost" aria-label={`Excluir ${c.title || "parte"}`} onClick={async () => { if ((c.title || c.image || c.steps.length) && !(await confirm({ title: `Excluir ${c.title || "esta parte"}?`, description: "Os textos e os passos dela saem do lançamento.", confirmLabel: "Excluir" }))) return; set({ chapters: l.chapters.filter((x) => x.id !== c.id) }); setOn(null); setSlide(0); }}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                    {open && <div className="p-3 pt-2 sm:p-4 sm:pt-2"><ChapterEditor chapter={c} english={english} busy={uploading === c.id} onChange={(next) => { setIssues([]); setChapter(c.id, () => next); }} onImage={(f, step) => void upload(c.id, f, (image) => setChapter(c.id, (x) => (step === undefined ? { ...x, image } : { ...x, steps: x.steps.map((s, k) => (k === step ? { ...s, image } : s)) })))} /></div>}
                  </li>
                );
              })}
            </ul>
            {l.chapters.length < MAX_CHAPTERS && <Button type="button" variant="secondary" onClick={addChapter}><Plus className="mr-2 h-4 w-4" />Adicionar parte</Button>}
          </Panel>

          <Panel title="Também mudou" hint="Mudanças menores, em uma linha cada. Aparecem só na página.">
            {l.notes.map((n, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[150px_minmax(0,1fr)_auto]">
                <HeroSelect aria-label="Tipo" value={n.kind} options={KINDS} onChange={(kind) => set({ notes: l.notes.map((x, k) => (k === i ? { ...x, kind: kind as NoteKind } : x)) })} />
                <Input className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto" aria-label="O que mudou" maxLength={200} placeholder={english ? n.text : "Ex.: O mapa abre mais rápido"} value={english ? n.en ?? "" : n.text} onChange={(e) => set({ notes: l.notes.map((x, k) => (k === i ? { ...x, [english ? "en" : "text"]: e.target.value } : x)) })} />
                <Button type="button" size="icon" variant="ghost" aria-label="Excluir mudança" onClick={() => set({ notes: l.notes.filter((_, k) => k !== i) })}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            {l.notes.length < 40 && <Button type="button" variant="secondary" onClick={() => set({ notes: [...l.notes, { kind: "new", text: "" }] })}><Plus className="mr-2 h-4 w-4" />Adicionar mudança</Button>}
          </Panel>

          <Panel title="Como lançar">
            <label className="flex items-center justify-between gap-4"><span><span className="block font-medium">Abrir o modal no painel</span><span className="block text-sm text-muted-foreground">Uma vez para cada pessoa que já tinha conta no dia do lançamento.</span></span><Switch checked={l.showModal} onCheckedChange={(showModal) => set({ showModal })} /></label>
            {l.showModal && <Choice label="Quem recebe o modal" value={l.audience} options={AUDIENCES} onChange={(audience) => set({ audience })} />}
            <label className="flex items-center justify-between gap-4"><span><span className="block font-medium">Mostrar na página Novidades</span><span className="block text-sm text-muted-foreground">Fica no topo, com link próprio.</span></span><Switch checked={l.showPage} onCheckedChange={(showPage) => set({ showPage })} /></label>
          </Panel>
        </div>

        <aside className="space-y-3 xl:sticky xl:top-20" aria-label="Prévia">
          <Choice label="Prévia" value={view} options={VIEWS} onChange={(v) => setView(v)} />
          {view === "modal" ? <Scaled w={1040} h={600}>{deck}</Scaled>
            : view === "phone" ? <div className="mx-auto max-w-[350px]"><Scaled w={390} h={690}>{deck}</Scaled></div>
              : <div className="overflow-hidden rounded-3xl"><Scaled w={1000} h={1250}><div className="nw h-full overflow-y-auto bg-[#0A0A0A]"><div className="nw-list"><LaunchArticle id="previa" launch={preview} preview /></div></div></Scaled></div>}
          <p className="text-sm text-muted-foreground">Prévia do que a pessoa vai ver. Ninguém recebe nada até você lançar.</p>
        </aside>
      </div>
      <LaunchModal test launch={testing} onClose={() => setTesting(null)} />
    </div>
  );
};
