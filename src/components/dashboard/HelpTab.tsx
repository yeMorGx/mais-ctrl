import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MessageCircle, Mail, Clock } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const contactSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("Email inválido"),
  subject: z.string().min(5, "Assunto deve ter pelo menos 5 caracteres"),
  message: z.string().min(10, "Mensagem deve ter pelo menos 10 caracteres"),
});

export const HelpTab = () => {
  const { toast } = useToast();
  const form = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof contactSchema>) => {
    try {
      const { error } = await supabase.functions.invoke('send-support-email', {
        body: values,
      });

      if (error) throw error;

      toast({
        title: "Mensagem enviada!",
        description: "Entraremos em contato em breve.",
      });
      
      form.reset();
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Erro ao enviar",
        description: "Tente novamente mais tarde.",
        variant: "destructive",
      });
    }
  };

  const faqs = [
    {
      question: "Como adicionar uma nova assinatura?",
      answer:
        "Click the 'New subscription' button on the dashboard, fill in the details and click save.",
    },
    {
      question: "Como funciona o plano +Premium?",
      answer:
        "The +Premium plan includes unlimited subscriptions, advanced reports, +Share and more for R$ 29.90/month or R$ 179.90/year (R$ 14.99/month on the yearly plan).",
    },
    {
      question: "What is +Share?",
      answer:
        "É um recurso exclusivo do +Premium que permite compartilhar assinaturas com parceiros e dividir os custos de forma automática.",
    },
    {
      question: "Como cancelar minha assinatura do +Premium?",
      answer:
        "Go to the 'Plan' tab and click 'Manage subscription'. There you can cancel or pause at any time.",
    },
    {
      question: "Can I export my reports?",
      answer:
        "Yes! +Premium users can export reports as PDF and Excel from the Reports tab.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* FAQ */}
      <Card>
        <CardHeader>
          <CardTitle>Perguntas Frequentes</CardTitle>
          <CardDescription>Answers to the most common questions</CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="text-left">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      {/* Formulário de Contato */}
      <Card>
        <CardHeader>
          <CardTitle>Entre em Contato</CardTitle>
          <CardDescription>Send your question or suggestion</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome</FormLabel>
                    <FormControl>
                      <Input placeholder="Seu nome" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="seu@email.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assunto</FormLabel>
                    <FormControl>
                      <Input placeholder="Digite o assunto" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mensagem</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe your question or suggestion..."
                        rows={5}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button 
                type="submit" 
                className="w-full bg-gradient-primary"
                disabled={form.formState.isSubmitting}
              >
                <Mail className="mr-2 h-4 w-4" />
                {form.formState.isSubmitting ? "Enviando..." : "Enviar Mensagem"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Chat de Atendimento */}
      <Card className="relative overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Chat ao Vivo
            <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-1 rounded-full animate-pulse">
              Em breve
            </span>
          </CardTitle>
          <CardDescription>Fale com nosso suporte em tempo real</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full" disabled>
            <Clock className="mr-2 h-4 w-4 animate-pulse" />
            Em Desenvolvimento
          </Button>
          <p className="text-xs text-muted-foreground text-center mt-2">
            This feature is coming soon
          </p>
        </CardContent>
      </Card>
    </div>
  );
};