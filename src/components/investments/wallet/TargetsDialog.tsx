import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Target } from "@/hooks/useWallet";
import { INVESTMENT_TYPES } from "@/lib/investments";
import { cn } from "@/lib/utils";

/** Meta de quanto cada tipo deve pesar na carteira. Vazio = sem meta. */
export const TargetsDialog = ({ open, onClose, targets, owned, onSave }: { open: boolean; onClose: () => void; targets: Target[]; owned: string[]; onSave: (t: Target[]) => Promise<boolean> }) => {
  const [v, setV] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setV(Object.fromEntries(targets.map((t) => [t.type, String(t.pct)])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const list = Object.entries(v).map(([type, s]) => ({ type, pct: Number(s) })).filter((t) => t.pct > 0);
  const total = Math.round(list.reduce((s, t) => s + t.pct, 0) * 100) / 100;
  const types = [...INVESTMENT_TYPES].sort((a, b) => Number(owned.includes(b.id)) - Number(owned.includes(a.id)));
  const save = async () => { setSaving(true); const ok = await onSave(list); setSaving(false); if (ok) onClose(); };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Metas da carteira</DialogTitle>
          <DialogDescription>Quanto cada tipo deve pesar. Deixe vazio o que não quer acompanhar.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={(e) => { e.preventDefault(); if (total <= 100) save(); }}>
          <ul className="max-h-[50dvh] space-y-1 overflow-y-auto pr-1">
            {types.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-1">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: t.color }} />
                <label htmlFor={`meta-${t.id}`} className="flex-1 text-[14px]">{t.label}</label>
                <span className="relative w-24">
                  <Input id={`meta-${t.id}`} type="number" min={0} max={100} step="any" className="pr-8 text-right" placeholder="0" value={v[t.id] ?? ""} onChange={(e) => setV({ ...v, [t.id]: e.target.value })} />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
                </span>
              </li>
            ))}
          </ul>
          <p className={cn("mt-4 flex justify-between rounded-xl px-4 py-3 text-[14px]", total > 100 ? "bg-destructive/10" : "bg-secondary/60")}>
            <span className="text-muted-foreground">{total > 100 ? "Passou de 100%" : total < 100 && total > 0 ? `Faltam ${(100 - total).toLocaleString("pt-BR")}%` : "Soma"}</span><b className="tabular-nums">{total.toLocaleString("pt-BR")}%</b>
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving || total > 100}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
