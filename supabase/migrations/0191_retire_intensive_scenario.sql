-- 0191 · «زيتون مكثّف» leaves the calculator's «نوع المشروع» step.
--
-- Its test is supabase/tests/131_retire_intensive_scenario.sql (rolled back):
--   node --env-file=.env scripts/db-dry-run.mjs supabase/migrations/0191_retire_intensive_scenario.sql supabase/tests/131_retire_intensive_scenario.sql
--
-- THE OWNER, 2026-12-12: «in the form remove this — زيتون مكثّف / Oliviers en intensif».
--
-- Switched off, not deleted. src/lib/config.ts reads only active scenarios, so /start stops offering it in
-- every language at once; the five demands that already chose it keep their own copy of the words
-- (interest_requests.scenario_labels) and still read as they were sent. The owner can bring it back from
-- الإعدادات ← القوائم ← «نوع المشروع» with one switch.

update public.ownership_scenarios
   set is_active = false, updated_at = now()
 where code = 'intensive_grove' and is_active;
