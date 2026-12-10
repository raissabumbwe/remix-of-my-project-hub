import { registerSW } from "virtual:pwa-register";
import { shouldRegisterAppWorker } from "./pwa-install";

async function unregisterAppWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((registration) => {
          const worker = registration.active ?? registration.waiting ?? registration.installing;
          return worker ? new URL(worker.scriptURL).pathname === "/sw.js" : false;
        })
        .map((registration) => registration.unregister()),
    );
  } catch (error) {
    console.error("Impossible de retirer l’ancien service worker Infoslight", error);
  }
}

export function registerAppServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const shouldRegister = shouldRegisterAppWorker({
    isProduction: import.meta.env.PROD,
    hostname: window.location.hostname,
    isIframe: window.self !== window.top,
    search: window.location.search,
  });

  if (!shouldRegister) {
    void unregisterAppWorker();
    return;
  }

  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.error("Échec de l’enregistrement du service worker Infoslight", error);
    },
  });
}
