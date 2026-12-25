import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Couple } from "@/hooks/useCouple";

const BUCKET = "couple-covers";
const HOUR = 60 * 60;
const files = () => supabase.storage.from(BUCKET);

/** Diminui a foto e tira os dados escondidos dela (local, aparelho). Navegador que não grava em webp devolve png. */
export const shrink = async (file: Blob, max = 1800, type = "image/jpeg", quality = 0.85): Promise<Blob> => {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("imagem"))), type, quality));
};

/** Apaga todas as fotos do casal. Usado antes de desfazer o espaço. */
export const clearCovers = async (coupleId: string) => {
  const { data } = await files().list(coupleId, { limit: 1000 });
  if (data?.length) await files().remove(data.map((f) => `${coupleId}/${f.name}`));
};

/** Apaga as fotos dos desejos de quem está saindo do espaço. */
export const clearWishPhotos = async (coupleId: string, memberId: string) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (supabase as any).from("couple_wishes").select("image_path").eq("couple_id", coupleId).eq("member_id", memberId).not("image_path", "is", null);
  if (data?.length) await files().remove(data.map((w: { image_path: string }) => w.image_path));
};

export const useCoupleCover = (couple: Couple, enabled = true) => {
  const qc = useQueryClient();
  const path = couple.cover_path ?? null;
  // O link vale 1 hora; renova antes de vencer.
  const url = useQuery({
    queryKey: ["couple-cover", path], enabled: enabled && !!path, staleTime: 50 * 60_000, refetchInterval: 50 * 60_000,
    queryFn: async () => {
      if (path!.startsWith("/demo/")) return path!; // foto da demonstração, que vem com o site
      const { data, error } = await files().createSignedUrl(path!, HOUR);
      if (error) throw error;
      return data.signedUrl;
    },
  });

  const update = async (row: { cover_path?: string | null; cover_y?: number }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("couples").update(row).eq("id", couple.id);
    if (error) throw error;
    await qc.invalidateQueries({ queryKey: ["couple"] });
  };
  return {
    url: path ? url.data ?? null : null,
    save: async (photo: Blob | null, y: number) => {
      if (!photo) return update({ cover_y: y });
      const next = `${couple.id}/${crypto.randomUUID()}.jpg`;
      const { error } = await files().upload(next, photo, { contentType: "image/jpeg", cacheControl: "3600" });
      if (error) throw error;
      try { await update({ cover_path: next, cover_y: y }); }
      catch (e) { await files().remove([next]); throw e; }
      if (path) await files().remove([path]);
    },
    remove: async () => { await update({ cover_path: null, cover_y: 50 }); if (path) await files().remove([path]); },
  };
};
