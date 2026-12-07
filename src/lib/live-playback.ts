export interface LiveSource {
  id: string;
  title: string;
  facebook_url: string;
  is_active: boolean;
}

export function selectLiveSource(streams: LiveSource[], selectedId?: string): LiveSource | null {
  const active = streams.filter((stream) => stream.is_active);
  return active.find((stream) => stream.id === selectedId) ?? active[0] ?? null;
}

export function facebookPlayerUrl(source: string, muted: boolean): string | null {
  try {
    const url = new URL(source);
    if (url.protocol !== "https:" || !(url.hostname === "facebook.com" || url.hostname.endsWith(".facebook.com"))) return null;
    const href = url.pathname === "/plugins/video.php" ? url.searchParams.get("href") : source;
    if (!href) return null;
    const embed = new URL("https://www.facebook.com/plugins/video.php");
    embed.searchParams.set("href", href);
    embed.searchParams.set("show_text", "false");
    embed.searchParams.set("autoplay", "true");
    embed.searchParams.set("mute", muted ? "1" : "0");
    return embed.toString();
  } catch { return null; }
}