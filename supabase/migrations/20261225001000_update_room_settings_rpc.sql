BEGIN;

-- =====================================================
-- UPDATE ROOM SETTINGS RPC
-- =====================================================

CREATE FUNCTION public.update_room_settings(
    p_room_id uuid,
    p_name text,
    p_max_players integer,
    p_voting_duration integer,
    p_option_permission text
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;
    v_room public.rooms%ROWTYPE;
    v_tournament_id uuid;
    v_room_name text;
    v_player_count integer;
    v_reset_ready boolean;
    v_now timestamptz;
BEGIN

    -- =================================================
    -- 1. AUTHENTICATION
    -- =================================================

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 2. VALIDATE ROOM NAME
    -- =================================================

    v_room_name := pg_catalog.btrim(
        COALESCE(p_name, '')
    );

    IF v_room_name = '' THEN
        v_room_name := 'Karar Arenası';
    END IF;

    IF pg_catalog.char_length(v_room_name) > 40 THEN
        RAISE EXCEPTION 'INVALID_ROOM_SETTINGS'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 3. VALIDATE PLAYER CAPACITY
    -- =================================================

    IF p_max_players IS NULL
       OR p_max_players NOT BETWEEN 2 AND 16
    THEN
        RAISE EXCEPTION 'INVALID_ROOM_SETTINGS'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 4. VALIDATE VOTING DURATION
    -- =================================================

    IF p_voting_duration IS NOT NULL
       AND p_voting_duration NOT IN (
           10, 15, 30, 60, 120
       )
    THEN
        RAISE EXCEPTION 'INVALID_ROOM_SETTINGS'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 5. VALIDATE OPTION PERMISSION
    -- =================================================

    IF p_option_permission IS NULL
       OR p_option_permission NOT IN ('host', 'all')
    THEN
        RAISE EXCEPTION 'INVALID_ROOM_SETTINGS'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 6. LOCK USER PROFILE
    -- =================================================

    PERFORM p.id
    FROM public.profiles AS p
    WHERE p.id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PROFILE_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 7. LOCK ROOM
    -- =================================================

    SELECT r.*
    INTO v_room
    FROM public.rooms AS r
    WHERE r.id = p_room_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'ROOM_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 8. CHECK HOST PERMISSION
    -- =================================================

    IF v_room.host_id <> v_user_id THEN
        RAISE EXCEPTION 'NOT_ROOM_HOST'
            USING ERRCODE = 'P0001';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.room_members AS rm
        WHERE rm.room_id = p_room_id
          AND rm.user_id = v_user_id
          AND rm.status = 'active'
    ) THEN
        RAISE EXCEPTION 'NOT_ROOM_MEMBER'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 9. CHECK ROOM STATUS
    -- =================================================

    IF v_room.status = 'closed' THEN
        RAISE EXCEPTION 'ROOM_CLOSED'
            USING ERRCODE = 'P0001';
    END IF;

    IF v_room.status <> 'waiting'
       OR EXISTS (
           SELECT 1
           FROM public.tournaments AS t
           WHERE t.room_id = p_room_id
             AND t.status IN ('playing', 'paused')
       )
    THEN
        RAISE EXCEPTION 'ROOM_ALREADY_STARTED'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 10. CHECK CURRENT PLAYER COUNT
    -- =================================================

    SELECT pg_catalog.count(*)::integer
    INTO v_player_count
    FROM public.room_members AS rm
    WHERE rm.room_id = p_room_id
      AND rm.status IN ('active', 'disconnected');

    IF p_max_players < v_player_count THEN
        RAISE EXCEPTION 'CAPACITY_BELOW_PLAYER_COUNT'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 11. FIND AND LOCK PENDING TOURNAMENT
    -- =================================================

    SELECT t.id
    INTO v_tournament_id
    FROM public.tournaments AS t
    WHERE t.room_id = p_room_id
      AND t.status = 'pending'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'TOURNAMENT_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 12. PREVENT UNNECESSARY UPDATES
    -- =================================================

    IF v_room.name IS NOT DISTINCT FROM v_room_name
       AND v_room.max_players IS NOT DISTINCT FROM p_max_players
       AND v_room.voting_duration IS NOT DISTINCT FROM p_voting_duration
       AND v_room.option_permission IS NOT DISTINCT FROM p_option_permission
    THEN
        RETURN;
    END IF;


    -- =================================================
    -- 13. DETERMINE READY RESET
    -- =================================================

    v_reset_ready :=
        v_room.voting_duration
            IS DISTINCT FROM p_voting_duration
        OR
        v_room.option_permission
            IS DISTINCT FROM p_option_permission;

    v_now := pg_catalog.clock_timestamp();


    -- =================================================
    -- 14. UPDATE ROOM SETTINGS
    -- =================================================

    UPDATE public.rooms AS r
    SET
        name = v_room_name,
        max_players = p_max_players::smallint,
        voting_duration = p_voting_duration::smallint,
        option_permission = p_option_permission,
        last_activity_at = v_now
    WHERE r.id = p_room_id;


    -- =================================================
    -- 15. SYNCHRONIZE PENDING TOURNAMENT SETTINGS
    -- =================================================

    IF v_reset_ready THEN

        UPDATE public.tournaments AS t
        SET
            voting_duration = p_voting_duration::smallint,
            option_permission = p_option_permission
        WHERE t.id = v_tournament_id;

    END IF;


    -- =================================================
    -- 16. RESET PLAYER READY STATUS
    -- =================================================

    IF v_reset_ready THEN

        UPDATE public.room_members AS rm
        SET is_ready = false
        WHERE rm.room_id = p_room_id
          AND rm.status IN ('active', 'disconnected')
          AND rm.is_ready = true;

    END IF;

END;
$$;


-- =====================================================
-- FUNCTION DESCRIPTION
-- =====================================================

COMMENT ON FUNCTION public.update_room_settings(
    uuid, text, integer, integer, text
)
IS 'Allows an active room host to update waiting room settings, synchronize pending tournament settings and reset player readiness when gameplay rules change.';


-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL ON FUNCTION public.update_room_settings(
    uuid, text, integer, integer, text
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.update_room_settings(
    uuid, text, integer, integer, text
)
TO authenticated;


-- =====================================================
-- VERIFY FUNCTION PERMISSIONS
-- =====================================================

DO $$
BEGIN

    IF pg_catalog.has_function_privilege(
        'anon',
        'public.update_room_settings(uuid, text, integer, integer, text)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: anon can execute update_room_settings';
    END IF;

    IF NOT pg_catalog.has_function_privilege(
        'authenticated',
        'public.update_room_settings(uuid, text, integer, integer, text)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: authenticated cannot execute update_room_settings';
    END IF;

END;
$$;

COMMIT;