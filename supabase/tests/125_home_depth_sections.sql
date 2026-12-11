-- 0184 · the home page's drawn scene («لماذا تختارنا؟» and its call band) can say every one of its words,
-- in all five languages. 0187 · the row of trees that stood under it is gone, words and all.
--
-- The mistakes worth proving, because each of them ships silently:
--   · a scalar with no translation prints Arabic inside a German page;
--   · a LIST whose translation is short draws fewer cards than the Arabic page, and nobody notices;
--   · a translated `key` or `icon` looks up no drawing, and the card renders without its picture;
--   · an `icon` the code has no picture for is a card that is silently skipped;
--   · the gold word of the call band is marked with asterisks, and a translator who drops one prints «*»;
--   · a retired setting left behind is a Back Office field that changes nothing (0187).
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
  v_lists text[] := array['home.why_items'];
  v_words text[] := array['home.why_badge', 'home.why_title', 'home.why_subtitle', 'home.grow_badge', 'home.grow_title',
                          'home.grow_title_2', 'home.grow_text', 'home.grow_cta'];
begin
  -- ── the list ───────────────────────────────────────────────────────────────────────────────────────────
  foreach v_key in array v_lists loop
    select s.value into v_ar from public.settings s where s.key = v_key and s.is_public and s.value_type = 'json';
    assert v_ar is not null, format('%s is missing, not public, or not json', v_key);
    assert jsonb_typeof(v_ar) = 'array', format('%s is not an array', v_key);

    foreach v_loc in array array['fr', 'de', 'it', 'en'] loop
      select t.value into v_tr
        from public.translations t
       where t.entity = 'setting' and t.entity_key = v_key and t.field = 'value' and t.locale = v_loc;
      assert v_tr is not null, format('%s has no %s list', v_key, v_loc);
      assert jsonb_array_length(v_tr) = jsonb_array_length(v_ar),
        format('%s: the %s list has %s rows, Arabic has %s — the section would lose a card',
               v_key, v_loc, jsonb_array_length(v_tr), jsonb_array_length(v_ar));

      -- The lookups must line up one for one, in order.
      foreach v_field in array array['key', 'icon'] loop
        select count(*) into v_count
          from jsonb_array_elements(v_ar) with ordinality a(item, i)
          join jsonb_array_elements(v_tr) with ordinality b(item, i) on a.i = b.i
         where a.item -> v_field is distinct from b.item -> v_field;
        assert v_count = 0,
          format('%s: %s rows of the %s list carry a different `%s` than the Arabic', v_key, v_count, v_loc, v_field);
      end loop;
    end loop;
  end loop;

  -- Every lookup names a picture the code really has (depth-scene.tsx: WHY_ICONS).
  select count(*) into v_count
    from jsonb_array_elements((select s.value from public.settings s where s.key = 'home.why_items')) item
   where item ->> 'icon' not in ('leaf', 'chart', 'headset', 'bolt', 'phone', 'shield') or item ->> 'icon' is null;
  assert v_count = 0, format('%s rows of home.why_items name an icon that is not drawn', v_count);

  -- ── 0187: nothing of the trees is left for the Back Office to show ─────────────────────────────────────
  select count(*) into v_count from public.settings s where s.key like 'home.grove\_%';
  assert v_count = 0, format('%s home.grove_* settings are still there; nothing reads them', v_count);
  select count(*) into v_count
    from public.translations t where t.entity = 'setting' and t.entity_key like 'home.grove\_%';
  assert v_count = 0, format('%s translations still point at a home.grove_* setting that is gone', v_count);

  -- ── the scalar words ───────────────────────────────────────────────────────────────────────────────────
  foreach v_key in array v_words loop
    select s.value #>> '{}' into v_src
      from public.settings s where s.key = v_key and s.is_public and s.value_type = 'text' and s.group_key = 'home';
    assert v_src is not null and v_src <> '', format('%s is missing, not public, not text, or not in the home group', v_key);
    if v_key in ('home.grow_title', 'home.grow_title_2') then
      assert length(v_src) - length(replace(v_src, '*', '')) in (0, 2), format('%s has an unpaired asterisk: %s', v_key, v_src);
    end if;

    foreach v_loc in array array['fr', 'de', 'it', 'en'] loop
      select t.value #>> '{}' into v_text
        from public.translations t
       where t.entity = 'setting' and t.entity_key = v_key and t.field = 'value' and t.locale = v_loc;
      assert v_text is not null and v_text <> '', format('%s has no %s translation', v_key, v_loc);

      -- A placeholder lost in translation prints itself to the reader.
      if v_src like '%{count}%' then
        assert v_text like '%{count}%', format('the %s %s lost {count}: %s', v_loc, v_key, v_text);
      end if;
      if v_src like '%{step}%' then
        assert v_text like '%{step}%' and v_text like '%{total}%',
          format('the %s %s lost a placeholder: %s', v_loc, v_key, v_text);
      end if;
      -- The gold word is the text between two asterisks: none, or exactly two.
      if v_key in ('home.grow_title', 'home.grow_title_2') then
        assert length(v_text) - length(replace(v_text, '*', '')) in (0, 2),
          format('the %s %s has an unpaired asterisk: %s', v_loc, v_key, v_text);
      end if;
    end loop;
  end loop;

  raise notice 'home depth scene: 1 list aligned across 4 languages, 8 words translated, the trees retired';
end $$;
