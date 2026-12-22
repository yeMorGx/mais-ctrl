import { AlertTriangle, X, MessageCircle } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { pathTo, placeOf } from "@/components/dashboard/shell/sections";
import { isDemo } from "@/demo/install";

const HIDE_KEY = "maisctrl:hide-dev-banner";

export const DevelopmentBanner = () => {
  const [isVisible, setIsVisible] = useState(() => {
    try { return localStorage.getItem(HIDE_KEY) !== "1"; } catch { return true; }
  });
  const hideForever = () => {
    try { localStorage.setItem(HIDE_KEY, "1"); } catch { /* sem storage: só fecha */ }
    setIsVisible(false);
  };
  const location = useLocation();
  const inPanel = !isDemo && !!placeOf(location.pathname);
  const bannerRef = useRef<HTMLDivElement>(null);

  // Fetch site settings to check if banner should be shown
  const { data: bannerSetting } = useQuery({
    queryKey: ['site-settings', 'show_development_banner'],
    enabled: inPanel,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'show_development_banner')
        .maybeSingle();
      
      if (error) return { enabled: true }; // Default to showing banner
      return (data?.value as { enabled: boolean } | undefined) ?? { enabled: true };
    }
  });

  // Don't show on landing page (/) or if setting is disabled
  // a faixa é só pra quem está dentro do app (painel), nunca no site público
  const isLandingPage = !inPanel;
  const isEnabled = bannerSetting?.enabled !== false;
  const shouldRender = isVisible && !isLandingPage && isEnabled;

  useLayoutEffect(() => {
    const root = document.documentElement;

    if (!shouldRender) {
      root.style.setProperty('--development-banner-height', '0px');
      return;
    }

    const updateHeight = () => {
      root.style.setProperty(
        '--development-banner-height',
        `${bannerRef.current?.offsetHeight ?? 0}px`,
      );
    };

    updateHeight();

    const bannerElement = bannerRef.current;
    const resizeObserver = bannerElement ? new ResizeObserver(updateHeight) : null;
    resizeObserver?.observe(bannerElement);

    return () => {
      resizeObserver?.disconnect();
      root.style.setProperty('--development-banner-height', '0px');
    };
  }, [shouldRender]);

  if (!isVisible || isLandingPage || !isEnabled) return null;

  return (
    <div ref={bannerRef} className="relative z-50 bg-primary px-4 py-2.5 text-primary-foreground">
      <div className="mx-auto flex items-center justify-center gap-3 px-8 text-sm">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span className="text-center">
          <strong>Site em desenvolvimento constante.</strong>{" "}
          Encontrou um bug?{" "}
          <Link 
            to={pathTo("account", "help")}
            className="underline underline-offset-2 hover:no-underline font-semibold inline-flex items-center gap-1"
          >
            Entre em contato
            <MessageCircle className="w-3.5 h-3.5" />
          </Link>
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Fechar aviso"
              className="absolute right-2 top-1/2 h-6 w-6 -translate-y-1/2 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
            >
              <X className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setIsVisible(false)}>Fechar só desta vez</DropdownMenuItem>
            <DropdownMenuItem onSelect={hideForever}>Não exibir novamente</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};
