import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ExternalLink, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/cards/CardFields";
import { DateInput } from "@/components/hero/DateInput";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import type { LifeStore } from "@/hooks/useCoupleLife";
import type { CoupleStore } from "@/hooks/useCoupleMoney";
import { useToast } from "@/hooks/use-toast";
import { dreamProgress, type Dream } from "@/lib/couple";
import { cleanUrl, siteOf } from "@/lib/coupleLife";
import { readProduct, type Product } from "@/lib/shareLink";
import { CORAL } from "./CoupleLove";
import { FormDialog, type Save } from "./CoupleDialogs";
import { brl, day, Face, monthName, Panel, PersonPick } from "./parts";
import { PhotoField, type Picked } from "./PhotoField";
import { useNovo } from "./useNovo";

/** A foto começa em preto e branco e ganha cor da esquerda para a direita, na mesma medida da barra logo abaixo. */
const DreamPhoto = ({ src, name, pct }: { src: string; name: string; pct: number }) => {
  const reduce = useReducedMotion();
  const clip = `inset(0 ${100 - pct}% 0 0)`;
  return (
    <div className="relative h-48 overflow-hidden rounded-2xl bg-secondary/60">
      <img src={src} alt={`Foto de ${name}`} className="absolute inset-0 h-full w-full object-cover brightness-[.72] grayscale" />
      <motion.img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" initial={{ clipPath: reduce ? clip : "inset(0 100% 0 0)" }} animate={{ clipPath: clip }} transition={reduce ? { duration: 0 } : { duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
      <span className="absolute bottom-3 left-3 rounded-full bg-black/65 px-3 py-1.5 text-[13px] font-semibold tabular-nums text-white">{Math.floor(pct)}%</span>
    </div>
  );
};

/** Sonhos: quanto já foi guardado, por quem, e quanto falta por mês. */
export const DreamsTab = ({ store, life, today, save }: { store: CoupleStore; life: LifeStore; today: string; save: Save }) => {
  const [form, setForm] = useState<{ editing: Dream | null; from?: Product } | null>(null);
  const [saving, setSaving] = useState<Dream | null>(null);
  useNovo({ sonho: (params) => { const text = params.get("compartilhado"); setForm({ editing: null, from: text ? readProduct(text) : undefined }); } });
  const [history, setHistory] = useState<string | null>(null);
  const confirm = useConfirm();
  const { toast } = useToast();
  /** Foto escolhida direto no cartão, enquanto sobe. */
  const [sending, setSending] = useState<{ id: string; url: string } | null>(null);
  const warn = (title: string) => toast({ title, variant: "destructive" });
  const addPhoto = async (d: Dream, p: Picked) => {
    setSending({ id: d.id, url: p.url });
    try {
      const path = await life.upload(p.blob, "sonho");
      if (!(await save([{ op: "update", in: "dreams", id: d.id, row: { image_url: path } }], "Foto no sonho", { action: "colocou uma foto no sonho", name: d.name }))) void life.dropPhoto(path);
    } catch { warn("Não deu para enviar a foto. Confira a internet e tente de novo."); }
    setSending(null);
  };
  const dreams = store.data.dreams.map((d) => ({ d, p: dreamProgress(d, store.data.contributions, store.pair, today) })).sort((a, b) => Number(a.p.done) - Number(b.p.done));
  const [a, b] = store.people;
  const list = history ? store.data.contributions.filter((c) => c.dream_id === history).sort((x, y) => y.contributed_on.localeCompare(x.contributed_on)) : [];

  return (
    <>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {dreams.map(({ d, p }) => {
          const pct = Math.min(100, (p.saved / Math.max(1, Number(d.target_amount))) * 100);
          const mine = p.saved > 0 ? (p.owner / p.saved) * pct : 0;
          const photo = life.photo(d.image_url);
          return (
            <Panel key={d.id} className="flex flex-col">
              <div className="mb-5">
                {sending?.id === d.id ? <div className="relative h-48 overflow-hidden rounded-2xl"><img src={sending.url} alt="" className="h-full w-full object-cover opacity-50" /><Loader2 className="absolute inset-0 m-auto h-6 w-6 animate-spin" /></div>
                  : photo ? <DreamPhoto src={photo} name={d.name} pct={pct} />
                  : d.image_url ? <div className="h-48 rounded-2xl bg-secondary/60" />
                  : <PhotoField shown={null} alt="" className="h-48" onPick={(x) => addPhoto(d, x)} onError={warn} />}
              </div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><h2 className="truncate text-[18px] font-semibold">{d.name}</h2>
                  <p className={p.late ? "text-[13px] text-warning" : "text-[13px] text-muted-foreground"}>{p.done ? "Conquistado" : p.late ? `O prazo passou em ${day(d.deadline!)}` : d.deadline ? `Até ${monthName(d.deadline, "MMMM 'de' yyyy")}` : "Sem prazo"}</p></div>
                <span className="flex">
                  <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground" aria-label={`Editar ${d.name}`} onClick={() => setForm({ editing: d })}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground" aria-label={`Excluir ${d.name}`} onClick={async () => { if (await confirm({ title: `Excluir "${d.name}"?`, description: "Os aportes registrados também são apagados.", confirmLabel: "Excluir" }) && await save([{ op: "delete", in: "dreams", id: d.id }], "Sonho excluído", { action: "excluiu o sonho", name: d.name })) void life.dropPhoto(d.image_url); }}><Trash2 className="h-4 w-4" /></Button>
                </span>
              </div>
              <p className="mt-5 text-[1.8rem] font-semibold leading-none tracking-tight tabular-nums">{brl(p.saved)}</p>
              <p className="mt-1.5 text-[13.5px] text-muted-foreground">de {brl(Number(d.target_amount))}</p>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${Math.round(pct)}% guardado`}>
                <motion.div style={{ background: CORAL }} initial={false} animate={{ width: `${mine}%` }} transition={{ type: "spring", stiffness: 160, damping: 24 }} />
                <motion.div style={{ background: `${CORAL}80` }} initial={false} animate={{ width: `${pct - mine}%` }} transition={{ type: "spring", stiffness: 160, damping: 24 }} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
                {[[a, p.owner, CORAL], [b, p.partner, `${CORAL}80`]].map(([person, v, color]) => {
                  const who = person as typeof a;
                  return who ? <span key={who.id} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: color as string }} />{who.name} <b className="font-medium tabular-nums">{brl(v as number)}</b></span> : null;
                })}
              </div>
              <p className="mt-4 text-[14px] text-muted-foreground">{p.done ? "Vocês chegaram lá." : p.perMonth ? <>Guardando <b className="font-semibold text-foreground">{brl(p.perMonth)}</b> por mês, dá tempo.</> : <>Faltam <b className="font-semibold text-foreground">{brl(p.missing)}</b>.</>}</p>
              {d.url && <a href={d.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 self-start text-[14px] font-medium text-primary hover:underline">Ver em {siteOf(d.url)}<ExternalLink className="h-3.5 w-3.5" /></a>}
              <div className="mt-auto flex gap-2 pt-5">
                <Button className="flex-1" variant={p.done ? "outline" : "default"} onClick={() => setSaving(d)}>Guardar</Button>
                {p.saved > 0 && <Button variant="outline" onClick={() => setHistory(d.id)}>Aportes</Button>}
              </div>
            </Panel>
          );
        })}
        <button type="button" onClick={() => setForm({ editing: null })} className="group grid min-h-[240px] place-items-center rounded-[20px] border border-dashed border-foreground/15 p-6 transition-colors hover:bg-card">
          <span className="flex flex-col items-center gap-3 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-105"><Plus className="h-5 w-5" /></span>
            <span className="text-[15px] font-semibold">{dreams.length ? "Novo sonho" : "Criar o primeiro sonho"}</span>
            {dreams.length === 0 && <span className="max-w-[240px] text-[13.5px] text-muted-foreground">Uma viagem, a casa, a reserva. Cada um guarda o que puder.</span>}
          </span>
        </button>
      </div>

      <DreamForm life={life} open={!!form} editing={form?.editing ?? null} from={form?.from} onClose={() => setForm(null)} onSave={save} today={today} />
      <SaveForm store={store} dream={saving} today={today} onClose={() => setSaving(null)} onSave={save} />
      <Dialog open={!!history} onOpenChange={(o) => { if (!o) setHistory(null); }}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[420px]">
          <DialogHeader><DialogTitle>Aportes</DialogTitle><DialogDescription>{store.data.dreams.find((d) => d.id === history)?.name}</DialogDescription></DialogHeader>
          {list.length === 0 ? <p className="text-[14px] text-muted-foreground">Nenhum aporte.</p> : (
            <ul className="space-y-1">
              {list.map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-xl py-1.5 pl-1 hover:bg-secondary/40">
                  <Face person={store.person(c.member_id)} size={34} />
                  <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-medium">{store.person(c.member_id)?.name ?? "Alguém"}</span><span className="block text-[12.5px] text-muted-foreground">{day(c.contributed_on)}</span></span>
                  <span className="text-[14.5px] font-semibold tabular-nums">{brl(Number(c.amount))}</span>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" aria-label="Desfazer aporte" onClick={async () => { if (await confirm({ title: "Desfazer este aporte?", description: `${brl(Number(c.amount))} saem do sonho.`, confirmLabel: "Desfazer" })) save([{ op: "delete", in: "contributions", id: c.id }], "Aporte desfeito"); }}><Trash2 className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

const DreamForm = ({ life, open, editing, from, onClose, onSave, today }: { life: LifeStore; open: boolean; editing: Dream | null; from?: Product; onClose: () => void; onSave: Save; today: string }) => {
  const [f, setF] = useState({ name: "", target: "", deadline: "", url: "" });
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setError(null); setPhoto(null); setRemoved(false); setF(editing ? { name: editing.name, target: String(editing.target_amount), deadline: editing.deadline ?? "", url: editing.url ?? "" } : { name: from?.name ?? "", target: from?.price ? String(from.price) : "", deadline: "", url: from?.link ?? "" }); } }, [open, editing, from]);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setError(null); };
  const submit = async () => {
    const target = Number(f.target.replace(",", ".")), url = cleanUrl(f.url);
    if (!f.name.trim()) return setError("Dê um nome ao sonho.");
    if (!(target > 0)) return setError("Informe quanto custa.");
    if (f.url.trim() && !url) return setError("Esse link não parece um site. Copie o endereço inteiro.");
    if (f.deadline && !editing && f.deadline < today) return setError("O prazo precisa ser no futuro.");
    setBusy(true);
    const before = editing?.image_url ?? null;
    let path = removed ? null : before;
    try { if (photo) path = await life.upload(photo.blob, "sonho"); } catch { setBusy(false); return setError("Não deu para enviar a foto. Confira a internet e tente de novo."); }
    const row = { name: f.name.trim().slice(0, 80), target_amount: target, deadline: f.deadline || null, image_url: path, url };
    const ok = await onSave([editing ? { op: "update", in: "dreams", id: editing.id, row } : { op: "insert", in: "dreams", row: { ...row, current_amount: 0 } }], editing ? "Sonho atualizado" : "Sonho criado", { action: editing ? "editou o sonho" : "criou o sonho", name: row.name });
    if (path !== before) void life.dropPhoto(ok ? before : path);
    setBusy(false);
    if (ok) onClose();
  };
  const shown = photo?.url ?? (removed ? null : life.photo(editing?.image_url ?? null));
  return (
    <FormDialog open={open} onClose={onClose} title={editing ? "Editar sonho" : "Novo sonho"} hint="Com um prazo, mostramos quanto guardar por mês. A foto ganha cor conforme vocês guardam." error={error} saving={busy} submit={submit} action={editing ? "Salvar" : "Criar"}>
      <div>
        <PhotoField shown={shown} alt="Foto do sonho" onPick={(p) => { setPhoto(p); setRemoved(false); setError(null); }} onError={setError} />
        {shown && <Button type="button" variant="ghost" size="sm" className="mt-1.5 text-muted-foreground" onClick={() => { setPhoto(null); setRemoved(true); }}>Tirar foto</Button>}
      </div>
      <Field label="Nome" htmlFor="cd-name"><Input id="cd-name" maxLength={80} placeholder="Ex.: Viagem para o Japão" value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quanto custa (R$)" htmlFor="cd-target"><Input id="cd-target" type="number" step="0.01" min={0} placeholder="0,00" value={f.target} onChange={(e) => set({ target: e.target.value })} /></Field>
        <Field label="Prazo (opcional)" htmlFor="cd-deadline"><DateInput id="cd-deadline" aria-label="Prazo" value={f.deadline} onChange={(e) => set({ deadline: e.target.value })} /></Field>
      </div>
      <Field label="Link da loja (opcional)" htmlFor="cd-url"><Input id="cd-url" inputMode="url" maxLength={2000} placeholder="loja.com.br/produto" value={f.url} onChange={(e) => set({ url: e.target.value })} /></Field>
    </FormDialog>
  );
};

const SaveForm = ({ store, dream, today, onClose, onSave }: { store: CoupleStore; dream: Dream | null; today: string; onClose: () => void; onSave: Save }) => {
  const [who, setWho] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (dream) { setWho(store.me?.id ?? null); setAmount(""); setError(null); } }, [dream?.id]);
  const submit = async () => {
    const v = Number(amount.replace(",", "."));
    if (!dream || !who) return;
    if (!(v > 0)) return setError("Informe quanto foi guardado.");
    setBusy(true);
    const ok = await onSave([{ op: "insert", in: "contributions", row: { dream_id: dream.id, member_id: who, amount: v, contributed_on: today } }], "Aporte registrado", { action: "guardou para", name: dream.name, amount: v });
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <FormDialog open={!!dream} onClose={onClose} title={`Guardar para ${dream?.name ?? ""}`} hint="É só o registro. O dinheiro continua onde vocês guardam." error={error} saving={busy} submit={submit}>
      <Field label="Quem guardou"><PersonPick label="Quem guardou" people={store.people} value={who} onChange={setWho} /></Field>
      <Field label="Valor (R$)" htmlFor="cd-amount"><Input id="cd-amount" type="number" step="0.01" min={0} placeholder="0,00" value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} /></Field>
    </FormDialog>
  );
};
