import { useState } from "react";
import { FileSpreadsheet, FileText, Send } from "lucide-react";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { serif } from "@/components/story/chapters";
import { useToast } from "@/hooks/use-toast";
import { addMonths } from "@/lib/business";
import { monthCsv, monthPdf, monthSummary, monthTitle, olderNote, pjMonth } from "@/lib/businessMonth";
import { isNativeApp } from "@/lib/native";
import { download, sendFiles } from "@/lib/shareFiles";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { Attach, brl, btnP, btnS, cap, card, COLS, fmt, H2, monthName, Muted, Title, useAct, type TabProps } from "./parts";

const Table = ({ head, lines, total, sum }: { head: string; lines: { label: string; amount: number }[]; total: string; sum: number }) => {
  const cell = "border-b border-[#dcd8cf] py-2.5 text-[14.5px]";
  return (
    <table className="w-full border-separate border-spacing-0">
      <thead><tr className="text-[13px] text-[#57534b]"><th scope="col" className="border-b-[1.5px] border-[#171614] pb-2 text-left font-semibold">{head}</th><th scope="col" className="border-b-[1.5px] border-[#171614] pb-2 text-right font-semibold">Valor</th></tr></thead>
      <tbody>
        {lines.map((l) => <tr key={l.label}><th scope="row" className={cn(cell, "text-left font-normal")}>{tv(l.label)}</th><td className={cn(cell, "whitespace-nowrap text-right tabular-nums")}>{brl(l.amount)}</td></tr>)}
        <tr className="font-semibold"><th scope="row" className={cn(cell, "text-left font-semibold")}>{total}</th><td className={cn(cell, "whitespace-nowrap text-right tabular-nums")}>{brl(sum)}</td></tr>
      </tbody>
    </table>
  );
};

export const AccountantTab = ({ biz, d, today }: TabProps) => {
  const act = useAct(), confirm = useConfirm(), { toast } = useToast(), now = today.slice(0, 7);
  const first = [d.profile.start_on.slice(0, 7), ...Object.keys(d.profile.billed_months)].sort()[0];
  const months: string[] = [];
  for (let m = now; m >= first && months.length < 24; m = addMonths(m, -1)) months.push(m);
  const has = (m: string) => { const x = monthSummary(d, m); return x.billed > 0 || x.spent > 0 || x.draws > 0; };
  const [month, setMonth] = useState(() => (months[1] && has(months[1]) ? months[1] : now)), [busy, setBusy] = useState(false);
  /** Arquivos já montados, quando o aparelho pede um segundo toque para compartilhar. */
  const [ready, setReady] = useState<{ month: string; files: File[] } | null>(null);
  const s = monthSummary(d, month), pj = pjMonth(d, month), base = `${d.profile.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "negocio"}-${month}`;
  const pdf = () => new File([monthPdf(d, month)], `${base}.pdf`, { type: "application/pdf" }), csv = () => new File([monthCsv(d, month)], `${base}.csv`, { type: "text/csv" });
  const receipts = d.entries.filter((e) => e.receipt_path && e.paid_on?.slice(0, 7) === month);

  /** No app Android ainda não dá para baixar nem compartilhar arquivo. */
  const blocked = () => {
    if (!isNativeApp() || typeof navigator.canShare === "function") return false;
    toast({ title: "Abra pelo navegador", description: "No app Android ainda não dá para baixar arquivos. No navegador do celular funciona." });
    return true;
  };
  const save = (file: () => File) => { if (blocked()) return; try { download(file()); } catch { toast({ title: "Não deu para montar o arquivo", variant: "destructive" }); } };
  const mark = () => act(() => biz.markSent(month, today), `${cap(monthName(month))} marcado como enviado`);
  const send = async () => {
    if (busy || blocked()) return;
    setBusy(true);
    let files = ready?.month === month ? ready.files : null;
    try {
      if (!files) {
        const proofs = await Promise.all(receipts.map(async (e, i) => {
          const res = await fetch(await biz.receiptUrl(e.receipt_path!));
          if (!res.ok) throw new Error("receipt");
          const blob = await res.blob(), ext = blob.type === "application/pdf" ? "pdf" : blob.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
          return new File([blob], `comprovante-${i + 1}-${e.paid_on}.${ext}`, { type: blob.type });
        }));
        files = [pdf(), csv(), ...proofs];
      }
      const again = ready?.month === month;
      const how = await sendFiles(files, `${monthTitle(month)}, ${d.profile.name}`).catch((e: Error) => {
        // Recusou também no segundo toque: baixa, para ninguém ficar preso no mesmo aviso.
        if (!again || e.name !== "NotAllowedError") throw e;
        files!.forEach(download); return "downloaded" as const;
      });
      setReady(null);
      if (month < now && (how === "shared" || (how === "downloaded" && await confirm({ title: "Já mandou ao contador?", description: "Os arquivos foram baixados. Mande por e-mail ou WhatsApp e marque o mês como enviado.", confirmLabel: "Já mandei", cancelLabel: "Ainda não", danger: false })))) await mark();
    } catch (e) {
      if ((e as Error).name === "NotAllowedError" && files) { setReady({ month, files }); toast({ title: "Arquivos prontos", description: "Toque de novo em Enviar." }); }
      else toast({ title: "Não deu para mandar", description: "Confira a internet e tente de novo.", variant: "destructive" });
    }
    setBusy(false);
  };

  return (
    <>
      <Title title="Contador" sub="Todo mês fechado em um resumo só." />
      <div className={COLS}>
        <article className="min-w-0 self-start rounded-[10px] bg-[#f5f3ef] px-5 py-7 text-[#171614] sm:px-12 sm:py-11">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-[2.3rem] font-normal leading-none tracking-[-.01em] sm:text-[2.75rem]" style={serif}>{monthTitle(month)}</h2><p className="mt-2.5 text-[14px] text-[#57534b]">{d.profile.name}{d.profile.kind === "mei" ? ", MEI" : pj && ", PJ"}</p></div>
            <p className="mt-1 text-[13px] text-[#57534b]">{month === now ? "Mês em andamento" : "Resumo para o contador"}</p>
          </div>
          {pj && (
            <div className="mt-7 flex flex-wrap gap-x-11 gap-y-5">
              {([["Notas emitidas, pagas ou não", pj.issued], ["Pró-labore", pj.labore]] as const).map(([label, value]) => <p key={label} className="text-[13px] text-[#57534b]">{label}<span className="mt-1 block text-[22px] font-semibold tabular-nums text-[#171614]">{brl(value)}</span></p>)}
            </div>
          )}
          <div className="mt-7"><Table head="O que entrou" lines={s.ins} total={`Faturamento de ${monthName(month)}`} sum={s.billed} /></div>
          <div className="mt-7"><Table head="O que saiu" lines={s.outs} total="Total de despesas" sum={s.spent} /></div>
          <div className="mt-8 flex flex-wrap gap-x-11 gap-y-5">
            {([["Resultado", s.result], ["Retirada", s.draws], ["Ficou no negócio", s.kept]] as const).map(([label, value]) => <p key={label} className="text-[13px] text-[#57534b]">{label}<span className="mt-1 block text-[22px] font-semibold tabular-nums text-[#171614]">{brl(value)}</span></p>)}
          </div>
          {olderNote(d, month) && <p className="mt-6 text-[13px] text-[#57534b]">{olderNote(d, month)}</p>}
        </article>
        <div className="flex min-w-0 flex-col gap-3">
          <section className={card}>
            <H2>Mandar o resumo</H2>
            <Muted className="mb-4 mt-2">Vai o resumo, a planilha de lançamentos e {receipts.length === 1 ? "1 comprovante" : receipts.length ? `${receipts.length} comprovantes` : "os comprovantes que você anexar"}.</Muted>
            <button type="button" disabled={busy} onClick={() => void send()} className={cn(btnP, "w-full")}><Send className="h-4 w-4" /> {busy ? "Montando os arquivos..." : "Enviar ao contador"}</button>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => save(pdf)} className={btnS}><FileText className="h-4 w-4" /> PDF</button>
              <button type="button" onClick={() => save(csv)} className={btnS}><FileSpreadsheet className="h-4 w-4" /> Planilha</button>
            </div>
          </section>
          <section className={card}>
            <H2>{s.missing.length === 0 ? "Comprovantes em dia" : s.missing.length === 1 ? "Falta 1 comprovante" : `Faltam ${s.missing.length} comprovantes`}</H2>
            {s.missing.length === 0 && <Muted className="mt-2">Nenhuma conta paga em {monthName(month)} está sem comprovante.</Muted>}
            <ul className="mt-1.5">
              {s.missing.map((e) => <li key={e.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-medium">{e.title}</span><span className="block text-[13px] text-muted-foreground">{brl(Number(e.amount))}, {fmt(e.paid_on!, "dd/MM")}</span></span><Attach biz={biz} entry={e} /></li>)}
            </ul>
          </section>
          <section className={cn(card, "flex-1")}>
            <H2 className="mb-2">Meses</H2>
            <ul className="-mx-2.5 space-y-0.5">
              {months.map((m) => {
                const sent = d.sent.find((x) => x.month === m), left = m === month ? s.missing.length : monthSummary(d, m).missing.length;
                return (
                  <li key={m}>
                    <button type="button" aria-pressed={m === month} onClick={() => setMonth(m)} className={cn("flex min-h-[46px] w-full items-center justify-between gap-3 rounded-[14px] px-3.5 text-left text-[14.5px] font-medium transition-colors", m === month ? "bg-secondary" : "hover:bg-secondary/50")}>
                      {m.slice(0, 4) === now.slice(0, 4) ? cap(monthName(m)) : monthTitle(m)}
                      <span className={cn("text-[13px] font-normal", !sent && m < now && left ? "text-warning" : "text-muted-foreground")}>{sent ? `Enviado em ${fmt(sent.sent_on, "dd/MM")}` : m === now ? "Em andamento" : left === 1 ? "Falta 1 comprovante" : left ? `Faltam ${left} comprovantes` : "Não enviado"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {month < now && !d.sent.some((x) => x.month === month) && <button type="button" onClick={() => void mark()} className={cn(btnS, "mt-3 w-full")}>Marcar {monthName(month)} como enviado</button>}
          </section>
        </div>
      </div>
    </>
  );
};
