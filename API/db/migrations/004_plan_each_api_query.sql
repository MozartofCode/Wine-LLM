-- Plan every API query for its own values.
--
-- The web layer reuses prepared statements, and after a few uses Postgres may
-- switch to one general plan for all countries. That plan took 14.7 s to count
-- US wines in a price range; the plan made for the US took 0.4 s. See
-- docs/LOAD_TEST.md.
--
-- To undo: alter role anon reset plan_cache_mode; (and service_role), then the notify.
alter role anon set plan_cache_mode = 'force_custom_plan';
alter role service_role set plan_cache_mode = 'force_custom_plan';
notify pgrst, 'reload config';
