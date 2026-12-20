import { useState } from "react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { ArrowLeft, Check, Clock, Copy, Link2, Loader2, Percent, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useAffiliate, type Affiliate as AffiliateRow, type AffiliateStats, type Commission, type PayoutRequest, type Referral } from "@/hooks/useAffiliate";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";

const MINT = "#1FD18A";
const MIN_PAYOUT_CENTS = 5000;
const money = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "BRL" });
const day = (iso: string, withTime = false) => format(new Date(iso), withTime ? "dd/MM/yyyy HH:mm" : "dd/MM/yyyy", { locale: enUS });
const linkFor = (code: string) => `https://maisctrl.com/?ref=${code}`;

const STATUS: Record<string, { label: string; tone: "mint" | "warn" | "muted" | "bad" }> = {
  pending: { label: "Pending", tone: "warn" },
  available: { label: "Available", tone: "mint" },
  paid: { label: "Paid", tone: "muted" },
  chargeback: { label: "Estornado", tone: "bad" },
  approved: { label: "Aprovado", tone: "mint" },
  rejected: { label: "Rejeitado", tone: "bad" },
  requested: { label: "Solicitado", tone: "warn" },
  processing: { label: "Processando", tone: "warn" },
};
const StatusPill = ({ status }: { status: string }) => {
  const s = STATUS[status] ?? { label: status, tone: "muted" as const };
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium",
      s.tone === "mint" && "bg-primary/10 text-primary",
      s.tone === "warn" && "bg-warning/10 text-warning",
      s.tone === "bad" && "bg-destructive/10 text-destructive",
      s.tone === "muted" && "bg-secondary text-muted-foreground")}>{s.label}</span>
  );
};

const Shell = ({ children, onBack }: { children: React.ReactNode; onBack: () => void }) => (
  <div className="min-h-screen bg-background text-foreground">
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-10 flex items-center justify-between">
        <Logo size="md" linkTo="/dashboard" />
        <Button variant="ghost" className="rounded-full text-muted-foreground" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />Back to dashboard
        </Button>
      </header>
      {children}
    </div>
  </div>
);

const Fact = ({ icon: Icon, value, label }: { icon: typeof Percent; value: string; label: string }) => (
  <div className="rounded-[20px] bg-card p-5">
    <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10"><Icon className="h-5 w-5 text-primary" /></span>
    <p className="mt-4 text-2xl font-semibold tracking-tight">{value}</p>
    <p className="mt-1 text-sm text-muted-foreground">{label}</p>
  </div>
);

/** Someone who is not an affiliate yet. */
export const AffiliateJoin = ({ onJoin, busy }: { onJoin: (pix: string) => void; busy: boolean }) => {
  const [pix, setPix] = useState("");
  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="flex flex-col justify-center">
        <span className="w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">Programa de afiliados</span>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
          Indique o +Ctrl e ganhe <span style={{ color: MINT }}>20%</span> de cada pagamento
        </h1>
        <p className="mt-4 max-w-md text-[15px] text-muted-foreground">
          Anyone who subscribes through your link becomes your referral. You get 20% of every monthly or yearly payment.
        </p>
        <ol className="mt-8 space-y-4">
          {[
            ["Copy your link", "It appears here as soon as you join the program."],
            ["The person subscribes to a plan", "Through your link, within 30 days of the click."],
            ["You receive 20%", "Released 14 days after payment, withdrawn via PIX."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold">{i + 1}</span>
              <div><p className="font-medium">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Fact icon={Percent} value="20%" label="por pagamento" />
          <Fact icon={Clock} value="14 days" label="to release" />
          <Fact icon={Wallet} value="PIX" label={`saque a partir de ${money(MIN_PAYOUT_CENTS)}`} />
        </div>
        <div className="rounded-[20px] bg-card p-6">
          <Label htmlFor="pix">PIX key <span className="font-normal text-muted-foreground">(optional, you can add it later)</span></Label>
          <Input id="pix" className="mt-2" placeholder="Tax ID, e-mail, phone, or random key" value={pix} onChange={(e) => setPix(e.target.value)} />
          <Button className="mt-5 h-12 w-full rounded-full text-[15px] font-semibold" style={{ background: MINT, color: "#0B100E" }}
            disabled={busy} onClick={() => onJoin(pix)}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Quero ser afiliado
          </Button>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            By joining, you agree to the program rules. Spam, fraud, and self-referrals are not allowed.
          </p>
        </div>
      </div>
    </div>
  );
};

type PanelProps = {
  affiliate: AffiliateRow;
  stats: AffiliateStats | null;
  commissions: Commission[];
  referrals: Referral[];
  payouts: PayoutRequest[];
  onPayout: (pix: string) => Promise<boolean>;
};

/** Dashboard for existing affiliates. */
export const AffiliatePanel = ({ affiliate, stats, commissions, referrals, payouts, onPayout }: PanelProps) => {
  const [tab, setTab] = useState<"commissions" | "referrals" | "payouts">("commissions");
  const [copied, setCopied] = useState(false);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [pix, setPix] = useState(affiliate.pix_key ?? "");
  const [busy, setBusy] = useState(false);

  const link = linkFor(affiliate.code);
  const available = stats?.available_commissions_cents || 0;
  const canPayout = available >= MIN_PAYOUT_CENTS;

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`I use +Ctrl to track subscriptions, cards, and bills. Take a look: ${link}`)}`;

  return (
    <div className="space-y-6">
      {/* Link */}
      <div className="rounded-[20px] bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Your referral link</p>
            <p className="mt-1 text-sm">Code <span className="font-semibold">{affiliate.code}</span></p>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">20% por pagamento</span>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-secondary px-4 py-3">
            <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-sm">{link}</span>
          </div>
          <div className="flex gap-2">
            <Button className="h-12 flex-1 rounded-full px-5 font-semibold sm:flex-none" style={{ background: MINT, color: "#0B100E" }} onClick={copy}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}{copied ? "Copiado" : "Copiar link"}
            </Button>
            <Button asChild variant="outline" className="h-12 flex-1 rounded-full px-5 sm:flex-none">
              <a href={whatsapp} target="_blank" rel="noreferrer"><WhatsAppIcon className="mr-2" />WhatsApp</a>
            </Button>
          </div>
        </div>
      </div>

      {/* Numbers */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Clientes ativos" value={String(stats?.approved_referrals || 0)} sub={stats?.total_referrals ? `${stats.total_referrals} cadastros pelo link` : undefined} />
        <Stat label="Pending" value={money(stats?.pending_commissions_cents || 0)} sub="released in 14 days" />
        <Stat label="Available" value={money(available)} highlight />
        <Stat label="Total earned" value={money(stats?.total_earned_cents || 0)} sub={stats?.total_paid_cents ? `${money(stats.total_paid_cents)} already withdrawn` : undefined} />
      </div>

      {/* Saque */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-[20px] bg-card p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-medium">Saque por PIX</p>
          <p className="text-sm text-muted-foreground">
            {canPayout ? `You can withdraw ${money(available)}.` : `Minimum ${money(MIN_PAYOUT_CENTS)}. You need ${money(MIN_PAYOUT_CENTS - available)} more.`}
          </p>
        </div>
        <Button className="h-11 rounded-full px-6 font-semibold" style={canPayout ? { background: MINT, color: "#0B100E" } : undefined}
          variant={canPayout ? "default" : "outline"} disabled={!canPayout} onClick={() => setPayoutOpen(true)}>
          <Wallet className="mr-2 h-4 w-4" />Solicitar saque
        </Button>
      </div>

      {/* History */}
      <div className="rounded-[20px] bg-card p-2">
        <div className="flex gap-1 p-2" role="tablist">
          {([["commissions", "Commissions"], ["referrals", "Referrals"], ["payouts", "Withdrawals"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={cn("rounded-full px-4 py-2 text-sm font-medium transition-colors",
                tab === k ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>
        <div className="px-2 pb-2">
          {tab === "commissions" && (commissions.length ? commissions.map((c) => (
            <HistRow key={c.id} left={money(c.amount_cents)} sub={`Pagamento de ${day(c.created_at)}`}
              right={<StatusPill status={c.status} />} hint={c.status === "pending" ? `libera em ${day(c.available_at)}` : undefined} />
          )) : <Empty text="No commissions yet. They show up here when someone you referred pays." />)}
          {tab === "referrals" && (referrals.length ? referrals.map((r) => (
            <HistRow key={r.id} left={r.signup_at ? `Cadastro em ${day(r.signup_at, true)}` : "Cadastro"}
              sub={r.approved_at ? `Subscribed on ${day(r.approved_at)}` : "Not subscribed yet"} right={<StatusPill status={r.status} />} />
          )) : <Empty text="Nobody has signed up through your link yet." />)}
          {tab === "payouts" && (payouts.length ? payouts.map((p) => (
            <HistRow key={p.id} left={money(p.amount_cents)} sub={`${day(p.created_at, true)} · ${p.pix_key}`} right={<StatusPill status={p.status} />} />
          )) : <Empty text="No withdrawals requested yet." />)}
        </div>
      </div>

      <Dialog open={payoutOpen} onOpenChange={setPayoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solicitar saque</DialogTitle>
            <DialogDescription>The amount goes to the PIX key below.</DialogDescription>
          </DialogHeader>
          <div className="rounded-2xl bg-secondary p-5 text-center">
            <p className="text-sm text-muted-foreground">Withdrawal amount</p>
            <p className="mt-1 text-3xl font-semibold" style={{ color: MINT }}>{money(available)}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="payout-pix">Chave PIX</Label>
            <Input id="payout-pix" placeholder="Tax ID, e-mail, phone, or random key" value={pix} onChange={(e) => setPix(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setPayoutOpen(false)}>Cancel</Button>
            <Button className="rounded-full font-semibold" style={{ background: MINT, color: "#0B100E" }} disabled={busy || !pix.trim()}
              onClick={async () => { setBusy(true); const ok = await onPayout(pix); setBusy(false); if (ok) setPayoutOpen(false); }}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm withdrawal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Stat = ({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) => (
  <div className="rounded-[20px] bg-card p-5">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className="mt-2 text-2xl font-semibold tracking-tight" style={highlight ? { color: MINT } : undefined}>{value}</p>
    {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
  </div>
);
const HistRow = ({ left, sub, right, hint }: { left: string; sub: string; right: React.ReactNode; hint?: string }) => (
  <div className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 hover:bg-secondary/60">
    <div className="min-w-0"><p className="font-medium">{left}</p><p className="truncate text-xs text-muted-foreground">{sub}</p></div>
    <div className="text-right">{right}{hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}</div>
  </div>
);
const Empty = ({ text }: { text: string }) => <p className="px-4 py-10 text-center text-sm text-muted-foreground">{text}</p>;

const Affiliate = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { affiliate, stats, commissions, referrals, payouts, loading, becomeAffiliate, requestPayout } = useAffiliate();
  const [joining, setJoining] = useState(false);

  if (!authLoading && !user) {
    navigate("/auth");
    return null;
  }
  if (loading || authLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const join = async (pix: string) => {
    try {
      setJoining(true);
      await becomeAffiliate(pix.trim() || undefined);
      toast({ title: "You joined the program", description: "Your referral link is ready." });
    } catch (err) {
      toast({ title: "Could not join", description: err instanceof Error ? err.message : "Please try again.", variant: "destructive" });
    } finally {
      setJoining(false);
    }
  };

  const payout = async (pix: string) => {
    try {
      await requestPayout(pix.trim());
      toast({ title: "Saque solicitado", description: "Acompanhe o status na aba Saques." });
      return true;
    } catch (err) {
      toast({ title: "Could not request", description: err instanceof Error ? err.message : "Please try again.", variant: "destructive" });
      return false;
    }
  };

  return (
    <Shell onBack={() => navigate("/dashboard")}>
      {affiliate
        ? <AffiliatePanel affiliate={affiliate} stats={stats} commissions={commissions} referrals={referrals} payouts={payouts} onPayout={payout} />
        : <AffiliateJoin onJoin={join} busy={joining} />}
    </Shell>
  );
};

export default Affiliate;
