-- ---------------------------------------------------------------------------
-- «أشجارنا .. ثروتنا» leaves the home page, and its words leave the settings with it.
--
-- Owner, 2026-12-11, with that row of tree cards pasted beside the offers row: «remove this section … we
-- mix them and keep one». 0184 seeded the row as placeholders («the ages and places seeded below are the
-- reference's shape, not a count of anything»); the offers carousel (0185) shows the groves that are really
-- for sale, so two rows of cards a screen apart became one, and it is the real one that stays.
--
-- Test: supabase/tests/125_home_depth_sections.sql (the scene's own test, which now also proves these are gone)
--
-- WHY THE ROWS ARE DELETED AND NOT LEFT EMPTY. A setting nothing reads is a field in the Back Office that
-- changes nothing when the owner edits it — the same reason 0060 gave for retiring the parcel copy. The
-- drawing went with them (components/site/landing/depth-scene.tsx, depth-motion.tsx), so there is no reader
-- to come back for these keys; if the row of trees ever returns, 0184 has every line of it.
--
-- The translations go first: they hang off the setting's key by name, not by a foreign key, so nothing
-- would remove them for us and they would sit in the translations screen pointing at no setting.
-- ---------------------------------------------------------------------------

delete from public.translations
 where entity = 'setting'
   and entity_key in (
     'home.grove_badge', 'home.grove_title', 'home.grove_subtitle', 'home.grove_age',
     'home.grove_prev', 'home.grove_next', 'home.grove_dot', 'home.grove_cards'
   );

delete from public.settings
 where key in (
   'home.grove_badge', 'home.grove_title', 'home.grove_subtitle', 'home.grove_age',
   'home.grove_prev', 'home.grove_next', 'home.grove_dot', 'home.grove_cards'
 );
