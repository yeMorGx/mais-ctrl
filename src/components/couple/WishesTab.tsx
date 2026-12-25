import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ExternalLink, EyeOff, Heart, ImagePlus, Lock, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { Field, Segment } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { serif } from "@/components/story/chapters";
import { shrink } from "@/hooks/useCoupleCover";
import type { LifeStore } from "@/hooks/useCoupleLife";
import type { CoupleStore, Person } from "@/hooks/useCoupleMoney";
import { cleanUrl, FREE_WISHES, siteOf, type GiftPlan, type Wish, type WishKind } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";
import { CORAL } from "./CoupleLove";
import { FormDialog } from "./CoupleDialogs";
import { Bow, HeartsBurst, KIND, Moment, paperOf, PremiumAsk, Wrapping, wrapStyle } from "./gift";
import type { SaveLife } from "./life";
import { brl, day, Panel } from "./parts";
import { useNovo } from "./useNovo";

/** Desejos: o que cada um quer ganhar. Quem vai dar embrulha em segredo; quem ganha abre na tela. */
export const WishesTab = ({ store, life, save }: { store: CoupleStore; life: LifeStore; save: SaveLife }) => {
  const me = store.me;
  const other = store.people.find((p) => p.id !== me?.id) ?? null;
  const [side, setSide] = useState<"other" | "mine">("other");
  const [form, setForm] = useState<{ editing: Wish | null } | null>(null);
  const [seen, setSeen] = useState<string | null>(null);
  const [opening, setOpening] = useState<Wish | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const { wishes, plans } = life.data;
  const owner = side === "mine" ? me : other;
  const all = wishes.filter((w) => w.member_id === owner?.id);
  const open = all.filter((w) => !w.given_at).sort((a, b) => Number(b.loved) - Number(a.loved) || b.created_at.localeCompare(a.created_at));
  const waiting = wishes.filter((w) => w.member_id === me?.id && w.given_at && !w.opened_at);
  const got = all.filter((w) => w.given_at && (side === "other" || w.opened_at));
  const orphans = plans.filter((p) => !p.wish_id || !wishes.some((w) => w.id === p.wish_id));
  const mineOpen = wishes.filter((w) => w.member_id === me?.id && !w.given_at).length;
  const add = () => (!life.premium && mineOpen >= FREE_WISHES ? setAsk(`No grátis cabem ${FREE_WISHES} desejos. No Premium, quantos vocês quiserem.`) : (setSide("mine"), setForm({ editing: null })));
  useNovo({ desejo: add });
  const detail = wishes.find((w) => w.id === seen) ?? null;
  const planOf = (w: Wish) => plans.find((p) => p.wish_id === w.id) ?? null;

  return (
    <div className="space-y-5">
      {waiting.map((w) => (
        <motion.button key={w.id} type="button" onClick={() => setOpening(w)} whileTap={{ scale: 0.985 }}
          className="relative flex min-h-[132px] w-full items-center gap-5 overflow-hidden rounded-[24px] p-5 text-left" style={wrapStyle(w.id)}>
          <span aria-hidden className="absolute inset-y-0 left-[70px] w-5 bg-[#FFF3E6]" />
          <Bow className="relative z-10 w-[120px] shrink-0 drop-shadow-lg" />
          <span className="relative rounded-2xl bg-[#FFF3E6] px-5 py-3 text-[#2B0B08] shadow-lg">
            <span className="block text-[1.55rem] leading-tight" style={serif}>{store.person(w.given_by)?.name ?? "Seu par"} te deu um presente</span>
            <span className="block text-[14px] font-medium">Toque para abrir</span>
          </span>
        </motion.button>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full sm:w-[340px]"><Segment<"other" | "mine"> label="De quem são os desejos" value={side} onChange={setSide} options={[["other", `De ${other?.name ?? "seu par"}`], ["mine", "Meus"]]} /></div>
        {side === "other"
          ? <p className="flex items-center gap-2 text-[13.5px] text-muted-foreground"><EyeOff className="h-4 w-4" />{other?.name} não vê o que você embrulha aqui.</p>
          : <Button onClick={add}><Plus className="mr-1.5 h-4 w-4" />Novo desejo</Button>}
      </div>

      {open.length === 0 ? (
        <Panel className="flex flex-col items-center gap-4 py-14 text-center">
          <span className="relative h-24 w-24 rounded-2xl" style={wrapStyle("vazio")}><Bow className="absolute left-1/2 top-1/2 w-28 -translate-x-1/2 -translate-y-1/2" /></span>
          <p className="max-w-[34ch] text-[1.7rem] leading-tight" style={serif}>{side === "mine" ? "O que faria você sorrir ao abrir?" : `${other?.name} ainda não pediu nada`}</p>
          <p className="max-w-[44ch] text-[14.5px] text-muted-foreground">{side === "mine" ? `Coloque aqui. ${other?.name} vê sua lista e escolhe o que te dar, sem você saber qual.` : "Quando aparecer um desejo aqui, você embrulha em segredo e guarda dinheiro para ele."}</p>
          {side === "mine" && <Button onClick={add}>Colocar o primeiro desejo</Button>}
        </Panel>
      ) : (
        <motion.ul layout className="grid grid-flow-dense grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {open.map((w, i) => {
            const plan = side === "other" ? planOf(w) : null;
            return (
              <motion.li layout key={w.id} className={cn(i === 0 && open.length > 2 && "col-span-2 md:row-span-2")}>
                <WishTile wish={w} big={i === 0 && open.length > 2} photo={life.photo(w.image_path)} plan={plan} onOpen={() => setSeen(w.id)} />
              </motion.li>
            );
          })}
        </motion.ul>
      )}

      {side === "other" && orphans.length > 0 && (
        <Panel title="Saíram da lista">
          <ul className="space-y-2">
            {orphans.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{p.title}</span><span className="block text-[13px] text-muted-foreground">{other?.name} tirou este desejo.{Number(p.saved) > 0 && ` Você tinha guardado ${brl(Number(p.saved))}.`}</span></span>
                <Button variant="ghost" size="sm" onClick={() => save([{ op: "delete", in: "plans", id: p.id }], "")}>Dispensar</Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {got.length > 0 && (
        <Panel title={side === "mine" ? "O que você já ganhou" : `O que você já deu para ${other?.name}`}>
          <ul className="flex gap-3 overflow-x-auto pb-1">
            {got.map((w) => (
              <li key={w.id} className="w-[150px] shrink-0">
                <button type="button" onClick={() => setSeen(w.id)} className="block w-full text-left">
                  <Picture wish={w} photo={life.photo(w.image_path)} className="aspect-square rounded-2xl" />
                  <span className="mt-2 block truncate text-[14px] font-medium">{w.title}</span>
                  <span className="block text-[12.5px] text-muted-foreground">{w.opened_at ? day(w.opened_at.slice(0, 10)) : "Ainda não abriu"}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <WishSheet wish={detail} life={life} plan={detail ? planOf(detail) : null} mine={detail?.member_id === me?.id} me={me} other={other} save={save}
        onClose={() => setSeen(null)} onEdit={(w) => { setSeen(null); setForm({ editing: w }); }} onAsk={(t) => { setSeen(null); setAsk(t); }} />
      <WishForm open={!!form} editing={form?.editing ?? null} life={life} me={me} save={save} onClose={() => setForm(null)} />
      <OpenGift wish={opening} from={opening ? store.person(opening.given_by)?.name ?? "Seu par" : ""} photo={opening ? life.photo(opening.image_path) : null}
        onClose={() => setOpening(null)} onKeep={() => { if (opening) save([{ op: "update", in: "wishes", id: opening.id, row: { opened_at: new Date().toISOString() } }], ""); }} />
      <PremiumAsk what={ask} onClose={() => setAsk(null)} />
    </div>
  );
};

/** Foto do desejo ou, sem foto, o símbolo dele num papel colorido. */
const Picture = ({ wish, photo, className, children }: { wish: Wish; photo: string | null; className?: string; children?: ReactNode }) => {
  const { icon: Icon } = KIND[wish.kind] ?? KIND.other;
  const c = paperOf(wish.id);
  return (
    <span className={cn("relative block overflow-hidden", className)} style={{ background: c.paper }}>
      {photo ? <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Icon aria-hidden className="absolute right-[8%] top-[8%] h-[46%] w-[46%]" strokeWidth={1.1} style={{ color: c.ink }} />}
      {children}
    </span>
  );
};

const WishTile = ({ wish, photo, plan, big, onOpen }: { wish: Wish; photo: string | null; plan: GiftPlan | null; big: boolean; onOpen: () => void }) => {
  const c = paperOf(wish.id);
  const target = Number(plan?.target ?? 0), pct = target > 0 ? Math.min(100, (Number(plan!.saved) / target) * 100) : 0;
  return (
    <motion.button type="button" onClick={onOpen} whileTap={{ scale: 0.97 }} aria-label={plan ? `${wish.title}, embrulhado por você` : wish.title}
      className="block h-full w-full rounded-[22px] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <Picture wish={wish} photo={photo} className={cn("rounded-[22px]", big ? "aspect-[1.35] md:aspect-auto md:h-full md:min-h-[300px]" : "aspect-[.86]")}>
        {photo && <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />}
        {wish.loved && <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-[#2B0B08] px-2.5 py-1 text-[12px] font-semibold text-[#FFE9E2]"><Heart className="h-3 w-3" fill={CORAL} strokeWidth={0} />Quer muito</span>}
        <span className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4" style={{ color: photo ? "#fff" : c.text }}>
          <span className={cn("line-clamp-3 block leading-[1.05]", big ? "text-[2rem] sm:text-[2.5rem]" : "text-[1.45rem]")} style={serif}>{wish.title}</span>
          {wish.price !== null && <span className="mt-1 block text-[14px] font-semibold tabular-nums">{brl(Number(wish.price))}</span>}
        </span>
        <Wrapping id={wish.id} wrapped={!!plan}>
          <span className="block rounded-xl bg-[#FFF3E6] px-3 py-2 text-[#2B0B08] shadow-md">
            <span className="block truncate text-[14px] font-semibold">{wish.title}</span>
            {target > 0 && <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[#2B0B08]/15"><motion.span className="block h-full rounded-full bg-[#C2412D]" initial={false} animate={{ width: `${pct}%` }} /></span>}
          </span>
        </Wrapping>
      </Picture>
    </motion.button>
  );
};

/** Tudo sobre um desejo. Para quem vai dar: embrulhar, guardar dinheiro e entregar. */
const WishSheet = ({ wish, life, plan, mine, me, other, save, onClose, onEdit, onAsk }: {
  wish: Wish | null; life: LifeStore; plan: GiftPlan | null; mine: boolean; me?: Person; other: Person | null; save: SaveLife; onClose: () => void; onEdit: (w: Wish) => void; onAsk: (t: string) => void;
}) => {
  const confirm = useConfirm();
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setAmount(""), [wish?.id]);
  if (!wish) return null;
  const saved = Number(plan?.saved ?? 0), target = Number(plan?.target ?? wish.price ?? 0);
  const value = Number(amount.replace(",", "."));
  const put = async () => {
    if (!plan || !(value > 0)) return;
    if (!life.premium) return onAsk("O cofre do presente é do Premium.");
    setBusy(true);
    if (await save([{ op: "update", in: "plans", id: plan.id, row: { saved: Math.round((saved + value) * 100) / 100 } }], "")) setAmount("");
    setBusy(false);
  };
  const give = async () => {
    if (!(await confirm({ title: `Entregar para ${other?.name}?`, description: "Um pacote fechado aparece no Couple de quem vai ganhar. Não dá para desfazer.", confirmLabel: "Entregar" }))) return;
    setBusy(true);
    await save(() => life.give(wish.id), `Presente entregue. ${other?.name} já pode abrir.`);
    setBusy(false); onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
        <DialogHeader className="sr-only"><DialogTitle>{wish.title}</DialogTitle><DialogDescription>{KIND[wish.kind]?.label}</DialogDescription></DialogHeader>
        <Picture wish={wish} photo={life.photo(wish.image_path)} className="mt-5 aspect-[1.25] w-full rounded-[20px]"><Wrapping id={wish.id} wrapped={!!plan} /></Picture>
        <div>
          <p className="text-[1.9rem] leading-tight" style={serif}>{wish.title}</p>
          <p className="mt-1 text-[14.5px] text-muted-foreground">{[wish.price !== null ? brl(Number(wish.price)) : null, wish.details].filter(Boolean).join(", ") || KIND[wish.kind]?.label}</p>
          {wish.url && <a href={wish.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-medium text-primary hover:underline">Ver em {siteOf(wish.url)}<ExternalLink className="h-3.5 w-3.5" /></a>}
        </div>

        {mine ? !wish.given_at && (
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => onEdit(wish)}><Pencil className="mr-2 h-4 w-4" />Editar</Button>
            <Button variant="outline" className="flex-1" onClick={async () => {
              if (!(await confirm({ title: `Tirar "${wish.title}" da lista?`, description: `${other?.name} deixa de ver este desejo.`, confirmLabel: "Tirar" }))) return;
              onClose();
              if (await save([{ op: "delete", in: "wishes", id: wish.id }], "Desejo tirado da lista")) life.dropPhoto(wish.image_path);
            }}><Trash2 className="mr-2 h-4 w-4" />Tirar</Button>
          </div>
        ) : wish.given_at ? <p className="text-[14px] text-muted-foreground">{wish.opened_at ? `${other?.name} já abriu.` : `${other?.name} ainda não abriu.`}</p> : !plan ? (
          <>
            <Button size="lg" className="h-12 w-full text-[16px]" style={{ background: CORAL, color: "#2B0B08" }}
              onClick={() => save([{ op: "insert", in: "plans", row: { giver_id: me!.id, wish_id: wish.id, title: wish.title, target: wish.price, saved: 0 } }], "")}>Vou dar este</Button>
            <p className="flex items-center justify-center gap-2 text-[13px] text-muted-foreground"><Lock className="h-3.5 w-3.5" />Só você fica sabendo.</p>
          </>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-secondary/60 p-4">
              <div className="flex items-baseline justify-between gap-3"><span className="flex items-center gap-2 text-[14px] font-medium"><PiggyBank className="h-4 w-4" style={{ color: CORAL }} />Cofre secreto</span><span className="text-[14px] tabular-nums"><b className="font-semibold">{brl(saved)}</b>{target > 0 && <span className="text-muted-foreground"> de {brl(target)}</span>}</span></div>
              {target > 0 && <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary"><motion.div className="h-full rounded-full" style={{ background: CORAL }} initial={false} animate={{ width: `${Math.min(100, (saved / target) * 100)}%` }} transition={{ type: "spring", stiffness: 160, damping: 22 }} /></div>}
              <form noValidate className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); put(); }}>
                <Input type="number" step="0.01" min={0} aria-label="Quanto guardar (R$)" placeholder="Quanto guardar" value={amount} onChange={(e) => setAmount(e.target.value)} />
                <Button type="submit" variant="outline" disabled={busy || !(value > 0)}>Guardar</Button>
              </form>
            </div>
            <Button size="lg" className="h-12 w-full text-[16px]" style={{ background: CORAL, color: "#2B0B08" }} disabled={busy} onClick={give}>Já entreguei</Button>
            <Button variant="ghost" className="w-full text-muted-foreground" onClick={async () => {
              if (saved > 0 && !(await confirm({ title: "Desembrulhar?", description: `O registro de ${brl(saved)} guardados some junto.`, confirmLabel: "Desembrulhar" }))) return;
              save([{ op: "delete", in: "plans", id: plan.id }], "");
            }}>Desembrulhar</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const EMPTY_FORM = { title: "", kind: "style" as WishKind, url: "", price: "", details: "", loved: false };
const WishForm = ({ open, editing, life, me, save, onClose }: { open: boolean; editing: Wish | null; life: LifeStore; me?: Person; save: SaveLife; onClose: () => void }) => {
  const [f, setF] = useState(EMPTY_FORM);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    setError(null); setPhoto(null);
    setF(editing ? { title: editing.title, kind: editing.kind, url: editing.url ?? "", price: editing.price === null ? "" : String(editing.price), details: editing.details ?? "", loved: editing.loved } : EMPTY_FORM);
  }, [open, editing]);
  const set = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setError(null); };
  const shown = photo?.url ?? life.photo(editing?.image_path ?? null);
  const choose = async (file?: File) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) return setError("Essa foto passa de 25 MB. Escolha uma menor.");
    try { const blob = await shrink(file); setPhoto({ blob, url: URL.createObjectURL(blob) }); setError(null); } catch { setError("Não deu para abrir essa imagem. Tente uma foto em JPG ou PNG."); }
  };
  const submit = async () => {
    const url = cleanUrl(f.url), price = f.price === "" ? null : Number(f.price.replace(",", "."));
    if (!f.title.trim()) return setError("Diga o que você quer ganhar.");
    if (f.url.trim() && !url) return setError("Esse link não parece um site. Copie o endereço inteiro.");
    if (price !== null && !(price >= 0)) return setError("O preço precisa ser um número.");
    setBusy(true);
    let path = editing?.image_path ?? null;
    try { if (photo) path = await life.upload(photo.blob); } catch { setBusy(false); return setError("Não deu para enviar a foto. Confira a internet e tente de novo."); }
    const row = { title: f.title.trim(), kind: f.kind, url, price, details: f.details.trim() || null, loved: f.loved, image_path: path };
    const ok = await save([editing ? { op: "update", in: "wishes", id: editing.id, row } : { op: "insert", in: "wishes", row: { ...row, member_id: me!.id } }], editing ? "Desejo atualizado" : "Desejo na lista");
    if (photo) life.dropPhoto(ok ? editing?.image_path ?? null : path);
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <FormDialog open={open} onClose={onClose} title={editing ? "Editar desejo" : "Novo desejo"} hint="Só o nome é obrigatório. Uma foto e o link ajudam a acertar." error={error} saving={busy} submit={submit} action={editing ? "Salvar" : "Colocar na lista"}>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
      <button type="button" onClick={() => input.current?.click()} className="relative grid h-36 w-full place-items-center overflow-hidden rounded-2xl bg-secondary/60 text-[14px] font-medium text-muted-foreground transition hover:text-foreground">
        {shown ? <img src={shown} alt="Foto do desejo" className="absolute inset-0 h-full w-full object-cover" /> : <span className="flex items-center gap-2"><ImagePlus className="h-5 w-5" />Colocar uma foto</span>}
      </button>
      <Field label="O que é" htmlFor="cw-title"><Input id="cw-title" maxLength={80} placeholder="Ex.: Perfume, tênis, um curso" value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tipo"><HeroSelect aria-label="Tipo" value={f.kind} onChange={(v) => set({ kind: v as WishKind })} options={Object.entries(KIND).map(([value, k]) => ({ value, label: k.label }))} /></Field>
        <Field label="Preço (R$)" htmlFor="cw-price"><Input id="cw-price" type="number" step="0.01" min={0} placeholder="0,00" value={f.price} onChange={(e) => set({ price: e.target.value })} /></Field>
      </div>
      <Field label="Link da loja" htmlFor="cw-url"><Input id="cw-url" inputMode="url" maxLength={2000} placeholder="loja.com.br/produto" value={f.url} onChange={(e) => set({ url: e.target.value })} /></Field>
      <Field label="Tamanho, cor ou modelo" htmlFor="cw-details"><Input id="cw-details" maxLength={200} value={f.details} onChange={(e) => set({ details: e.target.value })} /></Field>
      <label className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-3 text-[14.5px] font-medium"><span className="flex items-center gap-2"><Heart className="h-4 w-4" style={{ color: CORAL }} fill={f.loved ? CORAL : "none"} />Quero muito</span><Switch checked={f.loved} onCheckedChange={(loved) => set({ loved })} /></label>
    </FormDialog>
  );
};

/** Abrir o presente: puxar o laço para cima ou tocar nele. */
const OpenGift = ({ wish, from, photo, onClose, onKeep }: { wish: Wish | null; from: string; photo: string | null; onClose: () => void; onKeep: () => void }) => {
  const still = useReducedMotion();
  const [opened, setOpened] = useState(false);
  useEffect(() => setOpened(false), [wish?.id]);
  if (!wish) return null;
  const paper = wrapStyle(wish.id);
  const open = () => { if (!opened) { setOpened(true); onKeep(); } };
  return (
    <Moment open onClose={onClose} title={`Presente de ${from}`}>
      <div className="relative grid h-[340px] w-[300px] place-items-center">
        <AnimatePresence>
          {!opened && (
            <motion.div key="box" className="absolute inset-0" initial={still ? false : { y: -420, rotate: -8 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 170, damping: 15 }} exit={{ opacity: 1, transition: { duration: still ? 0 : 0.7 } }}>
              <motion.div className="absolute inset-x-3 bottom-0 top-[92px] rounded-b-2xl" style={paper} exit={{ y: 260, opacity: 0, transition: { duration: 0.5, ease: "easeIn" } }}><span className="absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-[#FFF3E6]" /><span className="absolute inset-0 rounded-b-2xl shadow-[inset_0_28px_30px_-18px_rgba(30,0,0,.6)]" /></motion.div>
              <motion.div className="absolute inset-x-0 top-[48px] h-[62px] rounded-xl shadow-[0_8px_16px_rgba(20,0,0,.35)]" style={paper} exit={{ y: -300, rotate: 24, opacity: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }}><span className="absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-[#FFF3E6]" /></motion.div>
              <motion.button type="button" aria-label="Puxar o laço e abrir" onClick={open} drag={still ? false : "y"} dragConstraints={{ top: -110, bottom: 0 }} dragElastic={0.1} dragSnapToOrigin
                onDragEnd={(_, i) => { if (i.offset.y < -60) open(); }} className="absolute left-1/2 top-[-22px] w-[170px] cursor-grab touch-none rounded-3xl active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                style={{ x: "-50%" }} animate={still ? undefined : { rotate: [0, -4, 4, -2, 0] }} transition={{ rotate: { duration: 0.7, repeat: Infinity, repeatDelay: 1.6 } }} exit={{ y: -240, opacity: 0, transition: { duration: 0.4 } }}><Bow className="w-full drop-shadow-xl" /></motion.button>
            </motion.div>
          )}
        </AnimatePresence>
        {opened && (
          <>
            <HeartsBurst />
            <motion.div className="relative" initial={still ? false : { scale: 0.4, y: 90 }} animate={{ scale: 1, y: 0 }} transition={{ delay: still ? 0 : 0.25, type: "spring", stiffness: 200, damping: 16 }}>
              <Picture wish={wish} photo={photo} className="h-[270px] w-[270px] rounded-[28px]" />
            </motion.div>
          </>
        )}
      </div>
      <p className="mt-8 max-w-[18ch] text-[2.4rem] leading-[1.05]" style={serif} aria-live="polite">{opened ? wish.title : `De ${from}, para você`}</p>
      {opened ? <Button size="lg" className="mt-6 h-12 px-8 text-[16px]" style={{ background: CORAL, color: "#2B0B08" }} onClick={onClose}>Guardar com carinho</Button> : <p className="mt-3 text-[15px] text-white/70">Puxe o laço para cima ou toque nele.</p>}
    </Moment>
  );
};
