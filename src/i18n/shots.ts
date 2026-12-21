import { isEn } from "./lang";

/** Foto do painel no idioma da página. As fotos saem de scripts/landing-shots.mjs. */
export const shot = (name: string) => `/landing/${isEn ? "en" : "pt"}/${name}.webp`;
