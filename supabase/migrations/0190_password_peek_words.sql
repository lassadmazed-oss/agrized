-- 0190 · «أظهر كلمة السرّ» / «أخفِ كلمة السرّ» — THE WORDS OF THE EYE IN A PASSWORD FIELD.
--
-- Every password field got a button that shows what was typed (owner, 2026-12-11, on the sign-in screen:
-- «add unhide button to see password»). The button is a picture — an eye, an eye struck through — so it
-- needs a name a screen reader can say and a tooltip can show. Two shared words, under ui.common, which
-- travels to every page with the language and the units (the same road as ui.common.close, 0119).

insert into public.settings (key, value, value_type, group_key, label_ar, description_ar, is_public, sort_order)
values
  ('ui.common.show_password', to_jsonb('أظهر كلمة السرّ'::text), 'text', 'ui', 'زرّ «أظهر كلمة السرّ»',
   'الاسم المسموع لزرّ العين في خانة كلمة السرّ، وقت اللي الكلمة مخبّية.', true, 41),
  ('ui.common.hide_password', to_jsonb('أخفِ كلمة السرّ'::text), 'text', 'ui', 'زرّ «أخفِ كلمة السرّ»',
   'الاسم المسموع لزرّ العين في خانة كلمة السرّ، وقت اللي الكلمة ظاهرة.', true, 42)
on conflict (key) do nothing;

insert into public.translations (entity, entity_key, field, locale, value, is_draft) values
  ('setting', 'ui.common.show_password', 'value', 'fr', '"Afficher le mot de passe"', true),
  ('setting', 'ui.common.show_password', 'value', 'de', '"Passwort anzeigen"', true),
  ('setting', 'ui.common.show_password', 'value', 'it', '"Mostra la password"', true),
  ('setting', 'ui.common.show_password', 'value', 'en', '"Show password"', true),
  ('setting', 'ui.common.hide_password', 'value', 'fr', '"Masquer le mot de passe"', true),
  ('setting', 'ui.common.hide_password', 'value', 'de', '"Passwort verbergen"', true),
  ('setting', 'ui.common.hide_password', 'value', 'it', '"Nascondi la password"', true),
  ('setting', 'ui.common.hide_password', 'value', 'en', '"Hide password"', true)
on conflict (entity, entity_key, field, locale) do nothing;
