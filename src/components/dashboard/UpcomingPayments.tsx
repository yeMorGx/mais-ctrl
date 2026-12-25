import { coupleCtx, fromSubscription } from "@/lib/coupleOffer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { Calendar } from "@heroui/react";
import { getLocalTimeZone, today, type CalendarDate } from "@internationalized/date";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Subscription {
  id: string;
  name: string;
  value: number;
  renewal_date: string;
  payment_method: string;
  website?: string | null;
  frequency?: string;
}

interface UpcomingPaymentsProps {
  subscriptions: Subscription[];
}

export const UpcomingPayments = ({ subscriptions }: UpcomingPaymentsProps) => {
  const [selected, setSelected] = useState<CalendarDate>(today(getLocalTimeZone()));
  const selectedDate = selected.toDate(getLocalTimeZone());
  const key = (v: string) => v.slice(0, 10);

  // Assinaturas que renovam no dia escolhido (compara só AAAA-MM-DD, sem fuso)
  const paymentsOnDate = subscriptions.filter((sub) => key(sub.renewal_date) === selected.toString());
  // Dias com cobrança ganham um ponto verde no calendário
  const daysWithPayments = new Set(subscriptions.map((sub) => key(sub.renewal_date)));

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Calendário de Pagamentos</CardTitle>
          <CardDescription>Selecione uma data para ver os pagamentos</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Calendar aria-label="Calendário de pagamentos" value={selected} onChange={(d) => d && setSelected(d as CalendarDate)}>
            <Calendar.Header>
              <Calendar.NavButton slot="previous" />
              <Calendar.Heading />
              <Calendar.NavButton slot="next" />
            </Calendar.Header>
            <Calendar.Grid>
              <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
              <Calendar.GridBody>
                {(date) => (
                  <Calendar.Cell date={date}>
                    {({ formattedDate }) => (
                      <>
                        {formattedDate}
                        {daysWithPayments.has(date.toString()) && <Calendar.CellIndicator />}
                      </>
                    )}
                  </Calendar.Cell>
                )}
              </Calendar.GridBody>
            </Calendar.Grid>
          </Calendar>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {format(selectedDate, "d 'de' MMMM", { locale: ptBR })}
          </CardTitle>
          <CardDescription>
            {paymentsOnDate.length > 0
              ? `${paymentsOnDate.length} pagamento(s) agendado(s)`
              : "Nenhum pagamento nesta data"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {paymentsOnDate.length > 0 ? (
            <div className="space-y-3">
              {paymentsOnDate.map((sub) => {
                return (
                  <div
                    key={sub.id}
                    {...coupleCtx(fromSubscription(sub))}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <SubscriptionLogo name={sub.name} website={sub.website} size={40} />
                      <div>
                        <p className="font-semibold">{sub.name}</p>
                        <p className="text-xs text-muted-foreground">{sub.payment_method}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="font-bold">
                      {(sub.value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </Badge>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>Nenhum pagamento agendado para esta data</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};