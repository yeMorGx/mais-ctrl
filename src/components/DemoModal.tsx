import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { CreditCard, Bell, TrendingUp, ArrowRight, BarChart3, Calendar, Share2, Play } from "lucide-react";
import { useState } from "react";

interface DemoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const DemoModal = ({ open, onOpenChange }: DemoModalProps) => {
  const [showVideo, setShowVideo] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            +Ctrl demo
          </DialogTitle>
          <DialogDescription className="text-base">
            See how you can take full control of your subscriptions
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Video Demo */}
          <div className="rounded-lg border border-primary/30 overflow-hidden bg-linear-to-br from-primary/5 to-secondary/5">
            {!showVideo ? (
              <div 
                className="aspect-video bg-linear-to-br from-primary/20 to-secondary/20 flex items-center justify-center cursor-pointer group relative overflow-hidden"
                onClick={() => setShowVideo(true)}
              >
                <div className="absolute inset-0 bg-linear-to-t from-background/80 to-transparent" />
                <div className="relative z-10 text-center space-y-4">
                  <div className="w-20 h-20 mx-auto bg-gradient-primary rounded-full flex items-center justify-center group-hover:scale-110 transition-transform shadow-glow">
                    <Play className="w-10 h-10 text-primary-foreground ml-1" />
                  </div>
                  <div>
                    <p className="text-xl font-bold mb-2">Watch the full demo</p>
                    <p className="text-sm text-muted-foreground">
                      See every feature in action (2 min)
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="aspect-video bg-background">
                <iframe
                  className="w-full h-full"
                  src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1"
                  title="+Ctrl demo"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
          </div>
          {/* Feature 1 */}
          <div className="flex gap-4 items-start p-4 rounded-lg border border-primary/20 bg-linear-to-r from-primary/5 to-transparent">
            <div className="w-12 h-12 bg-gradient-primary rounded-xl flex items-center justify-center shrink-0">
              <CreditCard className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">Gerencie todas as suas assinaturas</h3>
              <p className="text-muted-foreground">
                Add Netflix, Spotify, Amazon Prime and all your subscriptions in one place. 
                Track amounts, renewal dates and much more.
              </p>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="flex gap-4 items-start p-4 rounded-lg border border-primary/20 bg-linear-to-r from-primary/5 to-transparent">
            <div className="w-12 h-12 bg-gradient-primary rounded-xl flex items-center justify-center shrink-0">
              <Bell className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">Receba alertas inteligentes</h3>
              <p className="text-muted-foreground">
                Get notified before charges, and never get caught off guard again. 
                Configure alertas personalizados para cada assinatura.
              </p>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="flex gap-4 items-start p-4 rounded-lg border border-primary/20 bg-linear-to-r from-primary/5 to-transparent">
            <div className="w-12 h-12 bg-gradient-primary rounded-xl flex items-center justify-center shrink-0">
              <BarChart3 className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">Visualize seus gastos</h3>
              <p className="text-muted-foreground">
                Gráficos interativos mostram onde seu dinheiro está indo. 
                Spot savings opportunities and make informed decisions.
              </p>
            </div>
          </div>

          {/* Feature 4 */}
          <div className="flex gap-4 items-start p-4 rounded-lg border border-primary/20 bg-linear-to-r from-primary/5 to-transparent">
            <div className="w-12 h-12 bg-gradient-primary rounded-xl flex items-center justify-center shrink-0">
              <Calendar className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">Calendário de pagamentos</h3>
              <p className="text-muted-foreground">
                Veja todos os seus pagamentos futuros em um calendário visual. 
                Plan your budget ahead of time.
              </p>
            </div>
          </div>

          {/* Feature 5 - Premium */}
          <div className="flex gap-4 items-start p-4 rounded-lg border border-primary/50 bg-gradient-primary/10">
            <div className="w-12 h-12 bg-gradient-primary rounded-xl flex items-center justify-center shrink-0">
              <Share2 className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                +Share: Divida assinaturas
                <span className="text-xs bg-gradient-primary text-primary-foreground px-2 py-1 rounded-full">
                  Premium
                </span>
              </h3>
              <p className="text-muted-foreground">
                Split subscriptions with friends and family. +Ctrl calculates automatically 
                quanto cada pessoa deve pagar e envia lembretes.
              </p>
            </div>
          </div>

          {/* Screenshot Placeholder */}
          <div className="rounded-lg border border-border overflow-hidden bg-linear-to-br from-primary/5 to-secondary/5 p-8">
            <div className="aspect-video bg-linear-to-br from-primary/10 to-secondary/10 rounded-lg flex items-center justify-center">
              <div className="text-center space-y-4">
                <TrendingUp className="w-16 h-16 mx-auto text-primary" />
                <p className="text-lg font-medium">Interface intuitiva e moderna</p>
                <p className="text-sm text-muted-foreground max-w-md">
                  Full dashboard with real-time views of your spending
                </p>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Link to="/comecar" className="flex-1">
              <Button 
                variant="gradient" 
                size="lg" 
                className="w-full group"
                onClick={() => onOpenChange(false)}
              >
                Start for free
                <ArrowRight className="group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link to="/pricing" className="flex-1">
              <Button 
                variant="outline" 
                size="lg" 
                className="w-full"
                onClick={() => onOpenChange(false)}
              >
                Ver planos
              </Button>
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
