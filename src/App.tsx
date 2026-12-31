import { DemoGuard } from "@/demo/DemoGuard";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { DevelopmentBanner } from "@/components/DevelopmentBanner";
import { FeedbackWidget } from "@/components/FeedbackWidget";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import { PANEL_ROUTES } from "@/components/dashboard/shell/sections";
import Pricing from "./pages/Pricing";
import Support from "./pages/Support";
import AdminPanel from "./pages/AdminPanel";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Cookies from "./pages/Cookies";
import { CookieBanner } from "@/components/legal/CookieBanner";
import ShareInvite from "./pages/ShareInvite";
import Invite from "./pages/Invite";
import Changelog from "./pages/Changelog";
import Affiliates from "./pages/Affiliates";
import Affiliate from "./pages/Affiliate";
import NotFound from "./pages/NotFound";
import Download from "./pages/Download";
import PremiumLink from "./pages/PremiumLink";
import { PremiumLinkLayer } from "@/components/PremiumLinkLayer";
import { lazy, Suspense } from "react";
// Prévia dos componentes só em desenvolvimento (não entra no build de produção)
const UiPreview = import.meta.env.DEV ? lazy(() => import("./pages/UiPreview")) : null;
// Tela cheia e pesada, aberta uma vez por ano: fica fora do pacote principal.
const Recap = lazy(() => import("./pages/Recap"));
import { FinishSignup } from "./components/auth/FinishSignup";
import { NativeBridge } from "./components/NativeBridge";
import { UpdateBar } from "./components/phone/UpdateBar";
import { AppThemeScope } from "./components/AppThemeScope";
import { I18nProvider } from "@heroui/react";
import { ConfirmProvider } from "./components/hero/ConfirmDialog";
import { AppContextMenu } from "./components/hero/AppContextMenu";
import { ShareInto } from "./components/ShareInto";
import { PointerEventsGuard } from "./components/hero/PointerEventsGuard";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <TooltipProvider>
        <I18nProvider locale="pt-BR">
        <ConfirmProvider>
        <BrowserRouter>
          <NativeBridge />
          <FinishSignup />
          <AppThemeScope />
          <AppContextMenu />
          <PointerEventsGuard />
          <DevelopmentBanner />
          <DemoGuard />
          <PremiumLinkLayer />
          <Toaster />
          <Sonner />
          <FeedbackWidget />
          <UpdateBar />
          <CookieBanner />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/comecar" element={<Onboarding />} />
            {/* Cada tela do painel tem o seu endereço; trocar de tela não recria o painel. */}
            {PANEL_ROUTES.map((path) => <Route key={path} path={path} element={<Dashboard />} />)}
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/support" element={<Support />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/cookies" element={<Cookies />} />
            <Route path="/share/invite/:subscriptionId" element={<ShareInvite />} />
            <Route path="/invite" element={<Invite />} />
            <Route path="/convite/:token" element={<Invite />} />
            {UiPreview && <Route path="/__ui" element={<Suspense fallback={null}><UiPreview /></Suspense>} />}
            <Route path="/changelog" element={<Changelog />} />
            <Route path="/affiliates" element={<Affiliates />} />
            <Route path="/affiliate" element={<Affiliate />} />
            <Route path="/compartilhar" element={<ShareInto />} />
            <Route path="/demo/compartilhar" element={<ShareInto />} />
            <Route path="/download" element={<Download />} />
            <Route path="/recap" element={<Suspense fallback={<div className="fixed inset-0 bg-[#0A0A0A]" />}><Recap /></Suspense>} />
            <Route path="/premium/:code" element={<PremiumLink />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        </ConfirmProvider>
        </I18nProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
