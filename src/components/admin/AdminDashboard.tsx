import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DollarSign, CreditCard, TrendingUp, Activity } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { cumulativeByMonth, countByMonth, lastMonths, splitPremium } from "@/lib/adminStats";
import { PREMIUM_ANNUAL_PER_MONTH, PREMIUM_MONTHLY, isAnnualPeriod } from "@/lib/plans";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

interface AdminDashboardProps {
  isOwner: boolean;
}

export const AdminDashboard = ({ isOwner }: AdminDashboardProps) => {
  // Fetch total users
  const { data: totalUsers = 0 } = useQuery({
    queryKey: ["admin-total-users"],
    queryFn: async () => {
      const { count } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true });
      return count || 0;
    },
  });

  // Assinantes premium ativos, com o período de cobrança de cada um
  const { data: premiumRows = [] } = useQuery({
    queryKey: ["admin-premium-users"],
    queryFn: async () => {
      const { data } = await supabase
        .from("user_subscriptions")
        .select("plan, status, stripe_subscription_id, created_at, current_period_start, current_period_end")
        .eq("plan", "premium")
        .eq("status", "active");
      return data || [];
    },
  });
  const premiumUsers = premiumRows.length;
  const { paid, granted } = splitPremium(premiumRows);

  // Datas de cadastro, para o gráfico de crescimento (dados reais, não estimados)
  const { data: signupDates = [] } = useQuery({
    queryKey: ["admin-signup-dates"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("created_at");
      return (data || []).map((r) => r.created_at);
    },
  });

  // Cadastros nos últimos 30 dias e nos 30 anteriores (para a variação real)
  const { data: signupTrend = { last: 0, prev: 0 } } = useQuery({
    queryKey: ["admin-signup-trend"],
    queryFn: async () => {
      const now = Date.now();
      const d30 = new Date(now - 30 * 864e5).toISOString();
      const d60 = new Date(now - 60 * 864e5).toISOString();
      const [{ count: last }, { count: prev }] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }).gte("created_at", d30),
        supabase.from("profiles").select("*", { count: "exact", head: true }).gte("created_at", d60).lt("created_at", d30),
      ]);
      return { last: last || 0, prev: prev || 0 };
    },
  });

  // Fetch total subscriptions
  const { data: totalSubscriptions = 0 } = useQuery({
    queryKey: ["admin-total-subscriptions"],
    queryFn: async () => {
      const { count } = await supabase
        .from("subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true);
      return count || 0;
    },
  });

  // Receita mensal recorrente: só assinaturas pagas no Stripe e ligadas a uma conta.
  // As liberadas pelo admin não cobram nada e ficam de fora.
  const monthlyRevenue = paid.reduce((sum, r) => sum + (isAnnualPeriod(r) ? PREMIUM_ANNUAL_PER_MONTH : PREMIUM_MONTHLY), 0);
  const conversionRate = totalUsers > 0 ? ((premiumUsers / totalUsers) * 100).toFixed(1) : "0.0";

  const d30 = Date.now() - 30 * 864e5;
  const newPremium30 = premiumRows.filter((r) => r.created_at && new Date(r.created_at).getTime() >= d30).length;
  const pct = (cur: number, prev: number) =>
    prev > 0 ? `${cur >= prev ? "+" : ""}${Math.round(((cur - prev) / prev) * 100)}%` : null;
  const signupPct = pct(signupTrend.last, signupTrend.prev);

  const statsCards = [
    {
      title: "Total de Usuários",
      value: totalUsers,
      icon: Users,
      description: "Usuários registrados",
      trend: signupPct ? `${signupPct} cadastros em 30 dias` : `+${signupTrend.last} em 30 dias`,
      trendUp: signupTrend.last >= signupTrend.prev,
    },
    {
      title: "Usuários +Premium",
      value: premiumUsers,
      icon: CreditCard,
      description: "Assinaturas ativas",
      trend: `+${newPremium30} em 30 dias`,
      trendUp: true,
    },
    {
      title: "Receita Mensal",
      value: `${(monthlyRevenue).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`,
      icon: DollarSign,
      description: `Pagas no Stripe: ${paid.length} · Liberadas: ${granted.length}`,
      trend: null as string | null,
      trendUp: true,
    },
    {
      title: "Taxa de Conversão",
      value: `${conversionRate}%`,
      icon: TrendingUp,
      description: "Free → +Premium",
      trend: null as string | null,
      trendUp: true,
    },
  ];

  // Gráficos com dados reais dos últimos 6 meses
  const months = lastMonths(6);
  const premiumPerMonth = countByMonth(premiumRows.map((r) => r.created_at), months);
  const revenueData = months.map((m, i) => ({ month: m.label, value: premiumPerMonth[i] }));
  const growth = cumulativeByMonth(signupDates, months);
  const userGrowthData = months.map((m, i) => ({ month: m.label, users: growth[i] }));

  const planDistribution = [
    { name: "Free", value: totalUsers - premiumUsers, color: "#1FD18A" },
    { name: "+Premium", value: premiumUsers, color: "#E8C77A" },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat, index) => (
          <Card key={index} className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-xs text-muted-foreground">
                  {stat.description}
                </p>
                {stat.trend && (
                  <Badge variant={stat.trendUp ? "default" : "secondary"} className="text-xs">
                    {stat.trend}
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Novos +Premium por mês</CardTitle>
            <CardDescription>Últimos 6 meses, entre os +Premium ativos</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  name="Novos +Premium" 
                  stroke="hsl(var(--c-primary))" 
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--c-primary))" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* User Growth Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Crescimento de Usuários</CardTitle>
            <CardDescription>Total de contas ao fim de cada mês</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={userGrowthData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="users" name="Usuários" fill="hsl(var(--c-primary))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Plan Distribution & Recent Activity */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Plan Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição de Planos</CardTitle>
            <CardDescription>Free vs +Premium</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={planDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {planDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Assinaturas +Premium */}
        <Card>
          <CardHeader>
            <CardTitle>Assinaturas +Premium</CardTitle>
            <CardDescription>Quem paga e quem foi liberado sem cobrança</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" />
                <span className="text-sm">Pagas no Stripe, ligadas a uma conta</span>
              </div>
              <Badge variant="default" className="bg-primary">{paid.length}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                <span className="text-sm">Liberadas pelo admin, sem cobrança</span>
              </div>
              <Badge variant="secondary">{granted.length}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              A receita acima conta só as pagas. Um pagamento no Stripe de e-mail diferente do da conta não aparece aqui.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
