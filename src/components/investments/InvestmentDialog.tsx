import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DateInput } from "@/components/hero/DateInput";
import { today as isoToday } from "@/hooks/useWallet";
import type { TradeDraft } from "@/lib/wallet";
import { binancePair, brl, CRYPTO_IDS, INVESTMENT_TYPES, RATE_MODES, typeInfo, type Investment, type RateMode } from "@/lib/investments";

export type InvestmentDraft = Omit<Investment, "id" | "notes">;

type Form = {
  type: string; name: string; institution: string; ticker: string; quantity: string; avg_price: string;
  invested: string; current: string; rate_mode: RateMode; rate_value: string; start_date: string; maturity_date: string;
  /** Só na carteira pessoal, que guarda cada compra. */
  traded_on: string; fees: string;
};

const blank: Form = {
  type: "acao", name: "", institution: "", ticker: "", quantity: "", avg_price: "",
  invested: "", current: "", rate_mode: "cdi", rate_value: "", start_date: "", maturity_date: "", traded_on: "", fees: "",
};

/** Cotação de hoje: Binance para cripto conhecida, senão a função market-quotes (ações/FIIs/ETFs/BDRs e outras criptos). */
const fetchPrice = async (kind: "market" | "crypto", ticker: string): Promise<number | null> => {
  try {
    if (kind === "crypto") {
      const pair = binancePair(ticker);
      if (pair) {
        const r = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${pair}`);
        const p = r.ok ? Number((await r.json())?.price) : NaN;
        if (Number.isFinite(p)) return p;
      }
    }
    const body = kind === "crypto" ? { cryptos: [ticker] } : { stocks: [ticker] };
    const { data } = await supabase.functions.invoke("market-quotes", { body });
    const q = data?.quotes?.[kind === "crypto" ? `crypto:${ticker}` : `stock:${ticker}`];
    return typeof q?.price === "number" ? q.price : null;
  } catch {
    return null;
  }
};

const num = (s: string) => {
  const n = parseFloat(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

export const InvestmentDialog = ({ open, onOpenChange, initial, preset, withTrade, onSave }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: Investment | null;
  /** Cadastro novo já preenchido (ex.: a partir da página do ativo). */
  preset?: { type: string; ticker: string; name?: string };
  /** Carteira por lançamentos: pede a data da compra e, ao editar, deixa quantidade e preço para os lançamentos. */
  withTrade?: boolean;
  onSave: (draft: InvestmentDraft, trade?: TradeDraft) => void | Promise<void>;
}) => {
  const [f, setF] = useState<Form>(blank);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));
  // Preço de hoje do código digitado. Preenche o preço médio enquanto a pessoa não digitar outro.
  const [today, setToday] = useState<{ ticker: string; price: number | null; loading: boolean } | null>(null);
  const autoPm = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    autoPm.current = null;
    setF(initial ? {
      type: initial.type, name: initial.name, institution: initial.institution ?? "", ticker: initial.ticker ?? "",
      quantity: initial.quantity != null ? String(initial.quantity) : "", avg_price: initial.avg_price != null ? String(initial.avg_price) : "",
      invested: initial.invested_amount ? String(initial.invested_amount) : "", current: initial.current_amount ? String(initial.current_amount) : "",
      rate_mode: initial.rate_mode ?? "cdi", rate_value: initial.rate_value != null ? String(initial.rate_value) : "",
      start_date: initial.start_date ?? "", maturity_date: initial.maturity_date ?? "", traded_on: "", fees: "",
    } : preset ? { ...blank, traded_on: isoToday(), type: preset.type, ticker: preset.ticker, name: preset.name ?? "" } : { ...blank, traded_on: isoToday() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);

  const pricing = typeInfo(f.type).pricing;
  const isMarket = pricing === "market" || pricing === "crypto";
  /** Editando um ativo com lançamentos: só nome e corretora mudam aqui. */
  const nameOnly = !!withTrade && !!initial && isMarket;
  const asTrade = !!withTrade && !initial && isMarket;
  const q = num(f.quantity), pm = num(f.avg_price);
  const marketInvested = q != null && pm != null ? q * pm : null;
  const cryptoKnown = CRYPTO_IDS.some((c) => c.id === f.ticker);

  useEffect(() => {
    if (!open || initial || !isMarket) { setToday(null); return; }
    const t = pricing === "market" ? f.ticker.trim().toUpperCase() : f.ticker.trim().toLowerCase();
    const ok = pricing === "market" ? /^[A-Z0-9]{4,12}$/.test(t) && /\d$/.test(t) : t.length >= 2;
    if (!ok) { setToday(null); return; }
    let alive = true;
    setToday({ ticker: t, price: null, loading: true });
    const timer = window.setTimeout(async () => {
      const price = await fetchPrice(pricing as "market" | "crypto", t);
      if (!alive) return;
      setToday({ ticker: t, price, loading: false });
      if (price != null) {
        setF((x) => {
          // Só troca se o campo está vazio ou ainda com o valor que nós mesmos pusemos.
          if (x.avg_price !== "" && x.avg_price !== autoPm.current) return x;
          const v = String(Math.round(price * (price < 1 ? 1e6 : 100)) / (price < 1 ? 1e6 : 100));
          autoPm.current = v;
          return { ...x, avg_price: v };
        });
      }
    }, 500);
    return () => { alive = false; window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial, f.ticker, f.type]);

  const valid = (() => {
    if (nameOnly) return true;
    if (asTrade && (!f.traded_on || f.traded_on > isoToday() || (num(f.fees) ?? 0) < 0)) return false;
    if (isMarket) return !!f.ticker.trim() && q != null && q > 0 && pm != null && pm >= 0;
    if (pricing === "fixed") return (num(f.invested) ?? 0) > 0 && (!f.rate_value || num(f.rate_value) != null) && (!f.rate_value || !!f.start_date);
    return (num(f.invested) ?? 0) > 0 || (num(f.current) ?? 0) > 0;
  })();

  const submit = async () => {
    if (!valid) return;
    const ticker = f.ticker.trim();
    const crypto = CRYPTO_IDS.find((c) => c.id === ticker);
    const name = f.name.trim() || (pricing === "market" ? ticker.toUpperCase() : crypto?.name || ticker || typeInfo(f.type).label);
    const invested = isMarket ? marketInvested ?? 0 : num(f.invested) ?? 0;
    const fixedRate = pricing === "fixed" && f.rate_value ? num(f.rate_value) : null;
    setSaving(true);
    await onSave({
      type: f.type, name, institution: f.institution.trim() || null,
      ticker: isMarket ? (pricing === "market" ? ticker.toUpperCase() : ticker.toLowerCase()) : null,
      quantity: isMarket ? q : null, avg_price: isMarket ? pm : null,
      invested_amount: Math.round(invested * 100) / 100,
      current_amount: num(f.current) ?? invested,
      rate_mode: fixedRate != null ? f.rate_mode : null, rate_value: fixedRate,
      start_date: fixedRate != null ? f.start_date || null : null,
      maturity_date: pricing === "fixed" ? f.maturity_date || null : null,
    }, asTrade ? { side: "buy", traded_on: f.traded_on, quantity: q!, price: pm!, fees: num(f.fees) ?? 0 } : undefined);
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Editar investimento" : withTrade ? "Adicionar lançamento" : "Novo investimento"}</DialogTitle>
          <DialogDescription>
            {nameOnly ? "Quantidade e preço médio vêm das compras e vendas, em Lançamentos." : isMarket ? "O valor de hoje vem da cotação." : pricing === "fixed" ? "Com a taxa e a data de início, o valor de hoje é estimado." : "Você informa o valor de hoje."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!nameOnly && <div className="space-y-2">
            <Label>Tipo</Label>
            <Select value={f.type} onValueChange={(v) => set({ type: v, ticker: "", rate_mode: v === "caixinha" ? "cdi" : f.rate_mode, rate_value: v === "caixinha" && !f.rate_value ? "100" : f.rate_value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {INVESTMENT_TYPES.map((t) => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>}

          {!nameOnly && pricing === "market" && (
            <div className="space-y-2">
              <Label htmlFor="inv-ticker">Código</Label>
              <Input id="inv-ticker" placeholder={f.type === "fii" ? "ex.: HGLG11" : f.type === "etf" ? "ex.: IVVB11" : f.type === "bdr" ? "ex.: AAPL34" : "ex.: PETR4"}
                value={f.ticker} onChange={(e) => set({ ticker: e.target.value.toUpperCase().replace(/\s/g, "") })} autoCapitalize="characters" spellCheck={false} />
            </div>
          )}

          {!nameOnly && pricing === "crypto" && (
            <div className="space-y-2">
              <Label>Moeda</Label>
              <Select value={cryptoKnown ? f.ticker : f.ticker ? "__other" : ""} onValueChange={(v) => set({ ticker: v === "__other" ? " " : v })}>
                <SelectTrigger><SelectValue placeholder="Escolha" /></SelectTrigger>
                <SelectContent>
                  {CRYPTO_IDS.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.symbol})</SelectItem>)}
                  <SelectItem value="__other">Outra</SelectItem>
                </SelectContent>
              </Select>
              {!cryptoKnown && f.ticker !== "" && (
                <Input placeholder="id na CoinGecko, ex.: shiba-inu" value={f.ticker.trim()} onChange={(e) => set({ ticker: e.target.value.toLowerCase().replace(/\s/g, "") || " " })} spellCheck={false} />
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="inv-name">Nome <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <Input id="inv-name" placeholder={isMarket ? "Usa o código se ficar vazio" : "ex.: CDB Banco Inter"} value={f.name} onChange={(e) => set({ name: e.target.value })} />
          </div>

          {nameOnly ? null : isMarket ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="inv-qty">Quantidade</Label>
                <Input id="inv-qty" type="number" step="any" min="0" placeholder={pricing === "crypto" ? "ex.: 0,015" : "ex.: 100"} value={f.quantity} onChange={(e) => set({ quantity: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-pm">{asTrade ? "Preço pago (R$)" : "Preço médio (R$)"}</Label>
                <Input id="inv-pm" type="number" step="any" min="0" placeholder="por unidade" value={f.avg_price} onChange={(e) => set({ avg_price: e.target.value })} />
              </div>
              {asTrade && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="inv-date">Data da compra</Label>
                    <DateInput id="inv-date" aria-label="Data da compra" value={f.traded_on} max={isoToday()} onChange={(e) => set({ traded_on: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="inv-fees">Taxas (R$) <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                    <Input id="inv-fees" type="number" step="0.01" min="0" value={f.fees} onChange={(e) => set({ fees: e.target.value })} />
                  </div>
                </>
              )}
              <p className="col-span-2 text-xs text-muted-foreground">
                {today?.loading ? "Buscando a cotação de hoje…"
                  : today && today.price != null ? <>Cotação de hoje: {brl(today.price)}{f.avg_price === autoPm.current ? " (já preenchida; troque se você pagou outro valor)" : <> · <button type="button" className="font-medium text-primary" onClick={() => { const v = String(today.price); autoPm.current = v; set({ avg_price: v }); }}>usar</button></>}</>
                  : today && !today.loading ? "Não achamos a cotação desse código. Informe o preço que você pagou." : null}
                {marketInvested != null && <span className="block">Total investido: {brl(marketInvested)}</span>}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="inv-invested">Valor aplicado (R$)</Label>
                <Input id="inv-invested" type="number" step="0.01" min="0" value={f.invested} onChange={(e) => set({ invested: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-current">Valor hoje (R$) {pricing === "fixed" && <span className="font-normal text-muted-foreground">(opcional)</span>}</Label>
                <Input id="inv-current" type="number" step="0.01" min="0" placeholder={pricing === "fixed" ? "Calculado pela taxa" : ""} value={f.current} onChange={(e) => set({ current: e.target.value })} />
              </div>
            </div>
          )}

          {pricing === "fixed" && (
            <div className="space-y-3 rounded-xl bg-muted/30 p-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Rentabilidade</Label>
                  <Select value={f.rate_mode} onValueChange={(v) => set({ rate_mode: v as RateMode })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {RATE_MODES.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="inv-rate">Taxa (%)</Label>
                  <Input id="inv-rate" type="number" step="any" min="0" placeholder={RATE_MODES.find((m) => m.id === f.rate_mode)?.hint} value={f.rate_value} onChange={(e) => set({ rate_value: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="inv-start">Data da aplicação</Label>
                  <DateInput id="inv-start" value={f.start_date} onChange={(e) => set({ start_date: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="inv-maturity">Vencimento <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                  <DateInput id="inv-maturity" value={f.maturity_date} onChange={(e) => set({ maturity_date: e.target.value })} />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="inv-inst">Onde está <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <Input id="inv-inst" placeholder="ex.: XP, Nubank, Binance" value={f.institution} onChange={(e) => set({ institution: e.target.value })} />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button type="button" className="flex-1 font-semibold" style={{ background: "var(--mark,#1FD18A)", color: "#0B100E" }} onClick={submit} disabled={!valid || saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
