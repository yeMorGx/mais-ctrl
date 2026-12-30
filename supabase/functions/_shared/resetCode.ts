const LIMIT = 1_000_000;
const random32 = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Código de 6 números. Repete o sorteio na sobra do fim da faixa, para todos terem a mesma chance. */
export const newResetCode = (draw: () => number = random32): string => {
  const top = Math.floor(2 ** 32 / LIMIT) * LIMIT;
  let n = draw();
  while (n >= top) n = draw();
  return String(n % LIMIT).padStart(6, "0");
};
