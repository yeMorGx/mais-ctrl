import { parseISO } from "date-fns";

/** Datas "AAAA-MM-DD" do banco viram meia-noite local (new Date() trataria como UTC e mostraria o dia anterior no Brasil). */
export function toLocalDate(value: string | null | undefined): Date {
  if (!value) return new Date(NaN);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseISO(value) : new Date(value);
}
