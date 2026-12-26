import type { BizEntry } from "./business";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Texto pronto para cobrar um cliente. `note` é o fim da mensagem, como a chave Pix. */
export const chargeText = (e: BizEntry, note: string | null, today: string) => {
  const what = `${e.detail || e.title} (${brl(Number(e.amount))})`, day = e.due_on.slice(5).split("-").reverse().join("/");
  const end = note?.trim() ? ` ${note.trim().replace(/\.+$/, "")}.` : "";
  if (e.due_on < today) return `Oi! O pagamento de ${what} venceu em ${day}.${end} Me avisa quando fizer?`;
  return `Oi! Passando para lembrar do pagamento de ${what}, que vence ${e.due_on === today ? "hoje" : `em ${day}`}.${end}`;
};

/** Abre a conversa com o texto escrito. Sem telefone, o WhatsApp pergunta para quem mandar. */
export const whatsappUrl = (phone: string | null, text: string) => {
  const n = phone?.replace(/\D/g, "") ?? "";
  return `https://wa.me/${n && n.length <= 11 ? `55${n}` : n}?text=${encodeURIComponent(text)}`;
};
