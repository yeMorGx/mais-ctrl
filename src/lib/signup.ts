import type { User } from "@supabase/supabase-js";

/** Como chamar a pessoa. Nome escrito todo em maiúsculas vira só a inicial. */
export const firstName = (name: string) => {
  const n = name.trim().split(/\s+/)[0], rest = n.slice(1);
  return n.slice(0, 1).toLocaleUpperCase("pt-BR") + (rest && n === n.toLocaleUpperCase("pt-BR") ? rest.toLocaleLowerCase("pt-BR") : rest);
};

/** Quem cria a conta pelo Google sai do site e volta: isto lembra que as perguntas já foram respondidas e só falta a senha. */
const KEY = "maisctrl_signup_password";
export type PasswordStep = { redirect: string; name: string };
export const startPasswordStep = (step: PasswordStep) => localStorage.setItem(KEY, JSON.stringify(step));
export const clearPasswordStep = () => localStorage.removeItem(KEY);
export const passwordStep = (): PasswordStep | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as PasswordStep | null;
    return typeof s?.redirect === "string" && typeof s.name === "string" ? s : null;
  } catch { return null; }
};

const DONE = "maisctrl_signup_done";
/** Guarda neste navegador que esta conta já passou pelo cadastro. */
export const markSignupDone = (id: string) => { try { localStorage.setItem(DONE, id); } catch { /* navegador sem armazenamento */ } };
const doneHere = (id: string) => { try { return localStorage.getItem(DONE) === id; } catch { return false; } };

/** Conta que nasceu pelo Google ou pela Apple e ainda não passou pelo cadastro. Quem já tem e-mail e senha entra direto. */
export const needsSignup = (user: Pick<User, "id" | "app_metadata" | "user_metadata">) => {
  const providers = (user.app_metadata?.providers ?? []) as string[];
  return providers.length > 0 && !providers.includes("email") && !user.user_metadata?.signup_done && !user.user_metadata?.onboarding && !doneHere(user.id);
};

const INVITES = /^\/(convite|invite|share\/invite|premium)(\/|$)/;
/** Para onde mandar quem ainda não fez o cadastro. Null: a página é pública e pode ser vista sem ele. */
export const signupPath = (pathname: string, search: string, inPanel: boolean) =>
  INVITES.test(pathname) ? `/comecar?redirect=${encodeURIComponent(pathname + search)}` : inPanel ? "/comecar" : null;
