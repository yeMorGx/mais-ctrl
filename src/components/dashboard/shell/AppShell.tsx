import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronsUpDown, Heart, Lock, LogOut, MoreHorizontal, Shield, User, Wallet } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { INK, MINT, PAPER, sans, serif } from "@/components/story/chapters";
import { SECTIONS, type Section, type SectionKey } from "./sections";

export type Space = "solo" | "couple";

export type ShellUser = {
  name: string;
  email: string;
  avatarUrl?: string | null;
  isPremium: boolean;
  isLifetime: boolean;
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

type Props = {
  section: SectionKey;
  space: Space;
  user: ShellUser;
  access: ShellAccess;
  onNavigate: (section: SectionKey, sub?: string) => void;
  onSpaceChange: (space: Space) => void;
  onSignOut: () => void;
  children: ReactNode;
};

const MUTED = "rgba(244,241,234,.55)";
const LINE = "rgba(244,241,234,.08)";

const groupsFor = (access: ShellAccess): { title?: string; items: SectionKey[] }[] => {
  const admin: SectionKey[] = [
    ...(access.isOwner ? (["team", "site-management"] as SectionKey[]) : []),
    ...(access.isLiveChatAgent ? (["live-chat"] as SectionKey[]) : []),
    ...(access.isAdmin ? (["support-admin"] as SectionKey[]) : []),
  ];
  return [
    { items: ["overview", "subscriptions", "cards", "bills", "debts", "tasks"] },
    { title: "Ferramentas", items: ["ctrl-ai", "analysis", ...(access.canShare ? (["share"] as SectionKey[]) : [])] },
    { title: "Conta", items: ["account"] },
    ...(admin.length ? [{ title: "Equipe +Ctrl", items: admin }] : []),
  ];
};

const initials = (name: string, email: string) =>
  (name.trim() ? name.trim().split(/\s+/).map((n) => n[0]).slice(0, 2).join("") : email.slice(0, 2)).toUpperCase();

/** Moldura do painel: menu lateral no computador, barra embaixo no celular. */
export const AppShell = ({ section, space, user, access, onNavigate, onSpaceChange, onSignOut, children }: Props) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const groups = groupsFor(access);
  const active = space === "couple" ? null : section;

  const go = (key: SectionKey) => {
    if (space === "couple") onSpaceChange("solo");
    onNavigate(key);
    setMoreOpen(false);
  };

  return (
    <div className="min-h-[calc(100svh-var(--development-banner-height,0px))] bg-background lg:flex" style={sans}>
      {/* ---------- computador ---------- */}
      <aside
        className="sticky top-0 hidden h-[calc(100svh-var(--development-banner-height,0px))] w-[252px] shrink-0 flex-col lg:flex"
        style={{ background: INK, color: PAPER }}
      >
        <div className="flex items-center gap-2.5 px-5 pb-4 pt-5">
          <LogoMark className="h-7 w-7" />
          <span className="text-[17px] font-semibold tracking-tight">MaisCtrl</span>
        </div>

        <div className="px-3 pb-3">
          <SpaceToggle space={space} onChange={onSpaceChange} />
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-2" aria-label="Painel">
          {groups.map((g, i) => (
            <div key={i}>
              {g.title && (
                <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-[.08em]" style={{ color: "rgba(244,241,234,.35)" }}>
                  {g.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {g.items.map((key) => (
                  <li key={key}>
                    <NavItem
                      section={SECTIONS[key]}
                      active={active === key}
                      locked={key === "analysis" && !user.isPremium}
                      onClick={() => go(key)}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {!user.isPremium && <PlanNote user={user} />}

        <div className="border-t p-3" style={{ borderColor: LINE }}>
          <UserMenu user={user} access={access} onAccount={() => go("account")} onSignOut={onSignOut} />
        </div>
      </aside>

      {/* ---------- celular: topo ---------- */}
      <header
        className="sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 lg:hidden"
        style={{ background: INK, color: PAPER, borderColor: LINE }}
      >
        <div className="flex items-center gap-2">
          <LogoMark className="h-6 w-6" />
          <span className="text-[15px] font-semibold tracking-tight">MaisCtrl</span>
        </div>
        <SpaceToggle space={space} onChange={onSpaceChange} compact />
      </header>

      <main className="min-w-0 flex-1 pb-24 lg:pb-0">
        <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>

      {/* ---------- celular: barra de baixo ---------- */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
        style={{ background: INK, color: PAPER, borderColor: LINE }}
        aria-label="Painel"
      >
        {(["overview", "subscriptions", "cards", "bills"] as SectionKey[]).map((key) => {
          const s = SECTIONS[key];
          const on = active === key;
          return (
            <button key={key} type="button" onClick={() => go(key)} aria-current={on ? "page" : undefined}
              className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium"
              style={{ color: on ? MINT : MUTED }}>
              <s.icon className="h-5 w-5" strokeWidth={on ? 2.2 : 1.8} />
              {key === "overview" ? "Início" : s.label}
            </button>
          );
        })}
        <button type="button" onClick={() => setMoreOpen(true)}
          className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium"
          style={{ color: active && !["overview", "subscriptions", "cards", "bills"].includes(active) ? MINT : MUTED }}>
          <MoreHorizontal className="h-5 w-5" />
          Mais
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="max-h-[85svh] overflow-y-auto rounded-t-3xl border-0 p-0"
          style={{ background: INK, color: PAPER, ...sans }}>
          <SheetTitle className="sr-only">Mais opções do painel</SheetTitle>
          <div className="mx-auto mt-3 h-1 w-10 rounded-full" style={{ background: "rgba(244,241,234,.2)" }} />
          <div className="space-y-5 px-4 pb-8 pt-4">
            {groups.map((g, i) => {
              const items = g.items.filter((k) => !["overview", "subscriptions", "cards", "bills"].includes(k));
              if (!items.length) return null;
              return (
                <div key={i}>
                  {g.title && (
                    <p className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-[.08em]" style={{ color: "rgba(244,241,234,.35)" }}>{g.title}</p>
                  )}
                  <ul className="space-y-0.5">
                    {items.map((key) => (
                      <li key={key}>
                        <NavItem section={SECTIONS[key]} active={active === key} locked={key === "analysis" && !user.isPremium} onClick={() => go(key)} large />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            {!user.isPremium && <PlanNote user={user} />}
            <div className="flex items-center justify-between gap-3 rounded-2xl border px-3 py-3" style={{ borderColor: LINE }}>
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar user={user} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs" style={{ color: MUTED }}>{user.email}</p>
                </div>
              </div>
              <button type="button" onClick={onSignOut} className="inline-flex items-center gap-1.5 text-sm" style={{ color: MUTED }}>
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

/* ---------- peças ---------- */

const NavItem = ({ section, active, locked, onClick, large }: { section: Section; active: boolean; locked?: boolean; onClick: () => void; large?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={active ? "page" : undefined}
    className={cn(
      "group flex w-full items-center gap-3 rounded-xl px-3 text-left font-medium transition-colors",
      large ? "h-12 text-[15px]" : "h-9 text-[14px]",
      active ? "bg-white/[.07]" : "hover:bg-white/[.04]",
    )}
    style={{ color: active ? PAPER : "rgba(244,241,234,.68)" }}
  >
    <section.icon className="h-[18px] w-[18px] shrink-0" style={{ color: active ? MINT : undefined }} strokeWidth={active ? 2.1 : 1.8} />
    <span className="flex-1 truncate">{section.label}</span>
    {locked && <Lock className="h-3.5 w-3.5 opacity-50" aria-label="Premium" />}
  </button>
);

const SpaceToggle = ({ space, onChange, compact }: { space: Space; onChange: (s: Space) => void; compact?: boolean }) => (
  <div className={cn("grid grid-cols-2 rounded-xl p-1", compact ? "w-[150px]" : "w-full")} style={{ background: "rgba(244,241,234,.06)" }} role="group" aria-label="Espaço">
    {([["solo", "Meu espaço", User], ["couple", "+2", Heart]] as const).map(([key, label, Icon]) => {
      const on = space === key;
      return (
        <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={on}
          className={cn("flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors", compact ? "h-7 text-[12px]" : "h-8 text-[13px]")}
          style={on ? { background: PAPER, color: INK } : { color: MUTED }}>
          <Icon className="h-3.5 w-3.5" />
          {compact && key === "solo" ? "Eu" : label}
        </button>
      );
    })}
  </div>
);

const PlanNote = ({ user }: { user: ShellUser }) => {
  const used = Math.min(user.subscriptionCount, user.freeLimit);
  return (
    <div className="mx-3 mb-3 rounded-2xl border p-3.5" style={{ borderColor: LINE }}>
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="font-medium">Plano Free</span>
        <span style={{ color: MUTED }}>{used} de {user.freeLimit} assinaturas</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(244,241,234,.08)" }}>
        <div className="h-full rounded-full" style={{ width: `${(used / user.freeLimit) * 100}%`, background: MINT }} />
      </div>
      <Link to="/pricing" className="mt-3 inline-block text-[13px] font-medium hover:underline" style={{ color: MINT }}>
        Ver o Premium
      </Link>
    </div>
  );
};

const UserAvatar = ({ user }: { user: ShellUser }) => (
  <Avatar className="h-9 w-9">
    <AvatarImage src={user.avatarUrl || undefined} alt="" />
    <AvatarFallback className="text-[13px] font-semibold" style={{ background: "rgba(31,209,138,.16)", color: MINT }}>
      {initials(user.name, user.email)}
    </AvatarFallback>
  </Avatar>
);

const UserMenu = ({ user, access, onAccount, onSignOut }: { user: ShellUser; access: ShellAccess; onAccount: () => void; onSignOut: () => void }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/[.04]">
        <UserAvatar user={user} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium">{user.name}</span>
          <span className="block truncate text-[12px]" style={{ color: MUTED }}>
            {user.isLifetime ? "Premium vitalício" : user.isPremium ? "Premium" : "Plano Free"}
          </span>
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0" style={{ color: MUTED }} />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent side="top" align="start" className="w-[228px]">
      <div className="px-2 py-1.5 text-xs text-muted-foreground truncate">{user.email}</div>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onAccount} className="cursor-pointer"><User className="mr-2 h-4 w-4" /> Conta e plano</DropdownMenuItem>
      {access.isAffiliate && (
        <DropdownMenuItem asChild className="cursor-pointer"><Link to="/affiliate"><Wallet className="mr-2 h-4 w-4" /> Painel de afiliado</Link></DropdownMenuItem>
      )}
      {access.isAdmin && (
        <DropdownMenuItem asChild className="cursor-pointer"><Link to="/admin"><Shield className="mr-2 h-4 w-4" /> Painel admin</Link></DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onSignOut} className="cursor-pointer text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4" /> Sair</DropdownMenuItem>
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
  <div className="mb-8">
    {showTitle && (
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[2.4rem] leading-[1] tracking-[-0.015em] text-foreground sm:text-[2.9rem]" style={serif}>{section.label}</h1>
          {section.hint && <p className="mt-2 text-[15px] text-muted-foreground">{section.hint}</p>}
        </div>
        {actions}
      </div>
    )}
    {section.subs && onSub && (
      <div className={cn("flex gap-1 overflow-x-auto border-b border-border", showTitle && "mt-6")} role="tablist">
        {section.subs.map((s) => {
          const on = s.key === sub;
          return (
            <button key={s.key} type="button" role="tab" aria-selected={on} onClick={() => onSub(s.key)}
              className={cn(
                "-mb-px whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] font-medium transition-colors",
                on ? "border-[#1FD18A] text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}>
              {s.label}
            </button>
          );
        })}
      </div>
    )}
  </div>
);
