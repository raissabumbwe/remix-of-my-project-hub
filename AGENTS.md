# Architecture
- Keep live-source selection and Facebook embed URL normalization in `src/lib/live-playback.ts` so playback precedence and URL validation are tested separately from presentation.
- Store the shared standby video in the singleton `public.live_settings`; only admins may update it, and the Live page refreshes sources periodically without remounting the player.