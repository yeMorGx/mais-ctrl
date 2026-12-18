// Só em desenvolvimento (rota /__ui): mostra os componentes HeroUI da plataforma com dados falsos.
import { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { ShareTab } from "@/components/dashboard/ShareTab";
import { UpcomingPayments } from "@/components/dashboard/UpcomingPayments";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { CoupleOnboarding } from "@/components/couple/CoupleOnboarding";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { BrandNameInput, WebsiteInput } from "@/components/hero/GhostInput";
import { AddSubscriptionDialog } from "@/components/dashboard/AddSubscriptionDialog";
import { SubscriptionList } from "@/components/dashboard/SubscriptionList";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { EditSubscriptionDialog } from "@/components/dashboard/EditSubscriptionDialog";

const ds = (d: number) => {
  const x = new Date(); x.setDate(x.getDate() + d);
  return x.toISOString().slice(0, 10);
};

const DEMO = [
  {
    id: "s1", user_id: "demo-owner", name: "Crunchyroll", total_value: 24.9, frequency: "monthly", split_mode: "equal", renewal_date: ds(10),
    shared_subscription_partners: [
      { id: "p1", user_id: "demo-owner", name: "Ana Souza", value: 8.3, status: "active", avatar_url: null },
      { id: "p2", user_id: "u2", name: "Bruno Lima", value: 8.3, status: "active", avatar_url: null },
      { id: "p3", user_id: "u3", name: "Carla Dias", value: 8.3, status: "active", avatar_url: null },
    ],
  },
  {
    id: "s2", user_id: "u9", name: "Spotify", total_value: 34.9, frequency: "monthly", split_mode: "custom", renewal_date: ds(3),
    shared_subscription_partners: [
      { id: "q1", user_id: "u9", name: "Diego Rocha", value: 20, status: "active", avatar_url: null },
      { id: "q2", user_id: "demo-owner", name: "Ana Souza", value: 14.9, status: "active", avatar_url: null },
    ],
  },
];

const SUBS = [
  { id: "x1", name: "ElevenLabs", value: 6.38, frequency: "monthly", payment_method: "credit", renewal_date: ds(2), plan_to_cancel: true, next_value: null },
  { id: "x2", name: "Netflix", value: 19.9, frequency: "monthly", payment_method: "credit", renewal_date: ds(5), plan_to_cancel: false, next_value: 44.9 },
  { id: "x3", name: "Spotify", value: 21.9, frequency: "monthly", payment_method: "pix", renewal_date: ds(20), plan_to_cancel: false, next_value: null },
];

export default function UiPreview() {
  const confirm = useConfirm();
  const [date, setDate] = useState(ds(5));
  const [freq, setFreq] = useState("monthly");
  const [answer, setAnswer] = useState("");
  const [bname, setBname] = useState("");
  const [bsite, setBsite] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("app-theme", "dark");
    return () => document.documentElement.classList.remove("app-theme");
  }, []);

  return (
    <div className="min-h-screen bg-background p-6 text-foreground">
      <div className="mx-auto max-w-4xl space-y-8">
        <h1 className="text-2xl font-semibold">Componentes HeroUI (prévia local)</h1>
        <div id="subs" className="space-y-4">
          <Button onPress={() => setAddOpen(true)}>Nova assinatura (teste)</Button>
          <AddSubscriptionDialog open={addOpen} onOpenChange={setAddOpen} onSuccess={() => {}} />
          <Button onPress={() => setEditOpen(true)}>Editar (teste)</Button>
          <EditSubscriptionDialog open={editOpen} onOpenChange={setEditOpen} onSuccess={() => {}} subscription={editOpen ? SUBS[2] : null} />
          <SubscriptionList onUpdate={() => {}} showEdit subscriptions={SUBS} />
          <AlertsPanel subscriptions={SUBS} />
        </div>
        <div id="logos" className="space-y-4 rounded-3xl bg-card p-5">
          <div className="flex flex-wrap gap-3">
            {["ElevenLabs", "Claude", "Midjourney", "Hostinger", "Academia", "Aluguel", "Spotify", "Crunchyroll"].map((n) => (
              <div key={n} className="flex w-24 flex-col items-center gap-1 text-xs"><SubscriptionLogo name={n} size={44} />{n}</div>
            ))}
            <div className="flex w-24 flex-col items-center gap-1 text-xs"><SubscriptionLogo name="Meu curso" website="https://www.alura.com.br/cursos" size={44} />site: alura</div>
            <div className="flex w-24 flex-col items-center gap-1 text-xs"><SubscriptionLogo name="Teste" website="naoexistexyz123.com" size={44} />site falso</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[44px_1fr_1fr] items-center">
            <SubscriptionLogo name={bname || " "} website={bsite} size={44} />
            <BrandNameInput id="ghost-name" placeholder="Nome" value={bname} onChange={setBname} />
            <WebsiteInput id="ghost-site" brandName={bname} placeholder="ex.: elevenlabs.io" value={bsite} onChange={setBsite} />
          </div>
        </div>
        <CoupleOnboarding couple={null} />
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <CoupleOnboarding couple={{ id: "c1", couple_name: "Ana & Bruno", status: "pending" } as any} />
        <div className="grid gap-4 rounded-3xl bg-card p-5 sm:grid-cols-3">
          <div className="space-y-2"><p className="text-sm">Data</p><DateInput value={date} onChange={(e) => setDate(e.target.value)} /><p className="text-xs text-muted-foreground">{date}</p></div>
          <div className="space-y-2"><p className="text-sm">Frequência</p><HeroSelect value={freq} onChange={setFreq} options={[{ value: "monthly", label: "Mensal" }, { value: "yearly", label: "Anual" }]} /></div>
          <div className="space-y-2"><p className="text-sm">Número (sem setas)</p><Input type="number" defaultValue={24.9} /></div>
          <div className="space-y-2">
            <Button variant="danger" onPress={async () => setAnswer(String(await confirm({ title: 'Excluir "Netflix"?', description: "Essa ação não pode ser desfeita.", confirmLabel: "Excluir" })))}>Testar confirmação</Button>
            <p className="text-xs text-muted-foreground">resposta: {answer}</p>
          </div>
        </div>
        <ShareTab demo={DEMO} canCreate isPremium={false} />
        <UpcomingPayments subscriptions={[
          { id: "a", name: "Netflix", value: 55.9, renewal_date: ds(0), payment_method: "Crédito" },
          { id: "b", name: "Spotify", value: 34.9, renewal_date: ds(3), payment_method: "Pix" },
        ]} />
      </div>
    </div>
  );
}
