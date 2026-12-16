import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Lock, CreditCard, CheckSquare, Wallet, BarChart3, DollarSign, Users, ArrowRight, Building2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionList, type PremiumPlanCard } from "./SubscriptionList";
import { TodoList } from "./TodoList";
import { CardInstallments } from "./CardInstallments";
import { CardBills } from "./CardBills";
import { DebtoList } from "./DebtoList";
import { FinancialOverview } from "./FinancialOverview";
import { UnifiedSearch, SearchFilters } from "./UnifiedSearch";
import { FinancialTips } from "./FinancialTips";
import { UnifiedBills } from "./UnifiedBills";
import { BudgetPlanner } from "./BudgetPlanner";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { isToday, isThisWeek, isThisMonth, parseISO } from "date-fns";

interface UnifiedDashboardProps {
  subscriptions: any[];
  onAddSubscription: () => void;
  onRefetch: () => void;
  isPremium: boolean;
  hasReachedLimit: boolean;
  onTabChange: (tab: string) => void;
  premiumPlan?: PremiumPlanCard | null;
}

export const UnifiedDashboard = ({
  subscriptions,
  onAddSubscription,
  onRefetch,
  isPremium,
  hasReachedLimit,
  onTabChange,
  premiumPlan = null,
}: UnifiedDashboardProps) => {

  const navigate = useNavigate();
  const { user } = useAuth();
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    types: ['subscriptions', 'tasks', 'installments', 'debts', 'financings'],
    status: 'all',
    sortBy: 'name',
    sortOrder: 'asc',
    dateRange: 'all',
  });

  // Fetch tasks for unified search
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user?.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch installments for unified search
  const { data: installments = [] } = useQuery({
    queryKey: ["card_installments", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("card_installments")
        .select("*")
        .eq("user_id", user?.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch debts for unified search
  const { data: debts = [] } = useQuery({
    queryKey: ["debts", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debts")
        .select("*")
        .eq("user_id", user?.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: financings = [] } = useQuery({
    queryKey: ["financings", user?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("financings")
        .select("*")
        .eq("user_id", user?.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Apply filters to all data
  const filteredData = useMemo(() => {
    const query = filters.query.toLowerCase();
    
    // Filter subscriptions
    let filteredSubs = filters.types.includes('subscriptions') 
      ? subscriptions.filter(sub => {
          if (query && !sub.name.toLowerCase().includes(query)) return false;
          if (filters.dateRange !== 'all') {
            const date = parseISO(sub.renewal_date);
            if (filters.dateRange === 'today' && !isToday(date)) return false;
            if (filters.dateRange === 'week' && !isThisWeek(date)) return false;
            if (filters.dateRange === 'month' && !isThisMonth(date)) return false;
          }
          return true;
        })
      : [];

    // Filter tasks
    let filteredTasks = filters.types.includes('tasks')
      ? tasks.filter((task: any) => {
          if (query && !task.title.toLowerCase().includes(query)) return false;
          if (filters.dateRange !== 'all' && task.due_date) {
            const date = parseISO(task.due_date);
            if (filters.dateRange === 'today' && !isToday(date)) return false;
            if (filters.dateRange === 'week' && !isThisWeek(date)) return false;
            if (filters.dateRange === 'month' && !isThisMonth(date)) return false;
          }
          return true;
        })
      : [];

    // Filter installments
    let filteredInstallments = filters.types.includes('installments')
      ? installments.filter((inst: any) => {
          if (query && !inst.name.toLowerCase().includes(query)) return false;
          return true;
        })
      : [];

    // Sort
    const sortFn = (a: any, b: any) => {
      let aVal: any, bVal: any;
      switch (filters.sortBy) {
        case 'name':
          aVal = a.name || a.title || '';
          bVal = b.name || b.title || '';
          break;
        case 'value':
          aVal = a.value || a.installment_value || 0;
          bVal = b.value || b.installment_value || 0;
          break;
        case 'date':
          aVal = a.renewal_date || a.due_date || a.start_date || '';
          bVal = b.renewal_date || b.due_date || b.start_date || '';
          break;
        default:
          aVal = a.name || a.title || '';
          bVal = b.name || b.title || '';
      }
      
      if (typeof aVal === 'string') {
        const cmp = aVal.localeCompare(bVal);
        return filters.sortOrder === 'asc' ? cmp : -cmp;
      }
      return filters.sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    };

    filteredSubs = filteredSubs.sort(sortFn);
    filteredTasks = filteredTasks.sort(sortFn);
    filteredInstallments = filteredInstallments.sort(sortFn);

    // Filter debts
    let filteredDebts = filters.types.includes('debts')
      ? debts.filter((debt: any) => {
          if (query && !debt.debt_name.toLowerCase().includes(query) && !debt.person_name.toLowerCase().includes(query)) return false;
          if (filters.dateRange !== 'all' && debt.payment_date) {
            const date = parseISO(debt.payment_date);
            if (filters.dateRange === 'today' && !isToday(date)) return false;
            if (filters.dateRange === 'week' && !isThisWeek(date)) return false;
            if (filters.dateRange === 'month' && !isThisMonth(date)) return false;
          }
          return true;
        })
      : [];

    let filteredFinancings = filters.types.includes('financings')
      ? financings.filter((financing: any) => {
          if (query && !financing.name.toLowerCase().includes(query) && !(financing.institution || '').toLowerCase().includes(query)) return false;
          if (filters.dateRange !== 'all' && financing.start_date) {
            const date = parseISO(financing.start_date);
            if (filters.dateRange === 'today' && !isToday(date)) return false;
            if (filters.dateRange === 'week' && !isThisWeek(date)) return false;
            if (filters.dateRange === 'month' && !isThisMonth(date)) return false;
          }
          return true;
        })
      : [];

    filteredSubs = filteredSubs.sort(sortFn);
    filteredTasks = filteredTasks.sort(sortFn);
    filteredInstallments = filteredInstallments.sort(sortFn);
    filteredDebts = filteredDebts.sort(sortFn);
    filteredFinancings = filteredFinancings.sort(sortFn);

    return {
      subscriptions: filteredSubs,
      tasks: filteredTasks,
      installments: filteredInstallments,
      debts: filteredDebts,
      financings: filteredFinancings,
      totalCount: filteredSubs.length + filteredTasks.length + filteredInstallments.length + filteredDebts.length + filteredFinancings.length,
    };
  }, [subscriptions, tasks, installments, debts, financings, filters]);

  const hasActiveSearch = filters.query !== '' || filters.types.length < 5 || filters.dateRange !== 'all';

  return (
    <div className="space-y-6">
      {/* Financial Overview / Charts */}
      <FinancialOverview subscriptions={subscriptions} />

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <QuickSummaryCard title="Assinaturas" icon={<CreditCard className="h-5 w-5" />} count={subscriptions.length}
            items={subscriptions.slice(0, 3).map(s => s.name)} onClick={() => onTabChange('subscriptions')} emphasis="primary" />
          <QuickSummaryCard title="Tarefas Pendentes" icon={<CheckSquare className="h-5 w-5" />} count={tasks.filter((t: any) => !t.completed).length}
            items={tasks.filter((t: any) => !t.completed).slice(0, 3).map((t: any) => t.title)} onClick={() => onTabChange('tasks')} emphasis="secondary" />
          <QuickSummaryCard title="Parcelas Ativas" icon={<Wallet className="h-5 w-5" />} count={installments.filter((i: any) => i.is_active).length}
            items={installments.filter((i: any) => i.is_active).slice(0, 3).map((i: any) => i.name)} onClick={() => onTabChange('installments')} emphasis="primary" />
          <QuickSummaryCard title="Debto" icon={<DollarSign className="h-5 w-5" />} count={debts.filter((d: any) => !d.is_paid).length}
            items={debts.filter((d: any) => !d.is_paid).slice(0, 3).map((d: any) => d.debt_name)} onClick={() => onTabChange('debts')} emphasis="accent" />
          <QuickSummaryCard title="Financiamentos" icon={<Building2 className="h-5 w-5" />} count={financings.filter((f: any) => f.status === 'active').length}
            items={financings.filter((f: any) => f.status === 'active').slice(0, 3).map((f: any) => f.name)} onClick={() => onTabChange('financings')} emphasis="secondary" />
        </div>
        <UnifiedBills subscriptions={subscriptions} />
        <BudgetPlanner subscriptions={subscriptions} />
      </div>

      {/* Financial Tips */}
      <FinancialTips />

      {/* Affiliate Program Banner */}
      <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-primary/20">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/20">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Ganhe 20% indicando o +Ctrl</h3>
                <p className="text-sm text-muted-foreground">
                  Comissão recorrente enquanto seus indicados usarem a plataforma
                </p>
              </div>
            </div>
            <Link to="/affiliate">
              <Button variant="outline" className="border-primary/50 hover:bg-primary/10 group">
                Quero ser afiliado
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

function QuickSummaryCard({
  title,
  icon,
  count,
  items,
  onClick,
  emphasis,
}: {
  title: string;
  icon: React.ReactNode;
  count: number;
  items: string[];
  onClick: () => void;
  emphasis: "primary" | "secondary" | "accent";
}) {
  const emphasisClass = {
    primary: "from-primary/10 to-primary/5 text-primary",
    secondary: "from-secondary/10 to-secondary/5 text-secondary",
    accent: "from-accent/10 to-accent/5 text-accent",
  }[emphasis];

  return (
    <Card 
      className={`kinetic-card cursor-pointer bg-gradient-to-br ${emphasisClass}`}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div>{icon}</div>
          <div>
            <p className="font-semibold">{title}</p>
            <p className="text-2xl font-bold">{count}</p>
          </div>
        </div>
        {items.length > 0 && (
          <div className="space-y-1">
            {items.map((item, idx) => (
              <p key={idx} className="text-sm text-muted-foreground truncate">
                • {item}
              </p>
            ))}
            {count > 3 && (
              <p className="text-xs text-primary">+{count - 3} mais...</p>
            )}
          </div>
        )}
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum item</p>
        )}
      </CardContent>
    </Card>
  );
}
