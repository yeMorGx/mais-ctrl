import { Eye, EyeOff } from "lucide-react";
import { usePrivacy, usePrivacyMode } from "@/hooks/usePrivacy";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Bell, ChevronsUpDown, Heart, HelpCircle, Settings, Lock, LogOut, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Plus, Search, Shield, User, Wallet,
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
import { GlobalTicker } from "@/components/investments/GlobalTicker";
import { useTickerHidden } from "@/lib/tickerPref";
import { SECTIONS, type Section, type SectionKey } from "./sections";

export type Space = "solo" | "couple";

export type ShellUser = {
  name: string;
  email: string;
  avatarUrl?: string | null;
  isPremium: boolean;
  isLifetime: boolean;
  isBasic?: boolean;
  subscriptionCount: number;
  freeLimit: number;
};

export type ShellAccess = {
  canShare: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isLiveChatAgent: boolean;
  isAffiliate: boolean;
};

/** Cobrança que aparece no sino do topo. */
export type ShellDue = { id: string; name: string; value: number; dueDate: Date; kindLabel: string; isSubscription: boolean; website?: string | null };

export type NewAction = "subscription" | "fixed" | "installment" | "debt" | "task";

type Props = {
  section: SectionKey;
  space: Space;
  user: ShellUser;
  access: ShellAccess;
  /** Contadores ao lado do nome no menu (ex.: assinaturas ativas). */
  counts?: Partial<Record<SectionKey, number>>;
  /** Cobranças dos próximos dias, para o sino. */
  dueSoon: ShellDue[];
  /** Nomes de assinaturas, para a busca. */
  searchItems: { id: string; name: string; website?: string | null }[];
  onNavigate: (section: SectionKey, sub?: string) => void;
  onSpaceChange: (space: Space) => void;
  onNew: (what: NewAction) => void;
  onSignOut: () => void;
  children: ReactNode;
};

const MOBILE_TABS: SectionKey[] = ["overview", "subscriptions", "cards", "bills"];

const groupsFor = (access: ShellAccess): { title?: string; items: SectionKey[] }[] => {
  const admin: SectionKey[] = [
    ...(access.isOwner ? (["team", "site-management"] as SectionKey[]) : []),
    ...(access.isLiveChatAgent ? (["live-chat"] as SectionKey[]) : []),
    ...(access.isAdmin ? (["support-admin"] as SectionKey[]) : []),
  ];
  return [
    { title: "Dinheiro", items: ["overview", "subscriptions", "fixed", "cards", "bills", "statement", "purchases", "debts", "tasks"] },
    { title: "Ferramentas", items: ["ctrl-ai", "investments", "analysis", ...(access.canShare ? (["share"] as SectionKey[]) : [])] },
    ...(admin.length ? [{ title: "Equipe +Ctrl", items: admin }] : []),
  ];
};

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const initials = (name: string, email: string) =>
  (name.trim() ? name.trim().split(/\s+/).map((n) => n[0]).slice(0, 2).join("") : email.slice(0, 2)).toUpperCase();
const whenLabel = (d: Date) => (isToday(d) ? "Hoje" : isTomorrow(d) ? "Amanhã" : format(d, "EEE, d 'de' MMM", { locale: ptBR }));

/** Moldura do painel: menu lateral + topo no computador; topo + barra embaixo no celular. */
export const AppShell = (p: Props) => {
  const { section, space, user, access, counts = {}, onNavigate, onSpaceChange, onSignOut, children } = p;
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("ctrl.sidebar") === "min"; } catch { return false; }
  });
  const groups = groupsFor(access);
  const active = space === "couple" ? null : section;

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

  const tickerHidden = useTickerHidden();
  usePrivacyMode();
  const { hidden, setHidden } = usePrivacy();
  const go = (key: SectionKey, sub?: string) => {
    if (space === "couple") onSpaceChange("solo");
    onNavigate(key, sub);
    setMoreOpen(false);
    setSearchOpen(false);
  };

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
            <Link to="/dashboard" className="flex items-center gap-2.5" aria-label="MaisCtrl">
              <LogoMark className="h-7 w-7" />
              {!collapsed && <span className="text-[17px] font-semibold tracking-tight">MaisCtrl</span>}
            </Link>
            {!collapsed && (
              <button type="button" onClick={() => setCollapsed(true)} aria-label="Recolher menu"
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className={cn("pb-2", collapsed ? "px-3" : "px-3")}>
            <SpaceToggle space={space} onChange={onSpaceChange} vertical={collapsed} />
          </div>

          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3" aria-label="Painel">
            {groups.map((g, i) => (
              <div key={i}>
                {g.title && !collapsed && (
                  <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[.09em] text-muted-foreground/70">{g.title}</p>
                )}
                {collapsed && i > 0 && <div className="mx-3 mb-3 border-t border-border" />}
                <ul className="space-y-0.5">
                  {g.items.map((key) => (
                    <li key={key}>
                      <NavItem section={SECTIONS[key]} active={active === key} count={counts[key]}
                        locked={key === "analysis" && !user.isPremium} collapsed={collapsed} onClick={() => go(key)} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {!user.isPremium && !collapsed && <PlanNote user={user} />}

          <div className="border-t border-border p-3">
            {collapsed && (
              <button type="button" onClick={() => setCollapsed(false)} aria-label="Abrir menu"
                className="mb-2 grid h-9 w-full place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
            <UserMenu user={user} access={access} collapsed={collapsed} onAccount={(s) => go("account", s)} onSignOut={onSignOut} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* ---------- topo (computador e celular) ---------- */}
          <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
            {!tickerHidden && <GlobalTicker premium={user.isPremium} />}
            <div className="mx-auto flex h-16 w-full max-w-[1560px] items-center gap-3 px-3 sm:px-4 lg:px-6">
              <Link to="/dashboard" className="flex items-center gap-2 lg:hidden" aria-label="MaisCtrl">
                <LogoMark className="h-6 w-6" />
                <span className="text-[15px] font-semibold tracking-tight">MaisCtrl</span>
              </Link>

              <button type="button" onClick={() => setSearchOpen(true)}
                className="hidden h-10 w-full max-w-[380px] items-center gap-2.5 rounded-xl bg-secondary px-3.5 text-left text-[14px] text-muted-foreground transition-colors hover:bg-secondary/70 lg:flex">
                <Search className="h-4 w-4" />
                <span className="flex-1">Buscar assinatura ou tela</span>
                <kbd className="rounded-md px-1.5 py-0.5 text-[11px] font-medium bg-secondary/60">Ctrl K</kbd>
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <IconButton label="Buscar" className="lg:hidden" onClick={() => setSearchOpen(true)}><Search className="h-[18px] w-[18px]" /></IconButton>
                <IconButton label={hidden ? "Mostrar valores" : "Esconder valores"} onClick={() => setHidden(!hidden)}>{hidden ? <EyeOff className="h-[18px] w-[18px] text-primary" /> : <Eye className="h-[18px] w-[18px]" />}</IconButton>
                <DueBell items={p.dueSoon} onSeeAll={() => go("bills", "calendar")} />
                <NewMenu onNew={(w) => { if (space === "couple") onSpaceChange("solo"); p.onNew(w); }} />
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 pb-24 lg:pb-0">
            <div className="mx-auto w-full max-w-[1560px] px-3 py-5 sm:px-4 lg:px-6 lg:py-7">{children}</div>
          </main>
        </div>

        {/* ---------- celular: barra de baixo ---------- */}
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Painel">
          {MOBILE_TABS.map((key) => {
            const s = SECTIONS[key];
            const on = active === key;
            return (
              <button key={key} type="button" onClick={() => go(key)} aria-current={on ? "page" : undefined}
                className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", on ? "text-primary" : "text-muted-foreground")}>
                <s.icon className="h-5 w-5" strokeWidth={on ? 2.2 : 1.8} />
                {key === "overview" ? "Início" : s.label}
              </button>
            );
          })}
          <button type="button" onClick={() => setMoreOpen(true)}
            className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium",
              (active && !MOBILE_TABS.includes(active)) || space === "couple" ? "text-primary" : "text-muted-foreground")}>
            <MoreHorizontal className="h-5 w-5" />
            Mais
          </button>
        </nav>

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetContent side="bottom" className="max-h-[88svh] overflow-y-auto rounded-t-3xl bg-background p-0" style={sans}>
            <SheetTitle className="sr-only">Mais opções do painel</SheetTitle>
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-border" />
            <div className="space-y-6 px-4 pb-8 pt-4">
              <SpaceToggle space={space} onChange={(s) => { onSpaceChange(s); setMoreOpen(false); }} />
              {groups.map((g, i) => {
                const items = g.items.filter((k) => !MOBILE_TABS.includes(k));
                if (!items.length) return null;
                return (
                  <div key={i}>
                    {g.title && <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[.09em] text-muted-foreground/70">{g.title}</p>}
                    <ul className="space-y-0.5">
                      {items.map((key) => (
                        <li key={key}>
                          <NavItem section={SECTIONS[key]} active={active === key} count={counts[key]} locked={key === "analysis" && !user.isPremium} onClick={() => go(key)} large />
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              <div>
                <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[.09em] text-muted-foreground/70">Conta</p>
                <ul className="space-y-0.5">
                  {SECTIONS.account.subs.map((s) => (
                    <li key={s.key}>
                      <button type="button" onClick={() => go("account", s.key)}
                        className="flex h-12 w-full items-center rounded-xl px-3 text-left text-[15px] font-medium text-foreground/75 hover:bg-secondary">
                        {s.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              {!user.isPremium && <PlanNote user={user} flush />}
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

        <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
          <CommandInput placeholder="Buscar assinatura ou tela" />
          <CommandList>
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            {p.searchItems.length > 0 && (
              <CommandGroup heading="Assinaturas">
                {p.searchItems.map((s) => (
                  <CommandItem key={s.id} value={`assinatura ${s.name}`} onSelect={() => go("subscriptions")}>
                    <SubscriptionLogo name={s.name} website={s.website} size={22} /> <span className="ml-2">{s.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            <CommandGroup heading="Ir para">
              {groups.flatMap((g) => g.items).map((key) => {
                const s = SECTIONS[key];
                return (
                  <CommandItem key={key} value={`tela ${s.label}`} onSelect={() => go(key)}>
                    <s.icon className="mr-2 h-4 w-4" /> {s.label}
                  </CommandItem>
                );
              })}
              {SECTIONS.account.subs.map((s) => (
                <CommandItem key={s.key} value={`tela ${s.label}`} onSelect={() => go("account", s.key)}>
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

const NavItem = ({ section, active, count, locked, collapsed, onClick, large }: {
  section: Section; active: boolean; count?: number; locked?: boolean; collapsed?: boolean; onClick: () => void; large?: boolean;
}) => {
  const btn = (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? section.label : undefined}
      className={cn(
        "group relative flex w-full items-center gap-3 rounded-xl font-medium transition-colors",
        collapsed ? "h-10 justify-center" : "px-3 text-left",
        large ? "h-12 text-[15px]" : !collapsed && "h-9 text-[14px]",
        active ? "bg-secondary text-foreground" : "text-foreground/65 hover:bg-secondary/60 hover:text-foreground",
      )}
    >
      {active && !collapsed && <span className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-primary" />}
      <section.icon className={cn("h-[18px] w-[18px] shrink-0", active && "text-primary")} strokeWidth={active ? 2.1 : 1.8} />
      {!collapsed && <span className="flex-1 truncate">{section.label}</span>}
      {!collapsed && locked && <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label="Premium" />}
      {!collapsed && !locked && !!count && (
        <span className="min-w-[22px] rounded-md bg-secondary px-1.5 py-0.5 text-center text-[11px] font-semibold tabular-nums text-muted-foreground group-aria-[current=page]:bg-background">
          {count}
        </span>
      )}
    </button>
  );
  if (!collapsed) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{btn}</TooltipTrigger>
      <TooltipContent side="right">{section.label}{count ? ` · ${count}` : ""}</TooltipContent>
    </Tooltip>
  );
};

const SpaceToggle = ({ space, onChange, vertical }: { space: Space; onChange: (s: Space) => void; vertical?: boolean }) => {
  const opts = [["solo", "Meu espaço", User], ["couple", "+2 casal", Heart]] as const;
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
    <div className="grid grid-cols-2 rounded-xl bg-secondary p-1" role="group" aria-label="Espaço">
      {opts.map(([key, label, Icon]) => {
        const on = space === key;
        return (
          <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={on}
            className={cn("flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-colors",
              on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
            <Icon className="h-3.5 w-3.5" />
            {label}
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
        <span className="font-medium">Plano Free</span>
        <span className="tabular-nums text-muted-foreground">{used} de {user.freeLimit} assinaturas</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", full ? "bg-warning" : "bg-primary")} style={{ width: `${(used / user.freeLimit) * 100}%` }} />
      </div>
      <Link to="/pricing" className="mt-3 inline-block text-[13px] font-medium text-primary hover:underline">
        {full ? "Liberar mais assinaturas" : "Ver o Premium"}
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

const UserMenu = ({ user, access, collapsed, onAccount, onSignOut }: {
  user: ShellUser; access: ShellAccess; collapsed?: boolean; onAccount: (sub: string) => void; onSignOut: () => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" aria-label="Sua conta"
        className={cn("flex w-full items-center gap-3 rounded-xl py-2 text-left transition-colors hover:bg-secondary", collapsed ? "justify-center px-0" : "px-2")}>
        <UserAvatar user={user} />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-medium">{user.name}</span>
              <span className="block truncate text-[12px] text-muted-foreground">
                {user.isLifetime ? "Premium vitalício" : user.isPremium ? "Premium" : user.isBasic ? "Básico" : "Plano Free"}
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
      <DropdownMenuItem onClick={() => onAccount("profile")} className="cursor-pointer"><User className="mr-2 h-4 w-4" /> Perfil e plano</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onAccount("settings")} className="cursor-pointer"><Settings className="mr-2 h-4 w-4" /> Configurações</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onAccount("help")} className="cursor-pointer"><HelpCircle className="mr-2 h-4 w-4" /> Ajuda</DropdownMenuItem>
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

const DueBell = ({ items, onSeeAll }: { items: ShellDue[]; onSeeAll: () => void }) => {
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
          Ver calendário de vencimentos
        </button>
      </PopoverContent>
    </Popover>
  );
};

const NewMenu = ({ onNew }: { onNew: (what: NewAction) => void }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className="ml-1 inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[14px] font-semibold text-primary-foreground transition hover:brightness-110 sm:px-4">
        <Plus className="h-4 w-4" strokeWidth={2.5} /> <span className="hidden sm:inline">Novo</span>
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-[220px]">
      <DropdownMenuItem onClick={() => onNew("subscription")} className="cursor-pointer">Assinatura</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onNew("fixed")} className="cursor-pointer">Gasto fixo</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onNew("installment")} className="cursor-pointer">Compra parcelada</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onNew("debt")} className="cursor-pointer">Dívida ou empréstimo</DropdownMenuItem>
      <DropdownMenuItem onClick={() => onNew("task")} className="cursor-pointer">Tarefa</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

/* ---------- cabeçalho de cada tela ---------- */

export const PageHeader = ({ section, sub, onSub, actions, showTitle = true }: {
  section: Section;
  sub?: string;
  onSub?: (sub: string) => void;
  actions?: ReactNode;
  showTitle?: boolean;
}) => (
  <div className={cn((actions || (section.subs && onSub)) && "mb-6")}>
    {/* Sem título visível: a tela já está marcada no menu. O h1 fica só para leitores de tela. */}
    {showTitle && <h1 className="sr-only">{section.label}</h1>}
    {showTitle && actions && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
    {section.subs && onSub && (
      <div className={cn("flex gap-1 overflow-x-auto border-b border-border", showTitle && actions && "mt-4")} role="tablist">
        {section.subs.map((s) => {
          const on = s.key === sub;
          return (
            <button key={s.key} type="button" role="tab" aria-selected={on} onClick={() => onSub(s.key)}
              className={cn(
                "-mb-px whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] font-medium transition-colors",
                on ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}>
              {s.label}
            </button>
          );
        })}
      </div>
    )}
  </div>
);
