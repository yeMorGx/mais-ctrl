// E-mail para quem convidou, quando a pessoa aceita: +Share (entrou na divisão) e +Couple (entrou no espaço).
import { box, button, esc, facts, greeting, p, shell, SITE } from "./emailKit.ts";

export type JoinData = { who?: string | null; name?: string | null; people?: number; mine?: number | null; theirs?: number | null; custom?: boolean };
const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const first = (v: unknown) => clean(v, 200).split(" ")[0].slice(0, 40);
const money = (v: unknown) => `R$ ${Number(v ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const joinEmail = (kind: string, to: string, data: JoinData): { subject: string; html: string } | null => {
  const hello = greeting(first(to) || "tudo bem?");
  if (kind === "couple") {
    const who = first(data.who) || "Seu par", title = `${who} entrou no +Couple`;
    return { subject: title, html: shell({
      title, preheader: "Agora o espaço é de vocês dois.",
      content: `${hello}${p(`<strong>${esc(who)}</strong> aceitou o seu convite. Agora o espaço é de vocês dois.`)}
        ${p("Contas, sonhos, datas e lugares que um colocar aparecem para o outro.")}
        ${button("Abrir o +Couple", `${SITE}/mais2`)}`,
      footer: "Você recebeu este e-mail porque convidou alguém para o +Couple no +Ctrl.",
    }) };
  }
  if (kind !== "share") return null;
  const who = first(data.who) || "Alguém", name = clean(data.name, 60) || "assinatura", title = `${who} entrou na divisão do ${name}`;
  return { subject: title, html: shell({
    title, preheader: `Agora vocês são ${Number(data.people ?? 2)} dividindo.`,
    content: `${hello}${p(`<strong>${esc(who)}</strong> aceitou o seu convite e agora divide o <strong>${esc(name)}</strong> com você.`)}
      ${data.custom
        ? box("warning", `Defina a parte de ${esc(who)}`, "Nesta assinatura você escolhe quanto cada um paga. Quem entrou ainda está com R$ 0,00.")
        : facts([["Pessoas na divisão", String(Number(data.people ?? 2))], [`Parte de ${esc(who)}`, money(data.theirs)], ["Sua parte agora", money(data.mine)]])}
      ${button("Ver a divisão", `${SITE}/divididas`)}`,
    footer: "Você recebeu este e-mail porque convidou alguém para dividir uma assinatura no +Ctrl.",
  }) };
};
