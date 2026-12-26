import { isDemo } from "@/demo/install";

/** Quem vê Corridas e entregas. Primeiro só os administradores; "all" libera para todos. */
const RUNS_ROLLOUT = "admins" as "admins" | "all";
/** A demonstração pública não mostra; a do computador de quem programa, sim, para testar. */
const testing = isDemo && (import.meta.env.DEV || import.meta.env.VITE_RUNS_DEMO === "1");
export const canSeeRuns = (isAdmin: boolean) => RUNS_ROLLOUT === "all" || isAdmin || testing;
