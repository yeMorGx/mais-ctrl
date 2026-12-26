import { useState, type KeyboardEvent } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { Eye, EyeOff, GripVertical, MoreHorizontal, type LucideIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { arrange, dockOf, orderOf, putInDock, type MenuPref } from "@/lib/menuPref";
import { cn } from "@/lib/utils";
import type { Space } from "./sections";

export type EditItem = { key: string; label: string; short?: string; icon: LucideIcon };
type Group = { id: string; title?: string; items: EditItem[] };
type Props = {
  open: boolean; onClose: () => void;
  /** Menu padrão do espaço, com tudo que a pessoa pode abrir. */
  groups: Group[]; home: string; standardDock: string[];
  pref: MenuPref; onChange: (p: MenuPref) => void;
  accent?: string; space: Space;
};

const REACH: Record<Space, string> = {
  solo: "Vale para o Meu espaço, em todos os seus aparelhos.", couple: "Muda só o seu menu do Couple, não o do seu par.", business: "Vale para o Negócio, em todos os seus aparelhos.",
};

/** Arruma o menu lateral e a barra do celular do espaço aberto. Cada mudança já aparece no menu. */
export const MenuEditor = ({ open, onClose, space, ...p }: Props) => {
  const [tab, setTab] = useState<"menu" | "dock">(() => (window.innerWidth < 1024 ? "dock" : "menu"));
  const changed = Object.values(p.pref).some((v) => v?.length);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[88svh] w-[calc(100%-1.5rem)] max-w-[460px] flex-col gap-0 overflow-hidden rounded-[20px] p-0">
        <div className="px-6 pb-4 pt-6">
          <DialogTitle className="text-[19px] font-semibold">Personalizar menu</DialogTitle>
          <DialogDescription className="mt-1 text-[14px]">{REACH[space]}</DialogDescription>
          <div className="mt-4 grid grid-cols-2 rounded-xl bg-secondary p-1" role="group" aria-label="O que arrumar">
            {([["menu", "Menu"], ["dock", "Barra do celular"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
                className={cn("h-9 rounded-lg text-[13.5px] font-medium transition-colors", tab === key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>{label}</button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 select-none overflow-y-auto px-3 pb-3">{tab === "menu" ? <MenuList {...p} /> : <Dock {...p} />}</div>
        <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
          <button type="button" disabled={!changed} onClick={() => p.onChange({})} className="text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40">Voltar ao padrão</button>
          <button type="button" onClick={onClose} className="h-10 rounded-xl bg-primary px-5 text-[14px] font-semibold text-primary-foreground">Pronto</button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

type Inner = Omit<Props, "open" | "onClose" | "space">;

const MenuList = ({ groups, home, pref, onChange }: Inner) => {
  const order = orderOf(groups, pref), hidden = pref.hidden ?? [];
  const items = new Map(groups.flatMap((g) => g.items.map((i) => [i.key, i] as const)));
  const move = (key: string, by: number) => {
    const from = order.indexOf(key), to = from + by;
    if (to < 0 || to >= order.length) return;
    const next = [...order]; next.splice(from, 1); next.splice(to, 0, key);
    onChange({ ...pref, order: next });
  };
  return (
    <>
      <p className="px-3 pb-2 text-[13px] text-muted-foreground">Arraste para mudar a ordem. O olho tira a tela do menu; ela continua na busca.</p>
      <Reorder.Group axis="y" values={order} onReorder={(next: string[]) => onChange({ ...pref, order: next })} className="space-y-0.5">
        {order.map((k) => {
          const item = items.get(k);
          if (!item) return <Title key={k} id={k} text={groups.find((g) => `#${g.id}` === k)?.title ?? ""} />;
          const off = k !== home && hidden.includes(k);
          return <Row key={k} item={item} off={off} fixed={k === home} onMove={(by) => move(k, by)}
            onToggle={() => onChange({ ...pref, hidden: off ? hidden.filter((x) => x !== k) : [...hidden, k] })} />;
        })}
      </Reorder.Group>
    </>
  );
};

const Title = ({ id, text }: { id: string; text: string }) => (
  <Reorder.Item value={id} dragListener={false} className="px-3 pb-1.5 pt-4 text-[12px] font-medium text-muted-foreground">{text}</Reorder.Item>
);

const Row = ({ item, off, fixed, onMove, onToggle }: { item: EditItem; off: boolean; fixed: boolean; onMove: (by: number) => void; onToggle: () => void }) => {
  const drag = useDragControls();
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault(); onMove(e.key === "ArrowUp" ? -1 : 1);
  };
  return (
    <Reorder.Item value={item.key} dragListener={false} dragControls={drag} whileDrag={{ scale: 1.02, boxShadow: "0 12px 28px rgb(0 0 0 / .35)" }}
      className="relative flex h-12 items-center gap-1 rounded-xl bg-secondary/60 pr-1.5">
      <button type="button" aria-label={`Mover ${item.label}. Use as setas para cima e para baixo.`} onPointerDown={(e) => drag.start(e)} onKeyDown={onKey}
        className="grid h-12 w-10 cursor-grab touch-none place-items-center rounded-xl text-muted-foreground active:cursor-grabbing"><GripVertical className="h-4 w-4" /></button>
      <span className={cn("flex min-w-0 flex-1 select-none items-center gap-3 transition-opacity", off && "opacity-40")}>
        <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} /><span className="truncate text-[14.5px] font-medium">{item.label}</span>
      </span>
      {fixed ? <span className="px-2 text-[12.5px] text-muted-foreground">Sempre no menu</span> : (
        <button type="button" onClick={onToggle} aria-pressed={!off} aria-label={off ? `Mostrar ${item.label} no menu` : `Tirar ${item.label} do menu`}
          className="grid h-10 w-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">{off ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4 text-foreground" />}</button>
      )}
    </Reorder.Item>
  );
};

const Dock = ({ groups, home, standardDock, pref, onChange, accent }: Inner) => {
  const [slot, setSlot] = useState(0);
  const items = arrange(groups, { order: pref.order }, home).flatMap((g) => g.items);
  const dock = dockOf(items.map((i) => i.key), pref, standardDock);
  const at = Math.min(slot, dock.length - 1);
  return (
    <>
      <p className="px-3 pb-3 text-[13px] text-muted-foreground">Toque em um lugar da barra e escolha a tela que fica nele.</p>
      <div className="mb-4 grid auto-cols-fr grid-flow-col rounded-2xl border border-border bg-background p-1" role="group" aria-label="Lugares da barra">
        {dock.map((k, i) => {
          const item = items.find((x) => x.key === k)!, on = i === at;
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => setSlot(i)}
              className={cn("flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[10.5px] font-medium tracking-tight transition-colors", on ? "bg-secondary text-primary" : "text-muted-foreground hover:text-foreground")}
              style={on ? { color: accent, boxShadow: `inset 0 0 0 1.5px ${accent ?? "hsl(var(--c-primary))"}` } : undefined}>
              <item.icon className="h-5 w-5" /><span className="max-w-full truncate">{item.short ?? item.label}</span>
            </button>
          );
        })}
        <span className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground/50"><MoreHorizontal className="h-5 w-5" />Mais</span>
      </div>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const pos = dock.indexOf(item.key);
          return (
            <li key={item.key}>
              <button type="button" aria-pressed={pos === at} onClick={() => { if (pos !== at) onChange({ ...pref, dock: putInDock(dock, at, item.key) }); }}
                className={cn("flex h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-[14.5px] font-medium transition-colors", pos === at ? "bg-secondary" : "hover:bg-secondary/60")}>
                <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} /><span className="flex-1 truncate">{item.label}</span>
                {pos >= 0 && <span className="text-[12.5px] text-muted-foreground">{`${pos + 1}º lugar`}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
};
