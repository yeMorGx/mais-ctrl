-- Novo plano +Básico (entre free e premium).
alter type public.subscription_plan add value if not exists 'basic';
