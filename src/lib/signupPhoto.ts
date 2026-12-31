import { supabase } from "@/integrations/supabase/client";

/** A foto escolhida no "Começar grátis" espera no navegador até a conta existir. */
const KEY = "maisctrl_onboarding_photo";
const SIDE = 640;
const DAY = 86_400_000;

/** O maior quadrado no meio da foto. Foto pequena não é aumentada. */
export const cropSquare = (w: number, h: number, max: number) => {
  const side = Math.min(w, h);
  return { x: Math.round((w - side) / 2), y: Math.round((h - side) / 2), side, out: Math.min(side, max) };
};
export const photoExt = (type: string) => type.split("/")[1];

export const readSignupPhoto = () => {
  try { const v = localStorage.getItem(KEY); return v?.startsWith("data:image/jpeg;base64,") ? v : null; } catch { return null; }
};
export const saveSignupPhoto = (url: string) => { try { localStorage.setItem(KEY, url); return true; } catch { return false; } };
export const clearSignupPhoto = () => { try { localStorage.removeItem(KEY); } catch { /* navegador sem armazenamento */ } };

/** Quem já tinha conta com foto fica com a dela, mesmo passando pelo cadastro de novo. */
export const keepPhoto = (current: string | null | undefined, createdAt: string, now: number) => !!current && now - Date.parse(createdAt) > DAY;

/** Recorta, diminui e grava de novo em JPEG, o que também tira os dados escondidos da foto (local, aparelho). */
export const shrinkPhoto = async (file: File) => {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = cropSquare(img.naturalWidth, img.naturalHeight, SIDE), canvas = document.createElement("canvas");
    canvas.width = canvas.height = c.out;
    const g = canvas.getContext("2d")!;
    // Foto com fundo transparente ficaria preta no JPEG.
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.out, c.out);
    g.drawImage(img, c.x, c.y, c.side, c.side, 0, 0, c.out, c.out);
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally { URL.revokeObjectURL(src); }
};

/** Envia a foto e põe no perfil. Devolve false se ela não for aceita. */
export const uploadPhoto = async (userId: string, file: Blob) => {
  const avatars = supabase.storage.from("avatars"), path = `${userId}/${userId}-${Date.now()}.${photoExt(file.type)}`;
  const sent = await avatars.upload(path, file, { upsert: true, contentType: file.type });
  if (sent.error) throw sent.error;
  const { data: { publicUrl } } = avatars.getPublicUrl(path);
  const { data: check } = await supabase.functions.invoke("validate-image", { body: { imageUrl: publicUrl } });
  if (check && check.isAppropriate === false) { await avatars.remove([path]); return false; }
  const { error } = await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", userId);
  if (error) throw error;
  return true;
};

/** Leva a foto do cadastro para a conta nova. Null: não havia foto para levar. */
export const importSignupPhoto = async (user: { id: string; created_at: string }) => {
  const url = readSignupPhoto();
  if (!url) return null;
  // Uma tentativa só: guardada aqui, a foto poderia ir parar na conta de outra pessoa que use este navegador.
  clearSignupPhoto();
  const { data } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).maybeSingle();
  if (keepPhoto(data?.avatar_url, user.created_at, Date.now())) return null;
  return uploadPhoto(user.id, await (await fetch(url)).blob());
};
