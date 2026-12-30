// Avisos do +Couple no celular: o que dizer e em que dia. Só contas e textos, sem banco, para rodar também nos testes.
import { addDays, daysUntil, nextStart, weekdayOf, type Repeats } from "./calendar.ts";
import { coupleMonth, type CoupleMoney } from "./coupleMoney.ts";
import type { Note } from "./push.ts";

/** Cada um tem o seu botão em Avisos. Os mesmos nomes ficam em `push_off`, para o que a pessoa desligou. */
export const KINDS = [
  "anniversary", "birthday", "plans", "after", "milestone", "holiday", "memory", "nodate", "morning",
  "bill", "paid", "settle", "dream", "gift", "wish", "place", "hug", "joined", "arrive", "left", "battery", "near",
] as const;
export type Kind = (typeof KINDS)[number];

export type CoupleDay = {
  id: string; owner: string; partner: string; names: Record<string, string>;
  /** Começo do namoro, só quando o casal informou. */
  started: string | null; createdOn: string;
  dates: { id: string; member_id: string | null; title: string; day: string; yearly: boolean }[];
  events: { id: string; member_id: string | null; title: string; starts_on: string; ends_on: string | null; at_time: string | null; repeats: Repeats; place: string | null; remind: number | null }[];
  outings: { id: string; title: string; scheduled_on: string; at_time: string | null; place_id: string | null; done_at: string | null }[];
  places: { id: string; name: string; address: string | null; visited_on: string | null }[];
  votes: { place_id: string; member_id: string; want: boolean }[];
  wishes: { member_id: string; given_at: string | null }[];
  money: CoupleMoney;
};
export type Alert = { kind: Kind; note: Note };

const brl = (v: number, en = false) => `R$ ${Number(v).toLocaleString(en ? "en-US" : "pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const count = (n: number, en = false) => n.toLocaleString(en ? "en-US" : "pt-BR");
const monthName = (iso: string, lang: string) => new Date(`${iso.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString(lang, { month: "long", timeZone: "UTC" });
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const years = (n: number) => [`${n} ${n === 1 ? "ano" : "anos"}`, `${n} ${n === 1 ? "year" : "years"}`];
const note = (pt: [string, string], en: [string, string], path: string, tag: string): Note => ({ pt: { title: pt[0], body: pt[1] }, en: { title: en[0], body: en[1] }, path, tag });

/** Os avisos de hoje para uma pessoa, do mais importante para o menos. */
export const dailyFor = (c: CoupleDay, user: string, today: string, off: string[] = []): Alert[] => {
  const other = user === c.owner ? c.partner : c.owner, name = c.names[other] || "Seu par", list: Alert[] = [];
  const add = (kind: Kind, n: Note) => { if (!off.includes(kind)) list.push({ kind, note: n }); };
  const yearly = (day: string, within: number) => { const on = nextStart({ starts_on: day, repeats: "yearly" }, today, within); return on && daysUntil(today, on); };
  const juntos = c.started ? daysUntil(c.started, today) : 0;

  if (c.started && juntos > 1) {
    const left = yearly(c.started, 1), n = +addDays(today, left ?? 0).slice(0, 4) - +c.started.slice(0, 4), [pt, en] = years(n);
    if (left === 0 && n > 0) add("anniversary", note(["Parabéns pra vocês!", `Hoje vocês fazem ${pt} de namoro.`], ["Happy anniversary!", `Today you two celebrate ${en} together.`], "/mais2", "namoro"));
    if (left === 1 && n > 0) add("anniversary", note(["Amanhã é aniversário de namoro", `${upper(pt)} juntos. Já pensou em algo especial?`], ["Your anniversary is tomorrow", `${upper(en)} together. Any plans?`], "/mais2/datas", "namoro"));
  }

  for (const d of c.dates) {
    if (d.member_id === user) continue;
    const left = d.yearly ? yearly(d.day, 7) : nextStart({ starts_on: d.day, repeats: "none" }, today, 7) && daysUntil(today, d.day);
    if (left !== 7 && left !== 1 && left !== 0) continue;
    if (!d.member_id) {
      if (left === 7) continue;
      add("plans", note([left ? `Amanhã: ${d.title}` : `Hoje: ${d.title}`, "Uma data de vocês."], [left ? `Tomorrow: ${d.title}` : `Today: ${d.title}`, "One of your dates."], "/mais2/datas", `data-${d.id}`));
      continue;
    }
    const open = c.wishes.filter((w) => w.member_id === other && !w.given_at).length;
    const gift = left === 0 ? ["Dê os parabéns.", "Wish them a happy birthday."]
      : open ? [`Tem ${open} ${open === 1 ? "desejo" : "desejos"} na lista. Dá tempo de escolher.`, `${open} ${open === 1 ? "wish" : "wishes"} on the list. There is still time to choose.`]
      : ["Ainda dá tempo de preparar algo.", "There is still time to plan something."];
    add("birthday", note(
      [left === 0 ? `Hoje é aniversário de ${name}` : left === 1 ? `Amanhã é aniversário de ${name}` : `Aniversário de ${name} em 7 dias`, gift[0]],
      [left === 0 ? `Today is ${name}'s birthday` : left === 1 ? `${name}'s birthday is tomorrow` : `${name}'s birthday is in 7 days`, gift[1]],
      open && left ? "/mais2/desejos" : "/mais2/datas", `aniversario-${d.id}`));
  }

  for (const o of c.outings) {
    if (o.done_at) continue;
    const left = daysUntil(today, o.scheduled_on.slice(0, 10)), at = o.at_time?.slice(0, 5), place = c.places.find((p) => p.id === o.place_id)?.name;
    const where = place && place !== o.title ? place : null;
    const body = [`${o.title}${at ? `, às ${at}` : ""}${where ? `, em ${where}` : ""}.`, `${o.title}${at ? `, at ${at}` : ""}${where ? `, ${where}` : ""}.`];
    if (left === 0) add("plans", note(["Hoje tem encontro", body[0]], ["You have a date today", body[1]], "/mais2/encontros", `encontro-${o.id}`));
    if (left === 1) add("plans", note(["Amanhã tem encontro", body[0]], ["You have a date tomorrow", body[1]], "/mais2/encontros", `encontro-${o.id}`));
    if (left === -1) add("after", note([`Como foi ${o.title}?`, "Marque que aconteceu, para ficar na história de vocês."], [`How was ${o.title}?`, "Mark it as done to keep it in your story."], "/mais2/encontros", `encontro-${o.id}`));
  }

  for (const e of c.events) {
    if (e.remind == null || (e.member_id && e.member_id !== user)) continue;
    const on = nextStart(e, today, e.remind), left = on && daysUntil(today, on);
    if (left !== e.remind) continue;
    const at = e.at_time?.slice(0, 5), when = left === 0 ? ["Hoje", "Today"] : left === 1 ? ["Amanhã", "Tomorrow"] : [`Em ${left} dias`, `In ${left} days`];
    const say = (t: string | null, none: string) => [t, e.place].filter(Boolean).join(", ") + (t || e.place ? "." : none);
    add("plans", note([`${when[0]}: ${e.title}`, say(at ? `Às ${at}` : null, "Está no calendário de vocês.")], [`${when[1]}: ${e.title}`, say(at ? `At ${at}` : null, "It is on your calendar.")], "/mais2/calendario", `compromisso-${e.id}`));
  }

  // Contas: a véspera pode cair no mês anterior ao do vencimento.
  const pair = { owner: c.owner, partner: c.partner };
  for (const left of [0, 1]) {
    const due = addDays(today, left);
    for (const i of coupleMonth(c.money, pair, `${due.slice(0, 7)}-01`).items) {
      if (i.paid || i.due !== due || (i.bill.payer && i.bill.payer !== user)) continue;
      add("bill", note([`${i.bill.name} vence ${left ? "amanhã" : "hoje"}`, `${brl(i.amount)}, conta de vocês dois.`], [`${i.bill.name} is due ${left ? "tomorrow" : "today"}`, `${brl(i.amount, true)}, one of your shared bills.`], "/mais2/contas", `conta-${i.bill.id}`));
    }
  }
  if (today.slice(8, 10) === "01") {
    const last = `${addDays(today, -1).slice(0, 7)}-01`, { settle } = coupleMonth(c.money, pair, last);
    if (settle.amount >= 1) {
      const mine = settle.from === user;
      add("settle", note([`Acerto de ${monthName(last, "pt-BR")}: ${brl(settle.amount)}`, mine ? `Você passa para ${name}.` : `${name} passa para você.`],
        [`${upper(monthName(last, "en-US"))} balance: ${brl(settle.amount, true)}`, mine ? `You pay ${name}.` : `${name} pays you.`], "/mais2", "acerto"));
    }
  }

  if (juntos > 0 && (juntos === 100 || juntos === 500 || juntos % 1000 === 0))
    add("milestone", note([`${count(juntos)} dias juntos!`, "Hoje é dia de comemorar."], [`${count(juntos, true)} days together!`, "Today is worth celebrating."], "/mais2", "marco"));

  const md = today.slice(5), lovers = daysUntil(today, `${today.slice(0, 4)}-06-12`);
  if (lovers === 7) add("holiday", note(["Dia dos Namorados em 7 dias", "Dá tempo de combinar um encontro."], ["Valentine's Day in Brazil is in 7 days", "There is still time to plan a date."], "/mais2/encontros", "data-do-ano"));
  if (lovers === 0) add("holiday", note(["Feliz Dia dos Namorados!", `Mande um carinho para ${name}.`], ["Happy Valentine's Day!", `Send ${name} some love.`], "/mais2", "data-do-ano"));
  if (md === "12-25") add("holiday", note(["Feliz Natal!", `Para você e ${name}.`], ["Merry Christmas!", `To you and ${name}.`], "/mais2", "data-do-ano"));
  if (md === "01-01") add("holiday", note(["Feliz Ano Novo!", `Que venham muitos dias bons com ${name}.`], ["Happy New Year!", `Here is to many good days with ${name}.`], "/mais2", "data-do-ano"));

  const old = c.places.find((p) => p.visited_on && p.visited_on.slice(5, 10) === md && p.visited_on.slice(0, 4) < today.slice(0, 4));
  if (old) {
    const [pt, en] = years(+today.slice(0, 4) - +old.visited_on!.slice(0, 4));
    add("memory", note([`Há ${pt}, vocês em ${old.name}`, "Que tal voltar?"], [`${upper(en)} ago, you were at ${old.name}`, "How about going back?"], "/mais2/lugares", "lembranca"));
  }

  // Quinta-feira, antes do fim de semana, e no máximo uma vez a cada três semanas.
  if (weekdayOf(today) === 4 && !c.outings.some((o) => !o.done_at && o.scheduled_on >= today)) {
    const last = [...c.outings.map((o) => o.scheduled_on), ...c.places.flatMap((p) => p.visited_on ?? [])].filter((d) => d < today).sort().pop();
    const days = last ? daysUntil(last, today) : 0;
    if (days >= 21 && days % 21 < 7) {
      const wants = (p: string, u: string) => c.votes.some((v) => v.place_id === p && v.member_id === u && v.want);
      const idea = c.places.find((p) => !p.visited_on && wants(p.id, user) && wants(p.id, other));
      add("nodate", note([`${days} dias sem encontro`, idea ? `Que tal ${idea.name}? Os dois querem ir.` : "Que tal combinar algo para o fim de semana?"],
        [`${days} days without a date`, idea ? `How about ${idea.name}? You both want to go.` : "How about planning something for the weekend?"], "/mais2/encontros", "sem-encontro"));
    }
  }

  if (!list.length && juntos > 0) add("morning", note([`Bom dia! ${count(juntos)} ${juntos === 1 ? "dia" : "dias"} juntos`, `Mande um carinho para ${name}.`], [`Good morning! ${count(juntos, true)} ${juntos === 1 ? "day" : "days"} together`, `Send ${name} some love.`], "/mais2", "bom-dia"));
  return list;
};

/** O celular toca uma vez só por faixa do dia: o primeiro aviso dá o título e os outros entram embaixo. Cada faixa tem a sua etiqueta, para um aviso não apagar o anterior. */
export const together = (list: Alert[], band = "dia"): Note | null => {
  if (!list.length) return null;
  const [first, ...rest] = list.map((a) => a.note);
  if (!rest.length) return { ...first, tag: `casal-${band}` };
  const text = (l: "pt" | "en") => ({ title: first[l].title, body: [first[l].body, ...rest.map((n) => n[l].title)].join("\n") });
  return { pt: text("pt"), en: text("en"), path: "/mais2", tag: `casal-${band}` };
};

export type News = { kind: string; data: Record<string, unknown> };
/** O que acabou de acontecer. `list`: avisos do mesmo tipo, que saem em um só. */
export const joinNews = (list: News[], who: string): Note | null => {
  if (!list.length) return null;
  const { kind, data } = list[list.length - 1], n = list.length, thing = String(data.name ?? ""), amount = Number(data.amount ?? 0), pct = Number(data.pct ?? 0);
  const more = n > 1 ? [`${thing} e mais ${n - 1}`, `${thing} and ${n - 1} more`] : [thing, thing];
  switch (kind) {
    case "gift": return note([n > 1 ? `${who} te deu ${n} presentes` : `${who} te deu um presente`, "Toque para abrir."], [n > 1 ? `${who} gave you ${n} gifts` : `${who} gave you a gift`, "Tap to open."], "/mais2/desejos", "presente");
    case "wish": return note([n > 1 ? `${who} tem ${n} desejos novos` : `${who} tem um desejo novo`, more[0]], [n > 1 ? `${who} has ${n} new wishes` : `${who} has a new wish`, more[1]], "/mais2/desejos", "desejo");
    case "place": return note([n > 1 ? `${who} quer ir a ${n} lugares novos` : `${who} quer ir a um lugar novo`, `${more[0]}. Você também quer?`], [n > 1 ? `${who} wants to go to ${n} new places` : `${who} wants to go somewhere new`, `${more[1]}. Do you?`], "/mais2/lugares", "lugar");
    case "dream": return note([n > 1 ? `${who} criou ${n} sonhos` : `${who} criou um sonho`, more[0]], [n > 1 ? `${who} added ${n} dreams` : `${who} added a dream`, more[1]], "/mais2/sonhos", "sonho");
    case "saved": {
      const sum = list.reduce((s, x) => s + Number(x.data.amount ?? 0), 0);
      return note([`${who} guardou ${brl(sum)}`, `${thing} já tem ${pct}%.`], [`${who} saved ${brl(sum, true)}`, `${thing} is at ${pct}%.`], "/mais2/sonhos", "sonho");
    }
    case "step": return pct >= 100 ? note([`Vocês conseguiram: ${thing}!`, "O sonho está completo."], [`You did it: ${thing}!`, "The dream is complete."], "/mais2/sonhos", "sonho")
      : pct >= 90 ? note([`Falta pouco para ${thing}`, `Só mais ${brl(Number(data.missing ?? 0))}.`], [`${thing} is almost there`, `Just ${brl(Number(data.missing ?? 0), true)} to go.`], "/mais2/sonhos", "sonho")
      : note([`${thing} chegou na metade!`, `Vocês já guardaram ${pct}%.`], [`${thing} is halfway there!`, `You have saved ${pct}%.`], "/mais2/sonhos", "sonho");
    case "paid": return note([n > 1 ? `${who} pagou ${n} contas` : `${who} pagou ${thing}`, n > 1 ? more[0] : brl(amount)], [n > 1 ? `${who} paid ${n} bills` : `${who} paid ${thing}`, n > 1 ? more[1] : brl(amount, true)], "/mais2/contas", "paga");
    case "joined": return note([`${who} entrou no +Couple`, "Agora o espaço é de vocês dois."], [`${who} joined +Couple`, "The space now belongs to you both."], "/mais2", "entrou");
    case "hug": return note([`${who} está pensando em você`, "Mande um carinho de volta."], [`${who} is thinking of you`, "Send some love back."], "/mais2", "carinho");
    case "arrive": return note([`${who} chegou ${data.at === "work" ? "no trabalho" : "em casa"}`, "Veja no mapa de vocês."], [`${who} got ${data.at === "work" ? "to work" : "home"}`, "See it on your map."], "/mais2/lugares", "chegou");
    case "left": return note([`${who} saiu do trabalho`, "Veja no mapa de vocês."], [`${who} left work`, "See it on your map."], "/mais2/lugares", "chegou");
    case "battery": return note([`${who} está com ${Number(data.level)}% de bateria`, "Se parar de responder, pode ser isso."], [`${who}'s phone is at ${Number(data.level)}%`, "If they stop replying, that may be why."], "/mais2/lugares", "bateria");
    case "near": return note([`${who} está perto de você`, "Que tal se encontrarem?"], [`${who} is close to you`, "How about meeting up?"], "/mais2/lugares", "perto");
    default: return null;
  }
};
