import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { shrink } from "@/hooks/useCoupleCover";
import { toLaunch, toRow, type Launch } from "@/lib/launches";

// As colunas novas de changelog ainda não estão em types.ts.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const files = () => supabase.storage.from("news");
const live = () => db.from("changelog").select("*").eq("is_published", true).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false });

/** Página Novidades: tudo que já foi lançado, do mais novo para o mais antigo. */
export const useLaunches = () => useQuery({
  queryKey: ["launches"], staleTime: 5 * 60_000,
  queryFn: async (): Promise<Launch[]> => {
    const { data, error } = await live();
    if (error) throw error;
    return (data as Record<string, unknown>[]).map(toLaunch).filter((l) => l.showPage);
  },
});

/** Há lançamento que a pessoa ainda não viu, nem no modal nem na página. Conta nova começa em dia. */
export const useUnreadLaunch = (userId?: string, since?: string) => useQuery({
  queryKey: ["launch-unread", userId], enabled: !!userId && !!since, staleTime: 5 * 60_000, retry: false,
  queryFn: async (): Promise<boolean> => {
    const { data, error } = await db.from("changelog").select("id, published_at").eq("is_published", true).eq("show_page", true).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(1);
    if (error) throw error;
    const top = (data as { id: string; published_at: string }[])[0];
    if (!top || Date.parse(top.published_at) <= Date.parse(since!)) return false;
    const reads = await db.from("changelog_reads").select("changelog_id").eq("user_id", userId).eq("changelog_id", top.id).limit(1);
    if (reads.error) throw reads.error;
    return reads.data.length === 0;
  },
});

/** Painel: lançamentos com modal e o que a pessoa já viu. Se falhar, não mostra nada. */
export const useLaunchOffer = (userId?: string) => useQuery({
  queryKey: ["launch-offer", userId], enabled: !!userId, staleTime: Infinity, retry: false,
  queryFn: async (): Promise<{ launches: Launch[]; seen: string[] }> => {
    const { data, error } = await live().eq("show_modal", true).limit(8);
    if (error) throw error;
    const launches = (data as Record<string, unknown>[]).map(toLaunch);
    if (!launches.length) return { launches, seen: [] };
    const reads = await db.from("changelog_reads").select("changelog_id").eq("user_id", userId).in("changelog_id", launches.map((l) => l.id));
    if (reads.error) throw reads.error;
    return { launches, seen: (reads.data as { changelog_id: string }[]).map((r) => r.changelog_id) };
  },
});

export const markLaunchSeen = async (userId: string, ...ids: string[]) => {
  const { error } = await db.from("changelog_reads").upsert(ids.map((id) => ({ user_id: userId, changelog_id: id })), { onConflict: "user_id,changelog_id", ignoreDuplicates: true });
  if (error) console.warn("novidades: a leitura não foi gravada", error.message);
};

/* ---------- admin ---------- */
export const useAdminLaunches = () => useQuery({
  queryKey: ["admin-launches"],
  queryFn: async (): Promise<{ launches: Launch[]; reach: Record<string, number> }> => {
    const [rows, reach] = await Promise.all([db.from("changelog").select("*").order("published_at", { ascending: false }), db.rpc("launch_reach")]);
    if (rows.error) throw rows.error;
    return { launches: (rows.data as Record<string, unknown>[]).map(toLaunch), reach: Object.fromEntries(((reach.data ?? []) as { changelog_id: string; seen: number }[]).map((r) => [r.changelog_id, Number(r.seen)])) };
  },
});
export const saveLaunch = async (l: Launch) => {
  const { error } = await db.from("changelog").upsert({ id: l.id, ...toRow(l) });
  if (error) throw error;
};
/** Envia a imagem já reduzida e devolve o endereço público. */
export const uploadNewsImage = async (launchId: string, file: Blob) => {
  const photo = await shrink(file, 2000, "image/webp", 0.9);
  const path = `${launchId}/${crypto.randomUUID()}.${photo.type.split("/")[1]}`;
  const { error } = await files().upload(path, photo, { contentType: photo.type, cacheControl: "31536000" });
  if (error) throw error;
  return files().getPublicUrl(path).data.publicUrl;
};
/** Apaga as imagens enviadas que o lançamento não usa mais. */
export const clearNewsImages = async (launchId: string, used: string[]) => {
  const { data } = await files().list(launchId, { limit: 1000 });
  const extra = (data ?? []).filter((f) => !used.some((u) => u.endsWith(`/${launchId}/${f.name}`))).map((f) => `${launchId}/${f.name}`);
  if (extra.length) await files().remove(extra);
};
export const deleteLaunch = async (id: string) => {
  const { error } = await db.from("changelog").delete().eq("id", id);
  if (error) throw error;
  await clearNewsImages(id, []);
};
