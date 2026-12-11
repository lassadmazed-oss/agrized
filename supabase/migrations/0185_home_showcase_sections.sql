-- ---------------------------------------------------------------------------
-- The home page's showcase, first and last band: «فرص استثمارية مختارة بعناية» (the offers carousel) and
-- «ثقة عملائنا .. هي أكبر دليل على نجاحنا» (what clients say) — owner, 2026-12-11, against a reference
-- render: «study this img and make sure the work match it exactly».
--
-- Test: supabase/tests/126_home_showcase_sections.sql
--
-- WHAT IS HERE IS ONLY THE WORDS. The drawing is components/site/landing/showcase-*.tsx; every sentence it
-- prints is one of these rows, in five languages, so the owner changes a title or a button from the Back
-- Office and no deploy is involved. The defaults are the reference's own copy.
--
-- WHAT IS DELIBERATELY NOT HERE:
--   · THE OFFERS. The cards are the live catalogue — name, place, photograph, price, stock and area are read
--     from public_projects() and public_offer_stock() like everywhere else on the site. The reference prints
--     «عائد سنوي ≈ 16%» in the middle of each card; no offer carries a yield, so that cell shows the trees
--     still available instead (counted over rows of public.trees, 0054). A promised return is not a label.
--   · THE CLIENTS. `home.voices_items` is seeded EMPTY, and the band is not drawn while it is empty. A
--     sentence in quotation marks under a name and five stars is a claim that a person said it; the three
--     people in the reference are a designer's sample, and publishing them would be publishing invented
--     reviews. The owner adds a voice the day a client agrees to one:
--         [{"key":"v1","name":"…","role":"…","text":"…","stars":5,"photo":""}]
--     `text` may hold a line break; `stars` is 1–5; `photo` is the address of a square portrait or empty,
--     in which case the card shows the first letter of the name.
--
-- The carousel's own words (previous, next, «page 2 of 4») are shared by both bands: home.rail_*.

do $$
declare
  r record;
  n integer := 2180;
begin
  for r in
    select * from (values
      ('home.offers_badge', 'العروض: الشارة',
       'مشاريعنا المتاحة', 'Nos projets disponibles', 'Unsere verfügbaren Projekte', 'I nostri progetti disponibili',
       'Our available projects'),
      ('home.offers_title', 'العروض: العنوان',
       'فرص استثمارية مختارة بعناية', 'Des opportunités d''investissement choisies avec soin',
       'Sorgfältig ausgewählte Investitionsmöglichkeiten', 'Opportunità di investimento scelte con cura',
       'Investment opportunities, carefully selected'),
      ('home.offers_subtitle', 'العروض: الشرح',
       'مشاريع رقمية جاهزة ومربحة في المجال الفلاحي',
       'Des projets numériques, prêts et rentables, dans le domaine agricole',
       'Digitale, fertige und rentable Projekte in der Landwirtschaft',
       'Progetti digitali, pronti e redditizi, nel settore agricolo',
       'Digital projects in farming, ready and profitable'),
      ('home.offers_cta', 'العروض: زر البطاقة',
       'تفاصيل المشروع', 'Détails du projet', 'Projektdetails', 'Dettagli del progetto', 'Project details'),
      ('home.offers_price_note', 'العروض: الكلام الصغير فوق السعر',
       'ابتداءً من', 'À partir de', 'Ab', 'A partire da', 'From'),
      ('home.offers_fact_available', 'العروض: تحت عدد الزياتين المتاحة',
       'زيتونة متاحة', 'oliviers disponibles', 'Olivenbäume frei', 'olivi disponibili', 'olive trees available'),
      ('home.offers_fact_trees', 'العروض: تحت عدد الزياتين (وقت المخزون موش محسوب)',
       'زيتونة', 'oliviers', 'Olivenbäume', 'olivi', 'olive trees'),
      ('home.offers_kind', 'العروض: السطر الرمادي تحت الاسم',
       'أرض فلاحية + زياتينها', 'Terre agricole + ses oliviers', 'Ackerland + seine Olivenbäume',
       'Terreno agricolo + i suoi olivi', 'Farmland + its olive trees'),
      ('home.offers_kind_aged', 'العروض: السطر الرمادي وقت عمر الزياتين معروف ({count} = العمر)',
       'أرض + زياتين عمرها {count, plural, one {عام} two {عامين} few {# أعوام} other {# عام}}',
       'Terre + oliviers de {count, plural, one {# an} other {# ans}}',
       'Land + {count, plural, one {# Jahr} other {# Jahre}} alte Olivenbäume',
       'Terreno + olivi di {count, plural, one {# anno} other {# anni}}',
       'Land + {count}-year-old olive trees'),
      ('home.rail_prev', 'الشريط المتحرك: زر السابق',
       'السابق', 'Précédent', 'Zurück', 'Precedente', 'Previous'),
      ('home.rail_next', 'الشريط المتحرك: زر التالي',
       'التالي', 'Suivant', 'Weiter', 'Successivo', 'Next'),
      ('home.rail_dot', 'الشريط المتحرك: اسم النقطة ({step} من {total})',
       'الصفحة {step} من {total}', 'Page {step} sur {total}', 'Seite {step} von {total}', 'Pagina {step} di {total}',
       'Page {step} of {total}'),
      ('home.voices_badge', 'آراء العملاء: الشارة',
       'ماذا يقول عملاؤنا؟', 'Ce que disent nos clients', 'Was unsere Kunden sagen', 'Cosa dicono i nostri clienti',
       'What our clients say'),
      ('home.voices_title', 'آراء العملاء: العنوان',
       'ثقة عملائنا .. هي أكبر دليل على نجاحنا', 'La confiance de nos clients… notre plus belle preuve de réussite',
       'Das Vertrauen unserer Kunden … der beste Beweis unseres Erfolgs',
       'La fiducia dei nostri clienti… la prova più grande del nostro successo',
       'Our clients'' trust… the best proof of our success'),
      ('home.voices_stars', 'آراء العملاء: قراءة النجوم ({count} = عدد النجوم)',
       '{count} من 5', '{count} sur 5', '{count} von 5', '{count} su 5', '{count} out of 5')
    ) as v(key, label, ar, fr, de, it, en)
  loop
    insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order)
    values (r.key, to_jsonb(r.ar), 'text', 'home', 'الصفحة الرئيسية: ' || r.label, null, true, n)
    on conflict (key) do nothing;
    insert into public.translations (entity, entity_key, field, locale, value, is_draft) values
      ('setting', r.key, 'value', 'fr', to_jsonb(r.fr), true),
      ('setting', r.key, 'value', 'de', to_jsonb(r.de), true),
      ('setting', r.key, 'value', 'it', to_jsonb(r.it), true),
      ('setting', r.key, 'value', 'en', to_jsonb(r.en), true)
    on conflict (entity, entity_key, field, locale) do nothing;
    n := n + 1;
  end loop;
end $$;

-- ---- what clients say: empty until the owner writes a real one ---------------------------------------------
insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order) values
  ('home.voices_items', '[]'::jsonb, 'json', 'home', 'الصفحة الرئيسية: آراء العملاء، البطاقات',
   'كل بطاقة: name الاسم، role الصفة (مثلاً «فلاح ومستثمر»)، text كلام العميل (ينجم يكون على سطرين)، stars عدد النجوم من 1 حتى 5، photo رابط تصويرة مربّعة وإلا فارغ (تظهر الحرف الأول من الاسم). key اسم قصير ما يتبدّلش. القسم ما يظهرش في الصفحة ما دامت القائمة فارغة: اكتب كان كلام عملاء حقيقيين وافقوا على نشره. مثال: [{"key":"v1","name":"…","role":"…","text":"…","stars":5,"photo":""}]',
   true, 2200)
on conflict (key) do nothing;
