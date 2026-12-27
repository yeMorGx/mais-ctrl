import type { Business } from "@/hooks/useBusiness";
import type { BizContract, BizEntry } from "@/lib/business";
import { monthName, useAct } from "./parts";

/** Marca a nota de um contrato como emitida, e depois como recebida. */
export const useIssue = (biz: Business, today: string) => {
  const act = useAct();
  return {
    issue: (c: BizContract, month: string) => {
      let id: string | null = null;
      return act(async () => { id = await biz.issueNote(c, month, today, `Trabalho de ${monthName(month)}`); }, `Nota de ${c.client} emitida`, async () => { if (id) await biz.removeEntry({ id, receipt_path: null }); });
    },
    receive: (e: BizEntry) => act(() => biz.editEntry(e.id, { paid_on: today }), `${e.title}: recebido`, () => biz.editEntry(e.id, { paid_on: null })),
  };
};
