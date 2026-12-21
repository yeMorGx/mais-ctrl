// Tudo que a extensão guarda fica em chrome.storage.local, neste navegador.

import type { Viewed } from "./types";

const TOKEN = "token";
const MUTED = "muted";
const ASKED = "asked";
const MAX_ASKED = 200;

const read = async <T>(key: string, fallback: T): Promise<T> => {
  const r = await chrome.storage.local.get(key);
  return (r[key] as T | undefined) ?? fallback;
};

export const getToken = () => read<string | null>(TOKEN, null);
export const setToken = (t: string) => chrome.storage.local.set({ [TOKEN]: t });
export const clearToken = () => chrome.storage.local.remove(TOKEN);

export const isMuted = async (domain: string) => (await read<string[]>(MUTED, [])).includes(domain);
export const mute = async (domain: string) => {
  const list = await read<string[]>(MUTED, []);
  if (!list.includes(domain)) await chrome.storage.local.set({ [MUTED]: [...list, domain] });
};

export const wasAsked = async (key: string) => (await read<string[]>(ASKED, [])).includes(key);
export const markAsked = async (key: string) => {
  const list = await read<string[]>(ASKED, []);
  if (!list.includes(key)) await chrome.storage.local.set({ [ASKED]: [...list, key].slice(-MAX_ASKED) });
};
export const unmarkAsked = async (key: string) => {
  const list = await read<string[]>(ASKED, []);
  await chrome.storage.local.set({ [ASKED]: list.filter((k) => k !== key) });
};

const VIEWED = "viewed";
export const getViewed = () => read<Viewed | null>(VIEWED, null);
export const setViewed = (v: Viewed) => chrome.storage.local.set({ [VIEWED]: v });
