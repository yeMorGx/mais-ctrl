import { isNativeApp } from "@/lib/native";

/** Um lugar em que a conta está aberta. Vem da função my_devices. */
export type Device = { id: string; agent: string | null; created_at: string; seen_at: string; current: boolean };
type Kind = "app" | "phone" | "computer";

const BROWSERS: [RegExp, string][] = [[/Claude\//, "Claude"], [/OPR\//, "Opera"], [/Edg(A|iOS)?\//, "Edge"], [/SamsungBrowser\//, "Samsung Internet"], [/Firefox\/|FxiOS\//, "Firefox"], [/Chrome\/|CriOS\//, "Chrome"], [/Safari\//, "Safari"]];
const APP = "App +Ctrl";

/** Diz o que é o aparelho pela identificação que ele mesmo manda. */
export const deviceOf = (agent: string | null): { kind: Kind; name: string; via: string | null } => {
  const ua = agent ?? "", via = BROWSERS.find(([re]) => re.test(ua))?.[1] ?? null;
  if (/CFNetwork/.test(ua)) return { kind: "app", name: "iPhone", via: APP };
  if (/Android/.test(ua)) {
    // O navegador esconde o modelo, e no lugar dele manda "K".
    const model = /Android [\d.]+; (.+?)(?: Build\/|; |\) AppleWebKit)/.exec(ua)?.[1];
    const name = model && model !== "K" ? model : "Celular Android";
    return /; wv\)/.test(ua) ? { kind: "app", name, via: APP } : { kind: "phone", name, via };
  }
  if (/iPhone|iPod/.test(ua)) return { kind: "phone", name: "iPhone", via };
  if (/iPad/.test(ua)) return { kind: "phone", name: "iPad", via };
  const name = /Windows/.test(ua) ? "Windows" : /Macintosh/.test(ua) ? "Mac" : /Linux|CrOS/.test(ua) ? "Linux" : "Outro aparelho";
  return { kind: "computer", name, via };
};

const DAY = 86_400_000, IDLE = 30;
const daysAgo = (iso: string, now: number) => Math.floor((now - Date.parse(iso)) / DAY);

/** Tem celular conectado: o app Android, ou um iPhone, que ainda não tem app. Parado há muito tempo não conta. */
export const hasPhone = (devices: Device[], now: number) =>
  devices.some((d) => daysAgo(d.seen_at, now) <= IDLE && (deviceOf(d.agent).kind === "app" || /iPhone/.test(d.agent ?? "")));

export const lastSeen = (iso: string, now: number) => {
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(now) - midnight(Date.parse(iso))) / DAY);
  return days < 1 ? "Usado hoje" : days === 1 ? "Usado ontem" : `Usado há ${days} dias`;
};

/** A tela é de computador. O iPad diz que é um Mac, e o toque entrega. */
export const onComputer = () => {
  const { userAgent = "", platform = "", maxTouchPoints = 0 } = navigator;
  return !isNativeApp() && !/Android|iPhone|iPad|iPod|Mobile/i.test(userAgent) && !(platform === "MacIntel" && maxTouchPoints > 1);
};
