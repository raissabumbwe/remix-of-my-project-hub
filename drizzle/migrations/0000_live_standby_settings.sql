CREATE TABLE public.live_settings (
 id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
 standby_video_url text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.live_settings TO anon, authenticated;
GRANT UPDATE ON public.live_settings TO authenticated;
GRANT ALL ON public.live_settings TO service_role;
ALTER TABLE public.live_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read live settings" ON public.live_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins update live settings" ON public.live_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.live_settings (id) VALUES (1);
CREATE TRIGGER update_live_settings_updated_at BEFORE UPDATE ON public.live_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();