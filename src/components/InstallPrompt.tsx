import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, MoreVertical, PlusSquare, Share2, Smartphone } from "lucide-react";
import logo from "@/assets/logo-infoslight-lumiere.png.asset.json";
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
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label="Installation de l’application Infoslight requise"
          className="fixed inset-0 z-[80] overflow-y-auto bg-[hsl(var(--auth-surface))] safe-top"
        >
          <div className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-5 px-6 py-10 text-center">
            <img src={logo.url} alt="Infoslight.cd" className="mx-auto h-16 w-auto object-contain" />

            <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/70">
              <Smartphone className="h-3.5 w-3.5" />
              {platform.label} détecté
            </div>

            <h1 className="font-body text-2xl font-bold leading-snug text-white">
              L’application doit être installée pour être utilisée
            </h1>

            <p className="text-sm leading-relaxed text-white/85">
              {sharedArticle
                ? "Cet article est réservé à l’application Infoslight.cd. "
                : ""}
              Une fois installée, ce lien ne s’ouvrira plus dans le navigateur :
              il lancera directement l’application mobile depuis votre écran d’accueil.
            </p>

            <button
              type="button"
              onClick={install}
              disabled={installing}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 text-sm font-bold text-[hsl(var(--auth-surface))] shadow-lg transition-opacity disabled:opacity-60"
            >
              <Download className="h-5 w-5" />
              {installing ? "Installation…" : deferredPrompt ? "Installer maintenant" : "Voir les étapes"}
            </button>

            <AnimatePresence initial={false}>
              {showGuide && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden rounded-2xl border border-white/15 bg-white/10"
                >
                  {platform.kind === "ios" ? (
                    <ol className="space-y-3 p-5 text-left text-sm text-white/90">
                      <li className="flex items-center gap-3">
                        <Share2 className="h-4 w-4 shrink-0 text-white" />
                        <span>Dans Safari, touchez <strong>Partager</strong>.</span>
                      </li>
                      <li className="flex items-center gap-3">
                        <PlusSquare className="h-4 w-4 shrink-0 text-white" />
                        <span>Choisissez <strong>Sur l’écran d’accueil</strong>.</span>
                      </li>
                      <li className="flex items-center gap-3">
                        <Check className="h-4 w-4 shrink-0 text-white" />
                        <span>Touchez <strong>Ajouter</strong> pour confirmer.</span>
                      </li>
                    </ol>
                  ) : (
                    <ol className="space-y-3 p-5 text-left text-sm text-white/90">
                      <li className="flex items-center gap-3">
                        <MoreVertical className="h-4 w-4 shrink-0 text-white" />
                        <span>Ouvrez le menu de votre navigateur.</span>
                      </li>
                      <li className="flex items-center gap-3">
                        <Download className="h-4 w-4 shrink-0 text-white" />
                        <span>Choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</span>
                      </li>
                    </ol>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={dismiss}
              className="mx-auto text-xs font-medium text-white/60 underline underline-offset-4"
            >
              Plus tard
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default InstallPrompt;
