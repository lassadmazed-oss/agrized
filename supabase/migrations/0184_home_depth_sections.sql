-- ---------------------------------------------------------------------------
-- The home page's two drawn sections: «لماذا تختارنا؟» with its call band, and «أشجارنا .. ثروتنا»
-- (owner, 2026-12-11, against a reference render: «i want to make 2 sections … look so deep as the img …
-- make sure the work match it exactly»).
--
-- Test: supabase/tests/125_home_depth_sections.sql
--
-- WHAT IS HERE IS ONLY THE WORDS. The drawing is components/site/landing/depth-*.tsx; every sentence it
-- prints is one of these rows, so the owner changes a title, a card or a tree from the Back Office and no
-- deploy is involved. The defaults are the reference's own copy, with three corrections to its Arabic
-- («ابدأ الأن» → «ابدأ الآن», «نظم زراعتك ومراقبتها» → «نظّم زراعتك وراقبها», «واجهتك بسيطة وسهلة مناسبة»
-- → «واجهة بسيطة وسهلة، مناسبة») and the brand spelled as it is («AgriZe» in the render).
--
-- TWO LISTS, AND WHAT IN THEM IS NOT A WORD:
--   · home.why_items — the six cards. `key` and `icon` are lookups (the code finds the drawn icon by
--     `icon`: leaf, chart, headset, bolt, phone, shield); `title` and `text` are words.
--   · home.grove_cards — the tree cards. `key` and `photo` are lookups (`photo` names a bundled picture,
--     tree-1 … tree-8), `age` is a figure, `place` is a word. Seven are seeded and eight are
--     bundled: seven cards, three to a row, is the reference's five dots.
--   A translated list must keep `key`, `icon`, `photo` and `age` exactly as the Arabic has them; test 125
--   fails the build when one drifts, because a translated lookup draws nothing.
--
-- THE TREE CARDS ARE PLACEHOLDERS UNTIL THE OWNER WRITES HIS OWN. The pictures are generated to the
-- reference, and the ages and places seeded below are the reference's shape, not a count of anything.
-- They are rows precisely so that they can be replaced with real groves without touching the code.
--
-- The call band's two title lines mark their gold part with asterisks — «زراعة أذكى*..*», «مستقبل *أفضل*» —
-- so each language can put the emphasis where its own word order wants it. No asterisks, no gold.

do $$
declare
  r record;
  n integer := 2080;
begin
  for r in
    select * from (values
      ('home.why_badge', 'ليش تختارنا: الشارة',
       'لماذا تختارنا؟', 'Pourquoi nous choisir ?', 'Warum wir?', 'Perché sceglierci?', 'Why choose us?'),
      ('home.why_title', 'ليش تختارنا: العنوان',
       'منصة ذكية .. لأرض أكثر إنتاجية', 'Une plateforme intelligente… pour une terre plus productive',
       'Eine smarte Plattform … für ertragreicheres Land', 'Una piattaforma intelligente… per una terra più produttiva',
       'A smart platform… for more productive land'),
      ('home.why_subtitle', 'ليش تختارنا: الشرح',
       'نوفر لك كل الأدوات اللي تحتاجها لإدارة مزرعتك بذكاء وسهولة',
       'Tous les outils dont vous avez besoin pour gérer votre exploitation, simplement et intelligemment',
       'Alle Werkzeuge, die Sie brauchen, um Ihren Hof klug und einfach zu führen',
       'Tutti gli strumenti che ti servono per gestire la tua azienda agricola con intelligenza e semplicità',
       'Every tool you need to run your farm, smartly and simply'),
      ('home.grow_badge', 'شريط النداء: الشارة',
       'مع AgriZed', 'Avec AgriZed', 'Mit AgriZed', 'Con AgriZed', 'With AgriZed'),
      ('home.grow_title', 'شريط النداء: السطر الأول (اللي بين نجمتين * يجي ذهبي)',
       'زراعة أذكى*..*', 'Une agriculture plus intelligente*…*', 'Klügere Landwirtschaft*…*',
       'Un''agricoltura più intelligente*…*', 'Smarter farming*…*'),
      ('home.grow_title_2', 'شريط النداء: السطر الثاني (الكلمة بين نجمتين * تجي ذهبية)',
       'مستقبل *أفضل*', 'Un avenir *meilleur*', 'Eine *bessere* Zukunft', 'Un futuro *migliore*', 'A *better* future'),
      ('home.grow_text', 'شريط النداء: النص',
       'انضم إلينا اليوم وابدأ رحلتك نحو زراعة أكثر إنتاجية ومستدامة في تونس.',
       'Rejoignez-nous dès aujourd''hui et commencez votre chemin vers une agriculture plus productive et durable en Tunisie.',
       'Machen Sie heute mit und beginnen Sie Ihren Weg zu einer ertragreicheren, nachhaltigen Landwirtschaft in Tunesien.',
       'Unisciti a noi oggi e inizia il tuo percorso verso un''agricoltura più produttiva e sostenibile in Tunisia.',
       'Join us today and start your journey towards more productive, sustainable farming in Tunisia.'),
      ('home.grow_cta', 'شريط النداء: الزر',
       'ابدأ الآن', 'Commencer', 'Jetzt starten', 'Inizia ora', 'Start now'),
      ('home.grove_badge', 'أشجارنا: الشارة',
       'من حقولنا', 'De nos champs', 'Von unseren Feldern', 'Dai nostri campi', 'From our fields'),
      ('home.grove_title', 'أشجارنا: العنوان',
       'أشجارنا .. ثروتنا', 'Nos arbres… notre richesse', 'Unsere Bäume … unser Reichtum',
       'I nostri alberi… la nostra ricchezza', 'Our trees… our wealth'),
      ('home.grove_subtitle', 'أشجارنا: الشرح',
       'نعتني بأشجارنا لنمنحك أجود المنتجات بأفضل جودة',
       'Nous prenons soin de nos arbres pour vous offrir les meilleurs produits, de la meilleure qualité',
       'Wir pflegen unsere Bäume, um Ihnen die besten Erzeugnisse in bester Qualität zu geben',
       'Curiamo i nostri alberi per darti i prodotti migliori, della migliore qualità',
       'We care for our trees to bring you the finest produce at its best'),
      ('home.grove_age', 'أشجارنا: عمر الشجرة ({count} = العمر)',
       'عمر الشجرة {count}', 'Arbre de {count} ans', '{count} Jahre alt', 'Albero di {count} anni', '{count}-year-old tree'),
      ('home.grove_prev', 'أشجارنا: زر السابق',
       'السابق', 'Précédent', 'Zurück', 'Precedente', 'Previous'),
      ('home.grove_next', 'أشجارنا: زر التالي',
       'التالي', 'Suivant', 'Weiter', 'Successivo', 'Next'),
      ('home.grove_dot', 'أشجارنا: اسم النقطة ({step} من {total})',
       'الصورة {step} من {total}', 'Photo {step} sur {total}', 'Bild {step} von {total}', 'Foto {step} di {total}',
       'Photo {step} of {total}')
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

-- ---- the six cards ----------------------------------------------------------------------------------------
insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order) values
  ('home.why_items', '[{"key":"manage","icon":"leaf","title":"إدارة ذكية","text":"نظّم زراعتك وراقبها بسهولة وفعالية"},{"key":"reports","icon":"chart","title":"تقارير مفصلة","text":"تابع أداء مزرعتك من خلال تقارير دقيقة وواضحة"},{"key":"support","icon":"headset","title":"دعم فني دائم","text":"فريقنا معك في كل وقت للمساعدة والإرشاد"},{"key":"easy","icon":"bolt","title":"سهولة في الاستخدام","text":"واجهة بسيطة وسهلة، مناسبة للجميع"},{"key":"devices","icon":"phone","title":"متوافق مع كل الأجهزة","text":"استخدم المنصة من أي جهاز (هاتف - حاسوب - لوحي)"},{"key":"secure","icon":"shield","title":"أمان وموثوقية","text":"بياناتك في أمان معنا وبأعلى معايير الحماية"}]'::jsonb,
   'json', 'home', 'الصفحة الرئيسية: ليش تختارنا، البطاقات',
   'كل بطاقة: title العنوان و text الشرح. key و icon ما يتبدّلوش: icon هو اسم الرسمة (leaf, chart, headset, bolt, phone, shield).',
   true, 2100)
on conflict (key) do nothing;

insert into public.translations (entity, entity_key, field, locale, value, is_draft) values
  ('setting', 'home.why_items', 'value', 'fr', '[{"key":"manage","icon":"leaf","title":"Gestion intelligente","text":"Organisez vos cultures et suivez-les, simplement et efficacement"},{"key":"reports","icon":"chart","title":"Rapports détaillés","text":"Suivez les résultats de votre exploitation grâce à des rapports précis et clairs"},{"key":"support","icon":"headset","title":"Assistance permanente","text":"Notre équipe est à vos côtés à tout moment pour vous aider et vous guider"},{"key":"easy","icon":"bolt","title":"Facile à utiliser","text":"Une interface simple et claire, faite pour tous"},{"key":"devices","icon":"phone","title":"Compatible avec tous les appareils","text":"Utilisez la plateforme sur n’importe quel appareil (téléphone, ordinateur, tablette)"},{"key":"secure","icon":"shield","title":"Sécurité et fiabilité","text":"Vos données sont en sécurité chez nous, selon les plus hauts standards de protection"}]'::jsonb, true),
  ('setting', 'home.why_items', 'value', 'de', '[{"key":"manage","icon":"leaf","title":"Smarte Verwaltung","text":"Organisieren und überwachen Sie Ihren Anbau – einfach und wirksam"},{"key":"reports","icon":"chart","title":"Ausführliche Berichte","text":"Verfolgen Sie die Leistung Ihres Hofs mit genauen, klaren Berichten"},{"key":"support","icon":"headset","title":"Ständiger Support","text":"Unser Team ist jederzeit für Sie da – mit Hilfe und Rat"},{"key":"easy","icon":"bolt","title":"Einfach zu bedienen","text":"Eine schlichte, klare Oberfläche, für alle geeignet"},{"key":"devices","icon":"phone","title":"Auf allen Geräten","text":"Nutzen Sie die Plattform auf jedem Gerät (Handy, Computer, Tablet)"},{"key":"secure","icon":"shield","title":"Sicher und verlässlich","text":"Ihre Daten sind bei uns sicher – nach höchsten Schutzstandards"}]'::jsonb, true),
  ('setting', 'home.why_items', 'value', 'it', '[{"key":"manage","icon":"leaf","title":"Gestione intelligente","text":"Organizza le tue colture e seguile, con facilità ed efficacia"},{"key":"reports","icon":"chart","title":"Report dettagliati","text":"Segui i risultati della tua azienda con report precisi e chiari"},{"key":"support","icon":"headset","title":"Assistenza continua","text":"Il nostro team è con te in ogni momento, per aiutarti e guidarti"},{"key":"easy","icon":"bolt","title":"Facile da usare","text":"Un’interfaccia semplice e chiara, adatta a tutti"},{"key":"devices","icon":"phone","title":"Compatibile con ogni dispositivo","text":"Usa la piattaforma da qualsiasi dispositivo (telefono, computer, tablet)"},{"key":"secure","icon":"shield","title":"Sicurezza e affidabilità","text":"I tuoi dati sono al sicuro con noi, con i più alti standard di protezione"}]'::jsonb, true),
  ('setting', 'home.why_items', 'value', 'en', '[{"key":"manage","icon":"leaf","title":"Smart management","text":"Organise your crops and keep watch over them, easily and effectively"},{"key":"reports","icon":"chart","title":"Detailed reports","text":"Follow how your farm is doing through precise, clear reports"},{"key":"support","icon":"headset","title":"Support, always","text":"Our team is with you at any time, to help and to guide"},{"key":"easy","icon":"bolt","title":"Easy to use","text":"A simple, clear interface that suits everyone"},{"key":"devices","icon":"phone","title":"Works on every device","text":"Use the platform from any device (phone, computer, tablet)"},{"key":"secure","icon":"shield","title":"Safe and dependable","text":"Your data is safe with us, to the highest standards of protection"}]'::jsonb, true)
on conflict (entity, entity_key, field, locale) do nothing;

-- ---- the tree cards ---------------------------------------------------------------------------------------
insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order) values
  ('home.grove_cards', '[{"key":"t1","photo":"tree-1","age":18,"place":"تونس"},{"key":"t2","photo":"tree-2","age":20,"place":"صفاقس"},{"key":"t3","photo":"tree-3","age":15,"place":"سوسة"},{"key":"t5","photo":"tree-5","age":60,"place":"المهدية"},{"key":"t6","photo":"tree-6","age":8,"place":"زغوان"},{"key":"t7","photo":"tree-7","age":22,"place":"نابل"},{"key":"t8","photo":"tree-8","age":30,"place":"سيدي بوزيد"}]'::jsonb,
   'json', 'home', 'الصفحة الرئيسية: أشجارنا، البطاقات',
   'كل بطاقة: age عمر الشجرة و place البلاصة. key و photo ما يتبدّلوش: photo هو اسم التصويرة (tree-1 حتى tree-8). التصاور والأعمار والبلايص هنا مثال من الرسم: بدّلهم بالحقيقة.',
   true, 2101)
on conflict (key) do nothing;

insert into public.translations (entity, entity_key, field, locale, value, is_draft) values
  ('setting', 'home.grove_cards', 'value', 'fr', '[{"key":"t1","photo":"tree-1","age":18,"place":"Tunis"},{"key":"t2","photo":"tree-2","age":20,"place":"Sfax"},{"key":"t3","photo":"tree-3","age":15,"place":"Sousse"},{"key":"t5","photo":"tree-5","age":60,"place":"Mahdia"},{"key":"t6","photo":"tree-6","age":8,"place":"Zaghouan"},{"key":"t7","photo":"tree-7","age":22,"place":"Nabeul"},{"key":"t8","photo":"tree-8","age":30,"place":"Sidi Bouzid"}]'::jsonb, true),
  ('setting', 'home.grove_cards', 'value', 'de', '[{"key":"t1","photo":"tree-1","age":18,"place":"Tunis"},{"key":"t2","photo":"tree-2","age":20,"place":"Sfax"},{"key":"t3","photo":"tree-3","age":15,"place":"Sousse"},{"key":"t5","photo":"tree-5","age":60,"place":"Mahdia"},{"key":"t6","photo":"tree-6","age":8,"place":"Zaghouan"},{"key":"t7","photo":"tree-7","age":22,"place":"Nabeul"},{"key":"t8","photo":"tree-8","age":30,"place":"Sidi Bouzid"}]'::jsonb, true),
  ('setting', 'home.grove_cards', 'value', 'it', '[{"key":"t1","photo":"tree-1","age":18,"place":"Tunisi"},{"key":"t2","photo":"tree-2","age":20,"place":"Sfax"},{"key":"t3","photo":"tree-3","age":15,"place":"Susa"},{"key":"t5","photo":"tree-5","age":60,"place":"Mahdia"},{"key":"t6","photo":"tree-6","age":8,"place":"Zaghouan"},{"key":"t7","photo":"tree-7","age":22,"place":"Nabeul"},{"key":"t8","photo":"tree-8","age":30,"place":"Sidi Bouzid"}]'::jsonb, true),
  ('setting', 'home.grove_cards', 'value', 'en', '[{"key":"t1","photo":"tree-1","age":18,"place":"Tunis"},{"key":"t2","photo":"tree-2","age":20,"place":"Sfax"},{"key":"t3","photo":"tree-3","age":15,"place":"Sousse"},{"key":"t5","photo":"tree-5","age":60,"place":"Mahdia"},{"key":"t6","photo":"tree-6","age":8,"place":"Zaghouan"},{"key":"t7","photo":"tree-7","age":22,"place":"Nabeul"},{"key":"t8","photo":"tree-8","age":30,"place":"Sidi Bouzid"}]'::jsonb, true)
on conflict (entity, entity_key, field, locale) do nothing;
