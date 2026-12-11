-- ---------------------------------------------------------------------------
-- The glass strip at the foot of the home page's first screen says four things, not two
-- (owner, 2026-12-11, of that strip: «add more stuff and i dont like how long it is»).
--
-- Test: supabase/tests/128_home_hero_promises.sql
--
-- WHY A NEW ROW. The strip prints `site.hero_promises` (components/site/landing/hero.tsx: heroPromises) and
-- that key never existed: it fell back to the slogans of /start (`start.values`) MINUS the ones the first
-- screen already prints as its headline, sub-line and eyebrow — which left exactly two. Two cells in a bar
-- drawn for four is what he was looking at. This row gives the strip a list of its own, so /start keeps its
-- six slogans and the home page stops depending on which of them the headline happens to repeat.
--
-- THE FOUR, AND WHERE EACH COMES FROM — nothing here is a new claim about the product:
--   · «تبدا على قدّ إمكانياتك» and «إنت تستثمر، وإحنا نتلهاو» are the two the strip already printed, word for
--     word, with the translations `start.values` already carries.
--   · «زيتونة مرقّمة باسمك» is the owner's own answer in `site.journey_trust` («زيتونات مرقّمة باسمك … مكتوب
--     في العقد»), cut to the length of a strip.
--   · «تتبّع زيتونتك من تليفونك» is what «زيتونتي» is, and what the fourth step of the page already says
--     («وتابع أشجارك من هاتفك», 0186).
-- No figure, no yield, no income: the site promises none anywhere, and a strip is not where to start.
--
-- WHAT IN A ROW IS NOT A WORD. `key` names the row and `icon` names its picture — the code finds the glyph
-- by it (hero-stage.tsx: leaf, chart, shield, phone, headset, bolt). A translated list must keep both exactly
-- as the Arabic has them; test 128 fails the build when one drifts. The strip draws four at most.
--
-- Emptying the list in the Back Office puts the strip back on the slogans of /start, as before.

insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order) values
  ('site.hero_promises', '[{"key":"scale","icon":"leaf","title":"تبدا على قدّ إمكانياتك"},{"key":"care","icon":"chart","title":"إنت تستثمر، وإحنا نتلهاو"},{"key":"numbered","icon":"shield","title":"زيتونة مرقّمة باسمك"},{"key":"follow","icon":"phone","title":"تتبّع زيتونتك من تليفونك"}]',
   'json', 'home', 'الصفحة الرئيسية: الشريط تحت الصورة الأولى',
   'كل وعد: title هو الجملة (قصيرة: الشريط سطر واحد). key و icon ما يتبدّلوش: icon هو اسم الرسمة (leaf, chart, shield, phone, headset, bolt). الشريط يرسم أربعة على الأكثر. قائمة فارغة = يرجع الشريط لشعارات صفحة /start.',
   true, 2130)
on conflict (key) do nothing;

insert into public.translations (entity, entity_key, field, locale, value, is_draft) values
  ('setting', 'site.hero_promises', 'value', 'fr', '[{"key":"scale","icon":"leaf","title":"Vous commencez selon vos moyens"},{"key":"care","icon":"chart","title":"Vous investissez, nous nous en occupons"},{"key":"numbered","icon":"shield","title":"Un olivier numéroté, à votre nom"},{"key":"follow","icon":"phone","title":"Suivez votre olivier depuis votre téléphone"}]', true),
  ('setting', 'site.hero_promises', 'value', 'de', '[{"key":"scale","icon":"leaf","title":"Sie beginnen nach Ihren Möglichkeiten"},{"key":"care","icon":"chart","title":"Sie investieren, wir kümmern uns darum"},{"key":"numbered","icon":"shield","title":"Ein nummerierter Olivenbaum auf Ihren Namen"},{"key":"follow","icon":"phone","title":"Verfolgen Sie Ihren Olivenbaum auf dem Handy"}]', true),
  ('setting', 'site.hero_promises', 'value', 'it', '[{"key":"scale","icon":"leaf","title":"Inizia secondo le Sue possibilità"},{"key":"care","icon":"chart","title":"Lei investe, noi ce ne occupiamo"},{"key":"numbered","icon":"shield","title":"Un ulivo numerato, a Suo nome"},{"key":"follow","icon":"phone","title":"Segua il Suo ulivo dal telefono"}]', true),
  ('setting', 'site.hero_promises', 'value', 'en', '[{"key":"scale","icon":"leaf","title":"You start within your means"},{"key":"care","icon":"chart","title":"You invest, we take care of it"},{"key":"numbered","icon":"shield","title":"A numbered olive tree in your name"},{"key":"follow","icon":"phone","title":"Follow your olive tree from your phone"}]', true)
on conflict (entity, entity_key, field, locale) do nothing;
