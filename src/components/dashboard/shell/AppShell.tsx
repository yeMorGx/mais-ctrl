import { Eye, EyeOff } from "lucide-react";
import { usePrivacy, usePrivacyMode } from "@/hooks/usePrivacy";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Bell, BriefcaseBusiness, ChevronsUpDown, Crown, Heart, HelpCircle, Settings, Lock, LogOut, Megaphone, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Plus, Search, Shield, SlidersHorizontal, User, Wallet,
} from "lucide-react";
import { format, isToday, isTomorrow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { LogoMark } from "@/components/Logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { serif, sans } from "@/components/story/chapters";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { NewYearPill } from "@/components/news/NewYearModal";
import { GlobalTicker } from "@/components/investments/GlobalTicker";
import { useTickerHidden } from "@/lib/tickerPref";
import type { Novo } from "@/components/couple/useNovo";
import { CORAL } from "@/components/couple/CoupleLove";
import { BUSINESS_SECTIONS, COUPLE_SECTIONS, SECTIONS, businessPath, couplePath, homeOf, pathTo, type BusinessSectionKey, type CoupleSectionKey, type Place, type Section, type SectionKey, type Space } from "./sections";
import type { BizProfile } from "@/lib/business";
import { onEditMenu, useMenuPrefs } from "@/hooks/useMenuPrefs";
import { arrange, dockOf } from "@/lib/menuPref";
import { MenuEditor } from "./MenuEditor";
import { PageEntrance } from "./PageEntrance";

export type ShellUser = {
  name: string;
  email: string;
  avatarUrl?: string | null;
  isPremium: boolean;
  isLifetime: boolean;
  isBasic?: boolean;
  hasAnalysis?: boolean;
  subscriptionCount: number;
  freeLimit: number;
};

export type ShellAccess = {
  canShare: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isLiveChatAgent: boolean;
  isAffiliate: boolean;
  canRuns: boolean;
  canBusiness: boolean;
};

/** Cobrança que aparece no sino do topo. */
export type ShellDue = { id: string; name: string; value: number; dueDate: Date; kindLabel: string; isSubscription: boolean; website?: string | null };

export type NewAction = "subscription" | "fixed" | "installment" | "debt" | "task";

/** Item do menu lateral, da barra do celular e da busca. */
type Item = Pick<Section, "label" | "icon"> & { key: string; to: string; /** Etiqueta em destaque. */ badge?: string; short?: string; count?: number; locked?: boolean };
type Group = { id: string; title?: string; items: Item[] };

type Props = {
  place: Place;
  /** Há um Couple ativo. Sem ele, o menu do Couple mostra só a tela de criar. */
  coupleReady: boolean;
  user: ShellUser;
  access: ShellAccess;
  /** Contadores ao lado do nome no menu (ex.: assinaturas ativas). */
  counts?: Partial<Record<SectionKey, number>>;
  /** Cobranças dos próximos dias, para o sino. */
  dueSoon: ShellDue[];
  /** Nomes de assinaturas, para a busca. */
  searchItems: { id: string; name: string; website?: string | null }[];
  /** Contas e sonhos do casal, para a busca do Couple. */
  coupleItems: () => { id: string; name: string; section: CoupleSectionKey }[];
  /** Negócio: null enquanto não há cadastro. `items`: clientes e contas, para a busca. */
  business: { name: string; /** "MEI, confeitaria" */ about: string; kind: BizProfile["kind"]; contracts: number; receive: number; pay: number; items: () => { id: string; name: string; section: BusinessSectionKey }[] } | null;
  /** Sino do Couple. */
  coupleBell: ReactNode;
  /** Há lançamento que a pessoa ainda não viu. */
  unread: boolean;
  /** Vai para um endereço do painel, mesmo que seja do outro espaço. */
  onNavigate: (path: string) => void;
  onSpaceChange: (space: Space) => void;
  onNew: (what: NewAction) => void;
  onSignOut: () => void;
  /** Endereço aberto: cada um tem a sua animação de entrada. */
  page: string;
  /** A troca de espaço ainda cobre a tela. */
  covered: boolean;
  children: ReactNode;
};

const MOBILE_TABS: SectionKey[] = ["overview", "subscriptions", "cards", "bills"];

const soloGroups = (access: ShellAccess, hasAnalysis: boolean, counts: Props["counts"] = {}): Group[] => {
  const admin: SectionKey[] = [
    ...(access.isOwner ? (["team", "site-management"] as SectionKey[]) : []),
    ...(access.isLiveChatAgent ? (["live-chat"] as SectionKey[]) : []),
    ...(access.isAdmin ? (["support-admin"] as SectionKey[]) : []),
  ];
  const item = (key: SectionKey): Item => ({
    ...SECTIONS[key], to: pathTo(key), count: counts[key], locked: key === "analysis" && !hasAnalysis, short: key === "overview" ? "Início" : undefined,
  });
  const groups: { id: string; title: string; items: SectionKey[] }[] = [
    { id: "money", title: "Dinheiro", items: ["overview", "subscriptions", "fixed", "cards", "bills", "statement", "purchases", "debts", ...(access.canRuns ? (["runs"] as SectionKey[]) : []), "tasks"] },
    { id: "tools", title: "Ferramentas", items: ["ctrl-ai", "investments", "analysis", ...(access.canShare ? (["share"] as SectionKey[]) : [])] },
    ...(admin.length ? [{ id: "team", title: "Equipe +Ctrl", items: admin }] : []),
  ];
  return groups.map((g) => ({ id: g.id, title: g.title, items: g.items.map(item) }));
};

/** Barra de baixo do celular. O resto fica em "Mais". */
const COUPLE_TABS: CoupleSectionKey[] = ["month", "bills", "wishes", "places"];
/** Cada pessoa vê as quatro primeiras que existem no menu dela: o PJ não tem Teto, o MEI não tem Contratos. */
const BUSINESS_TABS: BusinessSectionKey[] = ["home", "contracts", "timeoff", "tax", "receive", "draw", "ceiling", "pay"];
const coupleGroups = (ready: boolean): Group[] => {
  const item = (key: CoupleSectionKey): Item => ({ ...COUPLE_SECTIONS[key], to: couplePath(key) });
  if (!ready) return [{ id: "start", items: [{ ...item("month"), label: "Criar o Couple" }] }];
  return [{ id: "money", title: "Dinheiro", items: (["month", "bills", "dreams", "wealth"] as const).map(item) }, { id: "two", title: "A dois", items: (["calendar", "wishes", "places", "outings", "dates"] as const).map(item) }, { id: "settings", title: "Ajustes", items: [item("settings")] }];
};

const businessGroups = (b: Props["business"]): Group[] => {
  const item = (key: BusinessSectionKey): Item => ({
    ...BUSINESS_SECTIONS[key], to: businessPath(key), short: key === "home" ? "Início" : key === "ceiling" ? "Teto" : key === "timeoff" ? "Férias" : undefined, count: key === "contracts" ? b?.contracts : key === "receive" ? b?.receive : key === "pay" ? b?.pay : undefined,
  });
  if (!b) return [{ id: "start", items: [{ ...item("home"), label: "Cadastrar o negócio" }] }];
  if (b.kind === "pj") return [
    { id: "money", title: "Dinheiro", items: (["home", "contracts", "receive", "pay", "draw"] as const).map(item) },
    { id: "business", title: "Trabalho PJ", items: (["timeoff", "tax", "compare", "accountant", "setup"] as const).map(item) },
  ];
  return [
    { id: "money", title: "Dinheiro", items: (["home", "receive", "pay", "draw"] as const).map(item) },
    { id: "business", title: "Negócio", items: ([...(b.kind === "mei" ? ["ceiling" as const] : []), "accountant", "setup"] as const).map(item) },
  ];
};

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const initials = (name: string, email: string) =>
  (name.trim() ? name.trim().split(/\s+/).map((n) => n[0]).slice(0, 2).join("") : email.slice(0, 2)).toUpperCase();
const whenLabel = (d: Date) => (isToday(d) ? "Hoje" : isTomorrow(d) ? "Amanhã" : format(d, "EEE, d 'de' MMM", { locale: ptBR }));

/**
 * Moldura do painel: menu lateral + topo no computador; topo + barra embaixo no celular.
 * Meu espaço, Couple e Negócio são espaços: cada um com o seu menu, a sua barra, a sua busca e o seu "Novo".
 */
export const AppShell = (p: Props) => {
  const { place, user, access, onNavigate, onSpaceChange, onSignOut, children } = p;
  const { space } = place;
  const love = space === "couple", biz = space === "business";
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("ctrl.sidebar") === "min"; } catch { return false; }
  });
  const [editing, setEditing] = useState(false);
  const { prefs, change, save } = useMenuPrefs();
  const pref = prefs[space];
  const homeKey = love ? "month" : biz ? "home" : "overview";
  /** Menu padrão, com tudo que a pessoa pode abrir. */
  const all = love ? coupleGroups(p.coupleReady) : biz ? businessGroups(p.business) : soloGroups(access, user.isPremium || !!user.hasAnalysis, p.counts);
  const everything = all.flatMap((g) => g.items);
  const groups = arrange(all, pref, homeKey);
  const news: Item = { key: "changelog", label: "Novidades", icon: Megaphone, to: "/changelog", badge: p.unread ? "Novo" : undefined };
  const active: string = place.section;
  const standardDock: string[] = love ? COUPLE_TABS : biz ? BUSINESS_TABS : MOBILE_TABS;
  const tabs = dockOf(everything.map((i) => i.key), pref, standardDock);
  const tabItems = tabs.map((k) => everything.find((i) => i.key === k)!);
  const canEdit = love ? p.coupleReady : !biz || !!p.business;
  const accent = love ? CORAL : undefined;
  const home = homeOf(space);
  const menuName = love ? "Couple" : biz ? "Negócio" : "Painel";
  const searchHint = love ? "Buscar conta, sonho ou tela" : biz ? (p.business?.kind === "pj" ? "Buscar contrato, conta ou tela" : "Buscar cliente, conta ou tela") : "Buscar assinatura ou tela";

  // A cor do espaço fica no <html>: janelas e menus abrem fora daqui e também precisam dela.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.space = space;
    return () => { delete root.dataset.space; };
  }, [space]);

  useEffect(() => {
    try { localStorage.setItem("ctrl.sidebar", collapsed ? "min" : "full"); } catch { /* modo privado */ }
  }, [collapsed]);

  // Ctrl/⌘ + K abre a busca
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => onEditMenu(() => { setMoreOpen(false); setEditing(true); }), []);

  const tickerHidden = useTickerHidden();
  usePrivacyMode();
  const { hidden, setHidden } = usePrivacy();
  const close = () => { setMoreOpen(false); setSearchOpen(false); };
  const go = (path: string) => { close(); onNavigate(path); };
  /** Clique em um link do menu: o próprio link troca a tela. */
  const followed = () => { close(); window.scrollTo({ top: 0 }); };

  return (
    <TooltipProvider delayDuration={150}>
      <div className="min-h-[calc(100svh-var(--development-banner-height,0px))] bg-background text-foreground lg:flex" style={sans}>
        {/* ---------- computador: menu lateral ---------- */}
        <aside
          className={cn(
            "sticky top-0 hidden h-[calc(100svh-var(--development-banner-height,0px))] shrink-0 flex-col border-r border-border bg-background transition-[width] duration-200 lg:flex",
            collapsed ? "w-[72px]" : "w-[248px]",
          )}
        >
          <div className={cn("flex h-16 items-center", collapsed ? "justify-center" : "justify-between px-5")}>
            <Link to={home} className="flex items-center gap-2.5" aria-label={love ? "+Ctrl Couple" : "+Ctrl"}>
              <LogoMark className="h-7 w-7" />
              {!collapsed && <span className="text-[17px] font-semibold tracking-tight">+Ctrl{love && <span style={{ color: CORAL }}> Couple</span>}</span>}
            </Link>
            {!collapsed && (
              <button type="button" onClick={() => setCollapsed(true)} aria-label="Recolher menu"
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className={cn("pb-2", collapsed ? "px-3" : "px-3")}>
            <SpaceToggle space={space} business={access.canBusiness} onChange={onSpaceChange} vertical={collapsed} />
          </div>

          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3" aria-label={menuName}>
            {groups.map((g, i) => (
              <div key={g.id}>
                {g.title && !collapsed && (
                  <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[.09em] text-muted-foreground/70">{g.title}</p>
                )}
                {collapsed && i > 0 && <div className="mx-3 mb-3 border-t border-border" />}
                <ul className="space-y-0.5">
                  {g.items.map((item) => (
                    <li key={item.key}><NavItem item={item} active={active === item.key} accent={accent} collapsed={collapsed} onClick={followed} /></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {canEdit && !collapsed && (
            <div className="px-3 pb-2 pt-1">
              <button type="button" onClick={() => setEditing(true)} className="flex h-9 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground">
                <SlidersHorizontal className="h-4 w-4 shrink-0" strokeWidth={1.8} /> Personalizar menu
              </button>
            </div>
          )}

          {space === "solo" && !user.isPremium && !collapsed && <PlanNote user={user} />}

          <div className="px-3 pb-2"><NavItem item={news} active={false} accent={accent} collapsed={collapsed} onClick={followed} /></div>

          <div className="border-t border-border p-3">
            {collapsed && (
              <button type="button" onClick={() => setCollapsed(false)} aria-label="Abrir menu"
                className="mb-2 grid h-9 w-full place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
            <UserMenu user={user} access={access} business={biz && p.business?.name ? p.business : null} collapsed={collapsed} onAccount={(s) => go(pathTo("account", s))} onSignOut={onSignOut} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <NewYearPill />
          {/* ---------- topo (computador e celular) ---------- */}
          <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
            {space === "solo" && !tickerHidden && <GlobalTicker premium={user.isPremium} />}
            <div className="mx-auto flex h-16 w-full max-w-[1560px] items-center gap-3 px-3 sm:px-4 lg:px-6">
              <Link to={home} className="flex items-center gap-2 lg:hidden" aria-label={love ? "+Ctrl Couple" : "+Ctrl"}>
                <LogoMark className="h-6 w-6" />
                <span className="text-[15px] font-semibold tracking-tight">{biz ? "Negócio" : "+Ctrl"}{love && <span style={{ color: CORAL }}> Couple</span>}</span>
              </Link>

              <button type="button" onClick={() => setSearchOpen(true)}
                className="hidden h-10 w-full max-w-[380px] items-center gap-2.5 rounded-xl bg-secondary px-3.5 text-left text-[14px] text-muted-foreground transition-colors hover:bg-secondary/70 lg:flex">
                <Search className="h-4 w-4" />
                <span className="flex-1">{searchHint}</span>
                <kbd className="rounded-md px-1.5 py-0.5 text-[11px] font-medium bg-secondary/60">Ctrl K</kbd>
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <IconButton label="Buscar" className="lg:hidden" onClick={() => setSearchOpen(true)}><Search className="h-[18px] w-[18px]" /></IconButton>
                <IconButton label={hidden ? "Mostrar valores" : "Esconder valores"} onClick={() => setHidden(!hidden)}>{hidden ? <EyeOff className="h-[18px] w-[18px] text-primary" /> : <Eye className="h-[18px] w-[18px]" />}</IconButton>
                {love ? p.coupleBell : <DueBell items={p.dueSoon} seeAll={biz ? "Ver contas a pagar" : "Ver calendário de vencimentos"} onSeeAll={() => go(biz ? businessPath("pay") : pathTo("bills", "calendar"))} />}
                {love ? p.coupleReady && <NewMenu options={COUPLE_NEW} onNew={([key, what]) => go(couplePath(key) + "?novo=" + what)} />
                  : biz ? p.business && <NewMenu options={p.business.kind === "pj" ? PJ_NEW : BUSINESS_NEW} onNew={([key, what]) => go(businessPath(key) + "?novo=" + what)} /> : <NewMenu options={SOLO_NEW} onNew={p.onNew} />}
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 pb-24 lg:pb-0">
            <PageEntrance id={p.page} hold={p.covered} className="mx-auto w-full max-w-[1560px] px-3 py-5 sm:px-4 lg:px-6 lg:py-7">{children}</PageEntrance>
          </main>
        </div>

        {/* ---------- celular: barra de baixo ---------- */}
        <nav className="fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label={menuName}>
          {tabItems.map((item) => {
            const on = active === item.key;
            return (
              <Link key={item.key} to={item.to} onClick={followed} aria-current={on ? "page" : undefined} style={on ? { color: accent } : undefined}
                className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", on ? "text-primary" : "text-muted-foreground")}>
                <item.icon className="h-5 w-5" strokeWidth={on ? 2.2 : 1.8} />
                <span className="max-w-full truncate px-0.5">{item.short ?? item.label}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setMoreOpen(true)} style={tabs.includes(active) ? undefined : { color: accent }}
            className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", tabs.includes(active) ? "text-muted-foreground" : "text-primary")}>
            <span className="relative"><MoreHorizontal className="h-5 w-5" />{p.unread && <span aria-hidden className="absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full bg-primary" style={{ background: accent }} />}</span>
            Mais
          </button>
        </nav>

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent side="bottom" className="max-h-[88svh] overflow-y-auto rounded-t-3xl bg-background p-0" style={sans}>
            <SheetTitle className="sr-only">Mais opções do painel</SheetTitle>
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-border" />
            <div className="space-y-6 px-4 pb-8 pt-4">
              <div className="space-y-2">
                <SpaceToggle space={space} business={access.canBusiness} onChange={(s) => { onSpaceChange(s); setMoreOpen(false); }} />
                <NavItem item={news} active={false} accent={accent} onClick={followed} large />
              </div>
              {groups.map((g) => {
                const items = g.items.filter((i) => !tabs.includes(i.key));
                if (!items.length) return null;
                return (
                  <div key={g.id}>
                    {g.title && <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[.09em] text-muted-foreground/70">{g.title}</p>}
                    <ul className="space-y-0.5">
                      {items.map((item) => (
                        <li key={item.key}><NavItem item={item} active={active === item.key} accent={accent} onClick={followed} large /></li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              {canEdit && (
                <button type="button" onClick={() => { setMoreOpen(false); setEditing(true); }} className="flex h-12 w-full items-center gap-3 rounded-xl bg-secondary/60 px-3 text-left text-[15px] font-medium">
                  <SlidersHorizontal className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} /> Personalizar menu
                </button>
              )}
              <div>
                <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[.09em] text-muted-foreground/70">Conta</p>
                <ul className="space-y-0.5">
                  {(SECTIONS.account as Section).subs!.filter((s) => !s.within).map((s) => (
                    <li key={s.key}>
                      <button type="button" onClick={() => go(pathTo("account", s.key))}
                        className="flex h-12 w-full items-center rounded-xl px-3 text-left text-[15px] font-medium text-foreground/75 hover:bg-secondary">
                        {s.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              {space === "solo" && !user.isPremium && <PlanNote user={user} flush />}
              <div className="flex items-center justify-between gap-3 rounded-2xl px-3 py-3 bg-secondary/60">
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar user={user} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>
                <button type="button" onClick={onSignOut} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <LogOut className="h-4 w-4" /> Sair
                </button>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <MenuEditor open={editing} onClose={() => { setEditing(false); void save(); }} groups={all} home={homeKey} standardDock={standardDock}
          pref={pref ?? {}} onChange={(next) => change({ ...prefs, [space]: next })} accent={accent} space={space} />

        <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
          <CommandInput placeholder={searchHint} />
          <CommandList>
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            {space === "solo" && p.searchItems.length > 0 && (
              <CommandGroup heading="Assinaturas">
                {p.searchItems.map((s) => (
                  <CommandItem key={s.id} value={`assinatura ${s.name}`} onSelect={() => go(pathTo("subscriptions"))}>
                    <SubscriptionLogo name={s.name} website={s.website} size={22} /> <span className="ml-2">{s.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {love && searchOpen && [["bills", "Contas"], ["dreams", "Sonhos"]].map(([key, heading]) => {
              const found = p.coupleItems().filter((i) => i.section === key);
              const { icon: Icon } = COUPLE_SECTIONS[key as CoupleSectionKey];
              return found.length > 0 && (
                <CommandGroup key={key} heading={heading}>
                  {found.map((i) => (
                    <CommandItem key={i.id} value={`${i.name} ${i.id}`} onSelect={() => go(couplePath(i.section))}><Icon className="mr-2 h-4 w-4" /> {i.name}</CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
            {biz && searchOpen && !!p.business && ([["contracts", "Contratos"], ["receive", "Clientes"], ["pay", "Contas"]] as const).map(([key, heading]) => {
              const found = p.business!.items().filter((i) => i.section === key), { icon: Icon } = BUSINESS_SECTIONS[key];
              return found.length > 0 && (
                <CommandGroup key={key} heading={heading}>
                  {found.map((i) => <CommandItem key={i.id} value={`${i.name} ${i.id}`} onSelect={() => go(businessPath(key))}><Icon className="mr-2 h-4 w-4" /> {i.name}</CommandItem>)}
                </CommandGroup>
              );
            })}
            <CommandGroup heading="Ir para">
              {[...everything, news].map((item) => (
                <CommandItem key={item.key} value={`tela ${item.label}`} onSelect={() => go(item.to)}>
                  <item.icon className="mr-2 h-4 w-4" /> {item.label}
                </CommandItem>
              ))}
              {SECTIONS.account.subs.map((s) => (
                <CommandItem key={s.key} value={`tela ${s.label}`} onSelect={() => go(pathTo("account", s.key))}>
                  <User className="mr-2 h-4 w-4" /> {s.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </CommandDialog>
      </div>
    </TooltipProvider>
  );
};

/* ---------- peças ---------- */

const IconButton = ({ label, children, className, onClick }: { label: string; children: ReactNode; className?: string; onClick?: () => void }) => (
  <button type="button" aria-label={label} onClick={onClick}
    className={cn("relative grid h-10 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground", className)}>
    {children}
  </button>
);

const NavItem = ({ item, active, accent, collapsed, onClick, large }: {
  item: Item; active: boolean; accent?: string; collapsed?: boolean; onClick: () => void; large?: boolean;
}) => {
  const { label, count, locked, badge, icon: Icon } = item;
  const link = (
    <Link
      to={item.to}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? (badge ? `${label}, ${badge}` : label) : undefined}
      className={cn(
        "group relative flex w-full items-center gap-3 rounded-xl font-medium transition-colors",
        collapsed ? "h-10 justify-center" : "px-3 text-left",
        large ? "h-12 text-[15px]" : !collapsed && "h-9 text-[14px]",
        active ? "bg-secondary text-foreground" : "text-foreground/65 hover:bg-secondary/60 hover:text-foreground",
      )}
    >
      {active && !collapsed && <span className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-primary" style={{ background: accent }} />}
      <Icon className={cn("h-[18px] w-[18px] shrink-0", active && "text-primary")} style={active ? { color: accent } : undefined} strokeWidth={active ? 2.1 : 1.8} />
      {!collapsed && <span className="flex-1 truncate">{label}</span>}
      {badge && (collapsed ? <span aria-hidden className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-primary" style={{ background: accent }} /> : <span className="rounded-full bg-primary px-2 py-0.5 text-[11.5px] font-semibold text-primary-foreground" style={accent ? { background: accent, color: "#2B0B08" } : undefined}>{badge}</span>)}
      {!collapsed && locked && <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label="+Premium" />}
      {!collapsed && !locked && !!count && (
        <span className="min-w-[22px] rounded-md bg-secondary px-1.5 py-0.5 text-center text-[11px] font-semibold tabular-nums text-muted-foreground group-aria-[current=page]:bg-background">
          {count}
        </span>
      )}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{label}{count ? ` · ${count}` : ""}</TooltipContent>
    </Tooltip>
  );
};

const SpaceToggle = ({ space, business, onChange, vertical }: { space: Space; /** Mostra o Negócio. */ business: boolean; onChange: (s: Space) => void; vertical?: boolean }) => {
  const opts = [["solo", "Meu espaço", User] as const, ...(business ? [["business", "Negócio", BriefcaseBusiness] as const] : []), ["couple", "Couple", Heart] as const];
  if (vertical) {
    return (
      <div className="flex flex-col gap-1 rounded-xl bg-secondary p-1" role="group" aria-label="Espaço">
        {opts.map(([key, label, Icon]) => (
          <Tooltip key={key}>
            <TooltipTrigger asChild>
              <button type="button" onClick={() => onChange(key)} aria-pressed={space === key} aria-label={label}
                className={cn("grid h-8 place-items-center rounded-lg", space === key ? "bg-foreground text-background" : "text-muted-foreground")}>
                <Icon className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">{label}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    );
  }
  return (
    <div className={cn("rounded-xl bg-secondary p-1", business ? "flex" : "grid grid-cols-2")} role="group" aria-label="Espaço">
      {opts.map(([key, label, Icon]) => {
        const on = space === key;
        return (
          <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={on} aria-label={label} title={business && !on ? label : undefined}
            className={cn("flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-colors", business && (on ? "flex-1" : "w-12 shrink-0"),
              on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
            <Icon className="h-3.5 w-3.5" />
            {(on || !business) && label}
          </button>
        );
      })}
    </div>
  );
};

const PlanNote = ({ user, flush }: { user: ShellUser; flush?: boolean }) => {
  const used = Math.min(user.subscriptionCount, user.freeLimit);
  const full = used >= user.freeLimit;
  return (
    <div className={cn("rounded-2xl p-3.5 bg-secondary/60", !flush && "mx-3 mb-3")}>
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="font-medium">{user.isBasic ? "Plano +Essential" : "Plano Free"}</span>
        <span className="tabular-nums text-muted-foreground">{used} de {user.freeLimit} assinaturas</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", full ? "bg-warning" : "bg-primary")} style={{ width: `${(used / user.freeLimit) * 100}%` }} />
      </div>
      <Link to="/pricing" className="mt-3 inline-block text-[13px] font-medium text-primary hover:underline">
        {full ? "Liberar mais assinaturas" : "Ver o +Premium"}
      </Link>
    </div>
  );
};

const UserAvatar = ({ user, size = 9 }: { user: ShellUser; size?: number }) => (
  <Avatar className={size === 9 ? "h-9 w-9" : "h-8 w-8"}>
    <AvatarImage src={user.avatarUrl || undefined} alt="" />
    <AvatarFallback className="bg-primary/15 text-[13px] font-semibold text-primary">{initials(user.name, user.email)}</AvatarFallback>
  </Avatar>
);

const UserMenu = ({ user, access, business, collapsed, onAccount, onSignOut }: {
  user: ShellUser; access: ShellAccess; business: Props["business"]; collapsed?: boolean; onAccount: (sub: string) => void; onSignOut: () => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" aria-label="Sua conta"
        className={cn("flex w-full items-center gap-3 rounded-xl py-2 text-left transition-colors hover:bg-secondary", collapsed ? "justify-center px-0" : "px-2")}>
        {business ? <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground">{business.name.charAt(0).toUpperCase()}</span> : <UserAvatar user={user} />}
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-medium">{business?.name ?? user.name}</span>
              <span className="block truncate text-[12px] text-muted-foreground">
                {business ? business.about || user.name : user.isLifetime ? "+Premium vitalício" : user.isPremium ? "+Premium" : user.isBasic ? "+Essential" : "Plano Free"}
              </span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </>
        )}
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent side="top" align="start" className="w-[236px]">
      <DropdownMenuLabel className="truncate text-xs font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => onAccount("settings")} className="cursor-pointer"><Settings className="mr-2 h-4 w-4" /> Configurações</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onAccount("plan")} className="cursor-pointer"><Crown className="mr-2 h-4 w-4" /> Meu plano</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onAccount("help")} className="cursor-pointer"><HelpCircle className="mr-2 h-4 w-4" /> Ajuda</DropdownMenuItem>
      <DropdownMenuItem asChild className="cursor-pointer"><Link to="/changelog"><Megaphone className="mr-2 h-4 w-4" /> Novidades</Link></DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild className="cursor-pointer">
        <Link to="/affiliate"><Wallet className="mr-2 h-4 w-4" /> {access.isAffiliate ? "Painel de afiliado" : "Indicar e ganhar 20%"}</Link>
      </DropdownMenuItem>
      {access.isAdmin && (
        <DropdownMenuItem asChild className="cursor-pointer"><Link to="/admin"><Shield className="mr-2 h-4 w-4" /> Painel admin</Link></DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onSignOut} className="cursor-pointer text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4" /> Sair</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

const DueBell = ({ items, seeAll, onSeeAll }: { items: ShellDue[]; seeAll: string; onSeeAll: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Vencimentos dos próximos 7 dias: ${items.length}`}
          className="relative grid h-10 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
          <Bell className="h-[18px] w-[18px]" />
          {items.length > 0 && (
            <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {items.length}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] p-0">
        <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Próximos 7 dias</p>
          <p className="text-xs tabular-nums text-muted-foreground">{brl(items.reduce((s, i) => s + i.value, 0))}</p>
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nada vence nos próximos 7 dias.</p>
        ) : (
          <ul className="max-h-[320px] overflow-y-auto py-1">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-4 py-2.5">
                {i.isSubscription ? <SubscriptionLogo name={i.name} website={i.website} size={30} /> : (
                  <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-lg bg-secondary text-[11px] font-semibold text-muted-foreground">
                    {i.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{i.name}</p>
                  <p className="text-xs text-muted-foreground">{whenLabel(i.dueDate)} · {i.kindLabel}</p>
                </div>
                <p className="text-sm font-semibold tabular-nums">{brl(i.value)}</p>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={() => { setOpen(false); onSeeAll(); }}
          className="w-full border-t border-border px-4 py-2.5 text-left text-sm font-medium text-primary hover:bg-secondary/60">
          {seeAll}
        </button>
      </PopoverContent>
    </Popover>
  );
};

const SOLO_NEW: [NewAction, string][] = [
  ["subscription", "Assinatura"], ["fixed", "Gasto fixo"], ["installment", "Compra parcelada"], ["debt", "Dívida ou empréstimo"], ["task", "Tarefa"],
];
/** Tela do Couple e o que abrir nela (ver useNovo). */
const COUPLE_NEW: [[CoupleSectionKey, Novo], string][] = [
  [["bills", "conta"], "Conta de todo mês"], [["bills", "gasto"], "Gasto avulso"], [["dreams", "sonho"], "Sonho"], [["wealth", "bem"], "Bem"],
  [["calendar", "compromisso"], "Compromisso"], [["wishes", "desejo"], "Desejo"], [["places", "lugar"], "Lugar"], [["outings", "encontro"], "Encontro"], [["dates", "data"], "Data"],
];

const BUSINESS_NEW: [[BusinessSectionKey, Novo], string][] = [
  [["receive", "recebimento"], "Recebimento"], [["pay", "pagar"], "Conta a pagar"], [["draw", "retirada"], "Retirada"], [["draw", "trocada"], "Paguei com a conta errada"],
];

const PJ_NEW: typeof BUSINESS_NEW = [
  [["contracts", "contrato"], "Contrato"], [["receive", "recebimento"], "Nota avulsa"], [["pay", "pagar"], "Conta a pagar"], [["draw", "retirada"], "Retirada"], [["timeoff", "guardar"], "Guardar para férias e 13º"],
];

const NewMenu = <T,>({ options, onNew }: { options: [T, string][]; onNew: (what: T) => void }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className="ml-1 inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[14px] font-semibold text-primary-foreground transition hover:brightness-110 sm:px-4">
        <Plus className="h-4 w-4" strokeWidth={2.5} /> <span className="hidden sm:inline">Novo</span>
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-[220px]">
      {options.map(([what, label]) => <DropdownMenuItem key={label} onClick={() => onNew(what)} className="cursor-pointer">{label}</DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>
);

/* ---------- cabeçalho de cada tela ---------- */

export const PageHeader = ({ section, sub, actions, showTitle = true }: {
  section: Section;
  sub?: string;
  actions?: ReactNode;
  showTitle?: boolean;
}) => (
  <div className={cn((actions || section.subs) && "mb-6")}>
    {/* Sem título visível: a tela já está marcada no menu. O h1 fica só para leitores de tela. */}
    {showTitle && <h1 className="sr-only">{section.label}</h1>}
    {showTitle && actions && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
    {section.subs && (
      <nav className={cn("flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none]", showTitle && actions && "mt-4")} aria-label={section.label}>
        {section.subs.filter((s) => !s.within).map((s) => {
          const on = s.key === sub || s.key === section.subs!.find((x) => x.key === sub)?.within;
          return (
            <Link key={s.key} to={pathTo(section.key as SectionKey, s.key)} aria-current={on ? "page" : undefined}
              className={cn(
                "whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] font-medium transition-colors",
                on ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}>
              {s.label}
            </Link>
          );
        })}
      </nav>
    )}
  </div>
);
