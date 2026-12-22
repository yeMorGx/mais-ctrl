import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BONE, GREEN, INK, Mark } from "@/components/recap/parts";
import { RecapPlayer } from "@/components/recap/RecapPlayer";
import { useAuth } from "@/hooks/useAuth";
import { useRecap } from "@/hooks/useRecap";
import { supabase } from "@/integrations/supabase/client";
import { buildRecap, RECAP_MIN_MONTHS, RECAP_YEAR, recapOpen } from "@/lib/recap";
import { SAMPLE_NAME, sampleYear } from "@/lib/recapSample";

/** /recap: antes de RECAP_OPENS só o admin entra, e vê a prévia com dados de exemplo. */
const RecapPage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, loading } = useAuth();
  const close = useCallback(() => navigate("/dashboard"), [navigate]);
  const open = recapOpen(new Date());
  const asked = params.has("exemplo");
  const local = import.meta.env.DEV && asked;

  const who = useQuery({
    queryKey: ["recap-who", user?.id],
    queryFn: async () => {
      const [profile, roles] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", user!.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user!.id),
      ]);
      return { name: profile.data?.full_name?.trim().split(/\s+/)[0] ?? "", admin: !!roles.data?.some((r) => r.role === "admin") };
    },
    enabled: !!user && !local,
  });
  const sample = local || (!!who.data?.admin && (!open || asked));
  const real = useRecap(open && !sample && !!who.data);
  const example = useMemo(() => (sample ? buildRecap(sampleYear()) : null), [sample]);

  useEffect(() => { document.title = `Recap ${RECAP_YEAR} · +Ctrl`; }, []);

  if (example) return <RecapPlayer recap={example} name={SAMPLE_NAME} sample onClose={close} />;
  if (!loading && !user) return <Navigate to="/auth" replace />;
  if (who.data && !open) return <Navigate to="/dashboard" replace />;
  if (who.isError || real.isError) return <Plain onClose={close}>Não deu para carregar o recap. Confira a internet e tente de novo.</Plain>;
  if (!real.data) return <div role="status" aria-label="Carregando o recap" className="fixed inset-0 grid place-items-center" style={{ background: INK }}><Mark color={GREEN} className="h-20 w-20 animate-pulse" /></div>;
  if (real.data.months.length < RECAP_MIN_MONTHS) return <Plain onClose={close}>{`O recap precisa de pelo menos ${RECAP_MIN_MONTHS} meses de registros em ${RECAP_YEAR}.`}</Plain>;
  return <RecapPlayer recap={real.data} name={who.data?.name ?? ""} onClose={close} />;
};

const Plain = ({ children, onClose }: { children: ReactNode; onClose: () => void }) => (
  <div className="fixed inset-0 flex flex-col items-center justify-center gap-8 px-8 text-center" style={{ background: INK, color: BONE }}>
    <Mark color={GREEN} className="h-20 w-20" />
    <p className="max-w-[32ch] text-xl font-medium leading-snug">{children}</p>
    <button type="button" onClick={onClose} className="h-12 rounded-full px-7 font-semibold" style={{ background: GREEN, color: INK }}>Voltar ao painel</button>
  </div>
);

export default RecapPage;
