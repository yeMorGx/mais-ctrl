import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Check, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HeroSelect } from "@/components/hero/HeroSelect";
import {
  BANKS, CARD_THEMES, cardError, EMPTY_CARD, FORMAT_LABEL, isCredit, KIND_LABEL, NETWORKS,
  type CardDraft, type CardFormat, type CardKind, type UserCard,
} from "@/lib/userCards";
import { cn } from "@/lib/utils";
import { CardFace } from "./CardFace";
import { CardNetworkLogo } from "./CardNetworkLogo";

const OTHER = "__outro";
const num = (v: string) => (v.trim() === "" ? null : Number(v));

const Segment = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) => (
  <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-secondary p-1">
    {options.map(([k, text]) => (
      <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
        className={cn("relative h-9 flex-1 whitespace-nowrap rounded-lg px-2 text-[13px] font-medium transition-colors", value === k ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
        {value === k && <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-lg bg-foreground/10" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
        <span className="relative">{text}</span>
      </button>
    ))}
  </div>
);

const Field = ({ label, htmlFor, hint, children, className }: { label: string; htmlFor?: string; hint?: ReactNode; children: ReactNode; className?: string }) => (
  <div className={cn("space-y-2", className)}>
    <Label htmlFor={htmlFor}>{label}</Label>
    {children}
    {hint && <p className="text-[12.5px] text-muted-foreground">{hint}</p>}
  </div>
);

/** Cadastro do cartão com a prévia ao vivo. Não existe campo para número completo, validade ou CVV. */
export const CardDialog = ({ open, onOpenChange, editing, others, onSave }: {
  open: boolean; onOpenChange: (o: boolean) => void; editing: UserCard | null; others: UserCard[]; onSave: (d: CardDraft) => Promise<void>;
}) => {
  const [d, setD] = useState<CardDraft>(EMPTY_CARD);
  const [colorTouched, setColorTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<CardDraft>) => { setD((v) => ({ ...v, ...p })); setError(null); };

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const { name, bank, last4, network, kind, format, color, closing_day, due_day, credit_limit } = editing;
      setD({ name, bank, last4, network, kind, format, color, closing_day, due_day, credit_limit });
    } else setD(EMPTY_CARD);
    setColorTouched(!!editing);
    setError(null);
  }, [open, editing]);

  const chooseBank = (v: string) => {
    const bank = BANKS.find((b) => b.name === v);
    const nameWasBank = !d.name.trim() || BANKS.some((b) => b.name === d.name);
    set({
      bank: bank?.name ?? null,
      ...(bank && !colorTouched ? { color: bank.color } : {}),
      ...(bank && nameWasBank ? { name: bank.name } : {}),
    });
  };

  const submit = async () => {
    const clean = isCredit(d) ? d : { ...d, closing_day: null, due_day: null, credit_limit: null };
    const problem = cardError(clean, others.filter((o) => o.id !== editing?.id));
    if (problem) { setError(problem); return; }
    setSaving(true);
    try { await onSave(clean); } catch (e) {
      setError((e as { code?: string }).code === "23505" ? "Você já tem um cartão com esse apelido." : "Não deu para salvar agora. Tente de novo.");
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[820px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar cartão" : "Novo cartão"}</DialogTitle>
          <DialogDescription>Só o que ajuda a reconhecer o cartão.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-6 pt-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="space-y-4 sm:sticky sm:top-0 sm:self-start">
            <motion.div key={d.color} initial={{ rotateY: -14, opacity: 0.6 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} style={{ transformPerspective: 900 }}
              className="mx-auto max-w-[340px]">
              <CardFace card={d} />
            </motion.div>
            <div role="radiogroup" aria-label="Cor do cartão" className="flex flex-wrap justify-center gap-2">
              {CARD_THEMES.map((t) => (
                <button key={t.key} type="button" role="radio" aria-checked={d.color === t.key} aria-label={t.label} title={t.label}
                  onClick={() => { setColorTouched(true); set({ color: t.key }); }}
                  className={cn("grid h-7 w-7 place-items-center rounded-full sm:h-8 sm:w-8 transition-transform hover:scale-110", d.color === t.key && "ring-2 ring-primary ring-offset-2 ring-offset-background")}
                  style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}>
                  {d.color === t.key && <Check className="h-3.5 w-3.5" style={{ color: t.ink === "light" ? "#fff" : "#15171A" }} />}
                </button>
              ))}
            </div>
            <p className="flex items-start gap-2.5 rounded-2xl bg-secondary/60 p-3.5 text-[13px] leading-snug text-muted-foreground">
              <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-primary" />
              Nunca pedimos o número completo, a validade, o CVV nem a senha.
            </p>
          </div>

          <div className="space-y-4">
            <Field label="Banco">
              <HeroSelect aria-label="Banco" placeholder="Escolha o banco" value={d.bank ?? OTHER} onChange={chooseBank}
                options={[{ value: OTHER, label: "Outro ou não informar" }, ...BANKS.map((b) => ({ value: b.name, label: b.name }))]} />
            </Field>
            <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-3">
              <Field label="Apelido" htmlFor="card-name">
                <Input id="card-name" maxLength={40} autoComplete="off" placeholder="Ex.: Nubank do dia a dia" value={d.name} onChange={(e) => set({ name: e.target.value })} />
              </Field>
              <Field label="4 últimos números" htmlFor="card-last4">
                <Input id="card-last4" inputMode="numeric" autoComplete="off" placeholder="0000" className="tabular-nums tracking-[0.2em]"
                  value={d.last4} onChange={(e) => {
                    // Digitando, para no 4º número. Colando o número inteiro, fica só com os 4 últimos.
                    const digits = e.target.value.replace(/\D/g, "");
                    set({ last4: digits.length - d.last4.length > 1 ? digits.slice(-4) : digits.slice(0, 4) });
                  }} />
              </Field>
            </div>
            <Field label="Bandeira">
              <div role="radiogroup" aria-label="Bandeira" className="grid grid-cols-5 gap-2">
                {NETWORKS.map((n) => (
                  <button key={n.key} type="button" role="radio" aria-checked={d.network === n.key} aria-label={n.label} title={n.label}
                    onClick={() => set({ network: d.network === n.key ? null : n.key })}
                    className={cn("grid h-12 place-items-center rounded-xl bg-secondary text-[20px] transition sm:text-[24px]", d.network === n.key ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100")}>
                    <CardNetworkLogo network={n.key} />
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Função">
              <Segment<CardKind> label="Função" value={d.kind} onChange={(kind) => set({ kind })} options={Object.entries(KIND_LABEL) as [CardKind, string][]} />
            </Field>
            <Field label="Formato">
              <Segment<CardFormat> label="Formato" value={d.format} onChange={(format) => set({ format })} options={Object.entries(FORMAT_LABEL) as [CardFormat, string][]} />
            </Field>
            {isCredit(d) && (
              <div className="grid grid-cols-3 gap-3">
                <Field label="Fecha dia" htmlFor="card-close">
                  <Input id="card-close" type="number" min={1} max={31} placeholder="Opcional" value={d.closing_day ?? ""} onChange={(e) => set({ closing_day: num(e.target.value) })} />
                </Field>
                <Field label="Vence dia" htmlFor="card-due">
                  <Input id="card-due" type="number" min={1} max={31} placeholder="Opcional" value={d.due_day ?? ""} onChange={(e) => set({ due_day: num(e.target.value) })} />
                </Field>
                <Field label="Limite (R$)" htmlFor="card-limit">
                  <Input id="card-limit" type="number" min={0} step="0.01" placeholder="Opcional" value={d.credit_limit ?? ""} onChange={(e) => set({ credit_limit: num(e.target.value) })} />
                </Field>
              </div>
            )}
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>{saving ? "Salvando..." : editing ? "Salvar" : "Adicionar cartão"}</Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
