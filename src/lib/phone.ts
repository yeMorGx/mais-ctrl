/** O número tem dígitos suficientes? No Brasil, DDD + 8 ou 9 dígitos. */
export const phoneOk = (value: string) => {
  const digits = value.replace(/\D/g, "");
  return value.startsWith("+55") ? digits.length === 12 || digits.length === 13 : digits.length >= 8 && digits.length <= 15;
};
