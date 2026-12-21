import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { useCardActivity, type Change } from "@/hooks/useCardActivity";
import { useUserCards } from "@/hooks/useUserCards";
import type { CardActivity } from "@/lib/cardMonth";
import { FORMAT_LABEL, isCredit, type CardDraft, type UserCard } from "@/lib/userCards";
import { CardDialog } from "./CardDialog";
import { CardFace } from "./CardFace";
import { CardPage } from "./CardPage";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const details = (c: UserCard) => [
  FORMAT_LABEL[c.format],
  isCredit(c) && c.closing_day ? `fecha dia ${c.closing_day}` : null,
  isCredit(c) && c.due_day ? `vence dia ${c.due_day}` : null,
  isCredit(c) && c.credit_limit != null ? `limite de ${brl(Number(c.credit_limit))}` : null,
].filter(Boolean).join(" · ");

/** Aba Cartões → Meus cartões. `demo` é só da prévia local (/__ui): guarda em memória. */
type Demo = { cards: UserCard[]; onChange: (cards: UserCard[]) => void; activity: CardActivity; onActivity: (c: Change[]) => Promise<void> };
export const MyCards = ({ demo }: { demo?: Demo }) => {
  const real = useUserCards();
  const live = useCardActivity(!demo);
  // O cartão aberto fica no endereço (?cartao=), então o botão voltar do navegador funciona.
  const [params, setParams] = useSearchParams();
  const confirm = useConfirm();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UserCard | null>(null);
  const cards = demo?.cards ?? real.cards;

  const opened = cards.find((c) => c.id === params.get("cartao"));
  const show = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set("cartao", id); else next.delete("cartao");
    setParams(next);
    if (!demo) window.scrollTo({ top: 0 });
  };

  const start = (c: UserCard | null) => { setEditing(c); setOpen(true); };

  const save = async (draft: CardDraft) => {
    if (demo) {
      demo.onChange(editing ? cards.map((c) => (c.id === editing.id ? { ...draft, id: c.id } : c)) : [...cards, { ...draft, id: crypto.randomUUID() }]);
      setOpen(false);
      return;
    }
    const id = await real.save(draft, editing);
    setOpen(false);
    toast({ title: editing ? "Cartão atualizado" : "Cartão adicionado" });
    if (!isCredit(draft)) return;
    const loose = await real.findLoose(draft.name);
    const n = loose.reduce((s, f) => s + f.ids.length, 0);
    if (n > 0 && await confirm({
      title: `Ligar ${n} ${n === 1 ? "lançamento antigo" : "lançamentos antigos"} a este cartão?`,
      description: `Achamos faturas ou parcelas lançadas com o nome "${draft.name.trim()}".`,
      confirmLabel: "Ligar", cancelLabel: "Agora não", danger: false,
    })) {
      try { await real.link(id, loose); toast({ title: "Lançamentos ligados ao cartão" }); }
      catch { toast({ title: "Não deu para ligar os lançamentos", variant: "destructive" }); }
    }
  };

  const remove = async (c: UserCard) => {
    if (!(await confirm({ title: `Excluir "${c.name}"?`, description: "As faturas e parcelas lançadas continuam, só deixam de aparecer nesse cartão.", confirmLabel: "Excluir" }))) return;
    if (demo) { demo.onChange(cards.filter((x) => x.id !== c.id)); return; }
    try { await real.remove(c.id); toast({ title: "Cartão excluído" }); }
    catch { toast({ title: "Não deu para excluir agora", variant: "destructive" }); }
  };

  if (!demo && real.loading) {
    return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[1.35] rounded-[20px]" />)}</div>;
  }
  if (!demo && real.failed) {
    return <p className="rounded-[20px] bg-card p-6 text-sm text-muted-foreground">Não deu para carregar seus cartões agora. Atualize a página para tentar de novo.</p>;
  }

  const dialog = <CardDialog open={open} onOpenChange={setOpen} editing={editing} others={cards} onSave={save} />;
  if (opened) {
    return (
      <>
        <CardPage key={opened.id} card={opened} data={demo?.activity ?? live.data} loading={!demo && live.loading} failed={!demo && live.failed}
          onBack={() => show(null)} onEdit={() => start(opened)} onChange={demo?.onActivity ?? live.change} />
        {dialog}
      </>
    );
  }

  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {cards.map((c) => (
            <motion.li key={c.id} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }} className="rounded-[20px] bg-card p-4">
              <motion.button type="button" aria-label={`Abrir ${c.name}`} onClick={() => show(c.id)} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 320, damping: 22 }} className="block w-full text-left"><CardFace card={c} /></motion.button>
              <div className="mt-3 flex items-center justify-between gap-2 pl-1">
                <p className="min-w-0 text-[13px] text-muted-foreground">{details(c)}</p>
                <span className="flex shrink-0">
                  <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={`Editar ${c.name}`} onClick={() => start(c)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label={`Excluir ${c.name}`} onClick={() => remove(c)}><Trash2 className="h-4 w-4" /></Button>
                </span>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
        <li>
          <button type="button" onClick={() => start(null)}
            className="group grid h-full min-h-[210px] w-full place-items-center rounded-[20px] border border-dashed border-foreground/15 p-6 transition-colors hover:bg-card">
            <span className="flex flex-col items-center gap-3 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-105"><Plus className="h-5 w-5" /></span>
              <span className="text-[15px] font-semibold">{cards.length ? "Novo cartão" : "Cadastrar primeiro cartão"}</span>
            </span>
          </button>
        </li>
      </ul>
      {dialog}
    </>
  );
};
