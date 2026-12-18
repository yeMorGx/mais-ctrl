import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { usePremiumStatus } from "@/hooks/usePremiumStatus";
import { logCoupleActivity } from "@/hooks/useCouple";
import { InvestmentsBoard } from "@/components/investments/InvestmentsBoard";

interface Props { coupleId: string; }

/** Investimentos do casal: mesma carteira do painel, gravada em couple_investments. */
export const InvestmentsSection = ({ coupleId }: Props) => {
  const { user } = useAuth();
  const premium = usePremiumStatus();
  const qc = useQueryClient();
  if (!user) return null;
  return (
    <InvestmentsBoard
      scope={{ table: "couple_investments", coupleId, userId: user.id }}
      live={premium}
      onChanged={async (action, name) => {
        await logCoupleActivity(coupleId, user.id, `${action} investimento`, "investment", undefined, { name });
        qc.invalidateQueries({ queryKey: ["couple_investments", coupleId] });
      }}
    />
  );
};
