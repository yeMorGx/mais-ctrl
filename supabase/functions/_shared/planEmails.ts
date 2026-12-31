// E-mails do plano (+Essential e +Premium): assinatura, troca de plano, cancelamento, cancelamento desfeito,
// fim do plano e renovação. O webhook do Stripe decide qual mandar com classifyUpdate.
import { box, button, facts, greeting, list, p, shell, SITE } from "./emailKit.ts";
import { BASIC_PRICE_IDS } from "./freeYear.ts";

export type Tier = "basic" | "premium";
export type Plan = { tier: Tier; interval: "month" | "year" };

const idOf = (x: unknown): string | null => (typeof x === "string" ? x : (x as { id?: string } | null | undefined)?.id ?? null);

/** Plano de uma assinatura do Stripe, pelo preço do primeiro item. */
// deno-lint-ignore no-explicit-any
export const planOf = (sub: any): Plan | null => {
  const item = sub?.items?.data?.[0];
  const price = idOf(item?.price) ?? idOf(item?.plan);
  if (!price) return null;
  const interval = item?.price?.recurring?.interval ?? item?.plan?.interval;
  return { tier: BASIC_PRICE_IDS.has(price) ? "basic" : "premium", interval: interval === "year" ? "year" : "month" };
};

export const planName = (pl: Plan) => `${pl.tier === "basic" ? "+Essential" : "+Premium"} ${pl.interval === "year" ? "anual" : "mensal"}`;

/** Fim do período pago (no formato novo do Stripe ele fica no item). */
// deno-lint-ignore no-explicit-any
export const periodEnd = (sub: any): number | null => {
  const t = sub?.cancel_at ?? sub?.items?.data?.[0]?.current_period_end ?? sub?.current_period_end;
  return typeof t === "number" ? t * 1000 : null;
};

export type UpdateKind = "cancel_scheduled" | "cancel_reverted" | "plan_changed" | null;

/**
 * O que mudou numa customer.subscription.updated, a partir de previous_attributes
 * (o Stripe só manda ali os campos que mudaram, com o valor antigo).
 */
// deno-lint-ignore no-explicit-any
export const classifyUpdate = (sub: any, prev: any): UpdateKind => {
  if (!prev || typeof prev !== "object") return null;
  const cancelKeys = "cancel_at_period_end" in prev || "cancel_at" in prev;
  if (cancelKeys) {
    const was = !!prev.cancel_at_period_end || !!prev.cancel_at;
    const now = !!sub?.cancel_at_period_end || !!sub?.cancel_at;
    if (now && !was) return "cancel_scheduled";
    if (!now && was) return "cancel_reverted";
  }
  const before = idOf(prev?.items?.data?.[0]?.price) ?? idOf(prev?.plan);
  const after = idOf(sub?.items?.data?.[0]?.price) ?? idOf(sub?.plan);
  if (before && after && before !== after) return "plan_changed";
  return null;
};

const date = (ms: number | null) =>
  ms == null ? "o fim do período atual" : new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" });

const FEATURES: Record<Tier, string[]> = {
  basic: ["Até 10 assinaturas", "Análise e gráficos", "+Share: crie 1 divisão", "40 perguntas à Ctrl AI por semana"],
  premium: ["Assinaturas ilimitadas", "+Share: divida assinaturas", "+Invest: carteira e proventos", "200 perguntas à Ctrl AI por semana", "Couple: as contas do casal", "Relatórios"],
};

export type Email = { subject: string; html: string };
const dash = () => button("Abrir meu painel", `${SITE}/dashboard`);
const plans = () => button("Ver os planos", `${SITE}/pricing`, "dark");

export const createdEmail = (name: string, pl: Plan, renewsAt: number | null): Email => ({
  subject: `Seu plano ${planName(pl)} está ativo`,
  html: shell({
    title: `Plano ${planName(pl)} ativo`, preheader: `Assinatura confirmada. Próxima cobrança em ${date(renewsAt)}.`,
    content: `${greeting(name)}
      ${box("success", `Plano ${planName(pl)} ativo`, "Sua assinatura foi confirmada.")}
      ${facts([["Plano", planName(pl)], ["Próxima cobrança", date(renewsAt)]])}
      ${p("O que entra no seu plano:")}
      ${list(FEATURES[pl.tier])}
      ${dash()}`,
  }),
});

export const changedEmail = (name: string, from: Plan, to: Plan, renewsAt: number | null): Email => {
  const up = from.tier === "basic" && to.tier === "premium";
  return {
    subject: `Seu plano mudou para ${planName(to)}`,
    html: shell({
      title: "Plano alterado", preheader: `De ${planName(from)} para ${planName(to)}.`,
      content: `${greeting(name)}
        ${box(up ? "success" : "info", "Plano alterado", `Sua assinatura passou de ${planName(from)} para ${planName(to)}.`)}
        ${facts([["Antes", planName(from)], ["Agora", planName(to)], ["Próxima cobrança", date(renewsAt)]])}
        ${p("Os valores da troca aparecem no recibo enviado pelo Stripe.", { muted: true })}
        ${up ? `${p("O que passa a entrar:")}${list(FEATURES.premium)}` : ""}
        ${dash()}`,
    }),
  };
};

export const cancelScheduledEmail = (name: string, pl: Plan, endsAt: number | null): Email => ({
  subject: "Cancelamento confirmado",
  html: shell({
    title: "Cancelamento confirmado", preheader: `Seu ${planName(pl)} continua até ${date(endsAt)}.`,
    content: `${greeting(name)}
      ${p(`Recebemos o cancelamento do seu plano ${planName(pl)}. Não haverá novas cobranças.`)}
      ${box("info", `O acesso continua até ${date(endsAt)}`, "Até lá, tudo do plano segue liberado. Depois, a conta volta para o plano grátis, com os seus dados guardados.")}
      ${p("Mudou de ideia? Dá para desfazer o cancelamento pelo painel antes dessa data.")}
      ${dash()}`,
  }),
});

export const cancelRevertedEmail = (name: string, pl: Plan, renewsAt: number | null): Email => ({
  subject: "Cancelamento desfeito",
  html: shell({
    title: "Cancelamento desfeito", preheader: `Seu ${planName(pl)} continua ativo.`,
    content: `${greeting(name)}
      ${box("success", "Seu plano continua ativo", `O cancelamento do ${planName(pl)} foi desfeito.`)}
      ${facts([["Plano", planName(pl)], ["Próxima cobrança", date(renewsAt)]])}
      ${dash()}`,
  }),
});

export const endedEmail = (name: string, pl: Plan | null): Email => ({
  subject: "Seu plano acabou",
  html: shell({
    title: "Seu plano acabou", preheader: "A conta voltou para o plano grátis.",
    content: `${greeting(name)}
      ${box("warning", "Seu plano acabou", `${pl ? `O ${planName(pl)} foi encerrado` : "Sua assinatura foi encerrada"} e a conta voltou para o plano grátis.`)}
      ${p("Seus dados continuam na conta. No plano grátis, o painel mostra até 2 assinaturas.")}
      ${p("Para voltar a ter tudo, é só assinar de novo:")}
      ${plans()}`,
  }),
});

export const renewedEmail = (name: string, pl: Plan | null, renewsAt: number | null): Email => ({
  subject: "Sua assinatura foi renovada",
  html: shell({
    title: "Assinatura renovada", preheader: pl ? `Seu ${planName(pl)} foi renovado.` : "Sua assinatura foi renovada.",
    content: `${greeting(name)}
      ${box("success", "Assinatura renovada", pl ? `Seu plano ${planName(pl)} foi renovado.` : "Sua assinatura foi renovada.")}
      ${facts([...(pl ? [["Plano", planName(pl)] as [string, string]] : []), ["Próxima cobrança", date(renewsAt)]])}
      ${dash()}`,
  }),
});
