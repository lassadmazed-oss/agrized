-- «زيتون مكثّف» is no longer offered in the calculator (0191_retire_intensive_scenario.sql).

do $$
begin
  assert exists (select 1 from public.ownership_scenarios s where s.code = 'intensive_grove'),
    'the scenario is switched off, never deleted: old demands and the owner''s switch still point at it';
  assert not (select s.is_active from public.ownership_scenarios s where s.code = 'intensive_grove'),
    '«زيتون مكثّف» is not offered any more';
  assert (select count(*) from public.ownership_scenarios s
          where s.is_active and s.code in ('big_productive', 'young_trees', 'bare_land', 'any')) = 4,
    'the four other choices stay on the form';
  -- What a demand that chose it before keeps: its own copy of the words.
  assert not exists (select 1 from public.interest_requests r
                     where (select s.id from public.ownership_scenarios s where s.code = 'intensive_grove') = any (r.scenario_ids)
                       and coalesce(array_length(r.scenario_labels, 1), 0) = 0),
    'every demand that chose it still carries the label it was sent with';
end $$;
