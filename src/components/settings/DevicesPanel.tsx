import { useState } from "react";
import { Link } from "react-router-dom";
import { Laptop, Smartphone } from "lucide-react";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDevices } from "@/hooks/useDevices";
import { useToast } from "@/hooks/use-toast";
import { deviceOf, hasPhone, lastSeen, type Device } from "@/lib/devices";
import { Box, Panel } from "./parts";

const FEW = 6;

/** Onde a conta está aberta, com o celular em primeiro. */
export const DevicesPanel = () => {
  const { devices, isPending, isError, refetch, drop } = useDevices();
  const { toast } = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const now = Date.now();

  const leave = async (d?: Device) => {
    const it = d && deviceOf(d.agent);
    const sure = await confirm({
      title: it ? `Desconectar ${it.name}?` : "Desconectar todos os outros?",
      description: it?.kind === "app" ? "A conta sai desse aparelho em até 1 hora. A localização do Couple e os avisos nele param agora."
        : it ? "A conta sai desse aparelho em até 1 hora. Para voltar, é só entrar de novo." : "Só este aparelho continua com a conta aberta. Os outros saem em até 1 hora, e a localização e os avisos do app neles param agora.",
      confirmLabel: "Desconectar",
    });
    if (!sure) return;
    setBusy(d?.id ?? "all");
    try { await drop(d?.id); toast({ title: "Desconectado" }); }
    catch { toast({ title: "Não deu para desconectar", description: "Confira a internet e tente de novo.", variant: "destructive" }); }
    setBusy(null);
  };

  const order = (d: Device) => (d.current ? 0 : deviceOf(d.agent).kind === "app" ? 1 : 2);
  const list = [...devices].sort((a, b) => order(a) - order(b) || b.seen_at.localeCompare(a.seen_at));
  const shown = all ? list : list.slice(0, FEW), others = list.filter((d) => !d.current).length;

  return (
    <Panel title="Aparelhos conectados" hint="Onde a sua conta está aberta. Não reconhece algum? Desconecte e troque a senha.">
      {isPending ? <Skeleton className="h-48 rounded-[20px]" /> : isError ? (
        <Box><p role="alert" className="text-[15px]">Não deu para ver os seus aparelhos agora.</p><Button variant="outline" className="mt-4 rounded-full" onClick={() => void refetch()}>Tentar de novo</Button></Box>
      ) : <>
        {!hasPhone(devices, now) && (
          <Box className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <Smartphone className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div><p className="text-[15px] font-medium">Nenhum celular com o app</p><p className="text-sm text-muted-foreground">Ele liga o mapa do Couple e os avisos.</p></div>
            </div>
            <Button asChild className="rounded-full"><Link to="/download">Baixar o app</Link></Button>
          </Box>
        )}
        <Box className="py-2">
          <ul className="divide-y divide-border">
            {shown.map((d) => {
              const { kind, name, via } = deviceOf(d.agent), Icon = kind === "computer" ? Laptop : Smartphone;
              return (
                <li key={d.id} className="flex items-center gap-4 py-4">
                  <span className={kind === "app" ? "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground" : "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-secondary text-muted-foreground"}><Icon className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{name}</p>
                    <p className="text-sm text-muted-foreground">{via && <span>{via}</span>}{via && <span aria-hidden> · </span>}<span>{d.current ? "Este aparelho" : lastSeen(d.seen_at, now)}</span></p>
                  </div>
                  {!d.current && <Button variant="ghost" size="sm" disabled={!!busy} aria-label={`Desconectar ${name}`} onClick={() => void leave(d)}>{busy === d.id ? "Saindo..." : "Desconectar"}</Button>}
                </li>
              );
            })}
          </ul>
        </Box>
        <div className="flex flex-wrap gap-2">
          {list.length > FEW && !all && <Button variant="outline" className="rounded-full" onClick={() => setAll(true)}>{`Ver todos os ${list.length}`}</Button>}
          {others > 1 && <Button variant="outline" className="rounded-full" disabled={!!busy} onClick={() => void leave()}>{busy === "all" ? "Saindo..." : "Desconectar todos os outros"}</Button>}
        </div>
      </>}
    </Panel>
  );
};
