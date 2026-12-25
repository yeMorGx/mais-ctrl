import type { LifeChange } from "@/hooks/useCoupleLife";

/** Grava mudanças (ou roda um pedido próprio) e avisa. Devolve se deu certo. */
export type SaveLife = (job: LifeChange[] | (() => Promise<void>), done: string) => Promise<boolean>;
