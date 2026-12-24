import { EyeOff, Globe } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { usePrivacy } from "@/hooks/usePrivacy";
import { LANGS, lang, setLang } from "@/i18n/lang";
import { Box, Panel, SettingRow } from "./parts";

export const PrefsPanel = () => {
  const { hidden, setHidden } = usePrivacy();
  return (
    <Panel title="Preferências" hint="Valem só neste aparelho.">
      <Box className="space-y-3">
        <SettingRow icon={Globe} label="Idioma">
          <div className="flex rounded-full bg-secondary p-1" role="group" aria-label="Idioma">
            {LANGS.map((l) => (
              <button key={l.code} type="button" aria-pressed={l.code === lang} onClick={() => setLang(l.code)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${l.code === lang ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                {l.name}
              </button>
            ))}
          </div>
        </SettingRow>
        <SettingRow icon={EyeOff} label="Esconder valores" hint="Borra o dinheiro no painel. Passe o mouse ou toque para ver." htmlFor="hide-values">
          <Switch id="hide-values" checked={hidden} onCheckedChange={setHidden} />
        </SettingRow>
      </Box>
    </Panel>
  );
};
