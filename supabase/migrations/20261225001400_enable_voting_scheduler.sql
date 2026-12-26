
BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE OR REPLACE FUNCTION private.finalize_expired_voting()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    item RECORD;
BEGIN
    FOR item IN
        SELECT
            t.room_id,
            s.id AS session_id
        FROM public.voting_sessions s
        JOIN public.tournaments t
            ON t.id = s.tournament_id
        JOIN public.rooms r
            ON r.id = t.room_id
        WHERE s.status = 'open'
          AND t.status = 'playing'
          AND r.status = 'playing'
          AND s.ends_at IS NOT NULL
          AND s.ends_at <= clock_timestamp()
        ORDER BY s.ends_at
        LIMIT 100
    LOOP
        BEGIN
            PERFORM private.advance_vote(
                item.room_id,
                item.session_id
            );
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING
                'Voting scheduler error: %, %',
                item.session_id,
                SQLERRM;
        END;
    END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION
    private.finalize_expired_voting()
FROM PUBLIC, anon, authenticated;

SELECT cron.schedule(
    'karar-arenasi-voting-scheduler',
    '5 seconds',
    'SELECT private.finalize_expired_voting();'
);

COMMIT;
