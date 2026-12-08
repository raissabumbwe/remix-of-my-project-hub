import { useState, useEffect, useRef } from "react";
import { Play, Loader2, Maximize, Minimize, Volume2, VolumeX, RotateCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { selectLiveSource, facebookPlayerUrl, type LiveSource } from "@/lib/live-playback";
import standby from "@/assets/live-attente-opportunite.mp4.asset.json";

const LiveTVPage = () => {
  const [streams, setStreams] = useState<LiveSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>();
  const [standbyUrl, setStandbyUrl] = useState(standby.url);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [landscape, setLandscape] = useState(false);
  const [muted, setMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);

  const closeFullscreen = () => {
    setIsFullscreen(false);
    setLandscape(false);
    screen.orientation?.unlock?.();
    if (document.fullscreenElement === playerRef.current) {
      void document.exitFullscreen().catch(() => {});
    }
  };

  const toggleLandscape = async () => {
    if (landscape) {
      closeFullscreen();
      return;
    }
    setLandscape(true);
    setIsFullscreen(true);
    // Native rotation needs fullscreen on supported phones. CSS rotation is
    // the fallback when fullscreen or orientation locking is unavailable.
    try {
      await playerRef.current?.requestFullscreen?.();
      const orientation = screen.orientation as (ScreenOrientation & {
        lock?: (orientation: "landscape") => Promise<void>;
      }) | undefined;
      await orientation?.lock?.("landscape");
    } catch {
      // The in-app landscape view remains available (including on iPhone).
    }
  };

  useEffect(() => {
    let mounted = true;
    const refresh = async () => {
      const [liveResult, settingsResult] = await Promise.all([
        supabase.from("live_streams").select("id,title,facebook_url,is_active").eq("is_active", true).order("created_at", { ascending: false }),
        supabase.from("live_settings").select("standby_video_url").eq("id", 1).maybeSingle(),
      ]);
      if (!mounted) return;
      if (!liveResult.error) setStreams(liveResult.data ?? []);
      if (!settingsResult.error) setStandbyUrl(settingsResult.data?.standby_video_url || standby.url);
      setLoading(false);
    };
    void refresh();
    const timer = window.setInterval(refresh, 10000);
    return () => { mounted = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") closeFullscreen(); };
    const fullscreenChange = () => { if (!document.fullscreenElement) closeFullscreen(); };
    window.addEventListener("keydown", escape);
    document.addEventListener("fullscreenchange", fullscreenChange);
    const player = playerRef.current;
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", escape);
      document.removeEventListener("fullscreenchange", fullscreenChange);
      screen.orientation?.unlock?.();
      if (document.fullscreenElement === player) void document.exitFullscreen().catch(() => {});
    };
  }, [isFullscreen]);

  const activeStream = selectLiveSource(streams, selectedId);
  const embedUrl = activeStream ? facebookPlayerUrl(activeStream.facebook_url, muted) : null;
  // The supplied standby file has 160px black bars above and below its 720×960 picture.
  const hasEmbeddedBars = standbyUrl.split("?")[0].endsWith("/live-attente-opportunite.mp4");

  return (
    <div className="pb-20">
      <div ref={playerRef} className={isFullscreen ? "fixed inset-0 z-[9999] bg-foreground flex items-center justify-center overflow-hidden" : "relative bg-foreground aspect-video"}>
        <div className={isFullscreen
          ? landscape
            ? "relative w-full h-full overflow-hidden [container-type:size] [@media(orientation:portrait)]:absolute [@media(orientation:portrait)]:w-[100dvh] [@media(orientation:portrait)]:h-[100dvw] [@media(orientation:portrait)]:rotate-90"
            : "relative w-full h-full overflow-hidden [container-type:size]"
          : "relative w-full aspect-video overflow-hidden [container-type:size]"}>
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-secondary"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
          ) : embedUrl ? (
            <>
              <iframe
                title="Live Infoslight"
                src={embedUrl}
                className="absolute inset-0 w-full h-full border-0 pointer-events-none"
                tabIndex={-1}
                sandbox="allow-scripts allow-same-origin allow-presentation"
                allow="autoplay; encrypted-media"
                referrerPolicy="strict-origin-when-cross-origin"
              />
              <div className="absolute inset-0" aria-hidden="true" />
            </>
          ) : (
            <video
              ref={videoRef}
              aria-label="Vidéo d’attente Infoslight"
              src={standbyUrl}
              className={hasEmbeddedBars
                ? "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[max(100cqw,75cqh)] max-w-none h-auto aspect-[9/16] object-cover"
                : "absolute inset-0 w-full h-full object-cover"}
              autoPlay muted={muted} loop playsInline preload="auto"
              onCanPlay={() => { void videoRef.current?.play().catch(() => {}); }}
              onError={() => { if (standbyUrl !== standby.url) setStandbyUrl(standby.url); }}
            />
          )}
          {embedUrl && (
            <span className="absolute top-3 left-3 px-3 py-1 bg-destructive rounded-full text-destructive-foreground text-xs font-bold pointer-events-none">EN DIRECT</span>
          )}
          {!loading && (
            <div className="absolute bottom-3 right-3 flex gap-2">
              <Button size="icon" variant="ghost" aria-label={muted ? "Activer le son" : "Couper le son"} title={muted ? "Activer le son" : "Couper le son"} onClick={() => setMuted((value) => !value)} className="rounded-full bg-foreground/75 text-primary-foreground hover:bg-foreground/90 hover:text-primary-foreground">
                {muted ? <VolumeX /> : <Volume2 />}
              </Button>
              <Button size="icon" variant="ghost" aria-label={landscape ? "Quitter le mode paysage" : "Mode paysage"} title={landscape ? "Quitter le mode paysage" : "Mode paysage"} aria-pressed={landscape} onClick={() => { void toggleLandscape(); }} className="rounded-full bg-foreground/75 text-primary-foreground hover:bg-foreground/90 hover:text-primary-foreground">
                <RotateCw />
              </Button>
              <Button size="icon" variant="ghost" aria-label={isFullscreen ? "Quitter le plein écran" : "Plein écran"} title={isFullscreen ? "Quitter le plein écran" : "Plein écran"} onClick={() => { if (isFullscreen) closeFullscreen(); else setIsFullscreen(true); }} className="rounded-full bg-foreground/75 text-primary-foreground hover:bg-foreground/90 hover:text-primary-foreground">
                {isFullscreen ? <Minimize /> : <Maximize />}
              </Button>
            </div>
          )}
        </div>
      </div>
      <div className="px-4 py-4">
        {activeStream && <h2 className="font-display text-lg font-bold text-foreground mb-4">{activeStream.title}</h2>}
        {streams.length > 1 && (
          <div className="space-y-2">
            <h3 className="font-display text-lg font-bold text-foreground">Autres diffusions</h3>
            {streams.filter((stream) => stream.id !== activeStream?.id).map((stream) => (
              <Button key={stream.id} variant="secondary" onClick={() => setSelectedId(stream.id)} className="w-full justify-start h-auto py-3 whitespace-normal text-left"><Play />{stream.title}</Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default LiveTVPage;
