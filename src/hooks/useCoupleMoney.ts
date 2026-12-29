import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { tellPartner } from "@/lib/deviceApp";
import { logCoupleActivity, type Couple } from "@/hooks/useCouple";
import type { CoupleBill, CoupleBillMonth, CoupleIncome, CoupleMoney, CoupleSplit, Contribution, Dream, Pair, Settlement } from "@/lib/couple";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
export type CoupleAsset = { id: string; category: string; name: string; value: number };
export type CoupleActivity = { id: string; actor_id: string; action: string; metadata: { name?: string; amount?: number } | null; created_at: string };
export type CoupleData = {
  bills: CoupleBill[]; months: CoupleBillMonth[]; incomes: CoupleIncome[]; settlements: Settlement[];
  dreams: Dream[]; contributions: Contribution[]; assets: CoupleAsset[]; split: CoupleSplit;
};
type Bucket = Exclude<keyof CoupleData, "split">;
const TABLE: Record<Bucket, string> = {
  bills: "couple_bills", months: "couple_bill_months", incomes: "couple_incomes", settlements: "couple_settlements",
  dreams: "couple_dreams", contributions: "couple_dream_contributions", assets: "couple_assets",
};
type Row = Record<string, unknown>;
export type CoupleChange = { op: "insert"; in: Bucket; row: Row } | { op: "update"; in: Bucket; id: string; row: Row } | { op: "delete"; in: Bucket; id: string };
export const EMPTY_COUPLE: CoupleData = { bills: [], months: [], incomes: [], settlements: [], dreams: [], contributions: [], assets: [], split: { mode: "equal", owner_pct: 50 } };

/** Aplica na cópia local, para o clique responder na hora. */
export const applyCouple = (data: CoupleData, changes: CoupleChange[]): CoupleData => {
  const next = { ...data } as unknown as Record<Bucket, Row[]>;
  for (const c of changes) {
    if (c.op === "insert") next[c.in] = [...next[c.in], { id: crypto.randomUUID(), ...c.row }];
    else if (c.op === "update") next[c.in] = next[c.in].map((r) => (r.id === c.id ? { ...r, ...c.row } : r));
    else next[c.in] = next[c.in].filter((r) => r.id !== c.id);
  }
  return next as unknown as CoupleData;
};

export type Person = { id: string; name: string; avatar: string | null; me: boolean };
export type CoupleDemo = { data: CoupleData; people: Person[]; activities: CoupleActivity[]; change: (c: CoupleChange[]) => void; setSplit: (s: CoupleSplit) => void };

/** Dados do Couple em um lugar só. O que o outro fizer aparece em até 30 segundos. */
export const useCoupleMoney = (couple: Couple, demo?: CoupleDemo) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const on = !demo;
  const key = ["couple-money", couple.id];
  const query = useQuery({
    queryKey: key, enabled: on, refetchInterval: 30_000,
    queryFn: async (): Promise<CoupleData> => {
      const buckets = Object.keys(TABLE) as Bucket[];
      const [split, ...rows] = await Promise.all([
        db.from("couple_split").select("mode, owner_pct").eq("couple_id", couple.id).maybeSingle(),
        ...buckets.map((b) => db.from(TABLE[b]).select("*").eq("couple_id", couple.id)),
      ]);
      for (const r of [split, ...rows]) if (r.error) throw r.error;
      return { ...Object.fromEntries(buckets.map((b, i) => [b, rows[i].data])), split: split.data ? { mode: split.data.mode, owner_pct: Number(split.data.owner_pct) } : EMPTY_COUPLE.split } as CoupleData;
    },
  });
  const members = useQuery({
    queryKey: ["couple-people", couple.id, couple.partner_id], enabled: on, staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await db.rpc("couple_members", { _couple_id: couple.id });
      if (error) throw error;
      return data as { id: string; full_name: string | null; avatar_url: string | null }[];
    },
  });
  const activities = useQuery({
    queryKey: ["couple_activities", couple.id], enabled: on, refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await db.from("couple_activities").select("*").eq("couple_id", couple.id).order("created_at", { ascending: false }).limit(6);
      if (error) throw error;
      return data as CoupleActivity[];
    },
  });

  const pair: Pair = useMemo(() => ({ owner: couple.owner_id, partner: couple.partner_id ?? "" }), [couple.owner_id, couple.partner_id]);
  const people: Person[] = useMemo(() => demo?.people ?? [pair.owner, pair.partner].filter(Boolean).map((id) => {
    const p = members.data?.find((m) => m.id === id);
    const me = id === user?.id;
    return { id, me, name: p?.full_name?.trim().split(/\s+/)[0] || (me ? "Você" : "Seu par"), avatar: p?.avatar_url ?? null };
  }), [demo, pair, members.data, user?.id]);
  const data = demo?.data ?? query.data ?? EMPTY_COUPLE;

  /** `log`: o que aparece em "Últimas atividades". */
  const change = async (list: CoupleChange[], log?: { action: string; name?: string; amount?: number }) => {
    if (demo) { demo.change(list); return; }
    // O id nasce aqui: clicar de novo antes da resposta mexe na mesma linha.
    const changes = list.map((c) => (c.op === "insert" ? { ...c, row: { id: crypto.randomUUID(), ...c.row } } : c));
    await qc.cancelQueries({ queryKey: key });
    qc.setQueryData<CoupleData>(key, (d) => (d ? applyCouple(d, changes) : d));
    try {
      for (const c of changes) {
        const t = db.from(TABLE[c.in]);
        const own = c.in === "incomes" || c.in === "contributions" || c.in === "months" ? {} : { created_by: user!.id };
        const { error } = await (c.op === "insert" ? t.insert({ ...own, ...c.row, couple_id: couple.id }) : c.op === "update" ? t.update(c.row).eq("id", c.id) : t.delete().eq("id", c.id));
        if (error) throw error;
      }
      for (const c of changes) if (c.op === "insert" && c.in === "bills") { tellPartner({ what: "bill", id: String(c.row.id) }); break; }
      if (log) await logCoupleActivity(couple.id, user!.id, log.action, undefined, undefined, { name: log.name, amount: log.amount });
    } finally {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ["couple_activities", couple.id] });
    }
  };
  const setSplit = async (s: CoupleSplit) => {
    if (demo) { demo.setSplit(s); return; }
    const { error } = await db.from("couple_split").upsert({ couple_id: couple.id, ...s, updated_at: new Date().toISOString() });
    if (error) throw error;
    qc.invalidateQueries({ queryKey: key });
  };

  return {
    couple, data, pair, people, person: (id: string | null) => people.find((p) => p.id === id) ?? null, me: people.find((p) => p.me) ?? people[0],
    activities: demo?.activities ?? activities.data ?? [], loading: on && query.isLoading, failed: on && query.isError, change, setSplit, demo: !!demo,
  };
};
export type CoupleStore = ReturnType<typeof useCoupleMoney>;
/** Só o que as contas usam. */
export const moneyOf = (d: CoupleData): CoupleMoney => ({ bills: d.bills, months: d.months, incomes: d.incomes, settlements: d.settlements, split: d.split });
