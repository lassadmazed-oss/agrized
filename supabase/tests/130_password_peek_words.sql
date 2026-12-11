-- The eye's two words (0190).

do $$
declare
  word text;
begin
  foreach word in array array['ui.common.show_password', 'ui.common.hide_password'] loop
    assert exists (
      select 1 from public.settings
      where key = word and is_public and value_type = 'text' and coalesce(value #>> '{}', '') <> ''
    ), format('%s is a public text with something in it', word);

    assert (
      select count(*) from public.translations
      where entity = 'setting' and entity_key = word and field = 'value' and locale in ('fr', 'de', 'it', 'en')
    ) = 4, format('%s is said in the four other languages', word);
  end loop;

  -- Two different states need two different names, or the button says the same thing whatever it does.
  assert (select value from public.settings where key = 'ui.common.show_password')
      <> (select value from public.settings where key = 'ui.common.hide_password'),
    'showing and hiding are not called the same thing';
end $$;

-- The words ride to the page with the visitor's own key.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

do $$
begin
  assert (select count(*) from public.settings where key in ('ui.common.show_password', 'ui.common.hide_password')) = 2,
    'a visitor''s page can read both words';
end $$;

reset role;
