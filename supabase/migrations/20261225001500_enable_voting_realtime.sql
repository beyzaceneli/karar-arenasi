BEGIN;
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'voting_sessions') THEN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.voting_sessions;
 END IF;
 IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'votes') THEN
  RAISE EXCEPTION 'Raw votes must not be published';
 END IF;
END $$;
COMMIT;
