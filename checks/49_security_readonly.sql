-- Run in SQL Editor; read-only catalog audit, not an end-to-end RLS test.
SELECT c.relname, c.relrowsecurity AS rls,
 has_table_privilege('anon',c.oid,'SELECT') AS anon_read,
 has_table_privilege('authenticated',c.oid,'INSERT,UPDATE,DELETE,TRUNCATE') AS client_write
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind='r' ORDER BY c.relname;
SELECT schemaname,tablename,policyname,roles,cmd,qual FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname;
SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) AS args,p.prosecdef,p.proconfig,
 has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
 has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','private') ORDER BY n.nspname,p.proname;
SELECT * FROM pg_publication_tables WHERE pubname='supabase_realtime' ORDER BY tablename;
SELECT jobid,jobname,schedule,active FROM cron.job ORDER BY jobid;
SELECT jobid,status,return_message,start_time,end_time FROM cron.job_run_details ORDER BY start_time DESC LIMIT 20;
