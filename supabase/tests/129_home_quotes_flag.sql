-- The quote strip's switch (0189).

do $$
begin
  assert exists (select 1 from public.feature_flags where key = 'home_quotes'),
    'the quote strip has a switch of its own';

  assert exists (
    select 1 from public.feature_flags
    where key = 'home_quotes' and coalesce(label_ar, '') <> '' and coalesce(description_ar, '') <> ''
  ), 'the switch says, in the Back Office, what it shows and what it hides';

  -- Hiding the strip must not have cost its copy: the switch is the reason the lines could stay.
  assert (
    select jsonb_array_length(value) from public.settings where key = 'site.quotes'
  ) >= 3, 'the quotes are still there for the day the strip is switched back on';
end $$;

-- The page decides with the visitor's own key, so a visitor must be able to read the switch.
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

do $$
begin
  assert exists (select 1 from public.feature_flags where key = 'home_quotes'),
    'a visitor''s page can read the quote strip''s switch';
end $$;

reset role;
