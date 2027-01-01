/** Feliz ano novo: a pílula do topo vale de 1º a 31 de janeiro de 2027, no horário do aparelho. O modal abre sozinho uma vez, nesse período. */
export const newYearSeason = (now: Date) => now.getFullYear() === 2027 && now.getMonth() === 0;
