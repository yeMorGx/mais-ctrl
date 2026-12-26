import type { ReadEarning } from "./printText";
import { sourceOf } from "./runs";

type Line = { source: string; amount: string; units: string };

/** App com só o campo de valor na tela: a quantidade não entra, porque a pessoa não teria como conferir. */
const onlyValue = (id: string) => !sourceOf(id).works.some((w) => w === "encomenda" || w === "loja");

/**
 * Junta o que veio do print com o que já está na tela. O mesmo app troca o valor; os outros ficam como estão.
 * Print sem o nome do app vai para o único que falta preencher ou para o único do cadastro.
 */
export const mergePrint = <T extends Line>(lines: T[], read: ReadEarning[], sources: string[], blank: (source: string) => T, fill: (line: T, amount: string, units: string) => T): T[] => {
  let out = [...lines];
  for (const e of read) {
    let source = e.source;
    // Dois apps sem nome: a pessoa diz qual é qual.
    if (source === "outro" && read.filter((x) => x.source === "outro").length === 1) {
      const empty = out.filter((l) => !Number(l.amount) && !sourceOf(l.source).named), mine = sources.filter((s) => !sourceOf(s).named);
      source = empty.length === 1 ? empty[0].source : mine.length === 1 ? mine[0] : "outro";
    }
    const at = source === "outro" ? undefined : out.find((l) => l.source === source);
    const next = fill(at ?? blank(source), e.amount.toFixed(2), e.units && !onlyValue(source) ? String(e.units) : "");
    out = at ? out.map((l) => (l === at ? next : l)) : [...out, next];
  }
  return out;
};
