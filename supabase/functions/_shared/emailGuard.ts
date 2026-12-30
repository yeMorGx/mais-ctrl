const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;

export const isEmail = (v: string) => v.length <= 254 && EMAIL.test(v);

/** Pelo app, cada pessoa só manda e-mail para si mesma. O servidor e a administração mandam para qualquer um. */
export const canEmail = ({ trusted, caller, to }: { trusted?: boolean; caller: string | null | undefined; to: unknown }): boolean =>
  !!clean(to) && (trusted === true || clean(caller).toLowerCase() === clean(to).toLowerCase());

export type SupportInput = { name: string; email: string; subject: string; message: string };

/** Mensagem de suporte limpa, ou null quando algum campo não serve. */
export const supportInput = (raw: unknown): SupportInput | null => {
  const r = (raw ?? {}) as Record<string, unknown>;
  const m = { name: clean(r.name), email: clean(r.email).toLowerCase(), subject: clean(r.subject), message: clean(r.message) };
  const fits = m.name && m.name.length <= 120 && isEmail(m.email) && m.subject && m.subject.length <= 200 && m.message && m.message.length <= 5000;
  return fits ? m : null;
};
