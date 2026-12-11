-- 0186 · the home page's steps band and figures band can say every one of their words, in all five languages.
--
-- The mistakes worth proving, because each of them ships silently:
--   · a scalar with no translation prints Arabic inside a German page;
--   · a steps list whose translation is short draws fewer cards than the Arabic page, and nobody notices;
--   · a translated `key` or `icon` looks up no picture, and stage-steps.tsx then skips the card;
--   · an `icon` the code has no picture for is a card that is silently skipped in every language;
--   · a step with no title is skipped too, and the title above would count a card that is not there;
--   · the title's {count} lost in translation prints «{count}» to the reader.
do $$
declare
  v_key   text;
  v_loc   text;
  v_text  text;
  v_src   text;
  v_ar    jsonb;
  v_tr    jsonb;
  v_field text;
  v_count int;
  v_words text[] := array['home.steps_badge', 'home.steps_title', 'home.steps_subtitle',
                          'home.trust_badge', 'home.trust_title', 'home.trust_subtitle'];
begin
  -- ── the steps ───────────────────────────────────────────────────────────────────────────────────────
  select s.value into v_ar
    from public.settings s
   where s.key = 'home.steps_items' and s.is_public and s.value_type = 'json' and s.group_key = 'home';
  assert v_ar is not null, 'home.steps_items is missing, not public, not json, or not in the home group';
  assert jsonb_typeof(v_ar) = 'array', 'home.steps_items is not an array';
  -- An emptied list is allowed (the band is then not drawn); a seventh card no longer fits the row.
  assert jsonb_array_length(v_ar) <= 6,
    format('home.steps_items has %s steps — the row of cards is drawn for six at most', jsonb_array_length(v_ar));

  -- Every lookup names a picture the code really has (stage-steps.tsx: STEP_ICONS).
  select count(*) into v_count
    from jsonb_array_elements(v_ar) item
   where item ->> 'icon' is null
      or item ->> 'icon' not in ('search', 'list', 'deal', 'grow', 'visit', 'phone', 'tree', 'contract');
  assert v_count = 0, format('%s rows of home.steps_items name an icon that is not drawn', v_count);

  select count(*) into v_count
    from jsonb_array_elements(v_ar) item
   where coalesce(item ->> 'key', '') = '' or coalesce(item ->> 'title', '') = '';
  assert v_count = 0, format('%s rows of home.steps_items have no key or no title', v_count);

  select count(*) - count(distinct item ->> 'key') into v_count from jsonb_array_elements(v_ar) item;
  assert v_count = 0, 'two steps of home.steps_items share a key';

  foreach v_loc in array array['fr', 'de', 'it', 'en'] loop
    select t.value into v_tr
      from public.translations t
     where t.entity = 'setting' and t.entity_key = 'home.steps_items' and t.field = 'value' and t.locale = v_loc;
    assert v_tr is not null, format('home.steps_items has no %s list', v_loc);
    assert jsonb_array_length(v_tr) = jsonb_array_length(v_ar),
      format('home.steps_items: the %s list has %s rows, Arabic has %s — the band would lose a card',
             v_loc, jsonb_array_length(v_tr), jsonb_array_length(v_ar));

    -- The lookups must line up one for one, in order.
    foreach v_field in array array['key', 'icon'] loop
      select count(*) into v_count
        from jsonb_array_elements(v_ar) with ordinality a(item, i)
        join jsonb_array_elements(v_tr) with ordinality b(item, i) on a.i = b.i
       where a.item -> v_field is distinct from b.item -> v_field;
      assert v_count = 0,
        format('home.steps_items: %s rows of the %s list carry a different `%s` than the Arabic', v_count, v_loc, v_field);
    end loop;

    select count(*) into v_count from jsonb_array_elements(v_tr) item where coalesce(item ->> 'title', '') = '';
    assert v_count = 0, format('home.steps_items: %s rows of the %s list have no title', v_count, v_loc);
  end loop;

  -- ── the scalar words ────────────────────────────────────────────────────────────────────────────────
  foreach v_key in array v_words loop
    select s.value #>> '{}' into v_src
      from public.settings s where s.key = v_key and s.is_public and s.value_type = 'text' and s.group_key = 'home';
    assert v_src is not null and v_src <> '', format('%s is missing, not public, not text, or not in the home group', v_key);

    foreach v_loc in array array['fr', 'de', 'it', 'en'] loop
      select t.value #>> '{}' into v_text
        from public.translations t
       where t.entity = 'setting' and t.entity_key = v_key and t.field = 'value' and t.locale = v_loc;
      assert v_text is not null and v_text <> '', format('%s has no %s translation', v_key, v_loc);

      -- A placeholder lost in translation prints itself to the reader.
      if v_src like '%{count}%' then
        assert v_text like '%{count}%', format('the %s %s lost {count}: %s', v_loc, v_key, v_text);
      end if;
    end loop;
  end loop;

  raise notice 'home stage sections: the steps list aligned across 4 languages, 6 words translated';
end $$;
