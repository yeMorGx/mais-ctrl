// E-mail dos compromissos do casal: a folhinha do calendário, com o que vem por aí.
import type { Reminder } from "../_shared/calendar.ts";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const WEEK = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
export const MAX_ITEMS = 12;

const when = (days: number) => (days === 0 ? "Hoje" : days === 1 ? "Amanhã" : `Em ${days} dias`);
const weekday = (iso: string) => WEEK[new Date(`${iso}T00:00:00Z`).getUTCDay()];

/** Um só: o nome dele. Vários: quantos são. */
export const reminderSubject = (list: Reminder[]) => {
  const [a] = list;
  return list.length > 1 ? `${list.length} compromissos de vocês chegando` : `${when(a.days)}${a.at_time ? `, às ${a.at_time}` : ""}: ${a.title}`;
};

/** `esc` protege tudo o que o casal escreveu. */
export const reminderContent = (list: Reminder[], esc: (s: unknown) => string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 14px 0;">${list.slice(0, MAX_ITEMS).map((r) => `<tr>
    <td width="68" valign="top" style="padding:0 16px 14px 0;"><table role="presentation" width="68" cellpadding="0" cellspacing="0" style="background:#FF8E78;border-radius:14px;"><tr><td align="center" style="padding:9px 0 10px 0;color:#2B0B08;font-size:13px;line-height:1.1;font-weight:600;">${MONTHS[+r.on.slice(5, 7) - 1]}<br><span style="font-size:27px;line-height:1.05;font-weight:700;">${+r.on.slice(8, 10)}</span></td></tr></table></td>
    <td valign="middle" style="padding:0 0 14px 0;">
      <p style="margin:0;font-size:17px;line-height:1.35;font-weight:700;color:#141414;">${esc(r.title)}</p>
      <p style="margin:3px 0 0 0;font-size:14px;line-height:1.5;color:#6B6B68;">${when(r.days)}, ${weekday(r.on)}${r.at_time ? `, às ${esc(r.at_time)}` : ""}${r.place ? `<br>${esc(r.place)}` : ""}</p>
    </td></tr>`).join("")}</table>${list.length > MAX_ITEMS ? `<p style="margin:0 0 16px 0;font-size:14px;color:#6B6B68;">E mais ${list.length - MAX_ITEMS} no calendário.</p>` : ""}`;
