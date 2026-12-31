// Limite da Ctrl AI: duas janelas, de 5 horas e de 7 dias. Quem conta é o servidor
// (função my_ai_limit); aqui fica só o texto. Também usado pela função ctrl-ai-chat e pelo app.

export type AiLimit = {
  plan: string; used: number; limit: number; resets_at: string | null;
  week_used: number; week_limit: number; week_resets_at: string | null; blocked: "window" | "week" | null;
};

const two = (n: number) => String(n).padStart(2, "0");
const DAYS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

/** "às 18:40", "amanhã às 01:00", "quinta-feira às 09:05" ou "em 12/01 às 08:00". */
const when = (iso: string, now: Date) => {
  const d = new Date(iso), hour = `às ${two(d.getHours())}:${two(d.getMinutes())}`;
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5, diff = day(d) - day(now);
  return diff <= 0 ? hour : diff === 1 ? `amanhã ${hour}` : diff < 7 ? `${DAYS[d.getDay()]} ${hour}` : `em ${two(d.getDate())}/${two(d.getMonth() + 1)} ${hour}`;
};

/** A barra de uso. Vale a janela em que sobra menos. */
export const aiLimitView = (s: AiLimit, now: Date) => {
  const week = s.week_limit - s.week_used < s.limit - s.used;
  const [used, limit, reset] = week ? [s.week_used, s.week_limit, s.week_resets_at] : [s.used, s.limit, s.resets_at];
  const left = Math.max(0, limit - used);
  return { part: Math.min(1, used / limit), left, label: `${left} ${left === 1 ? "pergunta restante" : "perguntas restantes"}${week ? " nesta semana" : ""}`, hint: reset ? `Renova ${when(reset, now)}` : "" };
};

/** Por que a Ctrl AI parou de responder. */
export const aiLimitText = (s: AiLimit, now: Date) => {
  const week = s.blocked === "week", reset = week ? s.week_resets_at : s.resets_at;
  return `Você usou as ${week ? s.week_limit : s.limit} perguntas ${week ? "desta semana" : "deste período"}.${reset ? ` Dá para perguntar de novo ${when(reset, now)}.` : ""}`;
};

type Message = { role: "user" | "assistant"; content: string };
/** O que pode ir para a IA: as 20 últimas falas, cada uma com até 4.000 letras. Vazio: não há pergunta. */
export const cleanMessages = (input: unknown): Message[] => {
  if (!Array.isArray(input)) return [];
  const out = input.filter((m): m is Message => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && !!m.content.trim())
    .slice(-20).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  return out[out.length - 1]?.role === "user" ? out : [];
};
