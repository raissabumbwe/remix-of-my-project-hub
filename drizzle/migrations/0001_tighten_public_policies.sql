DROP POLICY IF EXISTS "Anyone can view comments" ON public.article_comments;
CREATE POLICY "Signed-in users can view comments" ON public.article_comments FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "Anyone can view likes" ON public.article_likes;
CREATE POLICY "Signed-in users can view likes" ON public.article_likes FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "Anyone can view profiles" ON public.profiles;
CREATE POLICY "Signed-in users can view profiles" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);
DROP POLICY IF EXISTS "Anyone can unsubscribe" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Anyone can subscribe" ON public.push_subscriptions;
CREATE POLICY "Devices can register a push token" ON public.push_subscriptions FOR INSERT TO anon, authenticated
  WITH CHECK (length(endpoint) BETWEEN 20 AND 4096 AND length(p256dh) > 0 AND length(auth) > 0);