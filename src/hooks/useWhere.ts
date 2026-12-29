import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isDemo } from "@/demo/install";
import { useAuth } from "@/hooks/useAuth";
import type { Couple } from "@/hooks/useCouple";
import { supabase } from "@/integrations/supabase/client";
import { fixRows, settle } from "@/lib/fixedPoint";
import { onComputer } from "@/lib/devices";
import { keepSharing, Phone, tellPartner } from "@/lib/deviceApp";
import { phoneDo, refreshPhone, usePhone } from "@/hooks/usePhone";
import { round, type Point } from "@/lib/places";
import { minutesAgo, shouldSend, spotOf, STALE, togetherOf, type Where } from "@/lib/where";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
type At = Point & { accuracy: number };
const clean = (p: At) => ({ lat: round(p.lat), lng: round(p.lng), accuracy: Math.round(p.accuracy) });

/** Respondeu que sim nesta visita. O Safari não conta depois. */
let permitted = false;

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
  const phone = usePhone();
  const mineRow = rows.find((r) => r.user_id === me), theirRow = rows.find((r) => r.user_id !== me);
  /** `always`: continua com o app fechado. Só no app Android. Devolve falso quando o celular não deixou. */
  const start = async (at: At, always?: { name: string }) => {
    permitted = true;
    const { error } = await db.from("couple_where").upsert({ user_id: me, couple_id: id, with_id: other, ...clean(at) }, { onConflict: "user_id" });
    if (error) throw error;
    if (!theirRow) tellPartner({ what: "where" });
    const kept = always ? await keepSharing(always.name).catch(() => false) : true;
    await Promise.all([refresh(), refreshPhone()]);
    return kept;
  };
  /** Quem já está ligado passa a aparecer com o app fechado. */
  const keep = async (name: string) => { const kept = await keepSharing(name).catch(() => false); await Promise.all([refresh(), refreshPhone()]); return kept; };
  const stop = async () => {
    const { error } = await db.from("couple_where").delete().eq("user_id", me);
    if (error) throw error;
    if (phone?.couple) await phoneDo(Phone.stopCouple());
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
  /** A pessoa arrastou o ponto. Vale na tela na hora, sem esperar o banco. */
  const fix = (p: Point) => {
    if (phone) void Phone.fixes({ list: fixRows() }).catch(() => undefined);
    qc.setQueryData<Where[]>(["couple-where", id], (all) => all?.map((r) => (r.user_id === me && r.lat !== null ? { ...r, ...p, accuracy: 0 } : r)));
    return send({ ...p, accuracy: 0 });
  };
  /** A pessoa tocou em "Onde estou". */
  const found = (at: At) => { permitted = true; return send(at); };
  return { ready: isSuccess, state: togetherOf(rows, me), mine: spotOf(mineRow), theirs: spotOf(theirRow), /** O celular da pessoa está mandando sozinho. */ byPhone: !!mineRow?.always && !!mineRow.seen_at && minutesAgo(mineRow.seen_at, Date.now()) < STALE, /** Os dois aparecem mesmo com o app fechado. */ always: !!mineRow?.always && !!theirRow?.always, theirsAlways: !!theirRow?.always, start, keep, stop, send, fix, found };
};
export type WhereStore = ReturnType<typeof useWhere>;

/** Mantém a posição de quem ligou em dia, em qualquer tela, enquanto o site está aberto. */
export const useWhereSender = (couple: Couple | null | undefined) => {
  const { state, send, byPhone } = useWhere(couple);
  const phone = usePhone();
  // Quem manda é o celular. O computador só mostra, e o navegador do celular espera quando o app já está mandando.
  const on = (state === "waiting" || state === "both") && !phone?.couple && !byPhone && !onComputer();
  const last = useRef<(At & { at: number }) | null>(null);
  useEffect(() => {
    if (!on || isDemo || !("geolocation" in navigator)) return;
    let live = true, id: number | undefined, raw: At | null = null;
    const offer = () => {
      if (!raw) return;
      const next = settle(raw), now = Date.now();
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
    return () => { live = false; last.current = null; window.clearInterval(beat); if (id !== undefined) navigator.geolocation.clearWatch(id); };
  }, [on, send]);
};
