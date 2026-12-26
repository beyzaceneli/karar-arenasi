BEGIN;

-- =====================================================
-- ENABLE MULTIPLAYER REALTIME
-- =====================================================

DO $$
DECLARE
    v_table_name text;

    v_realtime_tables text[] := ARRAY[
        'rooms',
        'room_members',
        'tournaments',
        'tournament_options'
    ];
BEGIN

    -- =================================================
    -- 1. CHECK REALTIME PUBLICATION
    -- =================================================

    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_publication
        WHERE pubname = 'supabase_realtime'
    ) THEN
        RAISE EXCEPTION
            'Supabase Realtime publication not found';
    END IF;


    -- =================================================
    -- 2. ENABLE REALTIME FOR SELECTED TABLES
    -- =================================================

    FOREACH v_table_name IN ARRAY v_realtime_tables
    LOOP

        IF NOT EXISTS (
            SELECT 1
            FROM pg_catalog.pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = v_table_name
        ) THEN

            EXECUTE pg_catalog.format(
                'ALTER PUBLICATION supabase_realtime
                 ADD TABLE public.%I',
                v_table_name
            );

        END IF;

    END LOOP;


    -- =================================================
    -- 3. PROTECT PRIVATE VOTES
    -- =================================================

    IF EXISTS (
        SELECT 1
        FROM pg_catalog.pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'votes'
    ) THEN

        RAISE EXCEPTION
            'Security error: votes table must not be published';

    END IF;

END;
$$;


-- =====================================================
-- VERIFY ROW LEVEL SECURITY
-- =====================================================

DO $$
DECLARE
    v_table_name text;

    v_protected_tables text[] := ARRAY[
        'rooms',
        'room_members',
        'tournaments',
        'tournament_options',
        'votes'
    ];
BEGIN

    FOREACH v_table_name IN ARRAY v_protected_tables
    LOOP

        IF NOT EXISTS (
            SELECT 1
            FROM pg_catalog.pg_class AS c
            INNER JOIN pg_catalog.pg_namespace AS n
                ON n.oid = c.relnamespace
            WHERE n.nspname = 'public'
              AND c.relname = v_table_name
              AND c.relrowsecurity = true
        ) THEN

            RAISE EXCEPTION
                'Security error: RLS is not enabled on %',
                v_table_name;

        END IF;

    END LOOP;

END;
$$;

COMMIT;