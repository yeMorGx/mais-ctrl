import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { box, button, esc, FROM, greeting, p, shell, SITE, type Tone } from "../_shared/emailKit.ts";
import { duePush, owedPush, type Group, type Note } from "../_shared/push.ts";
import { dueBand, sendAt, type Band, type Queued } from "../_shared/spread.ts";

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-EXPIRING] ${step}${detailsStr}`);
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const formatDate = (date: string) =>
  new Date(ISO_DAY.test(date) ? `${date}T12:00:00-03:00` : date).toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric',
  });
const brl = (v: number) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Dias entre hoje e uma data, no calendário do Brasil (America/Sao_Paulo).
const BR_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const dayNumber = (d: string | Date) => {
  const iso = typeof d === "string" && ISO_DAY.test(d) ? d : BR_DAY.format(new Date(d));
  const [y, m, dd] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, dd) / 86_400_000;
};
const daysFromToday = (d: string | Date) => dayNumber(d) - dayNumber(new Date());

// Próximo vencimento de algo que vence todo mês num dia fixo (due_day). Dia 31 em mês curto cai no último dia.
const nextMonthlyDue = (dueDay: number): { iso: string; days: number } => {
  const [y, m] = BR_DAY.format(new Date()).split("-").map(Number);
  const make = (yy: number, mm: number) => {
    const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    return `${yy}-${String(mm).padStart(2, "0")}-${String(Math.min(Math.max(dueDay, 1), last)).padStart(2, "0")}`;
  };
  let iso = make(y, m);
  if (daysFromToday(iso) < 0) iso = m === 12 ? make(y + 1, 1) : make(y, m + 1);
  return { iso, days: daysFromToday(iso) };
};

const toE164 = (raw: string): string => {
  const trimmed = (raw || "").trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.startsWith("55")) return `+${digits}`;
  return `+55${digits}`;
};

const twilioSend = async (kind: "SMS" | "WhatsApp", to: string, message: string) => {
  const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN");
  const fromNumber = Deno.env.get("TWILIO_PHONE_NUMBER");
  if (!accountSid || !authToken || !fromNumber) {
    logStep(`Twilio credentials not configured, skipping ${kind}`);
    return false;
  }
  const wa = kind === "WhatsApp" ? "whatsapp:" : "";
  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Authorization": "Basic " + btoa(`${accountSid}:${authToken}`) },
      body: new URLSearchParams({ To: `${wa}${toE164(to)}`, From: `${wa}${fromNumber}`, Body: message }),
    });
    if (!response.ok) {
      logStep(`${kind} send failed`, { error: await response.text() });
      return false;
    }
    logStep(`${kind} sent successfully`, { to });
    return true;
  } catch (error) {
    logStep(`${kind} error`, { error: error instanceof Error ? error.message : String(error) });
    return false;
  }
};

// Visual compartilhado (supabase/functions/_shared/emailKit.ts). `tone` escolhe a cor da caixa de destaque.
const TONE: Record<string, Tone> = { '#DBEAFE': 'info', '#FEF3C7': 'warning', '#FEE2E2': 'danger', '#DCFCE7': 'success' };
const page = (name: string, bg: string, body: string, foot: string) => {
  const m = body.match(/<strong>([^<]*)<\/strong>([\s\S]*)/);
  const title = (m ? m[1] : '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const rest = (m ? m[2] : body).replace(/<\/?p[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return shell({
    title: title || 'Lembrete', preheader: rest.replace(/<[^>]+>/g, ''),
    content: `${greeting(name)}${box(TONE[bg] ?? 'info', title, rest)}${p(foot, { muted: true })}${button('Abrir meu painel', `${SITE}/dashboard`)}`,
  });
};

// Nome de quem paga no +Driver, como em src/lib/runs.ts.
const SOURCE: Record<string, string> = {
  uber: 'Uber', '99': '99', indrive: 'inDrive', ifood: 'iFood', rappi: 'Rappi', '99food': '99Food', keeta: 'Keeta', mercadolivre: 'Mercado Livre',
  shopee: 'Shopee', amazon: 'Amazon', loggi: 'Loggi', lalamove: 'Lalamove',
};

const whenText = (days: number) => (days === 0 ? "hoje" : days === 1 ? "amanhã" : `em ${days} dias`);

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendKey = Deno.env.get("RESEND_API_KEY");

    if (!supabaseUrl || !supabaseServiceKey) throw new Error("Missing Supabase environment variables");
    if (!resendKey) throw new Error("RESEND_API_KEY is not set");

    const supabase = createClient(supabaseUrl, supabaseServiceKey, { auth: { persistSession: false } });

    // Só o agendador pode chamar: segredo compartilhado no header x-cron-secret.
    let expected = Deno.env.get("CRON_SECRET");
    if (!expected) {
      const { data: stored } = await supabase.rpc("get_cron_secret");
      expected = (stored as string | null) ?? undefined;
    }
    const cronSecret = req.headers.get("x-cron-secret");
    if (!expected || cronSecret !== expected) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const resend = new Resend(resendKey);

    const defaultReminderDays = [7, 3, 2, 1];
    let totalNotifications = 0;

    const { data: allProfiles } = await supabase.from('profiles').select('id, email, full_name');
    const userProfiles = new Map(allProfiles?.map(p => [p.id, p]) || []);

    const { data: allPrefs } = await supabase.from('user_notification_preferences').select('*');
    const userPrefs = new Map(allPrefs?.map(p => [p.user_id, p]) || []);

    // Quem tem o app no celular. O aviso vai para a fila, com a hora em que deve sair, e a função app-alerts envia.
    const { data: rows } = await supabase.from('push_devices').select('user_id');
    const devices = new Set((rows || []).map((r) => r.user_id as string)), today = BR_DAY.format(new Date()), queue: Queued[] = [];
    const COLUMN: Record<Group, string> = { bills: 'push_bills', subscriptions: 'push_subscriptions', couple: 'push_couple', driver: 'push_driver' };
    const pushTo = (userId: string, group: Group, note: Note, band: Band) => {
      const wanted = userPrefs.get(userId)?.[COLUMN[group]] ?? group !== 'driver';
      if (!devices.has(userId) || !wanted) return 0;
      queue.push({ user_id: userId, key: `${note.tag}:${today}`, note, send_at: sendAt(band, `${userId}:${note.tag}`, today) });
      return 1;
    };

    const getUserPrefs = (userId: string) => {
      const prefs = userPrefs.get(userId);
      return {
        email_enabled: prefs?.email_enabled ?? true,
        sms_enabled: prefs?.sms_enabled ?? false,
        whatsapp_enabled: prefs?.whatsapp_enabled ?? false,
        phone_number: prefs?.phone_number || null,
        reminder_days: (prefs?.reminder_days as number[] | null) || defaultReminderDays,
      };
    };

    const sendNotifications = async (userId: string, subject: string, emailHtml: string, smsMessage: string) => {
      const profile = userProfiles.get(userId);
      if (!profile?.email) return 0;
      const prefs = getUserPrefs(userId);
      let sent = 0;

      if (prefs.email_enabled) {
        try {
          await resend.emails.send({ from: FROM, to: [profile.email], subject, html: emailHtml });
          sent++;
          logStep("Email sent", { email: profile.email });
        } catch (error) {
          logStep("Email failed", { email: profile.email, error: error instanceof Error ? error.message : String(error) });
        }
      }
      if (prefs.sms_enabled && prefs.phone_number && await twilioSend("SMS", prefs.phone_number, smsMessage)) sent++;
      if (prefs.whatsapp_enabled && prefs.phone_number && await twilioSend("WhatsApp", prefs.phone_number, smsMessage)) sent++;
      return sent;
    };

    // Aviso genérico de vencimento: antecipado (dias escolhidos pelo usuário) ou "venceu ontem" (só se allowLate).
    // cancel: a pessoa quer cancelar antes de pagar (o lembrete pede para cancelar, não para pagar).
    type Due = { userId: string; label: string; kind: string; days: number; dateIso: string; value?: number | null; allowLate?: boolean; foot?: string; cancel?: boolean; trial?: boolean; id: string; group?: Group; path: string; paidPath?: string };
    const notifyDue = async (d: Due) => {
      const prefs = getUserPrefs(d.userId);
      const name = userProfiles.get(d.userId)?.full_name || 'Cliente';
      const amount = d.value != null && Number(d.value) > 0 ? ` (${brl(Number(d.value))})` : '';
      if (prefs.reminder_days.includes(d.days) || (d.allowLate && !d.cancel && d.days === -1)) totalNotifications += pushTo(d.userId, d.group ?? 'bills', duePush({ ...d, group: d.group ?? 'bills' }), dueBand(d.days));
      if (d.cancel && prefs.reminder_days.includes(d.days)) {
        const html = page(name, '#FEF3C7',
          `<p style="margin: 0; font-size: 16px;"><strong>✋ Hora de cancelar: ${esc(d.label)}</strong></p>
           <p style="margin: 10px 0 0 0;">Você marcou que ia só testar. A próxima cobrança${amount} é <strong>${whenText(d.days)}</strong> (${formatDate(d.dateIso)}).</p>
           <p style="margin: 5px 0 0 0;">Cancele antes dessa data para não ser cobrado.</p>`,
          'Se resolveu continuar, desmarque essa opção na assinatura dentro do +Ctrl.');
        totalNotifications += await sendNotifications(d.userId,
          `✋ Cancele ${d.label} antes de ${whenText(d.days)}`, html,
          `+Ctrl: você ia só testar ${d.label}. A cobrança${amount} é ${whenText(d.days)} (${formatDate(d.dateIso)}). Cancele antes para não pagar.`);
      } else if (d.cancel) {
        return;
      } else if (prefs.reminder_days.includes(d.days)) {
        const html = page(name, '#DBEAFE',
          `<p style="margin: 0; font-size: 16px;"><strong>🔔 Lembrete de vencimento: ${d.kind}</strong></p>
           <p style="margin: 10px 0 0 0;"><strong>${esc(d.label)}</strong>${amount} vence <strong>${whenText(d.days)}</strong>.</p>
           <p style="margin: 5px 0 0 0;">Data: <strong>${formatDate(d.dateIso)}</strong></p>`,
          d.foot || 'Acesse seu painel para mais detalhes.');
        totalNotifications += await sendNotifications(d.userId,
          `🔔 ${d.label} vence ${whenText(d.days)}`, html,
          `+Ctrl: ${d.label}${amount} vence ${whenText(d.days)} (${formatDate(d.dateIso)}).`);
      } else if (d.allowLate && d.days === -1) {
        const html = page(name, '#FEE2E2',
          `<p style="margin: 0; font-size: 16px;"><strong>❗ ${d.kind} atrasado(a)</strong></p>
           <p style="margin: 10px 0 0 0;"><strong>${esc(d.label)}</strong>${amount} venceu ontem (${formatDate(d.dateIso)}).</p>`,
          'Acesse seu painel para regularizar o pagamento.');
        totalNotifications += await sendNotifications(d.userId,
          `❗ ${d.label} venceu ontem!`, html,
          `+Ctrl: ATENÇÃO! ${d.label}${amount} venceu ontem. Regularize o pagamento.`);
      }
    };

    // 1. +Premium expirando
    logStep("Checking premium subscriptions expiring");
    const { data: premiumSubs } = await supabase
      .from('user_subscriptions').select('user_id, current_period_end, plan, status')
      .in('plan', ['premium', 'basic']).eq('status', 'active').not('current_period_end', 'is', null);

    for (const sub of premiumSubs || []) {
      const days = daysFromToday(sub.current_period_end);
      if (getUserPrefs(sub.user_id).reminder_days.includes(days)) {
        const name = userProfiles.get(sub.user_id)?.full_name || 'Cliente';
        const planName = sub.plan === 'basic' ? '+Essential' : '+Premium';
        totalNotifications += pushTo(sub.user_id, 'subscriptions', duePush({ id: `plano-${sub.user_id}`, label: planName, days, dateIso: BR_DAY.format(new Date(sub.current_period_end)), group: 'subscriptions', path: '/conta/plano' }), dueBand(days));
        const html = page(name, '#FEF3C7',
          `<p style="margin: 0; font-size: 18px;"><strong>⚠️ Atenção!</strong></p>
           <p style="margin: 10px 0 0 0;">Sua assinatura <strong>${planName}</strong> expira em <strong>${days} dia(s)</strong>.</p>
           <p style="margin: 5px 0 0 0;">Data: ${formatDate(sub.current_period_end)}</p>`,
          'Renove agora para continuar aproveitando todos os recursos!');
        totalNotifications += await sendNotifications(sub.user_id,
          `⚠️ Sua assinatura ${planName} expira em ${days} dia(s)`, html,
          `+Ctrl: Sua assinatura ${planName} expira em ${days} dia(s) (${formatDate(sub.current_period_end)}). Renove agora!`);
      }
    }

    // 2. Assinaturas pessoais
    logStep("Checking dashboard subscriptions expiring");
    const { data: personalSubs } = await supabase.from('subscriptions')
      .select('id, user_id, name, value, next_value, plan_to_cancel, trial_end_date, renewal_date').eq('is_active', true);
    for (const s of personalSubs || []) {
      // Em teste grátis, a primeira cobrança é no fim do teste.
      const trialIso = s.trial_end_date ? String(s.trial_end_date).slice(0, 10) : null;
      const dateIso = trialIso && daysFromToday(trialIso) >= 0 ? trialIso : s.renewal_date;
      const changes = s.next_value != null && Number(s.next_value) !== Number(s.value);
      await notifyDue({
        id: s.id, group: 'subscriptions', path: '/assinaturas', userId: s.user_id, label: s.name, kind: 'Assinatura', days: daysFromToday(dateIso), dateIso,
        value: changes ? s.next_value : s.value, allowLate: !s.plan_to_cancel, cancel: !!s.plan_to_cancel, trial: dateIso === trialIso,
        foot: changes ? `O valor muda: passa de ${brl(Number(s.value))} para ${brl(Number(s.next_value))}. Se não quiser continuar nesse preço, cancele antes.` : undefined,
      });
    }

    // 3. Assinaturas compartilhadas (aviso para o responsável)
    logStep("Checking shared subscriptions expiring");
    const { data: sharedSubs } = await supabase.from('shared_subscriptions').select('id, user_id, name, renewal_date').eq('is_active', true);
    for (const s of sharedSubs || []) {
      await notifyDue({ id: s.id, group: 'subscriptions', path: '/divididas', userId: s.user_id, label: `${s.name} (compartilhada)`, kind: 'Assinatura compartilhada', days: daysFromToday(s.renewal_date), dateIso: s.renewal_date,
        foot: 'Como você é o responsável por esta assinatura compartilhada, lembre-se de efetuar o pagamento.' });
    }

    // 4. Faturas de cartão em aberto
    logStep("Checking card bills");
    const { data: bills } = await supabase.from('credit_card_bills').select('id, user_id, card_name, amount, due_date').eq('is_paid', false).not('due_date', 'is', null);
    for (const b of bills || []) {
      await notifyDue({ id: b.id, path: '/cartoes', paidPath: `/cartoes?pagar=${b.id}`, userId: b.user_id, label: `Fatura do ${b.card_name}`, kind: 'Fatura do cartão', days: daysFromToday(b.due_date), dateIso: b.due_date, value: b.amount, allowLate: true });
    }

    // 5. Parcelas de cartão (vencem todo mês no due_day, até a última parcela)
    logStep("Checking card installments");
    const { data: installments } = await supabase.from('card_installments')
      .select('id, user_id, name, card_name, installment_value, total_installments, current_installment, due_day')
      .eq('is_active', true).eq('alert_enabled', true).not('due_day', 'is', null);
    for (const i of installments || []) {
      if (i.current_installment != null && i.total_installments != null && i.current_installment > i.total_installments) continue;
      const next = nextMonthlyDue(i.due_day);
      const parc = i.current_installment && i.total_installments ? ` · parcela ${i.current_installment}/${i.total_installments}` : '';
      await notifyDue({ id: i.id, path: '/cartoes/parcelas', userId: i.user_id, label: `${i.name}${i.card_name ? ` (${i.card_name})` : ''}${parc}`, kind: 'Parcela', days: next.days, dateIso: next.iso, value: i.installment_value });
    }

    // 6. Dívidas que eu devo (com data de pagamento e ainda não pagas)
    logStep("Checking debts");
    const { data: debts } = await supabase.from('debts')
      .select('id, user_id, debt_name, person_name, total_value, is_installment, installment_value, payment_date')
      .eq('type', 'i_owe').eq('is_paid', false).eq('alert_enabled', true).not('payment_date', 'is', null);
    for (const d of debts || []) {
      await notifyDue({ id: d.id, path: '/dividas', userId: d.user_id, label: `Dívida: ${d.debt_name || d.person_name}`, kind: 'Dívida', days: daysFromToday(d.payment_date), dateIso: d.payment_date,
        value: d.is_installment ? d.installment_value : d.total_value, allowLate: true });
    }

    // 7. Empréstimos e financiamentos (parcela mensal no due_day)
    logStep("Checking loans and financings");
    const { data: loans } = await supabase.from('loans').select('id, user_id, name, installment_value, total_installments, paid_installments, due_day').eq('status', 'active').not('due_day', 'is', null);
    for (const l of loans || []) {
      if (l.paid_installments != null && l.total_installments != null && l.paid_installments >= l.total_installments) continue;
      const next = nextMonthlyDue(l.due_day);
      await notifyDue({ id: l.id, path: '/dividas/emprestimos', userId: l.user_id, label: `Empréstimo: ${l.name}`, kind: 'Empréstimo', days: next.days, dateIso: next.iso, value: l.installment_value });
    }
    const { data: financings } = await supabase.from('financings').select('id, user_id, name, installment_value, due_day').eq('status', 'active').eq('alert_enabled', true).not('due_day', 'is', null);
    for (const f of financings || []) {
      const next = nextMonthlyDue(f.due_day);
      await notifyDue({ id: f.id, path: '/dividas/financiamentos', userId: f.user_id, label: `Financiamento: ${f.name}`, kind: 'Financiamento', days: next.days, dateIso: next.iso, value: f.installment_value });
    }

    // 8. +Driver: o que foi trabalhado há uma semana e ainda não caiu. Só para quem ligou, e só no celular.
    const drivers = [...devices].filter((id) => userPrefs.get(id)?.push_driver);
    if (drivers.length) {
      const weekAgo = BR_DAY.format(new Date(Date.now() - 7 * 86_400_000));
      const { data: owed } = await supabase.from('driver_earnings').select('user_id, source, label, amount, driver_days!inner(work_date)')
        .is('received_on', null).eq('driver_days.work_date', weekAgo).in('user_id', drivers);
      const groups = new Map<string, { userId: string; who: string; amount: number }>();
      for (const e of owed || []) {
        const who = e.label || SOURCE[e.source] || 'pagador', key = `${e.user_id}|${who}`;
        const g = groups.get(key) ?? { userId: e.user_id, who, amount: 0 };
        g.amount += Number(e.amount); groups.set(key, g);
      }
      for (const g of groups.values()) totalNotifications += pushTo(g.userId, 'driver', owedPush(g.who, g.amount, 7), 'lunch');
    }

    // Duas contas com a mesma etiqueta no mesmo dia viram um aviso só, como já acontecia no celular.
    const unique = [...new Map(queue.map((q) => [`${q.user_id}|${q.key}`, q])).values()];
    for (let i = 0; i < unique.length; i += 500) {
      const { error } = await supabase.from('push_queue').upsert(unique.slice(i, i + 500), { onConflict: 'user_id,key', ignoreDuplicates: true });
      if (error) logStep('Queue failed', { error: error.message });
    }

    logStep("Function completed", { totalNotifications });
    return new Response(
      JSON.stringify({ success: true, message: `Processed ${totalNotifications} notifications` }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
