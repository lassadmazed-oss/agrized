-- 0185 · the showcase's first and last band can say every one of their words, in all five languages, and
-- the clients' words cannot be published half-written.
--
-- The mistakes worth proving, because each of them ships silently:
--   · a scalar with no translation prints Arabic inside a German page;
--   · a placeholder lost in translation prints itself to the reader («{count}», «{step}»);
--   · a plural left open («{count, plural, one {an}») is returned as written — braces on the home page;
--   · a voice with no name or no sentence is a card with a hole in it, and one with stars outside 1–5 is
--     drawn as five by the code — the owner would be publishing a rating he did not type;
--   · a translated list of voices that is shorter than the Arabic one drops a client in that language, and
--     one whose `key`, `stars` or `photo` drifted gives the same person a different face or a different mark.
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
  v_words text[] := array['home.offers_badge', 'home.offers_title', 'home.offers_subtitle', 'home.offers_cta',
                          'home.offers_price_note', 'home.offers_fact_available', 'home.offers_fact_trees',
                          'home.offers_kind', 'home.offers_kind_aged', 'home.rail_prev', 'home.rail_next',
                          'home.rail_dot', 'home.voices_badge', 'home.voices_title', 'home.voices_stars'];
begin
  -- ── the scalar words ───────────────────────────────────────────────────────────────
  foreach v_key in array v_words loop
    select s.value #>> '{}' into v_src
      from public.settings s where s.key = v_key and s.is_public and s.value_type = 'text' and s.group_key = 'home';
    assert v_src is not null and v_src <> '', format('%s is missing, not public, not text, or not in the home group', v_key);
    assert length(v_src) - length(replace(v_src, '{', '')) = length(v_src) - length(replace(v_src, '}', '')),
      format('%s has unbalanced braces: %s', v_key, v_src);

    foreach v_loc in array array['fr', 'de', 'it', 'en'] loop
      select t.value #>> '{}' into v_text
        from public.translations t
       where t.entity = 'setting' and t.entity_key = v_key and t.field = 'value' and t.locale = v_loc;
      assert v_text is not null and v_text <> '', format('%s has no %s translation', v_key, v_loc);
      assert length(v_text) - length(replace(v_text, '{', '')) = length(v_text) - length(replace(v_text, '}', '')),
        format('the %s %s has unbalanced braces: %s', v_loc, v_key, v_text);

      -- A placeholder lost in translation prints itself to the reader, or prints nothing where a figure was.
      if v_src like '%{count%' then
        assert v_text like '%{count%', format('the %s %s lost {count}: %s', v_loc, v_key, v_text);
      end if;
      if v_src like '%{step}%' then
        assert v_text like '%{step}%' and v_text like '%{total}%',
          format('the %s %s lost a placeholder: %s', v_loc, v_key, v_text);
      end if;
    end loop;
  end loop;

  -- ── the clients' words ────────────────────────────────────────────────────────────
  select s.value into v_ar from public.settings s where s.key = 'home.voices_items' and s.is_public and s.value_type = 'json';
  assert v_ar is not null, 'home.voices_items is missing, not public, or not json';
  assert jsonb_typeof(v_ar) = 'array', 'home.voices_items is not an array';

  select count(*) into v_count
    from jsonb_array_elements(v_ar) item
   where coalesce(btrim(item ->> 'name'), '') = '' or coalesce(btrim(item ->> 'text'), '') = ''
      or coalesce(btrim(item ->> 'key'), '') = '';
  assert v_count = 0, format('%s rows of home.voices_items have no key, no name or no sentence', v_count);

  select count(*) into v_count
    from jsonb_array_elements(v_ar) item
   where jsonb_typeof(item -> 'stars') is distinct from 'number'
      or (item ->> 'stars')::numeric not in (1, 2, 3, 4, 5);
  assert v_count = 0, format('%s rows of home.voices_items carry stars that are not a whole number from 1 to 5', v_count);

  select count(*) - count(distinct item ->> 'key') into v_count from jsonb_array_elements(v_ar) item;
  assert v_count = 0, 'two rows of home.voices_items share a key';

  -- A translation of the list is optional (an untranslated voice is shown in Arabic, which is what the
  -- client said) — but one that exists must be the same people, in the same order, with the same marks.
  foreach v_loc in array array['fr', 'de', 'it', 'en'] loop
    select t.value into v_tr
      from public.translations t
     where t.entity = 'setting' and t.entity_key = 'home.voices_items' and t.field = 'value' and t.locale = v_loc;
    continue when v_tr is null;
    assert jsonb_typeof(v_tr) = 'array', format('the %s home.voices_items is not an array', v_loc);
    assert jsonb_array_length(v_tr) = jsonb_array_length(v_ar),
      format('home.voices_items: the %s list has %s rows, Arabic has %s — a client would be missing',
             v_loc, jsonb_array_length(v_tr), jsonb_array_length(v_ar));
    foreach v_field in array array['key', 'stars', 'photo'] loop
      select count(*) into v_count
        from jsonb_array_elements(v_ar) with ordinality a(item, i)
        join jsonb_array_elements(v_tr) with ordinality b(item, i) on a.i = b.i
       where a.item -> v_field is distinct from b.item -> v_field;
      assert v_count = 0,
        format('home.voices_items: %s rows of the %s list carry a different `%s` than the Arabic', v_count, v_loc, v_field);
    end loop;
  end loop;

  raise notice 'home showcase sections: 15 words translated into 4 languages, % client voice(s) well-formed',
    jsonb_array_length(v_ar);
end $$;
