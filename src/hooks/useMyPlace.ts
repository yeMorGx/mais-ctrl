import { useCallback, useEffect, useRef, useState } from "react";
import { isDemo } from "@/demo/install";
import type { Point } from "@/lib/places";

export type Me = Point & { /** Raio de erro, em metros. */ accuracy: number };
export type LocateResult = Me | "denied" | "error";

/** Na demonstração a pessoa é fictícia, e o ponto também. */
const DEMO: Me = { lat: -23.5617, lng: -46.6559, accuracy: 20 };

const read = (): Promise<LocateResult> => new Promise((done) => {
  if (isDemo) { done(DEMO); return; }
  if (!("geolocation" in navigator)) { done("error"); return; }
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => done({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
    (e) => done(e.code === e.PERMISSION_DENIED ? "denied" : "error"),
    { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
  );
});

/**
 * Onde a pessoa está. O navegador só pergunta quando ela toca no botão; quem já permitiu é achado ao abrir.
 * O ponto exato fica só na memória da página: não vai para o banco nem para o par.
 */
export const useMyPlace = () => {
  const [me, setMe] = useState<Me | null>(null);
  // `checking`: ainda não se sabe se a pessoa já tinha permitido.
  const [state, setState] = useState<"checking" | "idle" | "asking">("checking");
  const live = useRef(true);
  const locate = useCallback(async (): Promise<LocateResult> => {
    setState("asking");
    const got = await read();
    if (live.current) { if (typeof got === "object") setMe(got); setState("idle"); }
    return got;
  }, []);
  useEffect(() => {
    live.current = true;
    (async () => {
      const allowed = isDemo ? null : await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
      const got = allowed?.state === "granted" ? await read() : null;
      if (!live.current) return;
      if (got && typeof got === "object") setMe(got);
      setState((s) => (s === "checking" ? "idle" : s));
    })();
    return () => { live.current = false; };
  }, []);
  return { me, checking: state === "checking", asking: state === "asking", locate };
};
