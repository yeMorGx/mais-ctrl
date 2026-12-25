import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isDemo } from "@/demo/install";
import { useAuth } from "@/hooks/useAuth";
import type { Couple } from "@/hooks/useCouple";
import { supabase } from "@/integrations/supabase/client";
import { km, round, type Point } from "@/lib/places";
import { shouldSend, spotOf, togetherOf, type Where } from "@/lib/where";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
type At = Point & { accuracy: number };
const clean = (p: At) => ({ lat: round(p.lat), lng: round(p.lng), accuracy: Math.round(p.accuracy) });

/** Último sinal do aparelho, e o ponto que a pessoa arrastou por cima dele, que vale até ela sair dali. `permitted`: respondeu que sim nesta visita (o Safari não conta depois). */
let raw: At | null = null, permitted = false, fixed: { point: At; from: At | null } | null = null;

/** Localização do casal. O servidor só entrega a posição do par quando os dois ligaram. `every`: de quanto em quanto tempo confere. */
export const useWhere = (couple: Couple | null | undefined, every = 60_000) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const me = user?.id, id = couple?.status === "active" ? couple.id : undefined;
  const other = couple && (couple.owner_id === me ? couple.partner_id : couple.owner_id);
  const { data: rows = [], isSuccess } = useQuery({
    queryKey: ["couple-where", id], enabled: !!id && !!me, refetchInterval: every,
    queryFn: async (): Promise<Where[]> => {
      const { data, error } = await db.rpc("couple_whereabouts", { _couple_id: id });
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = useCallback(() => qc.invalidateQueries({ queryKey: ["couple-where", id] }), [qc, id]);
  const start = async (at: At) => {
    fixed = null;
    permitted = true;
    const { error } = await db.from("couple_where").upsert({ user_id: me, couple_id: id, with_id: other, ...clean(at) }, { onConflict: "user_id" });
    if (error) throw error;
    await refresh();
  };
  const stop = async () => {
    const { error } = await db.from("couple_where").delete().eq("user_id", me);
    if (error) throw error;
    // Some da tela sem esperar a próxima consulta.
    qc.setQueryData<Where[]>(["couple-where", id], (all) => all?.filter((r) => r.user_id !== me).map((r) => ({ ...r, lat: null, lng: null, accuracy: null, seen_at: null })));
    await refresh();
  };
  /** Só atualiza quem está ligado: um aviso atrasado nunca liga de novo. */
  const send = useCallback(async (at: At) => {
    const { error } = await db.from("couple_where").update(clean(at)).eq("user_id", me);
    if (!error) await refresh();
    return !error;
  }, [me, refresh]);
  const fix = (p: Point) => { fixed = { point: { ...p, accuracy: 0 }, from: raw }; return send(fixed.point); };
  /** A pessoa tocou em "Onde estou": vale o ponto novo, e não mais o que ela arrastou. */
  const found = (at: At) => { fixed = null; permitted = true; return send(at); };
  return { ready: isSuccess, state: togetherOf(rows, me), mine: spotOf(rows.find((r) => r.user_id === me)), theirs: spotOf(rows.find((r) => r.user_id !== me)), start, stop, send, fix, found };
};
export type WhereStore = ReturnType<typeof useWhere>;

/** Mantém a posição de quem ligou em dia, em qualquer tela, enquanto o site está aberto. */
export const useWhereSender = (couple: Couple | null | undefined) => {
  const { state, send } = useWhere(couple);
  const on = state === "waiting" || state === "both";
  const last = useRef<(At & { at: number }) | null>(null);
  useEffect(() => {
    if (!on || isDemo || !("geolocation" in navigator)) return;
    let live = true, id: number | undefined;
    const offer = () => {
      if (!raw) return;
      if (fixed && !fixed.from) fixed.from = raw;
      if (fixed?.from && km(fixed.from, raw) * 1000 > Math.max(150, raw.accuracy + fixed.from.accuracy)) fixed = null;
      const next = fixed?.point ?? raw, now = Date.now();
      if (!shouldSend(last.current, next, now)) return;
      const before = last.current;
      last.current = { ...next, at: now };
      void send(next).then((ok) => { if (!ok) last.current = before; });
    };
    const got = ({ coords }: GeolocationPosition) => { raw = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }; offer(); };
    // Parado, o aparelho não manda sinal novo: confirma que a pessoa continua ali.
    const beat = window.setInterval(offer, 120_000);
    (async () => {
      // Aqui nunca aparece a pergunta do navegador: só segue quem já permitiu.
      const allowed = await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
      if (!live || (allowed?.state !== "granted" && !permitted)) return;
      id = navigator.geolocation.watchPosition(got, () => undefined, { enableHighAccuracy: true, maximumAge: 15_000, timeout: 30_000 });
    })();
    return () => { live = false; raw = null; last.current = null; window.clearInterval(beat); if (id !== undefined) navigator.geolocation.clearWatch(id); };
  }, [on, send]);
};
