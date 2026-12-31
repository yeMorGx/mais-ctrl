import { COUPLE_SECTIONS, pathTo } from "@/components/dashboard/shell/sections";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Copy, Mail, Loader2, Check } from "lucide-react";
import { publicOrigin } from "@/lib/native";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CORAL, FloatingHearts, InviteCard, TwoHearts } from "./CoupleLove";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useCoupleCreate, type Couple } from "@/hooks/useCouple";
import { usePremiumCheck } from "@/hooks/usePremiumStatus";
import { useQuery, useQueryClient } from "@tanstack/react-query";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

interface Props {
  couple: Couple | null;
}

export const CoupleOnboarding = ({ couple }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const create = useCoupleCreate();
  const premium = usePremiumCheck();
  const [coupleName, setCoupleName] = useState("");
  const [inviteeEmail, setInviteeEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  // Nome e foto de quem está criando, para o par de avatares
  const { data: me } = useQuery({
    queryKey: ["couple-me", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name, avatar_url").eq("id", user!.id).maybeSingle();
      return data;
    },
    enabled: !!user,
  });
  const myName = me?.full_name || user?.email?.split("@")[0] || "Você";
  const firstName = myName.split(" ")[0];

  const { data: invite } = useQuery({
    queryKey: ["couple-invite", couple?.id],
    queryFn: async () => {
      if (!couple) return null;
      const { data } = await db
        .from("couple_invites")
        .select("*")
        .eq("couple_id", couple.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    enabled: !!couple,
  });

  const sendInvite = async () => {
    if (!couple || !user) return;
    if (!inviteeEmail.includes("@")) {
      toast({ title: "E-mail inválido", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      const { data, error } = await db
        .from("couple_invites")
        .insert({
          couple_id: couple.id,
          sender_id: user.id,
          invitee_email: inviteeEmail.trim().toLowerCase(),
        })
        .select()
        .single();
      if (error) throw error;
      // Fire-and-forget e-mail via existing function (best-effort)
      const link = `${publicOrigin()}${COUPLE_SECTIONS.month.path}?couple_token=${data.token}`;
      try {
        const { error: fnError } = await supabase.functions.invoke("send-couple-invite", {
          body: {
            email: inviteeEmail.trim().toLowerCase(),
            link,
            couple_name: couple.couple_name,
            sender_name: user.email,
          },
        });
        if (fnError) throw fnError;
      } catch (e) {
        console.warn("Invite email failed", e);
        toast({
          title: "Convite criado, mas o e-mail falhou",
          description: "Compartilhe o link manualmente com seu par.",
        });
      }
      qc.invalidateQueries({ queryKey: ["couple-invite", couple.id] });
      toast({ title: "Convite enviado ❤️", description: "Compartilhe o link com seu par." });
      setInviteeEmail("");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Tente novamente";
      toast({ title: "Erro ao enviar", description: msg, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const inviteLink = invite
    ? `${publicOrigin()}${COUPLE_SECTIONS.month.path}?couple_token=${invite.token}`
    : "";

  const copyLink = async () => {
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shell = (children: React.ReactNode) => (
    <div className="relative mx-auto max-w-xl overflow-hidden rounded-[2rem] bg-card animate-fade-in">
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(120% 70% at 50% 0%, ${CORAL}1f, transparent 60%)` }} />
      <FloatingHearts />
      <div className="relative space-y-6 px-6 pb-7 pt-8 sm:px-10">{children}</div>
    </div>
  );

  if (!couple) {
    const name = coupleName.trim();
    const closeness = Math.min(name.length / 10, 1);
    return shell(
      <>
        <TwoHearts me={{ name: myName, avatarUrl: me?.avatar_url }} closeness={closeness} />
        <div className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight">Um espaço só de vocês dois</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Contas da casa, metas e sonhos do casal no mesmo lugar, cada um com a sua parte.</p>
        </div>
        <InviteCard
          title={name}
          placeholder={`${firstName} & ...`}
          footer={`desde ${format(new Date(), "d 'de' MMMM 'de' yyyy", { locale: ptBR })}`}
        />
        {/* Sem saber o plano, mostra o formulário: quem decide é o servidor. */}
        {premium === false ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-muted-foreground">Criar o espaço é do +Premium. Um de vocês assina e os dois usam. Se o seu par já criou, é só entrar pelo convite.</p>
            <Button asChild className="h-12 w-full text-base"><Link to={pathTo("account", "plan")}>Ver o +Premium</Link></Button>
          </div>
        ) : <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name && !create.isPending) create.mutate(name, { onError: () => toast({ title: "Não deu para criar o espaço", description: "Confira a internet e o seu plano, e tente de novo.", variant: "destructive" }) });
          }}
        >
          <label htmlFor="couple-name" className="text-sm font-medium">Como vocês querem se chamar?</label>
          <Input
            id="couple-name"
            placeholder={`Ex.: ${firstName} & Maria`}
            value={coupleName}
            maxLength={60}
            onChange={(e) => setCoupleName(e.target.value)}
            className="h-12 text-base"
          />
          <Button type="submit" className="h-12 w-full text-base" disabled={!name || create.isPending}>
            {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Criar nosso espaço <Heart className="ml-1 h-4 w-4" fill="currentColor" /></>}
          </Button>
        </form>}
      </>,
    );
  }

  // Espaço criado, esperando o par aceitar
  if (couple.status === "pending") {
    return shell(
      <>
        <TwoHearts me={{ name: myName, avatarUrl: me?.avatar_url }} closeness={0.55} />
        <InviteCard
          title={couple.couple_name}
          placeholder=""
          footer={<span>falta só o seu par aceitar</span>}
        />
        <div className="space-y-2">
          <label htmlFor="partner-email" className="text-sm font-medium">E-mail de quem você quer chamar</label>
          <div className="flex gap-2">
            <Input
              id="partner-email"
              type="email"
              placeholder="par@exemplo.com"
              value={inviteeEmail}
              onChange={(e) => setInviteeEmail(e.target.value)}
              className="h-12"
            />
            <Button onClick={sendInvite} disabled={sending} className="h-12 px-5">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Mail className="mr-1.5 h-4 w-4" />Enviar</>}
            </Button>
          </div>
        </div>
        {invite && (
          <div className="space-y-2 rounded-2xl bg-secondary/60 p-3">
            <p className="text-xs text-muted-foreground">Ou mande o link direto:</p>
            <div className="flex gap-2">
              <Input value={inviteLink} readOnly className="text-xs" />
              <Button variant="outline" size="icon" onClick={copyLink} aria-label="Copiar link">
                {copied ? <Check className="h-4 w-4" style={{ color: CORAL }} /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        )}
        <p className="text-center text-xs text-muted-foreground">
          Enquanto espera, você já pode cadastrar as contas do casal. Tudo aparece para o seu par assim que o convite for aceito.
        </p>
      </>,
    );
  }

  return null;
};
