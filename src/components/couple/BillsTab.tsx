import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PayCheck } from "@/components/cards/PayCheck";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { FixedIcon } from "@/components/fixed/FixedIcon";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import type { CoupleStore } from "@/hooks/useCoupleMoney";
import { shiftMonth } from "@/lib/cardMonth";
import { isOnce, type CoupleBill, type CoupleItem, type CoupleMonth } from "@/lib/couple";
import { cn } from "@/lib/utils";
import { BillDialog, ImportDialog, type Save } from "./CoupleDialogs";
import { brl, day, Face, monthName, Panel } from "./parts";
import { useNovo } from "./useNovo";

/** Contas: as que se repetem e os gastos avulsos do mês, com quem pagou. */
export const BillsTab = ({ store, month, now, today, onPay, onPayer, save }: {
  store: CoupleStore; month: string; now: CoupleMonth; today: string; onPay: (i: CoupleItem) => void; onPayer: (i: CoupleItem, id: string) => void; save: Save;
}) => {
  const [dialog, setDialog] = useState<{ editing: CoupleBill | null; once?: boolean } | null>(null);
  const [importing, setImporting] = useState(false);
  useNovo({ conta: () => setDialog({ editing: null }), gasto: () => setDialog({ editing: null, once: true }) });
  const confirm = useConfirm();
  const fixed = now.items.filter((i) => !isOnce(i.bill));
  const once = now.items.filter((i) => isOnce(i.bill));

  const remove = async (b: CoupleBill) => {
    const gone = isOnce(b) || b.start_month.slice(0, 7) >= month.slice(0, 7);
    if (!(await confirm({ title: `Excluir "${b.name}"?`, description: gone ? "Ela some para os dois, e o acerto do mês é refeito." : `Ela sai de ${monthName(month)} em diante. Os meses anteriores continuam.`, confirmLabel: "Excluir" }))) return;
    save([gone ? { op: "delete", in: "bills", id: b.id } : { op: "update", in: "bills", id: b.id, row: { end_month: shiftMonth(month, -1) } }], "Conta excluída", { action: "excluiu", name: b.name });
  };
  const list = (items: CoupleItem[]) => (
    <ul className="-mx-2 -my-1">
      <AnimatePresence initial={false}>
        {items.map((i) => <Row key={i.bill.id} item={i} store={store} today={today} onPay={() => onPay(i)} onPayer={(id) => onPayer(i, id)} onEdit={() => setDialog({ editing: i.bill })} onRemove={() => remove(i.bill)} />)}
      </AnimatePresence>
    </ul>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
        <Panel title="Todo mês" action={(
          <span className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setImporting(true)}><Download className="h-4 w-4 sm:mr-1" /><span className="sr-only sm:not-sr-only">Trazer</span></Button>
            <Button size="sm" onClick={() => setDialog({ editing: null })}><Plus className="mr-1 h-4 w-4" />Conta</Button>
          </span>
        )}>
          {fixed.length ? list(fixed) : <p className="text-[14px] text-muted-foreground">Aluguel, luz, internet, streaming. Cadastre aqui ou traga do Meu espaço.</p>}
          {fixed.length > 0 && <Total items={fixed} />}
        </Panel>
        <Panel title="Avulsos" action={<Button variant="outline" size="sm" onClick={() => setDialog({ editing: null, once: true })}><Plus className="mr-1 h-4 w-4" />Gasto</Button>}>
          {once.length ? list(once) : <p className="text-[14px] text-muted-foreground">Mercado, restaurante, presente. Diga quem pagou e o acerto se ajusta.</p>}
          {once.length > 0 && <Total items={once} />}
        </Panel>
      </div>
      <BillDialog store={store} month={month} open={!!dialog} editing={dialog?.editing ?? null} once={dialog?.once} onClose={() => setDialog(null)} onSave={save} />
      <ImportDialog store={store} month={month} open={importing} onClose={() => setImporting(false)} onSave={save} />
    </div>
  );
};

const Total = ({ items }: { items: CoupleItem[] }) => (
  <p className="mt-4 flex justify-between border-t border-foreground/[.06] pt-4 text-[14px]"><span className="text-muted-foreground">Total</span><b className="font-semibold tabular-nums">{brl(items.reduce((s, i) => s + i.amount, 0))}</b></p>
);

const Row = ({ item, store, today, onPay, onPayer, onEdit, onRemove }: { item: CoupleItem; store: CoupleStore; today: string; onPay: () => void; onPayer: (id: string) => void; onEdit: () => void; onRemove: () => void }) => {
  const { bill, paid } = item;
  const payer = store.person(item.paidBy);
  const own = Math.round(item.owner * 100);
  const [a, b] = store.people;
  const rule = !bill.split ? null : own === 100 ? `só de ${a?.name}` : own === 0 ? `só de ${b?.name}` : `${own}% / ${100 - own}%`;
  const late = !paid && item.due < today;
  return (
    <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1 rounded-2xl p-1.5 transition-colors hover:bg-secondary/40 sm:gap-2">
      <PayCheck paid={paid} label={`${bill.name}: ${paid ? "paga" : "em aberto"}`} onClick={onPay} />
      <span className="hidden sm:block">{bill.category === "Assinaturas" ? <SubscriptionLogo name={bill.name} website={bill.website} size={40} /> : <FixedIcon category={bill.category} />}</span>
      <span className={cn("min-w-0 flex-1 pl-1 transition-opacity", paid && "opacity-70")}>
        <span className="block truncate text-[15px] font-medium">{bill.name}</span>
        <span className={cn("block truncate text-[13px]", late ? "text-warning" : "text-muted-foreground")}>{paid ? day(item.due) : `${late ? "Venceu" : "Vence"} ${day(item.due)}`}{rule ? ` · ${rule}` : ""}</span>
      </span>
      <span className="text-[15px] font-semibold tabular-nums">{brl(item.amount)}</span>
      {paid && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild><button type="button" title={payer ? `${payer.name} pagou` : "Quem pagou?"} aria-label={`${payer ? `${payer.name} pagou` : "Sem dono do pagamento"}. Trocar`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full transition-transform hover:scale-105"><Face person={payer} size={30} /></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {store.people.map((p) => <DropdownMenuItem key={p.id} className="cursor-pointer" onClick={() => onPayer(p.id)}><Face person={p} size={22} className="mr-2" />{p.name} pagou</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-8 shrink-0 text-muted-foreground" aria-label={`Opções de ${bill.name}`}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="cursor-pointer" onClick={onEdit}><Pencil className="mr-2 h-4 w-4" />Editar</DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive" onClick={onRemove}><Trash2 className="mr-2 h-4 w-4" />Excluir</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.li>
  );
};
