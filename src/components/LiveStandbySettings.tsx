import { useEffect, useRef, useState } from "react";
import { Upload, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import standby from "@/assets/live-attente-opportunite.mp4.asset.json";

export default function LiveStandbySettings() {
  const [url, setUrl] = useState(standby.url);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let mounted = true;
    void supabase.from("live_settings").select("standby_video_url").eq("id", 1).maybeSingle().then(({ data, error }) => {
      if (!mounted) return;
      if (error) toast.error("Impossible de charger la vidéo d’attente");
      else setUrl(data?.standby_video_url || standby.url);
      setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  const upload = async (file: File) => {
    if (!file.type.startsWith("video/")) { toast.error("Sélectionnez une vidéo"); return; }
    setBusy(true);
    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const path = `live-standby/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from("article-media").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("article-media").getPublicUrl(path);
      setUrl(data.publicUrl);
    } catch { toast.error("L’envoi de la vidéo a échoué. Réessayez."); }
    finally { setBusy(false); }
  };
  const save = async () => {
    setBusy(true);
    const { data, error } = await supabase.from("live_settings").update({ standby_video_url: url }).eq("id", 1).select("id").single();
    setBusy(false);
    if (error || !data) toast.error("La vidéo n’a pas été enregistrée");
    else toast.success("Vidéo d’attente enregistrée");
  };
  return (
    <section className="border-t border-border pt-5 space-y-3">
      <h2 className="text-lg font-bold text-foreground">Vidéo d’attente</h2>
      {loading ? <Loader2 className="animate-spin text-muted-foreground" /> : <video aria-label="Aperçu vidéo d’attente" src={url} controls muted loop playsInline className="w-full aspect-video object-contain bg-foreground rounded-md" />}
      <input ref={input} type="file" accept="video/*" aria-label="Choisir la vidéo d’attente" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy || loading} onClick={() => input.current?.click()}><Upload />Changer la vidéo</Button>
        <Button disabled={busy || loading} onClick={save}>{busy ? <Loader2 className="animate-spin" /> : <Save />}Enregistrer</Button>
      </div>
    </section>
  );
}