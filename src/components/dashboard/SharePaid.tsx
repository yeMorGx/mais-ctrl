import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button as HButton } from "@heroui/react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BellRing, Check, Clock, FileText, Paperclip, Undo2, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { lateDays, paidMonth, shareCycle, shareReceived, shareState, type ShareState } from "@/lib/shareCycle";
import { brl } from "@/lib/shareSplit";
import { cn } from "@/lib/utils";
import { SubscriptionLogo } from "./SubscriptionLogo";

// Tabela e funções novas, ainda fora dos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const files = () => supabase.storage.from("share-receipts");
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
const MAX = 5 * 1024 * 1024;

export type ShareSub = { id: string; user_id: string; name: string; renewal_date: string; frequency: string; created_at: string };
export type SharePartner = { id: string; user_id: string | null; name: string | null; value: number; status: string; created_at: string };
type Mark = { partner_id: string; month: string; receipt_path?: string | null; confirmed_at?: string | null };
type Part = { partner: SharePartner; due: string; late: number; state: ShareState; mark?: Mark };

/** Diminui a foto e regrava em JPEG, o que também tira a localização guardada nela. */
const shrink = async (f: File) => {
  const img = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(img.width, img.height)), canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * k); canvas.height = Math.round(img.height * k);
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  return blob ? new File([blob], f.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : f;
};

/** Quem deve: já entrou, não é o dono e tem valor. */
const owes = (s: ShareSub, p: SharePartner) => !!p.user_id && p.user_id !== s.user_id && p.status === "active" && Number(p.value) > 0;

/** O pagamento de cada pessoa no vencimento da vez. */
export const useSharePaid = (sub: ShareSub, partners: SharePartner[]) => {
  const key = ["shared-paid", sub.id];
  const { data } = useQuery<Mark[]>({
    queryKey: key,
    queryFn: async () => { const { data, error } = await db.from("shared_payments").select("*").eq("shared_subscription_id", sub.id); if (error) throw error; return data ?? []; },
  });
  const today = format(new Date(), "yyyy-MM-dd");
  const parts: Part[] = !data ? [] : partners.filter((p) => owes(sub, p)).map((partner) => {
    const due = shareCycle(sub.renewal_date, sub.frequency, today, [partner.created_at ?? "", sub.created_at ?? ""].sort()[1]);
    const mark = data.find((m) => m.partner_id === partner.id && m.month.slice(0, 10) === paidMonth(due));
    return { partner, due, late: lateDays(due, today), state: shareState(mark, due, today), mark };
  });
  return parts;
};

const label = ({ state, late, due }: Part) =>
  state === "paid" ? "Pago" : state === "waiting" ? "Disse que pagou" : state === "late" ? (late === 1 ? "Venceu ontem" : `Atrasado há ${late} dias`) : `Vence em ${format(parseISO(due), "d 'de' MMMM", { locale: ptBR })}`;

/** Situação embaixo do nome. */
export const ShareStatus = ({ part }: { part: Part }) => (
  <p className={cn("text-[11px]", part.state === "paid" ? "text-primary" : part.state === "open" ? "text-muted-foreground" : "text-warning")}>{label(part)}</p>
);

/** Para o dono: quanto falta receber. Só desconta o que foi confirmado. */
export const ShareReceived = ({ parts }: { parts: Part[] }) => {
  if (!parts.length) return null;
  const { total, got, left } = shareReceived(parts.map((p) => ({ value: Number(p.partner.value), state: p.state }))), waiting = parts.filter((p) => p.state === "waiting").length;
  return (
    <div className="rounded-2xl bg-secondary/60 p-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><p className="text-xs text-muted-foreground">{left ? "Falta receber" : "Todo mundo pagou"}</p><p className={cn("text-2xl font-bold tabular-nums", !left && "text-primary")}>{brl(left || total)}</p></div>
        <div className="text-right text-xs text-muted-foreground"><p>Recebido <b className="text-foreground">{brl(got)}</b> de {brl(total)}</p>{waiting > 0 && <p className="font-medium text-warning">{waiting} para confirmar</p>}</div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${total ? (got / total) * 100 : 0}%` }} /></div>
    </div>
  );
};

/** O que cada um pode fazer com a parte: dizer que pagou, avisar, conferir e confirmar. */
export const ShareActions = ({ sub, part, isOwner, isMe, ownerName }: { sub: ShareSub; part: Part; isOwner: boolean; isMe: boolean; ownerName: string }) => {
  const { toast } = useToast(), qc = useQueryClient();
  const { partner, state, mark, due } = part, who = partner.name?.trim().split(/\s+/)[0] || "Esta pessoa", nudgeKey = `maisctrl_nudged_${partner.id}`, today = format(new Date(), "yyyy-MM-dd");
  const [busy, setBusy] = useState(false), [open, setOpen] = useState(false), [file, setFile] = useState<File | null>(null), [nudged, setNudged] = useState(() => localStorage.getItem(nudgeKey) === today);
  if (!isOwner && !isMe) return null;

  const run = async (action: () => Promise<string | void>) => {
    setBusy(true);
    try { const text = await action(); if (text) toast({ title: text }); }
    catch (e) { toast({ title: "Não deu para salvar", description: (e as { say?: string }).say ?? "Confira a internet e tente de novo.", variant: "destructive" }); }
    finally { setBusy(false); await qc.invalidateQueries({ queryKey: ["shared-paid", sub.id] }); }
  };
  const confirm = async () => { const { error } = await db.rpc("confirm_share_payment", { p_partner: partner.id, p_month: paidMonth(due) }); if (error) throw error; };
  const add = async (receipt: File | null) => {
    let path: string | null = null;
    if (receipt) {
      path = `${sub.id}/${partner.id}/${crypto.randomUUID()}.${TYPES[receipt.type]}`;
      const { error } = await files().upload(path, receipt, { contentType: receipt.type });
      if (error) throw { say: "O comprovante não foi enviado. Tente de novo, ou marque sem ele." };
    }
    const { error } = await db.from("shared_payments").insert({ shared_subscription_id: sub.id, partner_id: partner.id, month: paidMonth(due), ...(path ? { receipt_path: path } : {}) });
    if (!error) return;
    if (path) await files().remove([path]);
    // Já estava marcado por outro aparelho: para o dono, é só confirmar.
    if (error.code !== "23505") throw error;
    if (isOwner) await confirm();
  };
  const received = () => run(async () => { await (state === "waiting" ? confirm() : add(null)); return `Parte de ${who} recebida`; });
  const undo = (text: string) => run(async () => {
    const { data, error } = await db.from("shared_payments").delete().eq("partner_id", partner.id).eq("month", paidMonth(due)).select("partner_id");
    if (error) throw error;
    if (!data?.length) throw { say: "Este pagamento já foi confirmado." };
    if (mark?.receipt_path) await files().remove([mark.receipt_path]);
    return text;
  });
  const see = () => {
    // A aba abre já no clique, senão o navegador bloqueia.
    const tab = window.open("", "_blank");
    void run(async () => {
      const { data, error } = await files().createSignedUrl(mark!.receipt_path!, 600);
      if (error) { tab?.close(); throw { say: "O comprovante não abriu. Tente de novo." }; }
      if (tab) { tab.opener = null; tab.location.href = data.signedUrl; } else window.location.href = data.signedUrl;
    });
  };
  const nudge = () => run(async () => {
    const { data, error } = await supabase.functions.invoke("share-nudge", { body: { partner: partner.id } });
    const body = error && (error as { context?: Response }).context instanceof Response ? await (error as { context: Response }).context.json().catch(() => null) : null;
    if (error && !body?.already) throw { say: body?.error ?? "O aviso não saiu. Tente de novo." };
    localStorage.setItem(nudgeKey, today); setNudged(true);
    return body?.already ? `Você já avisou ${who} hoje` : data.by === "email" ? `${who} recebeu um e-mail` : `${who} recebeu a notificação`;
  });
  const pick = async (f: File | undefined) => {
    if (!f) return;
    if (!TYPES[f.type]) return toast({ title: "Arquivo não aceito", description: "Use uma foto JPG, PNG ou WebP, ou um PDF.", variant: "destructive" });
    if (f.type !== "application/pdf") f = await shrink(f).catch(() => f!);
    if (f.size > MAX) return toast({ title: "Arquivo grande demais", description: "O limite é de 5 MB.", variant: "destructive" });
    setFile(f);
  };
  const receipt = isOwner && mark?.receipt_path && <HButton size="sm" variant="secondary" isDisabled={busy} onPress={see}><FileText className="h-4 w-4" />Comprovante</HButton>;

  return (
    <div className="flex w-full flex-wrap gap-2 pb-1 pl-[42px]">
      {isOwner && state === "waiting" && <><HButton size="sm" isDisabled={busy} onPress={received}><Check className="h-4 w-4" />Tá pago</HButton>{receipt}<HButton size="sm" variant="ghost" isDisabled={busy} onPress={() => undo(`A parte de ${who} voltou para em aberto`)}><X className="h-4 w-4" />Não recebi</HButton></>}
      {isOwner && (state === "late" || state === "open") && <>{state === "late" && <HButton size="sm" isDisabled={busy || nudged} onPress={nudge}>{nudged ? <Check className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}{nudged ? "Avisado hoje" : `Avisar ${who}`}</HButton>}<HButton size="sm" variant="secondary" isDisabled={busy} onPress={received}><Check className="h-4 w-4" />Já recebi</HButton></>}
      {isOwner && state === "paid" && <>{receipt}<HButton size="sm" variant="ghost" isDisabled={busy} onPress={() => undo(`A parte de ${who} voltou para em aberto`)}><Undo2 className="h-4 w-4" />Desfazer</HButton></>}
      {isMe && !isOwner && (state === "late" || state === "open") && <HButton size="sm" isDisabled={busy} onPress={() => { setFile(null); setOpen(true); }}><Check className="h-4 w-4" />Paguei minha parte</HButton>}
      {isMe && !isOwner && state === "waiting" && <><span className="flex items-center gap-1.5 text-xs text-warning"><Clock className="h-3.5 w-3.5" />{`Esperando ${ownerName} confirmar`}</span><HButton size="sm" variant="ghost" isDisabled={busy} onPress={() => undo("Marcação desfeita")}><Undo2 className="h-4 w-4" />Desfazer</HButton></>}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader><DialogTitle>Paguei minha parte</DialogTitle><DialogDescription>{`${ownerName} recebe o aviso e confirma.`}</DialogDescription></DialogHeader>
          <div className="flex items-center gap-3"><SubscriptionLogo name={sub.name} size={48} /><div><p className="text-sm text-muted-foreground">{sub.name}</p><p className="text-2xl font-bold tabular-nums">{brl(Number(partner.value))}</p></div></div>
          {file ? (
            <div className="flex items-center gap-3 rounded-2xl bg-secondary p-3">
              <FileText className="h-6 w-6 shrink-0 text-primary" />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{file.name}</p><p className="text-xs text-muted-foreground">{`Só você e ${ownerName} conseguem ver.`}</p></div>
              <button type="button" aria-label="Tirar o comprovante" onClick={() => setFile(null)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-background"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-5 text-center text-sm focus-within:ring-2 focus-within:ring-ring hover:bg-secondary/60">
              <Paperclip className="h-5 w-5 text-primary" /><span className="font-medium">Anexar comprovante</span><span className="text-xs text-muted-foreground">Se quiser. Foto ou PDF, até 5 MB.</span>
              <input type="file" accept={Object.keys(TYPES).join(",")} className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          )}
          <HButton isDisabled={busy} onPress={() => run(async () => { await add(file); setOpen(false); return `Pronto. ${ownerName} vai confirmar.`; })} className="w-full">{file ? "Enviar para confirmar" : "Marcar que paguei"}</HButton>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/** As pessoas da divisão, com o pagamento de cada uma. */
export const SharePeople = ({ sub, partners, myId, children }: { sub: ShareSub; partners: SharePartner[]; myId?: string; /** Desenha a linha de uma pessoa. */ children: (p: SharePartner, status: React.ReactNode | null) => React.ReactNode }) => {
  const parts = useSharePaid(sub, partners), isOwner = sub.user_id === myId;
  const ownerName = partners.find((p) => p.user_id === sub.user_id)?.name?.trim().split(/\s+/)[0] || "Quem criou";
  return (
    <>
      {isOwner && <ShareReceived parts={parts} />}
      <div className="grid items-start gap-2 sm:grid-cols-2">
        {partners.map((p) => {
          const part = parts.find((x) => x.partner.id === p.id);
          return (
            <div key={p.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-xl bg-secondary/60 px-3 py-2">
              {children(p, part ? <ShareStatus part={part} /> : null)}
              {part && <ShareActions sub={sub} part={part} isOwner={isOwner} isMe={p.user_id === myId} ownerName={ownerName} />}
            </div>
          );
        })}
      </div>
    </>
  );
};
