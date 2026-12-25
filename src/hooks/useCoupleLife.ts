import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isDemo } from "@/demo/install";
import { useAuth } from "@/hooks/useAuth";
import type { Couple } from "@/hooks/useCouple";
import type { CoupleLife } from "@/lib/coupleLife";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
type Bucket = Exclude<keyof CoupleLife, "budget">;
const TABLE: Record<Bucket, string> = {
  wishes: "couple_wishes", plans: "couple_gift_plans", places: "couple_places", votes: "couple_place_votes", outings: "couple_outings", dates: "couple_dates", events: "couple_events",
};
/** Quem registrou. Nos outros, a própria linha já diz de quem é. */
const AUTHOR = new Set<Bucket>(["places", "outings", "dates", "events"]);
type Row = Record<string, unknown>;
export type LifeChange = { op: "insert"; in: Bucket; row: Row } | { op: "update"; in: Bucket; id: string; row: Row } | { op: "delete"; in: Bucket; id: string };
export const EMPTY_LIFE: CoupleLife = { wishes: [], plans: [], places: [], votes: [], outings: [], dates: [], events: [], budget: null };

const NEW: Partial<Record<Bucket, Row>> = {
  wishes: { given_at: null, given_by: null, opened_at: null }, places: { instagram: null, lat: null, lng: null, address: null, visited_on: null, rating: null, again: null }, outings: { done_at: null },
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
/** Fotos que já vêm prontas: da demonstração ou escolhidas agora nela. */
const ready = (path: string) => /^(\/demo\/|blob:)/.test(path);

/** Desejos, lugares, encontros, datas e compromissos. O que o outro fizer aparece em até 30 segundos. `local`: prévia sem banco. */
export const useCoupleLife = (couple: Couple, local = false) => {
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

  const paths = data.wishes.map((w) => w.image_path).filter((x): x is string => !!x && !ready(x)).sort();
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

  return {
    data, change, local, loading: !local && query.isLoading, failed: !local && query.isError,
    /** Enquanto não sabe, não mostra trava. O banco confere de novo ao gravar. */
    premium: local || premium.data !== false,
    photo: (path: string | null) => (!path ? null : ready(path) ? path : photos.data?.[path] ?? null),
    upload: async (blob: Blob) => {
      if (local || isDemo) return URL.createObjectURL(blob);
      const path = `${couple.id}/desejo-${crypto.randomUUID()}.jpg`;
      const { error } = await files().upload(path, blob, { contentType: "image/jpeg", cacheControl: "3600" });
      if (error) throw error;
      return path;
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
