-- Respostas do onboarding e (no futuro) o layout do painel de cada pessoa.
-- Só a própria pessoa lê e altera a sua linha.
CREATE TABLE IF NOT EXISTS public.user_dashboard_prefs (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  layout jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_dashboard_prefs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dashboard_prefs_select_own" ON public.user_dashboard_prefs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "dashboard_prefs_insert_own" ON public.user_dashboard_prefs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "dashboard_prefs_update_own" ON public.user_dashboard_prefs
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "dashboard_prefs_delete_own" ON public.user_dashboard_prefs
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

REVOKE ALL ON public.user_dashboard_prefs FROM anon;

CREATE TRIGGER user_dashboard_prefs_updated_at
  BEFORE UPDATE ON public.user_dashboard_prefs
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
