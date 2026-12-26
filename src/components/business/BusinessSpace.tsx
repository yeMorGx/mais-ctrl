import { Navigate } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { businessPath, type BusinessSectionKey } from "@/components/dashboard/shell/sections";
import { useBusiness } from "@/hooks/useBusiness";
import { isoDay } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { AccountantTab } from "./AccountantTab";
import { BusinessSetup } from "./BusinessSetup";
import { CeilingTab } from "./CeilingTab";
import { DrawTab } from "./DrawTab";
import { HomeTab } from "./HomeTab";
import { btnS, card, COLS } from "./parts";
import { PayTab } from "./PayTab";
import { ReceiveTab } from "./ReceiveTab";

/** O espaço de quem é MEI ou dono de empresa pequena. Sem cadastro, qualquer tela começa por ele. */
export const BusinessSpace = ({ section }: { section: BusinessSectionKey }) => {
  const biz = useBusiness(), d = biz.data, today = isoDay(new Date());
  if (biz.loading) return <div className={COLS}><Skeleton className="h-[420px] rounded-[24px]" /><Skeleton className="h-[420px] rounded-[24px]" /></div>;
  if (biz.failed && !d) return (
    <section className={cn(card, "max-w-xl")}>
      <p className="mb-4 text-[15px] text-muted-foreground">Não deu para carregar o seu negócio. Confira a internet e tente de novo.</p>
      <button type="button" onClick={() => void biz.retry()} className={btnS}>Tentar de novo</button>
    </section>
  );
  if (!d) return <BusinessSetup key="new" biz={biz} d={null} today={today} />;
  const props = { biz, d, today };
  switch (section) {
    case "home": return <HomeTab {...props} />;
    case "receive": return <ReceiveTab {...props} />;
    case "pay": return <PayTab {...props} />;
    case "draw": return <DrawTab {...props} />;
    case "ceiling": return d.profile.kind === "mei" ? <CeilingTab {...props} /> : <Navigate to={businessPath("home")} replace />;
    case "accountant": return <AccountantTab {...props} />;
    case "setup": return <BusinessSetup key="edit" {...props} />;
  }
};
