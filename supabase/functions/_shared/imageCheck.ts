/** A IA aprovou? "unsafe" contém "safe": por isso a resposta tem que ser exatamente a palavra. */
export const saysSafe = (answer: string) => /^\W*safe\W*$/i.test(answer.trim());

/** Só foto pública do nosso armazenamento: a função não serve para mandar outros endereços à IA. */
export const ownImage = (url: unknown, base: string) => {
  if (typeof url !== "string") return false;
  try { const u = new URL(url); return u.origin === new URL(base).origin && u.pathname.startsWith("/storage/v1/object/public/"); } catch { return false; }
};
