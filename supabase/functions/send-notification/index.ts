import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { box, button, FROM, list, shell, SITE } from "../_shared/emailKit.ts";
import { canEmail } from "../_shared/emailGuard.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: unknown) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[SEND-NOTIFICATION] ${step}${detailsStr}`);
};

function escapeHtml(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function sanitizeData(input: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input) return out;
  for (const [k, v] of Object.entries(input)) {
    out[k] = escapeHtml(v);
  }
  return out;
}


type NotificationType = 
  | 'welcome'
  | 'subscription_created'
  | 'subscription_cancelled'
  | 'subscription_expiring'
  | 'password_changed'
  | 'account_deleted'
  | 'payment_reminder'
  | 'trial_started'
  | 'trial_ending'
  | 'trial_ended'
  | 'debt_reminder'
  | 'affiliate_commission'
  | 'affiliate_payout_approved'
  | 'affiliate_payout_rejected'
  | 'share_settled';

interface NotificationRequest {
  type: NotificationType;
  email: string;
  name?: string;
  data?: {
    subscriptionName?: string;
    expirationDate?: string;
    daysRemaining?: number;
    renewalDate?: string;
    trialEndDate?: string;
    debtName?: string;
    debtValue?: string;
    personName?: string;
    debtType?: 'i_owe' | 'they_owe';
    // Affiliate data
    commissionAmount?: string;
    availableDate?: string;
    payoutAmount?: string;
    pixKey?: string;
    affiliateCode?: string;
    notes?: string;
  };
}

// Modelo visual compartilhado (supabase/functions/_shared/emailKit.ts).
const getBaseTemplate = (content: string, preheader: string) => shell({ title: '+Ctrl', preheader, content });

const createButton = (text: string, url: string = `${SITE}/dashboard`) => button(text, url);
const createInfoBox = (_icon: string, title: string, content: string) => box('info', title, content);
const createFeatureList = (features: string[]) => list(features);
const createWarningBox = (_icon: string, title: string, content: string) => box('warning', title, content);
const createDangerBox = (_icon: string, title: string, content: string) => box('danger', title, content);
const createSuccessBox = (_icon: string, title: string, content: string) => box('success', title, content);

const getEmailTemplate = (type: NotificationType, name: string, data?: NotificationRequest['data']): { subject: string; html: string } => {
  const greeting = `<h2 style="margin: 0 0 14px 0; font-size: 22px; line-height: 1.3; font-weight: 700; color: #141414;">Olá, ${name}</h2>`;
  
  const templates: Record<NotificationType, { subject: string; content: string; preheader: string }> = {
    welcome: {
      subject: '🎉 Bem-vindo ao +Ctrl! Sua jornada começa agora',
      preheader: 'Comece a organizar suas assinaturas de forma inteligente',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Que alegria ter você conosco! 🎉 O <strong style="color: #8B5CF6;">+Ctrl</strong> foi criado para simplificar sua vida financeira.
        </p>
        
        ${createSuccessBox('🚀', 'Conta criada com sucesso!', 'Sua conta está pronta. Agora você pode começar a organizar todas as suas assinaturas em um só lugar.')}
        
        <p style="color: #E5E7EB; font-size: 15px; font-weight: 600; margin: 25px 0 15px;">O que você pode fazer agora:</p>
        ${createFeatureList([
          'Cadastrar suas assinaturas (Netflix, Spotify, etc.)',
          'Receber alertas antes dos vencimentos',
          'Acompanhar quanto gasta por mês',
          'Compartilhar assinaturas com amigos e família',
          'Controlar dívidas com o Debto'
        ])}
        
        ${createButton('Acessar Meu Painel')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Qualquer dúvida, estamos sempre à disposição!
        </p>
      `,
    },
    
    subscription_created: {
      subject: '💎 Parabéns! Você agora é +Premium no +Ctrl',
      preheader: 'Aproveite todos os recursos exclusivos do plano +Premium',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Você acaba de desbloquear o melhor do <strong style="color: #8B5CF6;">+Ctrl</strong>! 
          Sua assinatura <strong style="color: #10B981;">+Premium</strong> está ativa.
        </p>
        
        ${createSuccessBox('💎', '+Premium Ativado!', 'Agora você tem acesso completo a todos os recursos exclusivos.')}
        
        <p style="color: #E5E7EB; font-size: 15px; font-weight: 600; margin: 25px 0 15px;">Seus benefícios exclusivos:</p>
        ${createFeatureList([
          'Assinaturas ilimitadas',
          'Relatórios e análises detalhadas',
          'Análise financeira com IA',
          '+Share - Compartilhe assinaturas',
          'Debto - Controle de dívidas',
          'Suporte prioritário 24/7',
          'Tema +Premium exclusivo',
          'Avatar animado (GIF)'
        ])}
        
        ${createButton('Explorar Recursos +Premium')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Obrigado por confiar no +Ctrl! Estamos aqui para ajudar você.
        </p>
      `,
    },
    
    subscription_cancelled: {
      subject: '😢 Sua assinatura +Premium foi cancelada',
      preheader: 'Sentiremos sua falta! Você ainda pode aproveitar até o fim do período',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Recebemos o cancelamento da sua assinatura <strong style="color: #8B5CF6;">+Premium</strong>.
          Sentiremos sua falta! 😢
        </p>
        
        ${createWarningBox('📅', 'Acesso até o fim do período', 'Você ainda pode usar todos os recursos +Premium até a data de expiração do seu plano atual.')}
        
        <p style="color: #E5E7EB; font-size: 15px; margin: 25px 0 15px;">
          Após o período, você voltará para o plano gratuito com:
        </p>
        <ul style="color: #9CA3AF; font-size: 14px; margin-left: 20px; line-height: 2;">
          <li>Até 5 assinaturas cadastradas</li>
          <li>Alertas básicos de vencimento</li>
          <li>Visão geral simplificada</li>
        </ul>
        
        ${createInfoBox('💡', 'Mudou de ideia?', 'Você pode renovar sua assinatura a qualquer momento e recuperar todos os benefícios +Premium instantaneamente!')}
        
        ${createButton('Renovar Assinatura')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Agradecemos por ter feito parte da nossa família +Premium!
        </p>
      `,
    },
    
    subscription_expiring: {
      subject: `⚠️ Sua assinatura expira em ${data?.daysRemaining || 'poucos'} dias`,
      preheader: `Renove agora para não perder seus benefícios +Premium`,
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Sua assinatura <strong style="color: #8B5CF6;">${data?.subscriptionName || '+Premium'}</strong> está chegando ao fim.
        </p>
        
        ${createWarningBox('⏰', `Expira em ${data?.daysRemaining} dia${(data?.daysRemaining || 0) > 1 ? 's' : ''}`, `Data de expiração: ${data?.expirationDate || 'Em breve'}`)}
        
        <p style="color: #E5E7EB; font-size: 15px; margin: 25px 0 15px;">
          Renove agora para continuar aproveitando:
        </p>
        ${createFeatureList([
          'Assinaturas ilimitadas',
          'Análises e relatórios detalhados',
          'Debto e +Share',
          'Suporte prioritário'
        ])}
        
        ${createButton('Renovar Agora')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Não perca acesso aos seus recursos favoritos!
        </p>
      `,
    },
    
    password_changed: {
      subject: '🔐 Senha alterada com sucesso',
      preheader: 'Sua senha foi atualizada. Se não foi você, entre em contato.',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Sua senha foi alterada com sucesso no <strong style="color: #8B5CF6;">+Ctrl</strong>.
        </p>
        
        ${createSuccessBox('✅', 'Alteração realizada!', 'Sua nova senha já está ativa e você pode usá-la para fazer login.')}
        
        ${createDangerBox('🚨', 'Não foi você?', 'Se você não solicitou essa alteração, sua conta pode estar comprometida. Entre em contato conosco imediatamente pelo suporte.')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          <strong>Dicas de segurança:</strong>
        </p>
        <ul style="color: #9CA3AF; font-size: 13px; margin-left: 20px; line-height: 2;">
          <li>Use senhas únicas para cada serviço</li>
          <li>Ative a autenticação em duas etapas (2FA)</li>
          <li>Nunca compartilhe sua senha</li>
        </ul>
        
        ${createButton('Acessar Minha Conta')}
      `,
    },
    
    account_deleted: {
      subject: '👋 Até logo! Sua conta foi excluída',
      preheader: 'Todos os seus dados foram removidos permanentemente',
      content: `
        <h2 style="color: #ffffff; font-size: 24px; font-weight: 600; margin-bottom: 20px;">Até logo, ${name}! 👋</h2>
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Sua conta no <strong style="color: #8B5CF6;">+Ctrl</strong> foi excluída com sucesso.
        </p>
        
        ${createInfoBox('🗑️', 'Dados removidos', 'Todos os seus dados foram permanentemente excluídos de nossos servidores, incluindo:')}
        
        <ul style="color: #9CA3AF; font-size: 14px; margin-left: 20px; line-height: 2;">
          <li>Informações do perfil</li>
          <li>Assinaturas cadastradas</li>
          <li>Assinaturas compartilhadas</li>
          <li>Histórico e preferências</li>
          <li>Dívidas do Debto</li>
        </ul>
        
        ${createInfoBox('💜', 'Sentiremos sua falta!', 'Se mudar de ideia, você sempre pode criar uma nova conta. Estaremos aqui esperando!')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Agradecemos por ter usado o +Ctrl. Desejamos tudo de bom! 🙏
        </p>
      `,
    },
    
    payment_reminder: {
      subject: `🔔 Lembrete: ${data?.subscriptionName} vence em ${data?.daysRemaining} dia${(data?.daysRemaining || 0) > 1 ? 's' : ''}`,
      preheader: `Não esqueça: ${data?.subscriptionName} vence em breve`,
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Este é um lembrete sobre uma assinatura que vence em breve.
        </p>
        
        ${createInfoBox('🔔', 'Lembrete de Pagamento', `
          <strong style="color: #ffffff;">Assinatura:</strong> ${data?.subscriptionName}<br>
          <strong style="color: #ffffff;">Vence em:</strong> ${data?.daysRemaining} dia${(data?.daysRemaining || 0) > 1 ? 's' : ''}<br>
          <strong style="color: #ffffff;">Data:</strong> ${data?.renewalDate || 'Em breve'}
        `)}
        
        <p style="color: #9CA3AF; font-size: 14px; margin: 20px 0;">
          💡 <em>Dica: Verifique se há saldo suficiente para evitar cobranças indesejadas.</em>
        </p>
        
        ${createButton('Ver Detalhes no +Ctrl')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Você pode gerenciar seus alertas nas configurações do +Ctrl.
        </p>
      `,
    },
    
    trial_started: {
      subject: '🎁 Seu período de teste +Premium começou!',
      preheader: 'Aproveite 7 dias grátis de todos os recursos +Premium',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Seu período de teste <strong style="color: #10B981;">+Premium</strong> começou agora! 🎉
        </p>
        
        ${createSuccessBox('🎁', 'Trial +Premium Ativo!', `Você tem acesso completo a todos os recursos +Premium até ${data?.trialEndDate || '7 dias'}. Aproveite!`)}
        
        <p style="color: #E5E7EB; font-size: 15px; font-weight: 600; margin: 25px 0 15px;">Explore agora:</p>
        ${createFeatureList([
          'Cadastre assinaturas ilimitadas',
          'Use o Debto para controlar dívidas',
          'Compartilhe assinaturas com +Share',
          'Veja relatórios e análises detalhadas',
          'Experimente o tema +Premium exclusivo'
        ])}
        
        ${createButton('Começar a Explorar')}
        
        ${createInfoBox('💡', 'Dica', 'Ao final do período de teste, você pode continuar com o +Premium ou voltar ao plano gratuito. Sem compromisso!')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Aproveite ao máximo!
        </p>
      `,
    },
    
    trial_ending: {
      subject: `⏰ Seu trial +Premium termina em ${data?.daysRemaining} dia${(data?.daysRemaining || 0) > 1 ? 's' : ''}`,
      preheader: 'Não perca acesso aos recursos +Premium',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Seu período de teste <strong style="color: #8B5CF6;">+Premium</strong> está chegando ao fim.
        </p>
        
        ${createWarningBox('⏰', `Termina em ${data?.daysRemaining} dia${(data?.daysRemaining || 0) > 1 ? 's' : ''}`, `Data: ${data?.trialEndDate || 'Em breve'}`)}
        
        <p style="color: #E5E7EB; font-size: 15px; margin: 25px 0 15px;">
          Gostou do +Premium? Continue aproveitando:
        </p>
        ${createFeatureList([
          'Assinaturas ilimitadas',
          'Debto e +Share',
          'Relatórios avançados',
          'Suporte prioritário'
        ])}
        
        ${createButton('Assinar +Premium Agora')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Não perca seus recursos favoritos!
        </p>
      `,
    },
    
    trial_ended: {
      subject: '📋 Seu período de teste terminou',
      preheader: 'Obrigado por experimentar o +Premium! Veja como continuar',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Seu período de teste <strong style="color: #8B5CF6;">+Premium</strong> chegou ao fim.
        </p>
        
        ${createInfoBox('📋', 'Trial Finalizado', 'Sua conta agora está no plano gratuito. Você ainda pode usar o +Ctrl com recursos básicos.')}
        
        <p style="color: #E5E7EB; font-size: 15px; margin: 25px 0 15px;">
          No plano gratuito você tem:
        </p>
        <ul style="color: #9CA3AF; font-size: 14px; margin-left: 20px; line-height: 2;">
          <li>Até 5 assinaturas cadastradas</li>
          <li>Alertas básicos de vencimento</li>
          <li>Visão geral simplificada</li>
        </ul>
        
        ${createSuccessBox('💎', 'Quer voltar ao +Premium?', 'Assine agora e recupere todos os recursos que você experimentou!')}
        
        ${createButton('Assinar +Premium')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Obrigado por experimentar o +Ctrl +Premium!
        </p>
      `,
    },
    
    debt_reminder: {
      subject: `💰 Lembrete de dívida: ${data?.debtName || 'Pagamento'}`,
      preheader: `${data?.debtType === 'i_owe' ? 'Você deve' : 'Te devem'}: ${data?.debtValue}`,
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Este é um lembrete sobre uma dívida registrada no <strong style="color: #8B5CF6;">Debto</strong>.
        </p>
        
        ${data?.debtType === 'i_owe' 
          ? createWarningBox('💸', 'Você deve', `
              <strong style="color: #ffffff;">Para:</strong> ${data?.personName}<br>
              <strong style="color: #ffffff;">Dívida:</strong> ${data?.debtName}<br>
              <strong style="color: #ffffff;">Valor:</strong> ${data?.debtValue}<br>
              <strong style="color: #ffffff;">Vence em:</strong> ${data?.daysRemaining} dia${(data?.daysRemaining || 0) > 1 ? 's' : ''}
            `)
          : createInfoBox('💰', 'Te devem', `
              <strong style="color: #ffffff;">De:</strong> ${data?.personName}<br>
              <strong style="color: #ffffff;">Dívida:</strong> ${data?.debtName}<br>
              <strong style="color: #ffffff;">Valor:</strong> ${data?.debtValue}<br>
              <strong style="color: #ffffff;">Vence em:</strong> ${data?.daysRemaining} dia${(data?.daysRemaining || 0) > 1 ? 's' : ''}
            `)
        }
        
        ${createButton('Ver no Debto')}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Mantenha suas finanças organizadas com o +Ctrl!
        </p>
      `,
    },
    
    affiliate_commission: {
      subject: `🎉 Nova comissão de ${data?.commissionAmount} - Programa CTRL 20`,
      preheader: 'Você acabou de receber uma nova comissão de afiliado!',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Ótimas notícias! Você acabou de receber uma <strong style="color: #10B981;">nova comissão</strong> no programa de afiliados <strong style="color: #8B5CF6;">CTRL 20</strong>! 🎉
        </p>
        
        ${createSuccessBox('💰', 'Nova Comissão Recebida!', `
          <strong style="color: #ffffff;">Valor:</strong> ${data?.commissionAmount}<br>
          <strong style="color: #ffffff;">Código:</strong> ${data?.affiliateCode}<br>
          <strong style="color: #ffffff;">Disponível em:</strong> ${data?.availableDate}
        `)}
        
        ${createInfoBox('⏰', 'Período de Carência', 'As comissões ficam disponíveis para saque após 14 dias, garantindo que não haja estornos ou cancelamentos.')}
        
        <p style="color: #E5E7EB; font-size: 15px; margin: 25px 0 15px;">
          Continue compartilhando seu link de afiliado para ganhar mais!
        </p>
        
        ${createButton('Ver Meu Painel de Afiliado', `${SITE}/affiliate`)}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Obrigado por fazer parte do CTRL 20!
        </p>
      `,
    },
    
    affiliate_payout_approved: {
      subject: `✅ Saque de ${data?.payoutAmount} aprovado! - Programa CTRL 20`,
      preheader: 'Seu saque foi aprovado e o pagamento será realizado em breve!',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Excelente notícia! Seu pedido de saque foi <strong style="color: #10B981;">aprovado</strong>! 🎉
        </p>
        
        ${createSuccessBox('✅', 'Saque Aprovado!', `
          <strong style="color: #ffffff;">Valor:</strong> ${data?.payoutAmount}<br>
          <strong style="color: #ffffff;">Chave PIX:</strong> ${data?.pixKey}<br>
          <strong style="color: #ffffff;">Status:</strong> Pago
        `)}
        
        <p style="color: #D1D5DB; font-size: 15px; margin: 20px 0;">
          O pagamento foi enviado para a chave PIX informada. Confira sua conta bancária!
        </p>
        
        ${data?.notes ? createInfoBox('📝', 'Observações', data.notes) : ''}
        
        ${createButton('Ver Histórico de Saques', `${SITE}/affiliate`)}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Continue indicando e ganhando comissões!
        </p>
      `,
    },
    
    share_settled: {
      subject: `✅ ${data?.subscriptionName || 'Assinatura'} está paga`,
      preheader: 'Todo mundo da divisão já pagou a sua parte',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Todo mundo da divisão de <strong style="color: #8B5CF6;">${data?.subscriptionName || 'uma assinatura'}</strong> já pagou a sua parte deste mês.
        </p>
        ${createSuccessBox('✅', 'Assinatura paga', 'O mês está acertado. Você não precisa fazer mais nada.')}
        ${createButton('Ver a divisão', `${SITE}/divididas`)}
      `,
    },
    affiliate_payout_rejected: {
      subject: `❌ Saque não aprovado - Programa CTRL 20`,
      preheader: 'Seu pedido de saque não foi aprovado. Veja os detalhes.',
      content: `
        ${greeting}
        <p style="color: #D1D5DB; font-size: 16px; margin-bottom: 20px;">
          Infelizmente, seu pedido de saque <strong style="color: #F87171;">não foi aprovado</strong>.
        </p>
        
        ${createDangerBox('❌', 'Saque Não Aprovado', `
          <strong style="color: #ffffff;">Valor solicitado:</strong> ${data?.payoutAmount}<br>
          <strong style="color: #ffffff;">Chave PIX:</strong> ${data?.pixKey}
        `)}
        
        ${data?.notes ? createWarningBox('📝', 'Motivo', data.notes) : createWarningBox('📝', 'Motivo', 'Entre em contato com nosso suporte para mais informações.')}
        
        <p style="color: #D1D5DB; font-size: 15px; margin: 20px 0;">
          Se você acredita que houve um engano ou precisa de mais informações, entre em contato com nosso suporte.
        </p>
        
        ${createButton('Entrar em Contato', `${SITE}/support`)}
        
        <p style="color: #9CA3AF; font-size: 14px; margin-top: 30px;">
          Estamos aqui para ajudar!
        </p>
      `,
    },
  };

  const template = templates[type];
  return {
    subject: template.subject,
    html: getBaseTemplate(template.content, template.preheader),
  };
};

// Chamada do banco (pg_net, +Share): o mesmo segredo do agendador, no header x-cron-secret.
const cronCall = async (req: Request) => {
  const got = req.headers.get('x-cron-secret');
  if (!got) return false;
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  let expected = Deno.env.get('CRON_SECRET');
  if (!expected) expected = ((await admin.rpc('get_cron_secret')).data as string | null) ?? undefined;
  return !!expected && got === expected;
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    // Require authentication to prevent abuse/phishing.
    // Accept either a valid user JWT or the service-role key (for internal callers
    // like Stripe/affiliate webhooks).
    const fromCron = await cronCall(req);
    const authHeader = req.headers.get('Authorization');
    if (!fromCron && !authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = (authHeader ?? '').replace('Bearer ', '');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const isServiceRole = !!serviceRoleKey && token === serviceRoleKey;

    let trusted = isServiceRole || fromCron;
    let caller: string | undefined;

    if (!isServiceRole && !fromCron) {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
      const supabaseClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
      if (claimsError || !claimsData?.claims) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      caller = claimsData.claims.email as string | undefined;
      const { data: isAdmin } = await supabaseClient.rpc('has_role', { _user_id: claimsData.claims.sub, _role: 'admin' });
      trusted = isAdmin === true;
    }


    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) throw new Error("RESEND_API_KEY is not set");

    const resend = new Resend(resendKey);
    const raw: NotificationRequest = await req.json();
    const { type, email } = raw;

    logStep("Notification request", { type });

    if (!type || !email) {
      throw new Error("Missing required fields: type and email");
    }

    if (!canEmail({ trusted, caller, to: email })) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Sanitize all user-controlled fields before they enter HTML templates
    const safeName = escapeHtml(raw.name || 'Cliente');
    const safeData = sanitizeData(raw.data as Record<string, unknown> | undefined);

    const template = getEmailTemplate(type, safeName, safeData as NotificationRequest['data']);

    const { error } = await resend.emails.send({
      from: FROM,
      to: [email],
      subject: template.subject,
      html: template.html,
    });

    if (error) {
      logStep("Email send error", { error });
      throw new Error(`Failed to send email: ${error.message}`);
    }

    logStep("Email sent successfully", { type });

    return new Response(
      JSON.stringify({ success: true, message: "Notification sent" }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
