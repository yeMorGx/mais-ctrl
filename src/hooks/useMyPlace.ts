import { useCallback, useEffect, useRef, useState } from "react";
import { isDemo } from "@/demo/install";
import { dragTo, settle, type Signal } from "@/lib/fixedPoint";
import type { Point } from "@/lib/places";

export type Me = Signal;
export type LocateResult = Me | "denied" | "error";

/** Na demonstração a pessoa é fictícia, e o ponto também. */
const DEMO: Me = { lat: -23.5617, lng: -46.6559, accuracy: 20 };

/** Bom o bastante para parar de procurar, e para mostrar sem esperar mais. Em metros. */
const SHARP = 25, FINE = 100;
const WAIT = 5_000, REFINE = 25_000;

/**
 * O primeiro sinal costuma ser o pior: vem da rede, e o GPS chega segundos depois.
 * Responde quando o ponto está bom ou depois de 5 s com o melhor até ali, e segue afinando por `onBetter`.
 */
const track = (maxAge: number, onBetter: (me: Me) => void) => {
  let watch: number | undefined, best: Me | null = null, over = false;
  const began = Date.now();
  const timers: ReturnType<typeof setTimeout>[] = [];
  const stop = () => { over = true; timers.forEach(clearTimeout); if (watch !== undefined) navigator.geolocation.clearWatch(watch); };
  const first = new Promise<LocateResult>((done) => {
    if (isDemo) { onBetter(DEMO); done(DEMO); return; }
    if (!("geolocation" in navigator)) { done("error"); return; }
    timers.push(setTimeout(() => { if (best) done(best); }, WAIT), setTimeout(() => { done(best ?? "error"); stop(); }, REFINE));
    watch = navigator.geolocation.watchPosition(({ coords }) => {
      if (over || (best && coords.accuracy >= best.accuracy)) return;
      const late = !best && Date.now() - began > WAIT;
      best = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
      onBetter(best);
      if (late || best.accuracy <= FINE) done(best);
      if (best.accuracy <= SHARP) stop();
    }, (e) => {
      if (e.code === e.PERMISSION_DENIED) { done("denied"); stop(); }
    }, { enableHighAccuracy: true, timeout: REFINE, maximumAge: maxAge });
    if (over) navigator.geolocation.clearWatch(watch);
  });
  return { first, stop };
};

/**
 * Onde a pessoa está. O navegador só pergunta quando ela toca no botão; quem já permitiu é achado ao abrir.
 * O ponto exato não sai do aparelho por aqui. Para o par, só vai se a pessoa ligar (ver useWhere).
 */
export const useMyPlace = () => {
  const [me, setMe] = useState<Me | null>(null);
  // `checking`: ainda não se sabe se a pessoa já tinha permitido.
  const [state, setState] = useState<"checking" | "idle" | "asking">("checking");
  const live = useRef(true), halt = useRef<() => void>(() => undefined);
  const search = useCallback((maxAge: number) => {
    halt.current();
    const run = track(maxAge, (at) => { if (live.current) setMe(settle(at)); });
    halt.current = run.stop;
    return run.first.then((got) => (typeof got === "object" ? settle(got) : got));
  }, []);
  const locate = useCallback(async (): Promise<LocateResult> => {
    setState("asking");
    const got = await search(0);
    if (live.current) setState("idle");
    return got;
  }, [search]);
  /** A pessoa arrastou o ponto: vale o que ela disse, agora e nas próximas vezes, e a busca para. */
  const correct = useCallback((p: Point) => { halt.current(); dragTo(p); setMe({ lat: p.lat, lng: p.lng, accuracy: 0 }); }, []);
  useEffect(() => {
    live.current = true;
    (async () => {
      const allowed = isDemo ? null : await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
      if (allowed?.state === "granted" && live.current) await search(60_000);
      if (live.current) setState((s) => (s === "checking" ? "idle" : s));
    })();
    return () => { live.current = false; halt.current(); };
  }, [search]);
  return { me, checking: state === "checking", asking: state === "asking", locate, correct };
};
