import { DemoInvite, DemoNotice, useDemoNotice } from "@/demo/DemoNotice";
import { isDemo } from "@/demo/install";
import { PrivacyNews, PRIVACY_NEWS_ROLLOUT } from "@/components/privacy/PrivacyNews";
import { FreeYearModal, FREE_YEAR_ROLLOUT } from "@/components/dashboard/FreeYearModal";
import { LaunchGate, type NewsState } from "@/components/news/LaunchModal";
import { NewYearGate } from "@/components/news/NewYearModal";
import { useState, useEffect, useCallback, useRef, startTransition } from "react";
import { useOnboardingImport } from "@/hooks/useOnboardingImport";
import { Button } from "@/components/ui/button";
import { Plus, Lock } from "lucide-react";
import { SubscriptionList } from "@/components/dashboard/SubscriptionList";
import { AddSubscriptionDialog } from "@/components/dashboard/AddSubscriptionDialog";
import { FinancialAnalysis } from "@/components/dashboard/FinancialAnalysis";
import { UpcomingPayments } from "@/components/dashboard/UpcomingPayments";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { ShareTab } from "@/components/dashboard/ShareTab";
import { SettingsPage } from "@/components/settings/SettingsPage";
import { HelpTab } from "@/components/dashboard/HelpTab";
import { SupportAdminTab } from "@/components/dashboard/SupportAdminTab";
import { TeamManagement } from "@/components/dashboard/TeamManagement";
import { LiveChatTab } from "@/components/dashboard/LiveChatTab";
import { SiteManagement } from "@/components/dashboard/SiteManagement";
import { OverviewHome } from "@/components/dashboard/OverviewHome";
import { FinancialOverview } from "@/components/dashboard/FinancialOverview";
import { BudgetPlanner } from "@/components/dashboard/BudgetPlanner";
import { useUnifiedBills, KIND_META } from "@/components/dashboard/UnifiedBills";
import { FinancingControl } from "@/components/dashboard/FinancingControl";
import { LoansControl } from "@/components/dashboard/LoansControl";
import { CtrlAIChat } from "@/components/dashboard/CtrlAIChat";
import { CardBills } from "@/components/dashboard/CardBills";
import { CardInstallments } from "@/components/dashboard/CardInstallments";
import { MyCards } from "@/components/cards/MyCards";
import { FixedTab } from "@/components/fixed/FixedTab";
import { RunsTab } from "@/components/runs/RunsTab";
import { canReadPrints, canSeeRuns } from "@/lib/runsRollout";
import { canSeeBusiness } from "@/lib/businessRollout";
import { addDays, dateOf, openBills, openReceivables } from "@/lib/business";
import { isoDay } from "@/lib/runs";
import { useBusiness } from "@/hooks/useBusiness";
import { BusinessSpace } from "@/components/business/BusinessSpace";
import { tv } from "@/i18n/values";
import { DebtoList } from "@/components/dashboard/DebtoList";
import { TodoList } from "@/components/dashboard/TodoList";
import { WalletPage } from "@/components/investments/wallet/WalletPage";
import { saveHolding } from "@/hooks/useWallet";
import { InvestCalculators } from "@/components/investments/InvestCalculators";
import { AssetPage } from "@/components/investments/AssetPage";
import { StatementTab } from "@/components/statement/StatementTab";
import { PurchasesTab } from "@/components/purchases/PurchasesTab";
import { WatchlistTab } from "@/components/investments/WatchlistTab";
import { InvestmentDialog } from "@/components/investments/InvestmentDialog";
import { isFii } from "@/lib/assets";
import { GlobalTicker } from "@/components/investments/GlobalTicker";
import { useTickerHidden } from "@/lib/tickerPref";
import { AppShell, PageHeader } from "@/components/dashboard/shell/AppShell";
import {
  BUSINESS_SECTIONS, COUPLE_SECTIONS, SECTIONS, assetPath, businessPath, couplePath, newAddress, pathTo, placeOf, resolveTab, saveSpace,
  type Place, type Section, type SectionKey, type Space,
} from "@/components/dashboard/shell/sections";
import { useAffiliate } from "@/hooks/useAffiliate";
import { useCouple } from "@/hooks/useCouple";
import { useWhereSender } from "@/hooks/useWhere";
import { PayFromNotice } from "@/components/phone/PayFromNotice";
import { phoneAsked, PhoneWelcome } from "@/components/phone/PhoneWelcome";
import type { CoupleData } from "@/hooks/useCoupleMoney";
import { CoupleBell } from "@/components/couple/CoupleBell";
import { CoupleOffer } from "@/components/couple/CoupleOffer";
import { CoupleSpace } from "@/components/couple/CoupleSpace";
import { useUnreadLaunch } from "@/hooks/useLaunches";
import { RecapInvite } from "@/components/recap/RecapInvite";
import { SpaceTransition } from "@/components/couple/SpaceTransition";
import { Logo } from "@/components/Logo";
import { SuccessAnimation } from "@/components/SuccessAnimation";
import { PlanTicketGate } from "@/components/dashboard/PlanTicketGate";
import { useAuth } from "@/hooks/useAuth";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAllSubscriptions } from "@/hooks/useAllSubscriptions";
import { useSession } from "@/hooks/useSession";

const FREE_LIMIT = 2;
const BASIC_LIMIT = 10;

/** Lê a tela pelo endereço. Links antigos (/dashboard?tab=…) seguem para o endereço novo. */
/** Quem ligou a localização para o par continua em dia em qualquer tela. */
const WhereSender = () => { useWhereSender(useCouple().data); return null; };

const Dashboard = () => {
  const { pathname, search, hash } = useLocation();
  const moved = newAddress(pathname, search);
  if (moved) return <Navigate to={moved + hash} replace />;
  return <Panel place={placeOf(pathname) ?? { space: "solo", section: "overview" }} />;
};

const Panel = ({ place }: { place: Place }) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [freeYearOpen, setFreeYearOpen] = useState(false);
  // Um aviso por visita: primeiro o ticket do plano, depois o lançamento novo, depois os outros.
  const [ticketBusy, setTicketBusy] = useState(true);
  const [news, setNews] = useState<NewsState>(isDemo ? "none" : "wait");
  const [newYear, setNewYear] = useState<NewsState>("wait");
  const demoNotice = useDemoNotice();
  const [phoneReady, setPhoneReady] = useState(phoneAsked);
  const { space } = place;
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);
  const [isCheckingSubscription, setIsCheckingSubscription] = useState(false);
  const { user, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { pathname, search, state } = useLocation();
  const current: { section: SectionKey; sub?: string } = place.space === "solo" ? place : { section: "overview" };
  const couple = useCouple(space === "couple" || !phoneReady);
  const mate = couple.data?.status === "active";
  const unread = useUnreadLaunch(user?.id, user?.created_at);
  const { affiliate } = useAffiliate();

  const goTo = (section: SectionKey, sub?: string, cardId?: string) => {
    travel(pathTo(section, sub) + (cardId ? `?cartao=${encodeURIComponent(cardId)}` : ""));
  };

  // +Invest: página de um ativo (/investimentos/ativo/PETR4). Voltar leva à lista de onde ela foi aberta.
  const ativo = (place.space === "solo" && place.asset) || null;
  const openAsset = (symbol: string) => {
    navigate(assetPath(symbol), { state: { from: pathname } });
    window.scrollTo({ top: 0 });
  };
  const closeAsset = () => navigate((state as { from?: string } | null)?.from ?? pathTo("investments"));
  const tickerHidden = useTickerHidden();
  const [walletPreset, setWalletPreset] = useState<{ type: string; ticker: string; name?: string } | null>(null);

  // A troca passa pela tela de carregamento: o conteúdo muda quando ela já cobriu tudo.
  const [moving, setMoving] = useState<{ to: Space; path: string } | null>(null);
  const [covered, setCovered] = useState(false);
  /** Vai para uma tela. Se ela é do outro espaço, passa pela tela de carregamento. */
  const travel = (path: string) => {
    const to = placeOf(path.split("?")[0])?.space ?? space;
    if (to !== space) { if (!moving) { setMoving({ to, path }); setCovered(true); } return; }
    navigate(path);
    window.scrollTo({ top: 0 });
  };
  // Cada espaço reabre na tela em que a pessoa estava.
  const lastPath = useRef<Record<Space, string>>({ solo: pathTo("overview"), couple: couplePath("month"), business: businessPath("home") });
  useEffect(() => { lastPath.current[space] = pathname; saveSpace(space); }, [space, pathname]);
  const changeSpace = (s: Space) => { if (s !== space) travel(lastPath.current[s]); };
  const applySpace = () => {
    if (moving) startTransition(() => navigate(moving.path));
    window.scrollTo({ top: 0 });
  };
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { invokeFunction } = useSession();
  const OWNER_ID = "0aa7f072-7169-48f3-9389-170100fb2418";

  // Manual subscription check with optional silent mode
  const handleCheckSubscription = async (silent = false) => {
    if (!silent) setIsCheckingSubscription(true);
    try {
      const { data, error } = await invokeFunction<{ plan: string; subscribed: boolean }>('check-subscription');

      if (error) {
        if (error.message?.includes('session') || error.message?.includes('401')) {
          if (!silent) {
            toast({ title: "Sessão expirada", description: "Por favor, faça login novamente", variant: "destructive" });
            navigate("/auth");
          }
          return null;
        }
        if (!silent) {
          toast({ title: "Erro ao verificar assinatura", description: error.message, variant: "destructive" });
        }
        return null;
      }
      if (data) {
        await queryClient.invalidateQueries({ queryKey: ["userSubscription"] });
        if (!silent) {
          toast({
            title: "Assinatura verificada",
            description: data.plan === 'lifetime'
              ? "Você tem o +Premium vitalício (permanente) ativo!"
              : data.plan === 'premium' ? "Você tem o plano +Premium ativo!" : "Você está no plano Free",
          });
        }
        return data;
      }
    } catch (error) {
      console.error('Failed to check subscription:', error);
    } finally {
      if (!silent) setIsCheckingSubscription(false);
    }
    return null;
  };

  // Fire browser push notification
  const firePremiumPush = async () => {
    try {
      if (!("Notification" in window)) return;
      let perm = Notification.permission;
      if (perm === "default") perm = await Notification.requestPermission();
      if (perm !== "granted") return;
      new Notification("+Ctrl +Premium ativado 🎉", {
        body: "Seu plano +Premium está ativo. Aproveite todos os recursos!",
        icon: "/favicon.ico",
        tag: "premium-activated",
      });
    } catch (e) {
      console.warn("Push notification failed", e);
    }
  };

  // Poll after Stripe checkout success until premium is reflected
  const pollSubscriptionAfterPayment = async () => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const result = await handleCheckSubscription(attempt > 0);
      if (result?.plan === 'basic') {
        toast({ title: "🎉 Bem-vindo ao +Essential!", description: "Seu plano foi ativado. Enviamos um e-mail de confirmação." });
        break;
      }
      if (result?.plan === 'premium' || result?.plan === 'lifetime') {
        toast({
          title: "🎉 Bem-vindo ao +Premium!",
          description: "Seu plano foi ativado. Enviamos um e-mail de confirmação.",
        });
        firePremiumPush();
        await queryClient.invalidateQueries({ queryKey: ["userSubscription"] });
        await queryClient.invalidateQueries({ queryKey: ["profile"] });
        return;
      }
      await new Promise((r) => setTimeout(r, 2500));
    }
  };

  // Check for payment success and show animation
  useEffect(() => {
    const success = searchParams.get('success');
    if (success === 'true') {
      setShowSuccessAnimation(true);
      navigate(pathname, { replace: true });
      setTimeout(() => { pollSubscriptionAfterPayment(); }, 1500);
    }
  }, [searchParams]);

  // Silent sync on dashboard load so Stripe status reflects automatically
  useEffect(() => {
    if (!user?.id) return;
    const key = `subSyncedAt_${user.id}`;
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last > 60_000) {
      sessionStorage.setItem(key, String(Date.now()));
      handleCheckSubscription(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      // Depois de entrar, a pessoa volta para o endereço que tinha aberto.
      const back = pathname + search;
      navigate(back === pathTo("overview") ? "/auth" : `/auth?redirect=${encodeURIComponent(back)}`);
    }
  }, [user, authLoading, navigate, pathname, search]);

  // Fetch all subscriptions (normal + shared)
  const { data: subscriptions = [], refetch } = useAllSubscriptions();
  const bills = useUnifiedBills(subscriptions);
  // traz pro painel o que a pessoa marcou no onboarding do "Começar grátis"
  const refetchAll = useCallback(() => { refetch(); queryClient.invalidateQueries(); }, [refetch, queryClient]);
  useOnboardingImport(user?.id, refetchAll);

  // Fetch user subscription plan
  const { data: userSubscription, isLoading: subLoading } = useQuery({
    queryKey: ["userSubscription", user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from("user_subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch profile (name) for the premium banner
  const { data: dashProfile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  // Check if subscription has expired
  const subscriptionEndDate = userSubscription?.current_period_end 
    ? new Date(userSubscription.current_period_end) 
    : null;
  const isSubscriptionExpired = subscriptionEndDate ? subscriptionEndDate < new Date() : false;
  
  // +Premium if plan is premium AND (status is active OR status is canceled but not expired yet)
  // OR if plan is lifetime (vitalícia, granted by admin)
  const isLifetime = userSubscription?.plan === "lifetime" && userSubscription?.status === "active";
  const isPremium = isLifetime || (userSubscription?.plan === "premium" && 
    (userSubscription?.status === "active" || 
     (userSubscription?.status === "canceled" && !isSubscriptionExpired)));
  
  const isOwner = user?.id === OWNER_ID;
  // +Essential: até 10 assinaturas, análise e 1 divisão no +Share. O resto do +Premium usa isPremium.
  const isBasic = !isPremium && userSubscription?.plan === "basic" &&
    (userSubscription?.status === "active" || (userSubscription?.status === "canceled" && !isSubscriptionExpired));
  const isFreeUser = !isPremium;
  const planLimit = isBasic ? BASIC_LIMIT : FREE_LIMIT;
  const hasReachedLimit = isFreeUser && subscriptions.length >= planLimit;

  // Virtual +Premium subscription card injected into "Suas assinaturas"
  const premiumPlanCard = isPremium ? {
    isLifetime,
    status: userSubscription?.status || "active",
    endDate: isLifetime ? null : (userSubscription?.current_period_end || null),
    userName: dashProfile?.full_name || user?.email?.split("@")[0] || "Usuário",
  } : null;


  // Fetch user roles
  const { data: userRoles = [], isFetching: rolesLoading } = useQuery({
    queryKey: ["userRoles", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);

      if (error) throw error;
      return data.map(r => r.role);
    },
    enabled: !!user,
  });

  // Participa de alguma assinatura dividida por outra pessoa (convidado do +Share)
  const { data: isSharePartner = false, isFetching: partnerLoading } = useQuery({
    queryKey: ["sharePartner", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from("shared_subscription_partners")
        .select("shared_subscription_id, shared_subscriptions!inner(user_id)")
        .eq("user_id", user.id)
        .neq("shared_subscriptions.user_id", user.id)
        .limit(1);
      if (error) return false;
      return (data?.length ?? 0) > 0;
    },
    enabled: !!user,
  });

  const isLiveChatAgent = userRoles.includes("support") || userRoles.includes("admin");
  const isAdmin = userRoles.includes("admin") || isOwner;

  const canBusiness = canSeeBusiness(isAdmin);
  const business = useBusiness(canBusiness && space === "business"), bizKind = business.data?.profile.kind;
  useEffect(() => { if (bizKind) try { localStorage.setItem("ctrl.negocio.kind", bizKind); } catch { /* modo privado */ } }, [bizKind]);

  // Nome da tela na aba do navegador
  const here = place.space === "couple" ? COUPLE_SECTIONS[place.section] : place.space === "business" ? BUSINESS_SECTIONS[place.section] : (SECTIONS[place.section] as Section);
  const tabName = ativo ?? (here as Section).subs?.find((x) => x.key === current.sub)?.label ?? here.label;
  const title = space === "couple" && place.section !== "settings" ? `${tabName} · Couple · +Ctrl` : space === "business" ? `${tabName} · Negócio · +Ctrl` : `${tabName} · +Ctrl`;
  useEffect(() => {
    const before = document.title;
    document.title = title;
    return () => { document.title = before; };
  }, [title]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Logo size="lg" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  const in7 = new Date(); in7.setHours(23, 59, 59, 999); in7.setDate(in7.getDate() + 7);
  const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
  const dueSoon = bills
    .filter((b) => !b.receivable && b.dueDate >= startToday && b.dueDate <= in7)
    .map((b) => ({ id: b.id, name: b.name, value: b.value, dueDate: b.dueDate, kindLabel: KIND_META[b.kind].label, isSubscription: b.kind === "subscription", website: b.website }));

  const shellUser = {
    name: dashProfile?.full_name || user.email?.split("@")[0] || "Você",
    email: user.email || "",
    avatarUrl: dashProfile?.avatar_url,
    isPremium,
    isLifetime,
    subscriptionCount: subscriptions.length,
    isBasic,
    hasAnalysis: isPremium || isBasic,
    freeLimit: planLimit,
  };
  const access = {
    canShare: isPremium || isBasic || isSharePartner,
    isOwner,
    isAdmin,
    isLiveChatAgent,
    isAffiliate: !!affiliate,
    canRuns: canSeeRuns(isAdmin),
    canBusiness,
  };
  const today = isoDay(new Date()), biz = business.data;
  const bizDue = biz ? openBills(biz, today, addDays(today, 7)) : [];
  // Enquanto carrega ou se falhar, mostra o menu inteiro em vez de "Cadastrar o negócio".
  const lastKind = (() => { try { return localStorage.getItem("ctrl.negocio.kind") === "pj" ? "pj" as const : "mei" as const; } catch { return "mei" as const; } })();
  // Enquanto carrega, o menu é o da última vez, para não trocar na frente da pessoa.
  const bizMenu = !biz ? (canBusiness && !business.loading && !business.failed ? null : { name: "", about: "", kind: lastKind, contracts: 0, receive: 0, pay: 0, items: () => [] }) : {
    name: biz.profile.name, about: [biz.profile.kind === "mei" ? "MEI" : biz.profile.kind === "pj" && "PJ", biz.profile.trade].filter(Boolean).join(", "), kind: biz.profile.kind, contracts: biz.contracts.filter((c) => !c.ends_on || c.ends_on >= today).length,
    receive: openReceivables(biz, today).all.length, pay: openBills(biz, today).length,
    items: () => [
      ...(biz.profile.kind === "pj" ? biz.contracts : []).map((c) => ({ id: c.id, name: c.client, section: "contracts" as const })),
      ...openReceivables(biz, today).all.map((e) => ({ id: e.id, name: e.title, section: "receive" as const })),
      ...biz.fixed.filter((f) => !f.end_month).map((f) => ({ id: f.id, name: f.name, section: "pay" as const })), ...biz.entries.filter((e) => e.kind === "out" && !e.paid_on).map((e) => ({ id: e.id, name: e.title, section: "pay" as const })),
    ],
  };
  // telas que só aparecem pra quem tem acesso; quem cair nelas pelo link vai para a visão geral
  const allowed: Record<string, boolean> = {
    share: access.canShare,
    runs: access.canRuns,
    team: isOwner,
    "site-management": isOwner,
    "live-chat": isLiveChatAgent,
    "support-admin": isAdmin,
  };
  const section = current.section;
  const denied = allowed[section] === false;
  const checkingAccess = rolesLoading || partnerLoading || subLoading;
  const meta = SECTIONS[section] as Section;
  const sub = current.sub;
  const header = (props: { actions?: React.ReactNode; showTitle?: boolean } = {}) => (
    <PageHeader section={meta} sub={sub} {...props} />
  );

  const addButton = (
    <Button
      onClick={() => (hasReachedLimit ? navigate("/pricing") : setIsAddDialogOpen(true))}
      className="h-10 rounded-full px-5 font-semibold"
      style={hasReachedLimit ? undefined : { background: "#1FD18A", color: "#0B100E" }}
      variant={hasReachedLimit ? "outline" : "default"}
    >
      {hasReachedLimit ? <Lock className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
      {hasReachedLimit ? `Limite de ${planLimit} no plano ${isBasic ? "+Essential" : "Free"}` : "Nova assinatura"}
    </Button>
  );

  const renderSection = () => {
    if (denied) return checkingAccess ? <p className="py-20 text-center text-muted-foreground">Carregando...</p> : <Navigate to={pathTo("overview")} replace />;
    switch (section) {
      case "overview":
        return (
          <><RecapInvite /><OverviewHome
            bills={bills}
            subscriptions={subscriptions}
            subscriptionCount={subscriptions.length}
            runs={access.canRuns}
            business={canBusiness}
            onGo={(t, sb, cardId) => { const r = resolveTab(t, sb ?? null); goTo(r.section, r.sub, cardId); }}
            onAddSubscription={() => (hasReachedLimit ? navigate("/pricing") : setIsAddDialogOpen(true))}
          /></>
        );
      case "subscriptions":
        return (
          <>
            {header({ actions: addButton })}
            <SubscriptionList subscriptions={subscriptions} onUpdate={refetch} showEdit premiumPlan={premiumPlanCard} onViewPlan={() => goTo("account", "plan")} />
          </>
        );
      case "cards":
        return <>{header()}{sub === "installments" ? <CardInstallments /> : sub === "mine" ? <MyCards /> : <CardBills />}</>;
      case "fixed":
        return <>{header()}<FixedTab /></>;
      case "runs":
        return <>{header()}<RunsTab subscriptions={subscriptions} prints={canReadPrints(isAdmin)} /></>;
      case "bills":
        return <>{header()}{sub === "alerts" ? <AlertsPanel subscriptions={subscriptions} /> : <UpcomingPayments subscriptions={subscriptions} />}</>;
      case "debts":
        return (
          <>
            {header()}
            {sub === "loans" ? <LoansControl /> : sub === "financings" ? <FinancingControl /> : <DebtoList />}
          </>
        );
      case "investments":
        return (
          <>
            {!(ativo && isPremium) && header()}
            {tickerHidden && <div className="mb-6"><GlobalTicker premium={isPremium} pill /></div>}
            {ativo && isPremium ? (
              <AssetPage symbol={ativo} onBack={closeAsset}
                onAddToWallet={(a) => setWalletPreset({ type: isFii(a) ? "fii" : /3[2-9]$/.test(a.symbol) ? "bdr" : "acao", ticker: a.symbol, name: a.symbol })} />
            ) : sub === "calculators" ? <InvestCalculators committedMonthly={bills.filter((b) => !b.receivable && b.kind !== "card").reduce((t, b) => t + b.value, 0)} />
            : isPremium && user ? (sub === "watchlist" ? <WatchlistTab onOpen={openAsset} />
              : <WalletPage userId={user.id} onOpenAsset={openAsset} />) : (
              <div className="max-w-xl rounded-2xl p-6 bg-secondary/60">
                <p className="flex items-center gap-2 font-medium"><Lock className="h-4 w-4" /> O +Invest faz parte do +Premium</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Cadastre ações, FIIs, cripto, CDB e Tesouro e acompanhe as cotações na hora: cripto ao vivo, ações e dólar atualizados a cada poucos minutos.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button className="rounded-full" onClick={() => navigate("/pricing")}>Ver planos</Button>
                  <Button variant="outline" className="rounded-full" onClick={() => goTo("investments", "calculators")}>Usar as calculadoras</Button>
                </div>
              </div>
            )}
            {user && (
              <InvestmentDialog open={!!walletPreset} onOpenChange={(o) => { if (!o) setWalletPreset(null); }} initial={null} preset={walletPreset ?? undefined} withTrade
                onSave={async (draft, trade) => {
                  try { await saveHolding(user.id, draft, trade); }
                  catch { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); return; }
                  toast({ title: "Adicionado à carteira", description: draft.name });
                  for (const k of ["investments", "investment_trades"]) queryClient.invalidateQueries({ queryKey: [k, user.id] });
                  setWalletPreset(null);
                }} />
            )}
          </>
        );
      case "statement":
        return <>{header()}<StatementTab /></>;
      case "purchases":
        return <>{header()}<PurchasesTab /></>;
      case "tasks":
        return <>{header()}<TodoList /></>;
      case "ctrl-ai":
        return <CtrlAIChat />;
      case "analysis":
        return (
          <>
            {header()}
            <div className="space-y-8">
              <FinancialOverview subscriptions={subscriptions} />
              <BudgetPlanner subscriptions={subscriptions} />
              {isPremium || isBasic ? <FinancialAnalysis subscriptions={subscriptions} /> : (
                <div className="max-w-xl rounded-2xl p-6 bg-secondary/60">
                  <p className="flex items-center gap-2 font-medium"><Lock className="h-4 w-4" /> Divisão por assinatura faz parte do +Essential e do +Premium</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Mostra o total mensal das suas assinaturas e quanto cada uma representa nesse total.
                  </p>
                  <Button className="mt-5 rounded-full" onClick={() => navigate("/pricing")}>Ver planos</Button>
                </div>
              )}
            </div>
          </>
        );
      case "share":
        return <>{header()}<ShareTab tier={isPremium ? "premium" : isBasic ? "basic" : "free"} /></>;
      case "account":
        return (
          <>
            {header()}
            {sub === "help" ? <HelpTab /> : (
              <SettingsPage
                sub={sub}
                isPremium={isPremium}
                plan={{
                  tier: isLifetime ? "lifetime" : isPremium ? "premium" : isBasic ? "basic" : "free",
                  endsAt: userSubscription?.current_period_end ?? null,
                  canceled: userSubscription?.status === "canceled",
                  hasStripe: !!userSubscription?.stripe_subscription_id || !!userSubscription?.stripe_customer_id,
                }}
                checking={isCheckingSubscription}
                onCheckPlan={() => handleCheckSubscription(false)}
              />
            )}
          </>
        );
      case "team":
        return <>{header()}<TeamManagement /></>;
      case "site-management":
        return <SiteManagement />;
      case "live-chat":
        return <LiveChatTab />;
      case "support-admin":
        return <SupportAdminTab />;
    }
  };

  return (
    <>
      <SuccessAnimation show={showSuccessAnimation} onComplete={() => setShowSuccessAnimation(false)} />
      {user && (
        <PlanTicketGate
          userId={user.id}
          plan={isPremium ? (isLifetime ? "lifetime" : userSubscription?.plan) : isBasic ? "basic" : null}
          subscriptionKey={userSubscription?.stripe_subscription_id}
          ticketId={userSubscription?.id}
          endDate={userSubscription?.current_period_end}
          name={dashProfile?.full_name || user.email?.split("@")[0] || ""}
          blocked={showSuccessAnimation || demoNotice.open || !phoneReady}
          onBusy={setTicketBusy}
        />
      )}
      <AppShell
        place={place}
        coupleReady={couple.isPending || couple.data?.status === "active"}
        user={shellUser}
        access={access}
        counts={{ subscriptions: subscriptions.length, bills: dueSoon.length || undefined, tasks: undefined }}
        dueSoon={space === "business" ? bizDue.map((b) => ({ id: b.key, name: b.title, value: b.amount, dueDate: dateOf(b.due_on), kindLabel: b.late ? "Atrasada" : tv(b.category), isSubscription: false })) : dueSoon}
        business={bizMenu}
        searchItems={subscriptions.map((x: { id: string; name: string; website?: string | null }) => ({ id: x.id, name: x.name, website: x.website }))}
        coupleItems={() => {
          const d = queryClient.getQueryData<CoupleData>(["couple-money", couple.data?.id]);
          return d ? [...d.bills.map((b) => ({ id: b.id, name: b.name, section: "bills" as const })), ...d.dreams.map((x) => ({ id: x.id, name: x.name, section: "dreams" as const }))] : [];
        }}
        onNew={(w) => {
          if (w === "subscription") return hasReachedLimit ? navigate("/pricing") : setIsAddDialogOpen(true);
          if (w === "fixed") return goTo("fixed");
          if (w === "installment") return goTo("cards", "installments");
          if (w === "debt") return goTo("debts", "debto");
          goTo("tasks");
        }}
        coupleBell={couple.data?.status === "active" && <CoupleBell couple={couple.data} />}
        unread={unread.data === true}
        onNavigate={travel}
        onSpaceChange={changeSpace}
        onSignOut={signOut}
        page={pathname}
        covered={covered}
      >
        {place.space === "couple" ? <CoupleSpace section={place.section} />
          : place.space !== "business" ? renderSection()
          : canBusiness ? <BusinessSpace section={place.section} subscriptions={subscriptions} />
          : rolesLoading ? <p className="py-20 text-center text-muted-foreground">Carregando...</p> : <Navigate to={pathTo("overview")} replace />}
      </AppShell>
      <WhereSender />
      <PayFromNotice userId={user?.id} />
      {user && !phoneReady && !showSuccessAnimation && <PhoneWelcome couple={mate} onDone={() => setPhoneReady(true)} />}
      <CoupleOffer hidden={space !== "solo" || !!moving} onOpen={travel} />
      <SpaceTransition to={moving?.to ?? null} from={space} onCover={applySpace} onOpen={() => setCovered(false)} onDone={() => setMoving(null)} />
      <DemoNotice open={demoNotice.open} onClose={demoNotice.close} />
      {isDemo && <DemoInvite waiting={demoNotice.open} />}
      <NewYearGate userId={user?.id} hidden={isDemo || authLoading || subLoading || ticketBusy || showSuccessAnimation || !phoneReady} onState={setNewYear} />
      {!isDemo && <LaunchGate userId={user?.id} since={user?.created_at} premium={isPremium} hidden={newYear !== "none" || authLoading || subLoading || ticketBusy || showSuccessAnimation || !phoneReady} onState={setNews} />}
      <FreeYearModal userId={user?.id} hidden={authLoading || subLoading || news !== "none" || (FREE_YEAR_ROLLOUT === "admins" ? !isAdmin : isPremium)} onOpen={setFreeYearOpen} />
      <PrivacyNews userId={user?.id} hidden={authLoading || subLoading || freeYearOpen || news !== "none" || (PRIVACY_NEWS_ROLLOUT === "admins" && !isAdmin)} />
      <AddSubscriptionDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} onSuccess={refetch} />
    </>
  );
};

export default Dashboard;
