-- 0189 · The quote strip above the phone's hero gets a switch — and ships switched off.
--
-- Owner, 2026-12-11, looking at the phone's home page: «remove the top thing from the website, the thing on
-- top of the hero section, don't like it». The top thing is the sliding row of quote cards (0074) that
-- stands between the header and the hero on a phone.
--
-- Until now its only switch was its own copy: an empty `site.quotes` hid it. Emptying the list would throw
-- away the lines he wrote, in five languages, to hide a strip he may want back in another place. Visibility
-- of a module is a feature flag's job (CLAUDE.md: «never hard-code … module visibility»), so the strip gets
-- one. The page reads it; `disabled` and `internal` both hide the strip, `public` shows it.
--
-- The lines themselves are not touched.

insert into public.feature_flags (key, state, phase, label_ar, description_ar, sort_order) values
  ('home_quotes', 'disabled', 1, 'شريط الأقوال في الصفحة الرئيسية',
   'الشريط المتحرك متاع الأقوال فوق واجهة الصفحة الرئيسية على التليفون. كي يتحط public يرجع يظهر بالجمل اللي في «site.quotes»؛ كي يقعد disabled الصفحة تبدا بالواجهة طول، والجمل تقعد محفوظة.',
   125)
on conflict (key) do nothing;
