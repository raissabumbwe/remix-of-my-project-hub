import { describe, expect, it, vi } from "vitest";
import {
  APP_INSTALL_REQUEST_EVENT,
  detectMobilePlatform,
  INSTALL_DISMISSAL_DURATION_MS,
  isInstalledPwa,
  isSharedArticleLink,
  requestAppInstall,
  shouldOfferInstall,
  shouldRegisterAppWorker,
} from "@/lib/pwa-install";

const androidPhone = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5_1 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1";

describe("Détection de l’appareil pour l’installation", () => {
  it("détecte exactement Android 14", () => {
    expect(detectMobilePlatform(androidPhone).label).toBe("Android 14");
  });

  it("détecte exactement iOS 17.5.1", () => {
    expect(detectMobilePlatform(iphone).label).toBe("iOS 17.5.1");
  });

  it("détecte un iPad récent qui se présente comme un Mac tactile", () => {
    expect(detectMobilePlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5).kind).toBe("ios");
  });

  it("ne propose pas l’installation mobile sur un ordinateur", () => {
    const desktop = detectMobilePlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0");
    expect(shouldOfferInstall(desktop, false, null)).toBe(false);
  });

  it("ne propose pas l’installation lorsque l’application est déjà installée", () => {
    expect(isInstalledPwa(true, false)).toBe(true);
    expect(shouldOfferInstall(detectMobilePlatform(iphone), true, null)).toBe(false);
  });

  it("réapparaît seulement sept jours après une fermeture", () => {
    const platform = detectMobilePlatform(androidPhone);
    const dismissedAt = 1_000_000;
    expect(shouldOfferInstall(platform, false, dismissedAt, dismissedAt + INSTALL_DISMISSAL_DURATION_MS - 1)).toBe(false);
    expect(shouldOfferInstall(platform, false, dismissedAt, dismissedAt + INSTALL_DISMISSAL_DURATION_MS)).toBe(true);
  });

  it("reconnaît uniquement les liens contenant un article partagé", () => {
    expect(isSharedArticleLink("?article=123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isSharedArticleLink("?article=")).toBe(false);
    expect(isSharedArticleLink("")).toBe(false);
  });

  it("émet la demande d’installation déclenchée par le bouton de l’article", () => {
    const listener = vi.fn();
    window.addEventListener(APP_INSTALL_REQUEST_EVENT, listener);
    requestAppInstall();
    window.removeEventListener(APP_INSTALL_REQUEST_EVENT, listener);
    expect(listener).toHaveBeenCalledOnce();
  });
});

describe("Protection de l’aperçu contre les caches du PWA", () => {
  const production = {
    isProduction: true,
    isIframe: false,
    search: "",
  };

  it("n’enregistre pas le cache applicatif dans l’aperçu Lovable", () => {
    expect(shouldRegisterAppWorker({
      ...production,
      hostname: "id-preview--85248da7-f3f6-4375-afc9-f44ff5682f09.lovable.app",
    })).toBe(false);
  });

  it("n’enregistre pas le cache applicatif en développement ou dans une iframe", () => {
    expect(shouldRegisterAppWorker({ ...production, isProduction: false, hostname: "infoslight.cd" })).toBe(false);
    expect(shouldRegisterAppWorker({ ...production, isIframe: true, hostname: "infoslight.cd" })).toBe(false);
  });

  it("respecte le paramètre de désactivation et autorise le domaine public", () => {
    expect(shouldRegisterAppWorker({ ...production, hostname: "infoslight.cd", search: "?sw=off" })).toBe(false);
    expect(shouldRegisterAppWorker({ ...production, hostname: "infoslight.cd" })).toBe(true);
  });
});
