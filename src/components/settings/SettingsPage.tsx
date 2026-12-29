import { Link } from "react-router-dom";
import { Bell, ChevronLeft, ChevronRight, Crown, Database, Lock, Smartphone, SlidersHorizontal, UserRound, type LucideIcon } from "lucide-react";
import { SECTIONS, pathTo, type Section } from "@/components/dashboard/shell/sections";
import { cn } from "@/lib/utils";
import { AlertsPanel } from "./AlertsPanel";
import { DataPanel } from "./DataPanel";
import { DevicesPanel } from "./DevicesPanel";
import { PlanPanel, type PlanInfo } from "./PlanPanel";
import { PrefsPanel } from "./PrefsPanel";
import { ProfilePanel } from "./ProfilePanel";
import { SecurityPanel } from "./SecurityPanel";

const ICONS: Record<string, LucideIcon> = { profile: UserRound, plan: Crown, alerts: Bell, prefs: SlidersHorizontal, devices: Smartphone, security: Lock, data: Database };
const PARTS = (SECTIONS.account as Section).subs!.filter((s) => s.within === "settings");

/**
 * Configurações. No computador, menu ao lado do conteúdo. No celular, /conta é a lista e cada parte abre sozinha.
 */
export const SettingsPage = ({ sub, isPremium, plan, checking, onCheckPlan }: { sub?: string; isPremium: boolean; plan: PlanInfo; checking: boolean; onCheckPlan: () => void }) => {
  const listOnly = !PARTS.some((p) => p.key === sub);
  const part = listOnly ? "profile" : sub;
  return (
    <div className="lg:grid lg:grid-cols-[200px_minmax(0,640px)] lg:gap-8">
      <nav aria-label="Configurações" className={cn("lg:block", !listOnly && "hidden")}>
        <ul className="divide-y divide-border overflow-hidden rounded-[20px] bg-card lg:space-y-1 lg:divide-y-0 lg:rounded-none lg:bg-transparent">
          {PARTS.map((p) => {
            const Icon = ICONS[p.key], on = p.key === part;
            return (
              <li key={p.key}>
                <Link to={pathTo("account", p.key)} aria-current={on && !listOnly ? "page" : undefined}
                  className={cn("flex h-14 items-center gap-3 px-5 text-[15px] font-medium transition-colors lg:h-11 lg:rounded-xl lg:px-3 lg:text-sm lg:hover:bg-secondary", on ? "lg:bg-secondary" : "lg:text-muted-foreground")}>
                  <Icon className="h-5 w-5 text-muted-foreground lg:h-4 lg:w-4" /> {p.label}
                  <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground lg:hidden" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className={cn("lg:block", listOnly && "hidden")}>
        <Link to={pathTo("account", "settings")} className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted-foreground lg:hidden"><ChevronLeft className="h-4 w-4" /> Configurações</Link>
        {part === "profile" && <ProfilePanel isPremium={isPremium} />}
        {part === "plan" && <PlanPanel plan={plan} checking={checking} onCheck={onCheckPlan} />}
        {part === "alerts" && <AlertsPanel />}
        {part === "prefs" && <PrefsPanel />}
        {part === "devices" && <DevicesPanel />}
        {part === "security" && <SecurityPanel />}
        {part === "data" && <DataPanel />}
      </div>
    </div>
  );
};
