import { useState } from "react";
import { LocateFixed, Move, Trash2 } from "lucide-react";
import { Field, Segment } from "@/components/cards/CardFields";
import { Button } from "@/components/ui/button";
import type { Person } from "@/hooks/useCoupleMoney";
import type { Me } from "@/hooks/useMyPlace";
import { round, type Point } from "@/lib/places";
import type { Home } from "@/lib/where";
import { FormDialog } from "./CoupleDialogs";
import type { SaveLife } from "./life";
import { WhereField, type Where } from "./WhereField";

/** A casa no mapa: dos dois ou só minha. Depois de salvar, o mapa abre nela para acertar o ponto. */
export const HomeDialog = ({ homes, home, me, other, near, save, onLocate, onAdjust, onClose }: { homes: Home[]; /** A que já existe, para mudar. */ home: Home | null; me: Person; other: Person | null; near: Point | null; save: SaveLife; onLocate: () => Promise<Me | null>; onAdjust: (id: string) => void; onClose: () => void }) => {
  const [who, setWho] = useState<"both" | "me">(home?.member_id ? "me" : "both");
  const [where, setWhere] = useState<Where | null>(home && { lat: home.lat, lng: home.lng, address: home.address ?? "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const here = async () => {
    setLocating(true);
    const at = await onLocate();
    setLocating(false);
    if (at) { setWhere({ lat: round(at.lat), lng: round(at.lng), address: "" }); setError(null); }
  };
  const submit = async () => {
    if (!where) { setError("Escolha o endereço na lista, ou use onde você está agora."); return; }
    setBusy(true);
    const row = { lat: where.lat, lng: where.lng, address: where.address || null, member_id: who === "me" ? me.id : null };
    // Já existe uma casa nesse lugar da lista: ela muda, e a outra sai.
    const same = homes.find((h) => h.member_id === row.member_id), keep = same ?? home, id = keep?.id ?? crypto.randomUUID();
    const ok = await save([
      ...(home && same && same.id !== home.id ? [{ op: "delete" as const, in: "homes" as const, id: home.id }] : []),
      keep ? { op: "update", in: "homes", id, row } : { op: "insert", in: "homes", row: { id, ...row } },
    ], "Casa no mapa");
    setBusy(false);
    if (ok) onAdjust(id);
  };
  return (
    <FormDialog open onClose={onClose} title={home ? "Casa no mapa" : "Onde fica a casa?"} hint={other ? `${other.name} também vê este endereço.` : "Seu par também vê este endereço."} error={error} saving={busy} submit={submit}>
      <Field label="Quem mora nela"><Segment<"both" | "me"> label="Quem mora nela" value={who} options={[["both", "Nós dois"], ["me", "Só eu"]]} onChange={setWho} /></Field>
      <WhereField home value={where} near={near} onClear={() => setWhere(null)} onPick={(f) => { setWhere({ lat: f.lat, lng: f.lng, address: [f.name, f.address].filter(Boolean).join(", ").slice(0, 200) }); setError(null); }} />
      {!where && <Button type="button" variant="outline" disabled={locating} onClick={here}><LocateFixed className="mr-2 h-4 w-4" />{locating ? "Achando você..." : "Estou em casa agora"}</Button>}
      {home && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onAdjust(home.id)}><Move className="mr-2 h-4 w-4" />Acertar no mapa</Button>
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={async () => { setBusy(true); const ok = await save([{ op: "delete", in: "homes", id: home.id }], "Casa fora do mapa"); setBusy(false); if (ok) onClose(); }}><Trash2 className="mr-2 h-4 w-4" />Tirar do mapa</Button>
        </div>
      )}
    </FormDialog>
  );
};
