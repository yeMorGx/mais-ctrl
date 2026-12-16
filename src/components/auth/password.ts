/** Mesma régua de antes: 5 critérios, 20 pontos cada. 80+ conta como forte. */
export const passwordStrength = (password: string) => {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const strength = Object.values(checks).filter(Boolean).length * 20;
  return { strength, checks };
};
