import { Salary } from "@/components/privacy/Salary";
import { useState } from "react";
import { Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useIncome } from "@/hooks/useIncome";
import { useMonthlyIncome } from "@/hooks/useMonthlyIncome";
import { usualTotal, WORK_LABEL } from "@/lib/income";
import { IncomeDialog } from "./IncomeDialog";

/** Renda em Configurações. Usa o mesmo cadastro do card da Visão geral. */
export const IncomeSettings = () => {
  const { setup, loading, failed, save } = useIncome();
  const [suggested] = useMonthlyIncome();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Renda</CardTitle>
        <CardDescription>Quanto você recebe e quando cai. O painel usa para mostrar quanto sobra no mês.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm">
              {failed ? "Não deu para carregar agora." : loading ? "Carregando..." : !setup ? "Nenhuma renda cadastrada" : (
                <><Salary className="font-medium tabular-nums">{usualTotal(setup).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</Salary> <span className="text-muted-foreground">· {WORK_LABEL[setup.work]}</span></>
              )}
            </p>
          </div>
          <Button variant="outline" size="sm" disabled={loading || failed} onClick={() => setOpen(true)}>{setup ? "Editar" : "Cadastrar"}</Button>
        </div>
        <IncomeDialog open={open} onClose={() => setOpen(false)} setup={setup} suggested={suggested} onSave={save} />
      </CardContent>
    </Card>
  );
};
