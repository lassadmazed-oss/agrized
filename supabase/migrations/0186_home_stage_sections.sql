-- ---------------------------------------------------------------------------
-- The home page's steps band and figures band: «بكل بساطة، في 4 خطوات» and «منصة موثوقة في السوق التونسي»
-- (owner, 2026-12-11, against a reference render of four stacked bands: «fully redesign the landing page …
-- make sure the work match it exactly»). The other two bands of that render — the offers and the clients'
-- words — are seeded by 0185.
--
-- Test: supabase/tests/127_home_stage_sections.sql
--
-- WHAT IS HERE IS ONLY THE WORDS. The drawing is components/site/landing/stage-*.tsx; every sentence it
-- prints is one of these rows, so the owner changes a title or a step from the Back Office and no deploy
-- is involved.
--
-- THE DEFAULTS ARE THE REFERENCE'S OWN COPY, WITH THREE CHANGES, each because the render was drawn for a
-- generic product and this one has to be true:
--   · «من البحث إلي الاستثمار» → «إلى». A spelling slip in the render.
--   · step 2 «اطلب ديمو» → «اطلب التفاصيل». There is no demo to ask for here; what a visitor really does is
--     leave a request and get the project's details back. The line under it is the render's, unchanged.
--   · step 4's line «وانطلق نحو الربح» → «وتابع أشجارك من هاتفك». The site promises no profit anywhere
--     (it shows scenarios and says so); a home-page card is not the place to start. What a buyer does get
--     on day one is the follow-up of his own trees, so the card says that.
--
-- THE FIGURES BAND HAS NO FIGURES HERE, ON PURPOSE. The render prints 524 trees and 2,086 hectares because
-- a drawing needs numbers. The band prints the page's own four counts (trees, people, hectares,
-- governorates), computed from the database at request time; only its pill, title and line are words.
--
-- ONE LIST, AND WHAT IN IT IS NOT A WORD:
--   · home.steps_items — the steps. `key` and `icon` are lookups (the code finds the picture by `icon`:
--     search, list, deal, grow, visit, phone, tree, contract); `title` and `text` are words.
--   A translated list must keep `key` and `icon` exactly as the Arabic has them; test 127 fails the build
--   when one drifts, because a translated lookup draws nothing.
--
-- The steps title carries {count}: the band fills it with the number of steps it actually drew, so the
-- owner can add a fifth step without the title still saying four.

do $$
declare
  r record;
  n integer := 2140;
begin
  for r in
    select * from (values
      ('home.steps_badge', 'الخطوات: الشارة',
       'كيف تعمل AgriZed؟', 'Comment fonctionne AgriZed ?', 'So funktioniert AgriZed', 'Come funziona AgriZed?',
       'How does AgriZed work?'),
      ('home.steps_title', 'الخطوات: العنوان ({count} = عدد الخطوات)',
       'بكل بساطة، في {count} خطوات', 'En toute simplicité, en {count} étapes', 'Ganz einfach, in {count} Schritten',
       'Con semplicità, in {count} passi', 'Simply, in {count} steps'),
      ('home.steps_subtitle', 'الخطوات: الشرح',
       'من البحث إلى الاستثمار، معنا العملية أسهل وأسرع',
       'De la recherche à l''investissement, avec nous tout est plus simple et plus rapide',
       'Von der Suche bis zur Investition: mit uns geht es einfacher und schneller',
       'Dalla ricerca all''investimento, con noi tutto è più semplice e più rapido',
       'From searching to investing, with us it is simpler and faster'),
      ('home.trust_badge', 'شريط الأرقام: الشارة',
       'أرقامنا تتحدث', 'Nos chiffres parlent', 'Unsere Zahlen sprechen', 'I nostri numeri parlano', 'Our numbers speak'),
      ('home.trust_title', 'شريط الأرقام: العنوان',
       'منصة موثوقة في السوق التونسي', 'Une plateforme de confiance sur le marché tunisien',
       'Eine vertrauenswürdige Plattform auf dem tunesischen Markt', 'Una piattaforma affidabile sul mercato tunisino',
       'A trusted platform in the Tunisian market'),
      ('home.trust_subtitle', 'شريط الأرقام: الشرح',
       'ثقة عملائنا هي سر نجاحنا', 'La confiance de nos clients est le secret de notre réussite',
       'Das Vertrauen unserer Kunden ist das Geheimnis unseres Erfolgs',
       'La fiducia dei nostri clienti è il segreto del nostro successo',
       'Our clients'' trust is the secret of our success')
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

-- ---- the steps --------------------------------------------------------------------------------------------
insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order) values
  ('home.steps_items', '[{"key":"browse","icon":"search","title":"تصفح المشاريع","text":"اكتشف أفضل الفرص في المجال الفلاحي"},{"key":"details","icon":"list","title":"اطلب التفاصيل","text":"احصل على معلومات مفصلة حول المشروع"},{"key":"deal","icon":"deal","title":"أكمل الصفقة","text":"بكل أمان وشفافية"},{"key":"start","icon":"grow","title":"ابدأ الاستثمار","text":"وتابع أشجارك من هاتفك"}]'::jsonb,
   'json', 'home', 'الصفحة الرئيسية: الخطوات، البطاقات',
   'كل خطوة: title العنوان و text الشرح. key و icon ما يتبدّلوش: icon هو اسم الرسمة (search, list, deal, grow, visit, phone, tree, contract). العنوان يحسب عدد الخطوات وحدو.',
   true, 2150)
on conflict (key) do nothing;

insert into public.translations (entity, entity_key, field, locale, value, is_draft) values
  ('setting', 'home.steps_items', 'value', 'fr', '[{"key":"browse","icon":"search","title":"Parcourez les projets","text":"Découvrez les meilleures opportunités du secteur agricole"},{"key":"details","icon":"list","title":"Demandez les détails","text":"Recevez des informations détaillées sur le projet"},{"key":"deal","icon":"deal","title":"Concluez l’accord","text":"En toute sécurité et transparence"},{"key":"start","icon":"grow","title":"Commencez à investir","text":"Et suivez vos arbres depuis votre téléphone"}]'::jsonb, true),
  ('setting', 'home.steps_items', 'value', 'de', '[{"key":"browse","icon":"search","title":"Projekte entdecken","text":"Finden Sie die besten Gelegenheiten in der Landwirtschaft"},{"key":"details","icon":"list","title":"Details anfordern","text":"Erhalten Sie ausführliche Informationen zum Projekt"},{"key":"deal","icon":"deal","title":"Abschluss machen","text":"Sicher und transparent"},{"key":"start","icon":"grow","title":"Investition starten","text":"Und verfolgen Sie Ihre Bäume vom Handy aus"}]'::jsonb, true),
  ('setting', 'home.steps_items', 'value', 'it', '[{"key":"browse","icon":"search","title":"Sfoglia i progetti","text":"Scopri le migliori opportunità del settore agricolo"},{"key":"details","icon":"list","title":"Chiedi i dettagli","text":"Ricevi informazioni dettagliate sul progetto"},{"key":"deal","icon":"deal","title":"Concludi l’accordo","text":"In piena sicurezza e trasparenza"},{"key":"start","icon":"grow","title":"Inizia a investire","text":"E segui i tuoi alberi dal telefono"}]'::jsonb, true),
  ('setting', 'home.steps_items', 'value', 'en', '[{"key":"browse","icon":"search","title":"Browse the projects","text":"Discover the best opportunities in farming"},{"key":"details","icon":"list","title":"Ask for the details","text":"Get detailed information about the project"},{"key":"deal","icon":"deal","title":"Close the deal","text":"Safely and transparently"},{"key":"start","icon":"grow","title":"Start investing","text":"And follow your trees from your phone"}]'::jsonb, true)
on conflict (entity, entity_key, field, locale) do nothing;
