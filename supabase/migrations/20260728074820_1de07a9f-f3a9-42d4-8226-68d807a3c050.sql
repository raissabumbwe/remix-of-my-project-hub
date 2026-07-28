
CREATE TABLE public.rdc_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area text NOT NULL DEFAULT '2.345.410 km²',
  population text NOT NULL DEFAULT '~110M hab.',
  capital text NOT NULL DEFAULT 'Kinshasa',
  currency text NOT NULL DEFAULT 'Franc congolais',
  history_html text NOT NULL DEFAULT '',
  hero_image_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.rdc_info TO anon, authenticated;
GRANT ALL ON public.rdc_info TO service_role;
GRANT INSERT, UPDATE, DELETE ON public.rdc_info TO authenticated;
ALTER TABLE public.rdc_info ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view rdc info" ON public.rdc_info FOR SELECT USING (true);
CREATE POLICY "Admins manage rdc info" ON public.rdc_info FOR ALL USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER rdc_info_updated BEFORE UPDATE ON public.rdc_info FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.rdc_info (area, population, capital, currency, history_html) VALUES (DEFAULT, DEFAULT, DEFAULT, DEFAULT, '');
