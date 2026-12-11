export type MobilePlatform = {
  kind: "android" | "ios" | "other";
  version: string | null;
  label: string | null;
};

export const INSTALL_DISMISSAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
export const APP_INSTALL_REQUEST_EVENT = "infoslight:request-install";

export function requestAppInstall() {
  window.dispatchEvent(new Event(APP_INSTALL_REQUEST_EVENT));
}

export function isSharedArticleLink(search: string) {
  return Boolean(new URLSearchParams(search).get("article")?.trim());
}

export function detectMobilePlatform(
  userAgent: string,
  maxTouchPoints = 0,
): MobilePlatform {
  if (/Android/i.test(userAgent)) {
    const version = userAgent.match(/Android\s+([\d._]+)/i)?.[1]?.replace(/_/g, ".") ?? null;
    return {
      kind: "android",
      version,
      label: version ? `Android ${version}` : "Android",
    };
  }

  const isIosDevice = /iPhone|iPad|iPod/i.test(userAgent)
    || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);

  if (isIosDevice) {
    const version = userAgent.match(/\bOS\s+([\d_]+)\s+like Mac OS X/i)?.[1]?.replace(/_/g, ".") ?? null;
    return {
      kind: "ios",
      version,
      label: version ? `iOS ${version}` : "iOS / iPadOS",
    };
  }

  return { kind: "other", version: null, label: null };
}

export function isInstalledPwa(displayModeStandalone: boolean, navigatorStandalone: boolean) {
  return displayModeStandalone || navigatorStandalone;
}

export function shouldOfferInstall(
  platform: MobilePlatform,
  installed: boolean,
  dismissedAt: number | null,
  now = Date.now(),
) {
  if (platform.kind === "other" || installed) return false;
  if (dismissedAt === null) return true;
  return now - dismissedAt >= INSTALL_DISMISSAL_DURATION_MS;
}

const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PROJECT_DEV_HOST = "project--85248da7-f3f6-4375-afc9-f44ff5682f09-dev";
const PREVIEW_DOMAINS = ["lovable.app", "gpt-eng.com", "gptengineer.run"];

type WorkerContext = {
  isProduction: boolean;
  hostname: string;
  isIframe: boolean;
  search: string;
};

export function shouldRegisterAppWorker({
  isProduction,
  hostname,
  isIframe,
  search,
}: WorkerContext) {
  if (!isProduction || isIframe || new URLSearchParams(search).get("sw") === "off") return false;

  const host = hostname.toLowerCase();
  const firstLabel = host.split(".")[0];
  const isLovablePreview = PREVIEW_DOMAINS.some(
    (domain) => host.endsWith(`.${domain}`) && PREVIEW_LABEL.test(firstLabel),
  );
  const isProjectDevHost = PREVIEW_DOMAINS.some(
    (domain) => host === `${PROJECT_DEV_HOST}.${domain}`,
  );

  if (isLovablePreview || isProjectDevHost) return false;
  if (host === "lovableproject.com" || host.endsWith(".lovableproject.com")) return false;
  if (host === "lovableproject-dev.com" || host.endsWith(".lovableproject-dev.com")) return false;
  if (host === "beta.lovable.dev" || host.endsWith(".beta.lovable.dev")) return false;

  return true;
}
