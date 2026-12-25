import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isDemo } from "@/demo/install";
import { useAuth } from "@/hooks/useAuth";
import type { Couple } from "@/hooks/useCouple";
import type { CoupleLife, Place } from "@/lib/coupleLife";
import { shrink } from "@/hooks/useCoupleCover";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
type Bucket = Exclude<keyof CoupleLife, "budget">;
const TABLE: Record<Bucket, string> = {
  wishes: "couple_wishes", plans: "couple_gift_plans", places: "couple_places", votes: "couple_place_votes", outings: "couple_outings", dates: "couple_dates", events: "couple_events", homes: "couple_homes",
};
/** Quem registrou. Nos outros, a própria linha já diz de quem é. */
const AUTHOR = new Set<Bucket>(["places", "outings", "dates", "events", "homes"]);
type Row = Record<string, unknown>;
export type LifeChange = { op: "insert"; in: Bucket; row: Row } | { op: "update"; in: Bucket; id: string; row: Row } | { op: "delete"; in: Bucket; id: string };
export const EMPTY_LIFE: CoupleLife = { wishes: [], plans: [], places: [], votes: [], outings: [], dates: [], events: [], homes: [], budget: null };

const NEW: Partial<Record<Bucket, Row>> = {
  wishes: { given_at: null, given_by: null, opened_at: null }, places: { instagram: null, lat: null, lng: null, address: null, image_path: null, visited_on: null, rating: null, again: null }, outings: { done_at: null }, homes: { member_id: null, address: null },
};
const apply = (data: CoupleLife, changes: LifeChange[]): CoupleLife => {
  const next = { ...data } as unknown as Record<Bucket, Row[]>;
  for (const c of changes) {
    if (c.op === "insert") next[c.in] = [...next[c.in], { created_at: new Date().toISOString(), ...NEW[c.in], ...c.row }];
    else if (c.op === "update") next[c.in] = next[c.in].map((r) => (r.id === c.id ? { ...r, ...c.row } : r));
    else next[c.in] = next[c.in].filter((r) => r.id !== c.id);
  }
  return next as unknown as CoupleLife;
};

const files = () => supabase.storage.from("couple-covers");
/** Foto do Google. O banco só aceita estes endereços (ver couple_places_image_path_check). */
const GOOGLE = /^https:\/\/[a-z0-9-]+\.(googleusercontent|ggpht)\.com\//;
export const googlePhoto = (url: string | null) => (url && url.length <= 2000 && GOOGLE.test(url) ? url : null);
/** Fotos que já vêm prontas: da demonstração, escolhidas agora nela ou ainda no endereço do Google. */
const ready = (path: string) => /^(\/demo\/|blob:)/.test(path) || GOOGLE.test(path);
/** Fotos do Google que já estão sendo copiadas nesta visita. */
const copying = new Set<string>();

/** Desejos, lugares, encontros, datas e compromissos. O que o outro fizer aparece em até 30 segundos. `local`: prévia sem banco. `more`: outras fotos do casal que a tela mostra. */
export const useCoupleLife = (couple: Couple, local = false, more: (string | null)[] = []) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["couple-life", couple.id];
  const [preview, setPreview] = useState(EMPTY_LIFE);
  const query = useQuery({
    queryKey: key, enabled: !local, refetchInterval: 30_000,
    queryFn: async (): Promise<CoupleLife> => {
      const buckets = Object.keys(TABLE) as Bucket[];
      const [split, ...rows] = await Promise.all([
        db.from("couple_split").select("date_budget").eq("couple_id", couple.id).maybeSingle(),
        ...buckets.map((b) => db.from(TABLE[b]).select("*").eq("couple_id", couple.id).order("created_at", { ascending: true })),
      ]);
      for (const r of [split, ...rows]) if (r.error) throw r.error;
      return { ...Object.fromEntries(buckets.map((b, i) => [b, rows[i].data])), budget: split.data?.date_budget ? Number(split.data.date_budget) : null } as CoupleLife;
    },
  });
  const premium = useQuery({
    queryKey: ["couple-premium", couple.id], enabled: !local, staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await db.rpc("couple_is_premium", { _couple_id: couple.id });
      if (error) throw error;
      return !!data;
    },
  });
  const data = local ? preview : query.data ?? EMPTY_LIFE;

  const paths = [...data.wishes, ...data.places].map((x) => x.image_path).concat(more).filter((x): x is string => !!x && !ready(x)).sort();
  const photos = useQuery({
    queryKey: ["couple-wish-photos", couple.id, paths], enabled: paths.length > 0, staleTime: 50 * 60_000, refetchInterval: 50 * 60_000, placeholderData: (old) => old,
    queryFn: async () => {
      const { data, error } = await files().createSignedUrls(paths, 60 * 60);
      if (error) throw error;
      return Object.fromEntries(data.map((d) => [d.path ?? "", d.signedUrl]));
    },
  });

  const change = async (list: LifeChange[]) => {
    // O id nasce aqui: clicar de novo antes da resposta mexe na mesma linha.
    const changes = list.map((c) => (c.op === "insert" ? { ...c, row: { id: crypto.randomUUID(), ...c.row } } : c));
    if (local) { setPreview((d) => apply(d, changes)); return; }
    await qc.cancelQueries({ queryKey: key });
    qc.setQueryData<CoupleLife>(key, (d) => (d ? apply(d, changes) : d));
    try {
      for (const c of changes) {
        const t = db.from(TABLE[c.in]);
        const { error } = await (c.op === "insert" ? t.insert({ ...(AUTHOR.has(c.in) ? { created_by: user!.id } : {}), ...c.row, couple_id: couple.id }) : c.op === "update" ? t.update(c.row).eq("id", c.id) : t.delete().eq("id", c.id));
        if (error) throw error;
      }
    } finally { qc.invalidateQueries({ queryKey: key }); }
  };

  const upload = async (blob: Blob, name: "desejo" | "lugar" | "sonho") => {
    if (local || isDemo) return URL.createObjectURL(blob);
    const path = `${couple.id}/${name}-${crypto.randomUUID()}.jpg`;
    const { error } = await files().upload(path, blob, { contentType: "image/jpeg", cacheControl: "3600" });
    if (error) throw error;
    return path;
  };

  return {
    data, change, local, loading: !local && query.isLoading, failed: !local && query.isError,
    /** Enquanto não sabe, não mostra trava. O banco confere de novo ao gravar. */
    premium: local || premium.data !== false,
    photo: (path: string | null) => (!path ? null : ready(path) ? path : photos.data?.[path] ?? null),
    upload,
    /** O endereço do Google vence. Guarda uma cópia com o casal e troca. Se não der, tenta na próxima visita. */
    keepPhoto: async (place: Place) => {
      const from = place.image_path;
      if (local || isDemo || !from || !GOOGLE.test(from) || copying.has(place.id)) return;
      copying.add(place.id);
      try {
        const res = await fetch(from.replace(/=[\w-]+$/, "=s1200-k-no"), { referrerPolicy: "no-referrer" });
        if (!res.ok) return;
        const path = await upload(await shrink(await res.blob(), 1200), "lugar");
        // Só troca se ninguém escolheu outra foto enquanto isso.
        const { data: done, error } = await db.from("couple_places").update({ image_path: path }).eq("id", place.id).eq("image_path", from).select("id");
        if (error || !done?.length) await files().remove([path]);
        else await qc.invalidateQueries({ queryKey: key });
      } catch { /* a foto do Google continua valendo */ }
    },
    dropPhoto: async (path: string | null) => { if (path && !ready(path) && !local) await files().remove([path]); },
    give: async (wishId: string) => {
      if (local) return;
      const { error } = await db.rpc("give_wish", { _wish_id: wishId });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: key });
    },
    setBudget: async (value: number | null) => {
      if (local) { setPreview((d) => ({ ...d, budget: value })); return; }
      const { error } = await db.from("couple_split").upsert({ couple_id: couple.id, date_budget: value, updated_at: new Date().toISOString() }, { onConflict: "couple_id" });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: key });
    },
  };
};
export type LifeStore = ReturnType<typeof useCoupleLife>;
