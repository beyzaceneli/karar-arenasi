BEGIN;
CREATE TABLE private.connection_scheduler_errors (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id uuid NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  sqlstate text NOT NULL
);
ALTER TABLE private.connection_scheduler_errors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.connection_scheduler_errors FROM PUBLIC, anon, authenticated;
CREATE INDEX connection_scheduler_errors_time_idx ON private.connection_scheduler_errors(occurred_at);
CREATE OR REPLACE FUNCTION private.connection_scheduler() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item record; failure_state text;
BEGIN
 DELETE FROM private.connection_scheduler_errors WHERE occurred_at < clock_timestamp()-interval '7 days';
 FOR item IN SELECT id FROM public.rooms WHERE status='playing' OR (status='waiting' AND last_activity_at<=clock_timestamp()-interval '24 hours') ORDER BY id FOR UPDATE SKIP LOCKED LOOP
  BEGIN
   PERFORM private.reconcile_game_connection(item.id);
  EXCEPTION WHEN OTHERS THEN
   GET STACKED DIAGNOSTICS failure_state=RETURNED_SQLSTATE;
   INSERT INTO private.connection_scheduler_errors(room_id,sqlstate) VALUES(item.id,failure_state);
   RAISE WARNING 'Connection scheduler room %: SQLSTATE %',item.id,failure_state;
  END;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION private.connection_scheduler() FROM PUBLIC,anon,authenticated;
-- Explicitly deny direct client mutations even if a future policy is added accidentally.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.profiles, public.rooms, public.room_members, public.tournaments, public.tournament_members, public.tournament_options, public.rounds, public.matches, public.voting_sessions, public.voting_session_members, public.votes FROM PUBLIC, anon, authenticated;
COMMIT;
