import type { User } from "@supabase/supabase-js";

/** Como chamar a pessoa. Nome escrito todo em maiúsculas vira só a inicial. */
export const firstName = (name: string) => {
  const n = name.trim().split(/\s+/)[0], rest = n.slice(1);
  return n.slice(0, 1).toLocaleUpperCase("pt-BR") + (rest && n === n.toLocaleUpperCase("pt-BR") ? rest.toLocaleLowerCase("pt-BR") : rest);
};

/** Quem cria a conta pelo Google sai do site e volta: isto lembra que ainda falta escolher a senha. */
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

const FRESH = 10 * 60_000;
/** Conta criada agora, só pelo Google ou Apple. Quem já tinha conta passa direto. */
export const missingPassword = (user: Pick<User, "created_at" | "last_sign_in_at" | "app_metadata">) => {
  const providers = (user.app_metadata.providers ?? []) as string[];
  return !providers.includes("email") && Date.parse(user.last_sign_in_at ?? user.created_at) - Date.parse(user.created_at) < FRESH;
};
