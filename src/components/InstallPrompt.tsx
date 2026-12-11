import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, MoreVertical, PlusSquare, Share2, Smartphone, X } from "lucide-react";
import {
  APP_INSTALL_REQUEST_EVENT,
  detectMobilePlatform,
  isInstalledPwa,
  isSharedArticleLink,
  shouldOfferInstall,
} from "@/lib/pwa-install";

const DISMISSAL_KEY = "infoslight_install_dismissed_at";
const INSTALLED_KEY = "infoslight_pwa_installed";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function readDismissal() {
  const value = localStorage.getItem(DISMISSAL_KEY);
  if (!value) return null;
  const timestamp = Number(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

const InstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);
  const platform = useMemo(
    () => detectMobilePlatform(navigator.userAgent, navigator.maxTouchPoints),
    [],
  );
  const sharedArticle = useMemo(() => isSharedArticleLink(window.location.search), []);

  useEffect(() => {
    const getInstalled = () => isInstalledPwa(
      window.matchMedia("(display-mode: standalone)").matches,
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
    ) || localStorage.getItem(INSTALLED_KEY) === "true";

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      localStorage.setItem(INSTALLED_KEY, "true");
      setVisible(false);
      setDeferredPrompt(null);
    };
    const handleInstallRequest = () => {
      if (platform.kind === "other" || getInstalled()) return;
      setShowGuide(false);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener(APP_INSTALL_REQUEST_EVENT, handleInstallRequest);

    let timer: number | undefined;
    if (sharedArticle && platform.kind !== "other" && !getInstalled()) {
      setVisible(true);
    } else if (shouldOfferInstall(platform, getInstalled(), readDismissal())) {
      timer = window.setTimeout(() => setVisible(true), 1400);
    }

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener(APP_INSTALL_REQUEST_EVENT, handleInstallRequest);
    };
  }, [platform, sharedArticle]);

  const dismiss = () => {
    localStorage.setItem(DISMISSAL_KEY, Date.now().toString());
    setVisible(false);
    setShowGuide(false);
  };

  const install = async () => {
    if (!deferredPrompt) {
      setShowGuide((current) => !current);
      return;
    }

    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        localStorage.setItem(INSTALLED_KEY, "true");
        setVisible(false);
      } else {
        setShowGuide(true);
      }
      setDeferredPrompt(null);
    } finally {
      setInstalling(false);
    }
  };

  if (platform.kind === "other") return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          initial={{ opacity: 0, y: -24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="fixed left-4 right-4 top-4 z-[80] mx-auto max-w-md safe-top"
          aria-label="Installer l’application Infoslight"
        >
          <div className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-elevated">
            <div className="flex items-start gap-3 p-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-secondary">
                <img src="/pwa-192x192.png" alt="Infoslight.cd" className="h-12 w-12 object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                  <Smartphone className="h-3.5 w-3.5" />
                  {platform.label} détecté
                </div>
                <h2 className="mt-0.5 font-body text-base font-bold">Installez Infoslight.cd</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {sharedArticle
                    ? "Installez l’application sur votre écran d’accueil pour retrouver cet article."
                    : "Accédez à l’actualité depuis votre écran d’accueil, comme une application."}
                </p>
              </div>
              <button
                type="button"
                onClick={dismiss}
                className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                aria-label="Fermer l’invitation d’installation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2 px-4 pb-4">
              <button
                type="button"
                onClick={install}
                disabled={installing}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground transition-opacity disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {installing ? "Installation…" : deferredPrompt ? "Installer maintenant" : "Voir les étapes"}
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="rounded-xl bg-secondary px-4 py-2.5 text-xs font-semibold text-secondary-foreground"
              >
                Plus tard
              </button>
            </div>

            <AnimatePresence initial={false}>
              {showGuide && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-border bg-secondary/60"
                >
                  {platform.kind === "ios" ? (
                    <ol className="space-y-2.5 p-4 text-xs text-secondary-foreground">
                      <li className="flex items-center gap-2.5">
                        <Share2 className="h-4 w-4 shrink-0 text-primary" />
                        <span>Dans Safari, touchez <strong>Partager</strong>.</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <PlusSquare className="h-4 w-4 shrink-0 text-primary" />
                        <span>Choisissez <strong>Sur l’écran d’accueil</strong>.</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 shrink-0 text-primary" />
                        <span>Touchez <strong>Ajouter</strong> pour confirmer.</span>
                      </li>
                    </ol>
                  ) : (
                    <ol className="space-y-2.5 p-4 text-xs text-secondary-foreground">
                      <li className="flex items-center gap-2.5">
                        <MoreVertical className="h-4 w-4 shrink-0 text-primary" />
                        <span>Ouvrez le menu de votre navigateur.</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Download className="h-4 w-4 shrink-0 text-primary" />
                        <span>Choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</span>
                      </li>
                    </ol>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

export default InstallPrompt;
