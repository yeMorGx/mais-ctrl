import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { Logo } from "@/components/Logo";
import { Link } from "react-router-dom";
import { 
  Users, 
  Share2, 
  Wallet, 
  DollarSign, 
  Bell, 
  LayoutList, 
  Brain,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Calendar,
  CreditCard,
  ShieldCheck,
  Zap
} from "lucide-react";

const Affiliates = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navigation />
      
      {/* Hero Section */}
      <section className="pt-24 pb-16 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-br from-primary/10 via-transparent to-secondary/10" />
        <div className="container mx-auto max-w-5xl relative z-10">
          <div className="text-center space-y-6">
            <Badge variant="secondary" className="px-4 py-2 text-sm font-medium">
              <Sparkles className="w-4 h-4 mr-2" />
              CTRL 20 Program
            </Badge>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-black leading-[0.95]">
              Earn <span className="bg-gradient-primary bg-clip-text text-transparent">20% EVERY MONTH</span>
              <br />by referring MaisCtrl
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Help people organize their bills and earn recurring commission for as long as they keep using the platform.
            </p>
            
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <span className="font-medium">No upfront cost. No inventory. No get-rich-quick promises.</span>
            </div>
            
            <Link to="/affiliate">
              <Button size="xl" variant="gradient" className="mt-4">
                I want to be an affiliate
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Sub-hero - Proof Points */}
      <section className="py-12 px-4 bg-muted/30 backdrop-blur-xl">
        <div className="container mx-auto max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="glass-panel kinetic-card border-0">
              <CardContent className="p-6 text-center">
                <DollarSign className="w-10 h-10 mx-auto mb-3 text-primary" />
                <h3 className="font-bold text-lg">Affordable plans</h3>
                <p className="text-sm text-muted-foreground">Easy to sell to anyone</p>
              </CardContent>
            </Card>
            
            <Card className="glass-panel kinetic-card border-0">
              <CardContent className="p-6 text-center">
                <TrendingUp className="w-10 h-10 mx-auto mb-3 text-primary" />
                <h3 className="font-bold text-lg">Recurring commission</h3>
                <p className="text-sm text-muted-foreground">You earn for as long as the customer stays</p>
              </CardContent>
            </Card>
            
            <Card className="glass-panel kinetic-card border-0">
              <CardContent className="p-6 text-center">
                <Zap className="w-10 h-10 mx-auto mb-3 text-primary" />
                <h3 className="font-bold text-lg">Payouts via PIX</h3>
                <p className="text-sm text-muted-foreground">Fast, no paperwork</p>
              </CardContent>
            </Card>
          </div>
          
          <p className="text-center text-muted-foreground max-w-2xl mx-auto">
            MaisCtrl is a simple tool for people who live stretched by bills and need real control over their money.
          </p>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-5xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            How it works
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-2xl font-black text-primary">1</span>
              </div>
              <h3 className="text-xl font-bold">Sign up</h3>
              <p className="text-muted-foreground">
                Create your affiliate account and get your personal link.
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-2xl font-black text-primary">2</span>
              </div>
              <h3 className="text-xl font-bold">Share</h3>
              <p className="text-muted-foreground">
                Recommend MaisCtrl to friends, followers, or clients who need to organize their bills.
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-2xl font-black text-primary">3</span>
              </div>
              <h3 className="text-xl font-bold">Earn every month</h3>
              <p className="text-muted-foreground">
                When someone subscribes, you get 20% recurring for as long as they keep using it.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Earnings Example */}
      <section className="py-16 px-4 bg-linear-to-br from-primary/5 to-accent/5">
        <div className="container mx-auto max-w-5xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
            What you can earn
          </h2>
          <p className="text-center text-muted-foreground mb-12">Approximate amounts</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-2 border-primary/20 hover:border-primary/40 transition-colors">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-black text-primary mb-2">~R$ 60</div>
                <div className="text-lg font-medium mb-2">/month</div>
                <p className="text-muted-foreground">10 people on the monthly plan</p>
              </CardContent>
            </Card>
            
            <Card className="border-2 border-primary/20 hover:border-primary/40 transition-colors">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-black text-primary mb-2">~R$ 360</div>
                <div className="text-lg font-medium mb-2">in commission</div>
                <p className="text-muted-foreground">10 people on the annual plan</p>
              </CardContent>
            </Card>
            
            <Card className="border-2 border-primary/40 bg-primary/5">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-black text-primary mb-2">50+</div>
                <div className="text-lg font-medium mb-2">active people</div>
                <p className="text-muted-foreground">= recurring monthly income</p>
              </CardContent>
            </Card>
          </div>
          
          <p className="text-center text-muted-foreground mt-8 font-medium">
            ⏳ The longer the customer stays, the more you earn.
          </p>
        </div>
      </section>

      {/* Plans Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-4xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
            MaisCtrl plans
          </h2>
          <p className="text-center text-muted-foreground mb-12">Easy to sell</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="border-2">
              <CardContent className="p-8">
                <h3 className="text-xl font-bold mb-4">Monthly plan</h3>
                <div className="text-4xl font-black mb-2">R$ 29,90</div>
                <p className="text-muted-foreground mb-6">/ month</p>
                <Badge variant="secondary" className="text-sm">
                  <Wallet className="w-4 h-4 mr-1" />
                  Commission: R$ 5.98/month
                </Badge>
              </CardContent>
            </Card>
            
            <Card className="border-2 border-primary relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-primary text-primary-foreground px-4 py-1 text-sm font-medium">
                Best seller
              </div>
              <CardContent className="p-8">
                <h3 className="text-xl font-bold mb-4">Annual plan</h3>
                <div className="text-4xl font-black mb-1">R$ 179,90</div>
                <p className="text-muted-foreground mb-2">/ year</p>
                <p className="text-sm text-muted-foreground mb-4">Works out to R$ 14.99 / month</p>
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  <span className="text-sm">3-day free trial</span>
                </div>
                <Badge variant="default" className="text-sm">
                  <Wallet className="w-4 h-4 mr-1" />
                  Commission: R$ 35.98
                </Badge>
              </CardContent>
            </Card>
          </div>
          
          <p className="text-center mt-8 font-medium text-primary">
            👉 20% commission on both plans
          </p>
        </div>
      </section>

      {/* Why it Converts */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="container mx-auto max-w-5xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            Why MaisCtrl converts
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            <div className="flex items-start gap-4 p-4 rounded-lg bg-card">
              <LayoutList className="w-6 h-6 text-primary shrink-0 mt-1" />
              <div>
                <h3 className="font-bold mb-1">Organized bill list</h3>
                <p className="text-muted-foreground text-sm">Sorted by due date, so no bill gets missed</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4 p-4 rounded-lg bg-card">
              <Bell className="w-6 h-6 text-primary shrink-0 mt-1" />
              <div>
                <h3 className="font-bold mb-1">Smart alerts</h3>
                <p className="text-muted-foreground text-sm">Before a bill is due</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4 p-4 rounded-lg bg-card">
              <DollarSign className="w-6 h-6 text-primary shrink-0 mt-1" />
              <div>
                <h3 className="font-bold mb-1">A clear view of the month</h3>
                <p className="text-muted-foreground text-sm">No complicated spreadsheets</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4 p-4 rounded-lg bg-card">
              <Brain className="w-6 h-6 text-primary shrink-0 mt-1" />
              <div>
                <h3 className="font-bold mb-1">Built for real life</h3>
                <p className="text-muted-foreground text-sm">For people who need real control</p>
              </div>
            </div>
          </div>
          
          <Card className="border-0 bg-primary/5">
            <CardContent className="p-6 text-center">
              <p className="text-lg font-medium">
                MaisCtrl doesn't tell you to stop spending.
                <br />
                <span className="text-primary font-bold">It shows you where your money is going.</span>
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Target Audience */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-4xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            Who is this program for?
          </h2>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              "Content creators",
              "Students",
              "First job / salaried employees",
              "Freelancers and self-employed",
              "Personal finance educators",
              "Creators who talk about adult life"
            ].map((audience, index) => (
              <div key={index} className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                <span className="font-medium text-sm md:text-base">{audience}</span>
              </div>
            ))}
          </div>
          
          <Card className="mt-8 border-0 bg-linear-to-r from-primary/10 to-accent/10">
            <CardContent className="p-6 text-center">
              <p className="text-lg">
                If you know someone who lives in fear of their next bill,
                <br />
                <span className="font-bold">you already know how to sell MaisCtrl.</span>
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Payment Rules */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="container mx-auto max-w-4xl">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            Payouts and rules
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-4 p-4 rounded-lg bg-card">
              <DollarSign className="w-6 h-6 text-primary" />
              <div>
                <span className="font-medium">Commission:</span>
                <span className="ml-2 text-muted-foreground">20% recurring</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 rounded-lg bg-card">
              <Calendar className="w-6 h-6 text-primary" />
              <div>
                <span className="font-medium">Release:</span>
                <span className="ml-2 text-muted-foreground">after 14 days</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 rounded-lg bg-card">
              <Wallet className="w-6 h-6 text-primary" />
              <div>
                <span className="font-medium">Minimum payout:</span>
                <span className="ml-2 text-muted-foreground">R$ 50</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 rounded-lg bg-card">
              <CreditCard className="w-6 h-6 text-primary" />
              <div>
                <span className="font-medium">Payment:</span>
                <span className="ml-2 text-muted-foreground">via PIX</span>
              </div>
            </div>
          </div>
          
          <div className="mt-8 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
            <p className="text-center text-sm">
              ❌ No spam, fraud, or self-referrals
            </p>
          </div>
          
          <p className="text-center mt-6 text-muted-foreground">
            A straightforward, transparent program.
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-4 bg-linear-to-br from-primary/10 via-background to-accent/10">
        <div className="container mx-auto max-w-3xl text-center">
          <Badge variant="default" className="mb-6 px-4 py-2">
            <Sparkles className="w-4 h-4 mr-2" />
            CTRL 20
          </Badge>
          
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-black mb-6">
            Join <span className="bg-gradient-primary bg-clip-text text-transparent">CTRL 20</span>
          </h2>
          
          <p className="text-lg text-muted-foreground mb-8">
            Earn money by helping people get control of their finances.
          </p>
          
          <Link to="/affiliate">
            <Button size="xl" variant="gradient" className="shadow-glow">
              I want to be an affiliate agora
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border">
        <div className="container mx-auto max-w-5xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <Logo size="sm" linkTo="/" />
            <p className="text-sm text-muted-foreground">
              © 2025 +Ctrl. All rights reserved.
            </p>
            <div className="flex gap-4 text-sm text-muted-foreground">
              <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
              <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Affiliates;
