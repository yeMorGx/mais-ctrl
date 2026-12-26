import { useRef, useState } from "react";
import { Check, MessageCircle, Pencil, Plus, Send } from "lucide-react";
import { useNovo } from "@/components/couple/useNovo";
import { Textarea } from "@/components/ui/textarea";
import { addMonths, openReceivables, sumOf, type BizEntry } from "@/lib/business";
import { chargeText, whatsappUrl } from "@/lib/chargeText";
import { cn } from "@/lib/utils";
import { EntryDialog } from "./EntryDialog";
import { AMBER, Big, brl, btnP, btnS, cap, card, COLS, daysBetween, fmt, G, GREEN_DARK, Group, H2, monthName, Muted, Row, SegBar, Title, useAct, type TabProps } from "./parts";

export const ReceiveTab = (t: TabProps) => {
  const { biz, d, today } = t, act = useAct();
  const [form, setForm] = useState<{ open: boolean; entry: BizEntry | null }>({ open: false, entry: null });
  const [chosen, setChosen] = useState<string | null>(null), [typed, setTyped] = useState<{ id: string; text: string } | null>(null), [editing, setEditing] = useState(false);
  const [limit, setLimit] = useState(6), message = useRef<HTMLElement>(null);
  useNovo({ recebimento: () => setForm({ open: true, entry: null }) });

  const month = today.slice(0, 7), following = addMonths(month, 1);
  const { all, late, total, lateTotal } = openReceivables(d, today), open = all.filter((e) => e.due_on >= today);
  const months = [...new Set(open.map((e) => e.due_on.slice(0, 7)))], sumIn = (f: (m: string) => boolean) => sumOf(open.filter((e) => f(e.due_on.slice(0, 7))), (e) => e.amount);
  const got = d.entries.filter((e) => e.kind === "in" && e.paid_on).sort((a, b) => b.paid_on!.localeCompare(a.paid_on!));
  const target = all.find((e) => e.id === chosen) ?? all[0] ?? null;
  const text = target ? (typed?.id === target.id ? typed.text : chargeText(target, d.profile.charge_note, today)) : "";

  const receive = (e: BizEntry) => act(() => biz.editEntry(e.id, { paid_on: today }), `${e.title}: recebido`, () => biz.editEntry(e.id, { paid_on: null }));
  const charge = (e: BizEntry) => { setChosen(e.id); setEditing(false); message.current?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const line = (e: BizEntry) => {
    const n = daysBetween(e.due_on, today), isLate = n > 0;
    const when = isLate ? `venceu em ${fmt(e.due_on, "dd/MM")}, ${n === 1 ? "ontem" : `há ${n} dias`}` : n === 0 ? "vence hoje" : `vence ${fmt(e.due_on, "EEEE, dd/MM")}`;
    const what = e.detail ?? (e.parts ? `Parcela ${e.part} de ${e.parts}` : null);
    return (
      <Row key={e.id} title={e.title} category={e.category} late={isLate} sub={what ? `${what}, ${when}` : cap(when)} value={brl(Number(e.amount))} onClick={() => setForm({ open: true, entry: e })} className={cn(isLate && "flex-wrap sm:flex-nowrap")}>
        <span className={cn("flex gap-1.5", isLate && "w-full sm:w-auto")}>
          <button type="button" onClick={() => charge(e)} className={cn(btnS, "px-3.5", isLate ? "flex-1 sm:flex-none" : "hidden sm:inline-flex")}><MessageCircle className="h-4 w-4" /> Cobrar</button>
          <button type="button" onClick={() => void receive(e)} aria-label={`Marcar ${e.title} como recebido`} className={cn(btnS, "w-11 px-0", isLate && "flex-1 sm:flex-none")}><Check className="h-[18px] w-[18px] text-primary" strokeWidth={2.2} />{isLate && <span className="sm:hidden">Recebi</span>}</button>
        </span>
      </Row>
    );
  };

  return (
    <>
      <Title title="A receber" sub="Quem te deve, quanto e quando."><button type="button" onClick={() => setForm({ open: true, entry: null })} className={btnS}><Plus className="h-4 w-4" /> Novo recebimento</button></Title>
      <div className={COLS}>
        <div className="flex min-w-0 flex-col gap-3">
          <section className={cn(card, "sm:p-7")}>
            <p className="text-[13.5px] text-muted-foreground">Vão te pagar</p>
            <Big>{brl(total)}</Big>
            {all.length === 0 && <Muted className="mb-4 mt-3">Anote as vendas que ainda vão pagar. No dia do vencimento, a cobrança já fica escrita.</Muted>}
            <SegBar label="Divisão do valor a receber" segs={[
              { label: "Atrasado", value: lateTotal, color: AMBER }, { label: `Vence em ${monthName(month)}`, value: sumIn((m) => m === month), color: G },
              { label: `Vence em ${monthName(following)}`, value: sumIn((m) => m === following), color: GREEN_DARK }, { label: "Depois", value: sumIn((m) => m > following), color: "#4f4f4f" },
            ]} />
          </section>
          {all.length > 0 && (
            <section className={cn(card, "flex-1 pt-2 sm:pt-3")}>
              {late.length > 0 && <><Group late>Atrasados</Group><ul>{late.map(line)}</ul></>}
              {months.map((m) => <div key={m}><Group>{cap(fmt(`${m}-01`, m.slice(0, 4) === today.slice(0, 4) ? "MMMM" : "MMMM 'de' yyyy"))}</Group><ul>{open.filter((e) => e.due_on.slice(0, 7) === m).map(line)}</ul></div>)}
            </section>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          {target && (
            <section ref={message} className={card}>
              <H2>Mensagem de cobrança</H2>
              <p className="mt-1 text-[13.5px] text-muted-foreground">{target.title}, {brl(Number(target.amount))}</p>
              {editing
                ? <Textarea autoFocus aria-label="Mensagem de cobrança" rows={5} maxLength={600} value={text} onChange={(e) => setTyped({ id: target.id, text: e.target.value })} className="mt-4 text-[15px]" />
                : <p className="mt-4 whitespace-pre-wrap break-words rounded-[20px] rounded-br-[6px] bg-[#0f3d2c] px-[18px] py-4 text-[15px] leading-relaxed text-[#f5f3ef]">{text}</p>}
              <div className="mt-3.5 flex flex-wrap gap-2">
                <a href={whatsappUrl(target.phone, text)} target="_blank" rel="noopener noreferrer" className={btnP}><Send className="h-4 w-4" /> Abrir no WhatsApp</a>
                <button type="button" onClick={() => setEditing(!editing)} className={btnS}>{editing ? <Check className="h-4 w-4" /> : <Pencil className="h-4 w-4" />} {editing ? "Pronto" : "Editar"}</button>
              </div>
              <Muted className="mt-3 text-[12.5px]">O +Ctrl só monta o texto. Quem envia é você.{!d.profile.charge_note && " Coloque a sua chave Pix no Cadastro para ela já sair na mensagem."}</Muted>
            </section>
          )}
          <section className={cn(card, "flex-1")}>
            <H2 className="mb-2">Últimos recebidos</H2>
            {got.length === 0 && <Muted>Quando marcar um pagamento como recebido, ele aparece aqui.</Muted>}
            <ul>{got.slice(0, limit).map((e) => <Row key={e.id} title={e.title} category={e.category} sub={e.detail ? `${e.detail}, ${fmt(e.paid_on!, "dd/MM")}` : fmt(e.paid_on!, "dd/MM")} value={brl(Number(e.amount))} tone="in" onClick={() => setForm({ open: true, entry: e })} />)}</ul>
            {got.length > limit && <button type="button" onClick={() => setLimit(limit + 20)} className={cn(btnS, "mt-2 w-full")}>Mostrar mais</button>}
          </section>
        </div>
      </div>
      <EntryDialog {...t} kind="in" open={form.open} entry={form.entry} onClose={() => setForm((f) => ({ ...f, open: false }))} />
    </>
  );
};
