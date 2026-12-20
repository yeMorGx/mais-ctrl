import { useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { getAuthRedirectUrl } from "@/lib/authRedirect";

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, fullName: string, next = "/dashboard", extra: Record<string, unknown> = {}) => {
    try {
      // o link de confirmação do e-mail volta pra onde a pessoa ia (ex.: um convite)
      const redirectUrl = getAuthRedirectUrl(next);
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName,
            // respostas do onboarding ficam no perfil de login, pra personalizar o painel depois
            ...extra,
          }
        }
      });

      if (error) throw error;

      // Send welcome notification
      try {
        await supabase.functions.invoke('send-notification', {
          body: {
            type: 'welcome',
            email: email,
            name: fullName,
          }
        });
      } catch (notifError) {
        console.error('Failed to send welcome notification:', notifError);
      }

      // sem sessão = o Supabase exige confirmar o e-mail antes de entrar; quem chamou mostra o aviso
      if (!data.session) return { data, error: null, needsConfirmation: true };

      navigate(next);
      return { data, error: null, needsConfirmation: false };
    } catch (error: any) {
      toast({
        title: "Could not create account",
        description: error.message,
        variant: "destructive",
      });
      return { data: null, error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast({
        title: "Login realizado!",
        description: "Bem-vindo de volta ao +Ctrl",
      });

      // quem chamou decide pra onde ir (o /auth respeita ?redirect=)
      return { data, error: null };
    } catch (error: any) {
      // a tela de login mostra o erro no próprio formulário
      return { data: null, error };
    }
  };

  const signOut = async () => {
    try {
      // Remove premium theme on logout
      document.body.classList.remove('premium-theme');
      
      const { error } = await supabase.auth.signOut();
      
      // Ignorar erros de sessão não encontrada (já está deslogado)
      if (error && !error.message.includes('session_not_found') && !error.message.includes('Session not found')) {
        throw error;
      }

      toast({
        title: "Logout realizado",
        description: "Até a próxima!",
      });

      navigate("/");
    } catch (error: any) {
      // Só mostrar erro se não for relacionado a sessão
      if (!error.message?.includes('session') && !error.message?.includes('Session')) {
        toast({
          title: "Could not log out",
          description: error.message,
          variant: "destructive",
        });
      } else {
        // Se for erro de sessão, apenas redirecionar
        navigate("/");
      }
    }
  };

  return {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
  };
};
