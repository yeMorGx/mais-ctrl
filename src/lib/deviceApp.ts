// O que só o app Android faz: localização com o app fechado, km do +Driver, avisos na barra e atualização.
// Do outro lado: android/app/src/main/java/com/maisctrl/app/PhonePlugin.java.
import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";
import { isEn } from "@/i18n/lang";
import { fixRows } from "./fixedPoint";
import { isNativeApp } from "./native";

export type Drive = { km: number; ms: number; running: boolean };
export type PhoneState = {
  version: number; location: boolean; /** Localização exata, e não aproximada. */ precise: boolean; /** O GPS do aparelho está ligado. */ gps: boolean;
  /** "Permitir o tempo todo". */ background: boolean; notifications: boolean; /** Fora da economia de bateria. */ battery: boolean;
  /** Mandando a posição para o par. */ couple: boolean; drive?: Drive;
};
export type UpdateEvent = { percent?: number; failed?: "cancelada" | "falhou" };
type Started = PhoneState & { started: boolean };
interface PhonePlugin {
  status(): Promise<PhoneState>;
  ask(o: { what: "location" | "background" | "notifications" | "battery" }): Promise<PhoneState>;
  settings(): Promise<void>;
  language(o: { lang: "pt" | "en" }): Promise<void>;
  startCouple(o: { url: string; key: string; token: string; name: string }): Promise<Started>;
  stopCouple(): Promise<PhoneState>;
  fixes(o: { list: number[][] }): Promise<void>;
  startDrive(o: { cost: number; fuel: string }): Promise<Started>;
  pauseDrive(): Promise<PhoneState>;
  clearDrive(): Promise<PhoneState>;
  pushToken(): Promise<{ token: string | null }>;
  latest(): Promise<{ code: number; name: string; size: number; current: number }>;
  update(): Promise<{ needs: boolean }>;
  addListener(event: "changed", fn: (s: PhoneState) => void): Promise<PluginListenerHandle>;
  addListener(event: "token", fn: () => void): Promise<PluginListenerHandle>;
  addListener(event: "update", fn: (e: UpdateEvent) => void): Promise<PluginListenerHandle>;
}
export const Phone = registerPlugin<PhonePlugin>("Celular");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

/** Mantém o par vendo a pessoa com o app fechado. Falso se o celular não deixou: aí vale só com ele aberto. */
export const keepSharing = async (name: string) => {
  const { data: token, error } = await db.rpc("couple_where_device");
  if (error || !token) return false;
  await Phone.fixes({ list: fixRows() });
  const { started } = await Phone.startCouple({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, token, name });
  // Sem o serviço rodando, o par não pode ler "o tempo todo".
  if (!started) await forgetDevice();
  return started;
};
const forgetDevice = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) await db.from("couple_where").update({ token_hash: null }).eq("user_id", session.user.id);
};

const OFF = "ctrl.push.off";
export const pushOff = () => { try { return localStorage.getItem(OFF) === "1"; } catch { return false; } };
/** Diz ao servidor que este celular recebe avisos, ou que parou de receber. */
export const savePush = async (on: boolean) => {
  try { if (on) localStorage.removeItem(OFF); else localStorage.setItem(OFF, "1"); } catch { /* sem armazenamento: vale só agora */ }
  const { token } = await Phone.pushToken();
  if (!token) return false;
  const { error } = await db.rpc(on ? "save_push_device" : "drop_push_device", on ? { _token: token, _lang: isEn ? "en" : "pt" } : { _token: token });
  return !error;
};

/** Antes de sair da conta: este celular para de receber os avisos dela e de mostrar onde ela está. */
export const leavePhone = async () => {
  if (!isNativeApp()) return;
  try {
    const [{ data: { session } }, state, { token }] = await Promise.all([supabase.auth.getSession(), Phone.status(), Phone.pushToken()]);
    if (!session) return;
    if (token) await db.rpc("drop_push_device", { _token: token });
    if (state.couple) { await Phone.stopCouple(); await db.from("couple_where").delete().eq("user_id", session.user.id); }
  } catch { /* sem internet, sai mesmo assim */ }
};

/** Avisa o par no celular dele. O servidor confere se é verdade, e avisa uma vez só. */
export const tellPartner = (body: { what: "where" } | { what: "bill"; id: string }) => { void supabase.functions.invoke("couple-push", { body }).catch(() => undefined); };

/** `com.maisctrl.app://abrir/mais2/lugares` → `/mais2/lugares`. Só telas do próprio app. */
export const pathIn = (url: string) => {
  const path = url.match(/^com\.maisctrl\.app:\/\/abrir(\/.*)$/)?.[1];
  return path && !path.startsWith("//") ? path : null;
};
