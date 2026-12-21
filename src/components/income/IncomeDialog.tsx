import { useEffect, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, Briefcase, Building2, HandCoins, HeartHandshake, Wallet, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, Segment } from "@/components/cards/CardFields";
import { useToast } from "@/hooks/use-toast";
import { incomeIn, incomeKey, payDate, usualTotal, WORK_LABEL, type IncomeSetup, type PayWhen, type Work } from "@/lib/income";
import { parseBRL } from "@/lib/money";
import { cn } from "@/lib/utils";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const typed = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const WORKS: { id: Work; icon: LucideIcon; hint: string }[] = [
  { id: "clt", icon: Building2, hint: "Carteira assinada, salário da empresa" },
  { id: "pj", icon: Briefcase, hint: "Empresa ou MEI, recebe por nota" },
  { id: "autonomo", icon: HandCoins, hint: "Trabalha por conta, valor costuma mudar" },
  { id: "beneficio", icon: HeartHandshake, hint: "INSS, pensão ou outro benefício" },
  { id: "outro", icon: Wallet, hint: "Mesada, bolsa, aluguel recebido" },
];

type Row = { amount: string; on: PayWhen["on"]; day: string };
type Draft = { work: Work | null; rows: Row[]; varies: boolean; month: string };
const row = (on: Row["on"], day = ""): Row => ({ amount: "", on, day });

/** Cadastro da renda em etapas: como a pessoa trabalha, quanto e quando cai, e a conferência. */
export const IncomeDialog = ({ open, onClose, setup, suggested, spent, onSave }: {
  open: boolean; onClose: () => void; setup: IncomeSetup | null;
  /** Renda já digitada no Planejador, para não pedir de novo. */
  suggested?: number;
  /** Total de gastos do mês, para mostrar a sobra na conferência. */
  spent?: number;
  onSave: (next: IncomeSetup | null) => Promise<void>;
}) => {
  const { toast } = useToast();
  const today = new Date();
  const monthName = format(today, "MMMM", { locale: ptBR });
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>({ work: null, rows: [row("fifth")], varies: false, month: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setStep(setup ? 1 : 0);
    const own = setup?.months[incomeKey(new Date())];
    setD(setup ? {
      work: setup.work, varies: setup.varies, month: own == null ? "" : typed(own),
      rows: setup.pays.map((p) => ({ amount: typed(p.amount), on: p.when.on, day: p.when.on === "day" ? String(p.when.day) : "" })),
    } : { work: null, varies: false, month: "", rows: [{ ...row("fifth"), amount: suggested ? typed(suggested) : "" }] });
    // Preenche só quando a janela abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const change = (p: Partial<Draft>) => { setD((v) => ({ ...v, ...p })); setError(null); };
  const setRow = (i: number, p: Partial<Row>) => change({ rows: d.rows.map((r, k) => (k === i ? { ...r, ...p } : r)) });
  const pick = (work: Work) => {
    // O quinto dia útil é regra de CLT; nos outros casos começa em dia fixo.
    change({ work, varies: work === "autonomo" || d.varies, rows: setup || d.work === work ? d.rows : [{ ...d.rows[0], on: work === "clt" ? "fifth" : "day" }] });
    setStep(1);
  };

  const build = (): IncomeSetup | string => {
    const pays: IncomeSetup["pays"] = [];
    for (const r of d.rows) {
      const amount = parseBRL(r.amount);
      if (!amount) return "Informe quanto você recebe.";
      const day = Number(r.day);
      if (r.on === "day" && (!Number.isInteger(day) || day < 1 || day > 31)) return "O dia do pagamento vai de 1 a 31.";
      pays.push({ amount, when: r.on === "fifth" ? { on: "fifth" } : { on: "day", day } });
    }
    const months = { ...(setup?.months ?? {}) };
    const key = incomeKey(today);
    if (!d.month.trim()) delete months[key];
    else {
      const own = /^0+([.,]0+)?$/.test(d.month.trim()) ? 0 : parseBRL(d.month);
      if (own == null) return `Confira o valor de ${monthName}.`;
      months[key] = own;
    }
    return { work: d.work ?? "outro", pays, varies: d.varies, months };
  };
  const built = build();
  const ready = typeof built === "string" ? null : built;

  const next = () => { if (typeof built === "string") return setError(built); setError(null); setStep(2); };
  const save = async (value: IncomeSetup | null) => {
    setSaving(true);
    try {
      await onSave(value);
      toast({ title: value ? "Renda salva" : "Renda removida" });
      onClose();
    } catch {
      setError("Não deu para salvar agora. Confira a internet e tente de novo.");
    } finally { setSaving(false); }
  };

  const now = ready && incomeIn(ready, today);
  const rest = now && spent != null ? now.total - spent : null;
  const dateOf = (when: PayWhen) => format(payDate(when, today), "d 'de' MMMM", { locale: ptBR });
  const TITLES = ["Como você recebe?", "Quanto e quando cai?", "Confira o seu mês"];
  const HINTS = ["Serve para o painel calcular quanto sobra. Só você vê.", "Use o valor líquido, o que realmente cai na conta.", "Você pode mudar quando quiser, no painel ou em Configurações."];

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[480px]">
        <DialogHeader>
          <div className="mb-2 flex items-center gap-1.5" role="img" aria-label={`Etapa ${step + 1} de 3`}>
            {[0, 1, 2].map((i) => <span key={i} className={cn("h-1 w-9 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-secondary")} />)}
          </div>
          <DialogTitle>{TITLES[step]}</DialogTitle>
          <DialogDescription>{HINTS[step]}</DialogDescription>
        </DialogHeader>

        {step === 0 && (
          <div role="radiogroup" aria-label="Como você recebe?" className="space-y-2 pt-1">
            {WORKS.map(({ id, icon: Icon, hint }) => (
              <button key={id} type="button" role="radio" aria-checked={d.work === id} onClick={() => pick(id)}
                className={cn("flex w-full items-center gap-3.5 rounded-2xl bg-secondary/60 p-3.5 text-left transition-colors hover:bg-secondary", d.work === id && "ring-2 ring-primary")}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary"><Icon className="h-5 w-5" /></span>
                <span><span className="block text-[15px] font-medium">{WORK_LABEL[id]}</span><span className="block text-[13px] text-muted-foreground">{hint}</span></span>
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); next(); }}>
            <Segment label="Quantas vezes por mês" value={d.rows.length > 1 ? "2" : "1"} options={[["1", "Uma vez por mês"], ["2", "Duas vezes"]]}
              onChange={(v) => change({ rows: v === "2" ? [d.rows[0], row("day", "20")] : [d.rows[0]] })} />
            {d.rows.map((r, i) => (
              <div key={i} className="space-y-3 rounded-2xl bg-secondary/40 p-4">
                {d.rows.length > 1 && <p className="text-[13px] font-medium text-muted-foreground">{i === 0 ? "Primeiro pagamento" : "Segundo pagamento"}</p>}
                <Field label={d.varies ? "Valor médio (R$)" : "Valor que cai (R$)"} htmlFor={`income-${i}`}>
                  <Input id={`income-${i}`} inputMode="decimal" autoComplete="off" autoFocus={i === 0} placeholder="0,00" value={r.amount} onChange={(e) => setRow(i, { amount: e.target.value })} />
                </Field>
                <div className={cn("grid items-end gap-3", r.on === "day" && "grid-cols-[minmax(0,1fr)_88px]")}>
                  <Field label="Quando cai"><Segment label={`Quando cai ${i + 1}`} value={r.on} options={[["fifth", "5º dia útil"], ["day", "Dia fixo"]]} onChange={(on) => setRow(i, { on })} /></Field>
                  {r.on === "day" && <Field label="Dia" htmlFor={`income-day-${i}`}><Input id={`income-day-${i}`} inputMode="numeric" maxLength={2} placeholder="10" value={r.day} onChange={(e) => setRow(i, { day: e.target.value.replace(/\D/g, "") })} /></Field>}
                </div>
                {r.on === "fifth" && <p className="text-[12.5px] text-muted-foreground">Neste mês: {dateOf({ on: "fifth" })}. Se a sua empresa paga em outra data, use dia fixo.</p>}
              </div>
            ))}
            <label className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-3 text-sm">
              <span>O valor muda todo mês<span className="block text-xs text-muted-foreground">Você coloca a média e ajusta o mês quando souber o valor certo.</span></span>
              <Switch checked={d.varies} onCheckedChange={(varies) => change({ varies })} />
            </label>
            {(setup || d.varies) && (
              <Field label={`Total só de ${monthName} (R$)`} htmlFor="income-month" hint="Opcional. Use se este mês foi diferente, como 13º, férias ou hora extra.">
                <Input id="income-month" inputMode="decimal" autoComplete="off" placeholder={ready ? typed(usualTotal(ready)) : "0,00"} value={d.month} onChange={(e) => change({ month: e.target.value })} />
              </Field>
            )}
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="ghost" onClick={() => setStep(0)}><ArrowLeft className="mr-1.5 h-4 w-4" />{d.work ? WORK_LABEL[d.work] : "Voltar"}</Button>
              <Button type="submit">Continuar</Button>
            </div>
          </form>
        )}

        {step === 2 && ready && now && (
          <div className="space-y-4 pt-1">
            <dl className="divide-y divide-border rounded-2xl bg-secondary/40 px-4 text-[15px]">
              {ready.pays.map((p, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-3"><dt className="text-muted-foreground">Cai em {dateOf(p.when)}</dt><dd className="font-medium tabular-nums">{brl(usualTotal(ready) > 0 ? (p.amount / usualTotal(ready)) * now.total : 0)}</dd></div>
              ))}
              {spent != null && <div className="flex items-center justify-between gap-3 py-3"><dt className="text-muted-foreground">Gastos de {monthName}</dt><dd className="font-medium tabular-nums">− {brl(spent)}</dd></div>}
              {rest != null && <div className="flex items-center justify-between gap-3 py-3.5"><dt className="font-medium">{rest >= 0 ? "Sobra no mês" : "Falta no mês"}</dt><dd className={cn("text-xl font-semibold tabular-nums", rest >= 0 ? "text-primary" : "text-warning")}>{brl(Math.abs(rest))}</dd></div>}
            </dl>
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="ghost" onClick={() => setStep(1)}><ArrowLeft className="mr-1.5 h-4 w-4" />Voltar</Button>
              <div className="flex gap-2">
                {setup && <Button type="button" variant="outline" disabled={saving} onClick={() => save(null)}>Remover</Button>}
                <Button type="button" disabled={saving} onClick={() => save(ready)}>{saving ? "Salvando..." : "Salvar"}</Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
