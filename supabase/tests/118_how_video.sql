-- 0172 · the «كيفاش تخدم AgriZed؟» film: a public file, a poster, and the sites it plays on.

do $$
begin
  assert exists (select 1 from storage.buckets where id = 'site-video' and public and 'video/mp4' = any (allowed_mime_types)),
    'the film has a public bucket that takes MP4';
  assert (select value #>> '{}' from public.settings where key = 'site.how_video_url' and is_public) ~ '^https://.+\.mp4$',
    'the film is an https MP4';
  assert (select value #>> '{}' from public.settings where key = 'site.how_video_poster' and is_public) ~ '^https://.+\.jpg$',
    'it has a poster';
  assert (select jsonb_typeof(value) = 'array' and value ? 'ar' from public.settings where key = 'site.how_video_locales'),
    'the Tunisian voice plays on the Arabic site';
  assert coalesce((select value #>> '{}' from public.settings where key = 'ui.journey.video_label'), '') <> '',
    'the film is described in words';
  assert (select count(*) from public.translations where entity = 'setting' and entity_key = 'ui.journey.video_label'
            and locale in ('fr', 'de', 'it', 'en')) = 4, 'in the four other languages too';
end $$;
