import { enUS, ptBR as pt } from "date-fns/locale";
import { isEn } from "./lang";

/** Mantém o nome usado no código; o plugin de idioma aponta os imports para cá. */
export const ptBR = isEn ? enUS : pt;
