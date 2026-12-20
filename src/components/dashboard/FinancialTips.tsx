import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb, TrendingDown, PiggyBank, Target, AlertTriangle, CheckCircle } from "lucide-react";

export const FinancialTips = () => {
  const tips = [
    {
      icon: <TrendingDown className="h-5 w-5" />,
      title: "Cut unused subscriptions",
      description: "Cancel services you have not used in over 2 months. On average, people save R$ 150/month by doing this.",
      color: "from-primary to-primary"
    },
    {
      icon: <PiggyBank className="h-5 w-5" />,
      title: "Negocie Planos Anuais",
      description: "Yearly plans often cost 20-50% less. Consider switching to yearly for the subscriptions you really use.",
      color: "from-foreground/5 to-foreground/5"
    },
    {
      icon: <Target className="h-5 w-5" />,
      title: "Set a monthly limit",
      description: "Set a spending cap for subscriptions (e.g. 5% of your income) and review it monthly.",
      color: "from-primary to-primary/70"
    },
    {
      icon: <AlertTriangle className="h-5 w-5" />,
      title: "Evite Renovações Automáticas",
      description: "Set alerts 7 days before renewals to decide whether the service is still worth keeping.",
      color: "from-warning to-destructive"
    },
    {
      icon: <CheckCircle className="h-5 w-5" />,
      title: "Use o +Share",
      description: "Split subscription costs with family or friends. Save up to 75% on streaming services.",
      color: "from-primary to-primary/70"
    }
  ];

  return (
    <Card className="mt-8 border-transparent">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
            <Lightbulb className="h-5 w-5 text-primary" />
          </div>
          Dicas Financeiras
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tips.map((tip, index) => (
            <div
              key={index}
              className="p-4 rounded-2xl bg-card transition-colors hover:bg-secondary"
            >
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-lg bg-secondary flex items-center justify-center text-primary shrink-0`}>
                  {tip.icon}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-sm mb-1">{tip.title}</h4>
                  <p className="text-xs text-muted-foreground">{tip.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};