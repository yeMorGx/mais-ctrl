import { Capacitor } from "@capacitor/core";

/** true quando o site está rodando dentro do app Android (Capacitor). */
export const isNativeApp = () => Capacitor.isNativePlatform();

/**
 * Endereço público do site. Dentro do app a origem é https://localhost,
 * então links que vão pra outras pessoas (convites, QR) precisam do domínio real.
 */
export const publicOrigin = () =>
  isNativeApp()
    ? (import.meta.env.VITE_PUBLIC_SITE_URL || "https://mais-ctrl.vercel.app").replace(/\/$/, "")
    : window.location.origin;
