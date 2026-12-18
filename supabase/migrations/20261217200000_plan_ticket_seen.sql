-- Ticket "Plano ativado" (rasgar o canhoto): guarda qual plano/assinatura
-- a pessoa já rasgou, para o ticket não voltar em outro aparelho.
-- Só a própria pessoa lê e grava a sua linha.
CREATE TABLE IF NOT EXISTS public.plan_ticket_seen (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  signature text NOT NULL,
  seen_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plan_ticket_seen ENABLE ROW LEVEL SECURITY;

CREATE POLICY "plan_ticket_seen_select_own" ON public.plan_ticket_seen
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "plan_ticket_seen_insert_own" ON public.plan_ticket_seen
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "plan_ticket_seen_update_own" ON public.plan_ticket_seen
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

REVOKE ALL ON public.plan_ticket_seen FROM anon;
