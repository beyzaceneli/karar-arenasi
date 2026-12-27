-- Run separately in SQL Editor as administrator. No changes.
SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args,
 p.prosecdef, p.proconfig,
 has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
 has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname IN ('public','private') AND p.prosecdef ORDER BY 1,2,3;
-- Run after scheduler migration:
SELECT room_id, occurred_at, sqlstate FROM private.connection_scheduler_errors ORDER BY occurred_at DESC LIMIT 50;
