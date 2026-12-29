import { useEffect, useState } from "react";
import { BatteryCharging, Bell, Clock, Eye, Heart, MapPin, MapPinOff } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { serif } from "@/components/story/chapters";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { phoneDo, usePhone } from "@/hooks/usePhone";
import type { WhereStore } from "@/hooks/useWhere";
import { Phone } from "@/lib/deviceApp";
import type { Person } from "@/hooks/useCoupleMoney";
import type { Me } from "@/hooks/useMyPlace";
import { howFar } from "@/lib/places";
import { isTogether, seenText } from "@/lib/where";
import { CORAL } from "./CoupleLove";
import { Face } from "./parts";

const solid = "h-11 shrink-0 rounded-full bg-[#2B0B08] px-5 text-[14.5px] font-semibold text-[#FBF0E1] transition hover:bg-[#3d130e] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B0B08]";
const soft = "h-11 shrink-0 rounded-full bg-[#2B0B08]/10 px-5 text-[14.5px] font-semibold transition hover:bg-[#2B0B08]/20 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B0B08]";

const text = "mt-1 -ml-1 min-h-9 rounded-md px-1 text-left text-[14px] font-semibold underline underline-offset-4 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2B0B08]";

/** Hora que anda sozinha, para "há 5 min" não parar no tempo. */
export const useNow = (every = 30_000) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), every); return () => window.clearInterval(t); }, [every]);
  return now;
};

/** Os dois no mapa: cada um liga a sua, e só aparece quando os dois ligaram. */
export const TogetherBar = ({ where, computer, map, me, other, stay, onLocate, onSee }: { where: WhereStore; /** No computador a localização não liga: quem manda é o celular. */ computer: boolean; /** O mapa está na tela. */ map: boolean; me: Person; other: Person; /** Onde o par está, ou os dois quando estão juntos: em casa, ou num lugar marcado. */ stay: string | null; /** Pede a localização ao navegador. Null se não veio. */ onLocate: () => Promise<Me | null>; onSee: () => void }) => {
  const { toast } = useToast();
  const now = useNow();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [always, setAlways] = useState(true);
  const [firm, setFirm] = useState(false);
  const phone = usePhone();
  // A primeira abertura do app traz quem quis ligar a localização para cá: o aceite é sempre aqui, com o nome do par.
  const [params, setParams] = useSearchParams();
  const wants = params.get("ligar") === "1", idle = where.ready && (where.state === "none" || where.state === "asked");
  useEffect(() => {
    if (!wants || !where.ready) return;
    if (idle && !computer) setAsking(true);
    const next = new URLSearchParams(params);
    next.delete("ligar");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wants, where.ready]);
  if (!where.ready) return null;
  const { state, mine, theirs } = where;
  const on = state === "both" || state === "waiting";
  const run = async (job: () => Promise<unknown>) => {
    setBusy(true);
    try { await job(); } catch { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); }
    setBusy(false);
  };
  const turnOn = () => run(async () => {
    const at = await onLocate();
    if (!at) { setAsking(false); return; }
    const closed = !!phone && always;
    // O aviso fixo na barra só aparece com esta permissão.
    if (closed) await phoneDo(Phone.ask({ what: "notifications" }));
    const kept = await where.start(at, closed ? { name: other.name } : undefined);
    setAsking(false);
    after(closed, kept);
  });
  const after = (closed: boolean, kept: boolean) => {
    if (closed && kept) void Phone.status().then((s) => { if (!s.background || !s.battery) setFirm(true); });
    if (!kept) toast({ title: "Ligada só com o app aberto", description: "O celular não deixou manter com ele fechado. Confira a permissão de localização e tente de novo." });
  };
  const keep = () => run(async () => {
    await phoneDo(Phone.ask({ what: "location" }));
    await phoneDo(Phone.ask({ what: "notifications" }));
    after(true, await where.keep(other.name));
  });
  const near = mine && theirs && isTogether(mine, theirs);
  const title = state === "none" ? "Apareçam juntos no mapa"
    : state === "asked" ? `${other.name} quer aparecer no mapa com você`
    : state === "waiting" ? `Esperando ${other.name}`
    : stay ? stay : near ? "Vocês estão juntos" : mine && theirs ? `${other.name} está a ${howFar(mine, theirs)} de você` : `Falta a posição de ${theirs ? me.name : other.name}`;
  const line = state === "none" ? "Cada um liga a sua localização. Só aparece quando os dois ligarem."
    : state === "asked" ? "Ligue a sua localização para vocês se verem."
    : state === "waiting" ? `Sua localização só aparece quando ${other.name} ligar também.`
    : mine && theirs && stay && !near ? `A ${howFar(mine, theirs)} de você. Posição: ${seenText(theirs.seen_at, now)}`
    : theirs ? `Posição de ${other.name}: ${seenText(theirs.seen_at, now)}` : `Chega quando ${other.name} abrir o +Ctrl.`;
  return (
    <section aria-label="Vocês dois no mapa" className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-[24px] p-4 sm:flex-nowrap sm:px-6" style={{ background: CORAL, color: "#2B0B08" }}>
      <span className="flex shrink-0 items-center" aria-hidden>
        <FaceSpot person={me} on={on} />
        <span className="relative mx-1.5 h-0 w-11 border-t-[2.5px] border-dashed border-[#2B0B08]/50">
          <Heart className="absolute left-1/2 top-0 h-[18px] w-[18px] -translate-x-1/2 -translate-y-[calc(50%+1px)] rounded-full" style={{ background: CORAL }} fill={state === "both" ? "currentColor" : "none"} strokeWidth={2.2} />
        </span>
        <FaceSpot person={other} on={state === "both" || state === "asked"} />
      </span>
      <div className="min-w-[180px] flex-1" aria-live="polite">
        <p className="text-[1.45rem] leading-[1.1] sm:text-[1.65rem]" style={serif}>{title}</p>
        <p className="mt-1 text-[14px] leading-snug">{line}</p>
        {state === "both" && where.always && <p className="mt-1 text-[14px] leading-snug">Os dois com localização o tempo todo</p>}
        {phone && on && (!phone.couple ? <button type="button" disabled={busy} onClick={keep} className={text}>Manter ligada com o app fechado</button>
          : (!phone.background || !phone.battery) && <button type="button" onClick={() => setFirm(true)} className={text}>Evitar que o celular desligue</button>)}
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        {on ? <>
          {state === "both" && map && mine && theirs && <button type="button" onClick={onSee} className={`${solid} flex-1 sm:flex-none`}>Ver nós dois</button>}
          <button type="button" disabled={busy} onClick={() => run(where.stop)} className={soft}>{state === "waiting" ? "Cancelar" : "Parar"}</button>
        </> : computer ? <p className="max-w-[230px] text-[14px] font-medium leading-snug">Para ligar a sua, abra Lugares no celular.</p> : <button type="button" onClick={() => setAsking(true)} className={`${solid} flex-1 sm:flex-none`}>{state === "asked" ? "Aceitar" : "Ligar a minha"}</button>}
      </div>

      <Dialog open={asking} onOpenChange={(open) => { if (!busy) setAsking(open); }}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-[1.9rem] font-normal leading-[1.05]" style={serif}>{`Aparecer no mapa com ${other.name}`}</DialogTitle>
            <DialogDescription>Antes de ligar, veja como funciona.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-4 text-[14.5px] leading-snug">
            <Rule icon={Eye}>{`Só ${other.name} vê onde você está, e só enquanto vocês dois estiverem ligados.`}</Rule>
            {phone ? always && <Rule icon={Bell}>Enquanto estiver ligada, um aviso fica na barra do celular. Dá para parar por ele.</Rule>
              : <Rule icon={Clock}>Atualiza enquanto o +Ctrl está aberto. Fechado, fica a última posição, por até 24 horas.</Rule>}
            <Rule icon={MapPinOff}>{phone ? "Ao parar, sua posição é apagada na hora. O caminho que você fez não é guardado." : "Você para quando quiser, e a sua posição é apagada na hora."}</Rule>
          </ul>
          {phone && (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-[14px] text-muted-foreground">Quando compartilhar</legend>
              <Option on={always} set={() => setAlways(true)} title="O tempo todo" text="Mesmo com o app fechado" />
              <Option on={!always} set={() => setAlways(false)} title="Só com o app aberto" text="Fechou, fica a última posição, por até 24 horas" />
            </fieldset>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setAsking(false)}>Agora não</Button>
            <Button type="button" disabled={busy} onClick={turnOn}>{busy ? "Achando você..." : "Ligar minha localização"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {phone && (
        <Dialog open={firm} onOpenChange={setFirm}>
          <DialogContent className="max-w-[440px]">
            <DialogHeader>
              <DialogTitle className="text-[1.9rem] font-normal leading-[1.05]" style={serif}>Para não parar sozinha</DialogTitle>
              <DialogDescription>{`A localização já está ligada. Estes dois ajustes evitam que o celular desligue e ${other.name} fique com a posição antiga.`}</DialogDescription>
            </DialogHeader>
            <ul className="space-y-5 text-[14.5px] leading-snug">
              <Fix icon={MapPin} done={phone.background} title="Permitir o tempo todo" text="Volta sozinha quando o celular reinicia." onClick={() => phoneDo(Phone.ask({ what: "background" }))} />
              <Fix icon={BatteryCharging} done={phone.battery} title="Tirar da economia de bateria" text="Alguns celulares fecham os apps para poupar bateria." onClick={() => phoneDo(Phone.ask({ what: "battery" }))} />
            </ul>
            <div className="flex justify-end pt-1"><Button type="button" onClick={() => setFirm(false)}>{phone.background && phone.battery ? "Pronto" : "Fechar"}</Button></div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
};

const FaceSpot = ({ person, on }: { person: Person; on: boolean }) => (
  <span className="rounded-full border-[3px] p-[2px] transition" style={{ borderColor: on ? "#2B0B08" : "rgb(43 11 8 / .25)", borderStyle: on ? "solid" : "dashed" }}>
    <Face person={person} size={46} className={`!bg-[#2B0B08] ${on ? "" : "opacity-60 grayscale"}`} />
  </span>
);
const Option = ({ on, set, title, text }: { on: boolean; set: () => void; title: string; text: string }) => (
  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border bg-secondary/60 px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring" style={{ borderColor: on ? CORAL : "transparent" }}>
    <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{title}</span><span className="block text-[13.5px] text-muted-foreground">{text}</span></span>
    <input type="radio" name="where-when" checked={on} onChange={set} className="h-5 w-5 shrink-0" style={{ accentColor: CORAL }} />
  </label>
);
const Fix = ({ icon: Icon, done, title, text, onClick }: { icon: typeof Eye; done: boolean; title: string; text: string; onClick: () => void }) => (
  <li className="flex items-center gap-3">
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: `${CORAL}26`, color: CORAL }}><Icon className="h-[18px] w-[18px]" /></span>
    <span className="min-w-0 flex-1"><span className="block font-medium">{title}</span><span className="block text-muted-foreground">{text}</span></span>
    {done ? <span className="shrink-0 text-[14px] font-medium" style={{ color: CORAL }}>Feito</span> : <Button type="button" variant="outline" size="sm" className="h-10 shrink-0 rounded-full px-4" onClick={onClick}>Ajustar</Button>}
  </li>
);
const Rule = ({ icon: Icon, children }: { icon: typeof Eye; children: React.ReactNode }) => (
  <li className="flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: `${CORAL}26`, color: CORAL }}><Icon className="h-[18px] w-[18px]" /></span><span className="pt-1.5">{children}</span></li>
);
