import { Cookie, EyeOff, Globe, SlidersHorizontal } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { editMenu } from "@/hooks/useMenuPrefs";
import { usePrivacy } from "@/hooks/usePrivacy";
import { openCookies } from "@/lib/cookies";
import { isNativeApp } from "@/lib/native";
import { LANGS, lang, setLang } from "@/i18n/lang";
import { Box, Panel, SettingRow } from "./parts";

export const PrefsPanel = () => {
  const { hidden, setHidden } = usePrivacy();
  return (
    <Panel title="Preferências" hint="Idioma e valores escondidos valem só neste aparelho.">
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
        <SettingRow icon={SlidersHorizontal} label="Menu" hint="Ordem das telas no menu e na barra do celular.">
          <button type="button" onClick={editMenu} className="h-9 rounded-full bg-secondary px-4 text-sm font-medium transition-colors hover:bg-secondary/70">Personalizar</button>
        </SettingRow>
        {!isNativeApp() && (
          <SettingRow icon={Cookie} label="Cookies" hint="O que o site pode guardar neste navegador.">
            <button type="button" onClick={openCookies} className="h-9 rounded-full bg-secondary px-4 text-sm font-medium transition-colors hover:bg-secondary/70">Escolher</button>
          </SettingRow>
        )}
      </Box>
    </Panel>
  );
};
