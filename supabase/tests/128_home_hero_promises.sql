-- 0188 · the strip at the foot of the home page's first screen has a list of its own, in all five languages.
--
-- The mistakes worth proving, because each of them ships silently:
--   · a fifth promise is cut off by the page (heroPromises(config, 4)) and nobody is told;
--   · a promise with no title is skipped, and the strip is one cell short in one language only;
--   · an `icon` the stage has no picture for falls back to the picture of its POSITION — a shield on a
--     sentence about the phone;
--   · a translation that is short, or whose `key`/`icon` drifted, draws a different strip per language.
do $$
declare
  v_ar    jsonb;
  v_tr    jsonb;
  v_loc   text;
  v_count int;
begin
  select s.value into v_ar
    from public.settings s
   where s.key = 'site.hero_promises' and s.is_public and s.value_type = 'json';
  assert v_ar is not null, 'site.hero_promises is missing, not public, or not json';
  assert jsonb_typeof(v_ar) = 'array', 'site.hero_promises is not an array';
  -- An emptied list is allowed: the strip then falls back to the slogans of /start (hero.tsx).
  assert jsonb_array_length(v_ar) <= 4,
    format('site.hero_promises has %s rows — the strip draws four at most', jsonb_array_length(v_ar));

  select count(*) into v_count
    from jsonb_array_elements(v_ar) item
   where coalesce(btrim(item ->> 'title'), '') = '';
  assert v_count = 0, format('%s rows of site.hero_promises have no title', v_count);

  -- Every lookup names a picture the stage really has (hero-stage.tsx: BAR_GLYPHS).
  select count(*) into v_count
    from jsonb_array_elements(v_ar) item
   where item ->> 'icon' is null
      or item ->> 'icon' not in ('leaf', 'chart', 'shield', 'phone', 'headset', 'bolt');
  assert v_count = 0, format('%s rows of site.hero_promises name an icon the strip has no picture for', v_count);

  -- A strip is one line of glass: a sentence does not fit a cell.
  select count(*) into v_count
    from jsonb_array_elements(v_ar) item
   where char_length(item ->> 'title') > 40;
  assert v_count = 0, format('%s Arabic rows of site.hero_promises are longer than 40 characters', v_count);

  foreach v_loc in array array['fr', 'de', 'it', 'en'] loop
    select t.value into v_tr
      from public.translations t
     where t.entity = 'setting' and t.entity_key = 'site.hero_promises' and t.field = 'value' and t.locale = v_loc;
    assert v_tr is not null, format('site.hero_promises has no %s translation', v_loc);
    assert jsonb_typeof(v_tr) = 'array' and jsonb_array_length(v_tr) = jsonb_array_length(v_ar),
      format('the %s translation of site.hero_promises does not have the Arabic list''s %s rows', v_loc, jsonb_array_length(v_ar));

    -- Same lookups, in the same order.
    select count(*) into v_count
      from jsonb_array_elements(v_ar) with ordinality a(item, n)
      join jsonb_array_elements(v_tr) with ordinality b(item, n) using (n)
     where a.item ->> 'key' is distinct from b.item ->> 'key'
        or a.item ->> 'icon' is distinct from b.item ->> 'icon';
    assert v_count = 0, format('%s rows of the %s translation of site.hero_promises changed a key or an icon', v_count, v_loc);

    select count(*) into v_count
      from jsonb_array_elements(v_tr) item
     where coalesce(btrim(item ->> 'title'), '') = '';
    assert v_count = 0, format('%s rows of the %s translation of site.hero_promises have no title', v_count, v_loc);
  end loop;
end $$;
