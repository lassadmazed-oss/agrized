-- «كيفاش تخدم AgriZed؟» as a film (owner, 2026-11-18: «عملنا فيديو … ديسكريبتيف ليزيتاب ومعهم فويس بالتونسي»). The
-- walk-through the team made — 2:33, 9:16, the site's own screens and the groves, a Tunisian voice — plays under the
-- section's title on the home page, above the chain of steps.
--
-- Test: supabase/tests/118_how_video.sql
--
-- THE FILE IS THE SITE'S OWN, not YouTube's: a public bucket `site-video` (MP4 and its JPEG poster), served from
-- the Supabase host the CSP already allows for media. The player loads nothing until the visitor presses play
-- (preload none), so the home page weighs what it weighed before.
--
-- THE VOICE IS TUNISIAN, so it is shown where it is understood: site.how_video_locales lists the sites that
-- play it (Arabic only to start). The owner adds a language when a dubbed copy exists.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-video', 'site-video', true, 52428800, array['video/mp4', 'image/jpeg'])
on conflict (id) do nothing;

insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order) values
  ('site.how_video_url',
   to_jsonb('https://ccfdqmxpihptannsdoln.supabase.co/storage/v1/object/public/site-video/how-it-works/2026-11-18.mp4'::text),
   'text', 'site', 'فيديو «كيفاش تخدم AgriZed؟»', 'رابط ملف MP4. فارغ يخبّي الفيديو.', true, 121),
  ('site.how_video_poster',
   to_jsonb('https://ccfdqmxpihptannsdoln.supabase.co/storage/v1/object/public/site-video/how-it-works/2026-11-18.jpg'::text),
   'text', 'site', 'صورة الفيديو قبل ما يتشغّل', null, true, 122),
  ('site.how_video_locales', '["ar"]'::jsonb, 'json', 'site', 'لغات الموقع اللي يبان فيها الفيديو',
   'الصوت بالتونسي، فيبان كان في المواقع هذي. زيد لغة كي يكون عندك نسخة مدبلجة.', true, 123),
  ('ui.journey.video_label', to_jsonb('فيديو: كيفاش تخدم AgriZed، خطوة بخطوة'::text), 'text', 'ui',
   'الصفحة الرئيسية: وصف فيديو «كيفاش تخدم»', 'يتقرا للي ما يشوفش الفيديو، ويبان تحتو.', true, 5530)
on conflict (key) do nothing;

insert into public.translations (entity, entity_key, field, locale, value, is_draft) values
  ('setting', 'ui.journey.video_label', 'value', 'fr', to_jsonb('Vidéo : comment fonctionne AgriZed, étape par étape (en dialecte tunisien)'::text), true),
  ('setting', 'ui.journey.video_label', 'value', 'de', to_jsonb('Video: So funktioniert AgriZed, Schritt für Schritt (auf Tunesisch)'::text), true),
  ('setting', 'ui.journey.video_label', 'value', 'it', to_jsonb('Video: come funziona AgriZed, passo dopo passo (in tunisino)'::text), true),
  ('setting', 'ui.journey.video_label', 'value', 'en', to_jsonb('Video: how AgriZed works, step by step (in Tunisian Arabic)'::text), true)
on conflict (entity, entity_key, field, locale) do nothing;
