import type { CapacitorConfig } from "@capacitor/cli";

// App Android = o próprio site (pasta dist) dentro do app, usando o mesmo banco e as mesmas contas.
const config: CapacitorConfig = {
  appId: "com.maisctrl.app",
  appName: "MaisCtrl",
  webDir: "dist",
  android: {
    backgroundColor: "#0B100E",
  },
};

export default config;
