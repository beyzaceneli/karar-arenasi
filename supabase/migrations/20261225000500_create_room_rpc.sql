
BEGIN;

-- =====================================================
-- KARAR ARENASI V2
-- Migration 005: Create room RPC
-- =====================================================


-- =====================================================
-- 1. CREATE ROOM FUNCTION
-- =====================================================

CREATE FUNCTION public.create_room(
    p_name text,
    p_max_players integer,
    p_voting_duration integer,
    p_option_permission text
)
RETURNS TABLE (
    room_id uuid,
    invite_code text
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;

    v_room_id uuid;

    v_room_name text;

    v_invite_code text;

    v_attempt integer;

    v_max_attempts CONSTANT integer := 20;

BEGIN

    -- =================================================
    -- AUTHENTICATION
    -- =================================================

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- VALIDATE ROOM NAME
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
    -- VALIDATE PLAYER CAPACITY
    -- =================================================

    IF p_max_players IS NULL
        OR p_max_players NOT BETWEEN 2 AND 16
    THEN
        RAISE EXCEPTION 'INVALID_ROOM_SETTINGS'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- VALIDATE VOTING DURATION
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
    -- VALIDATE OPTION PERMISSION
    -- =================================================

    IF p_option_permission IS NULL
        OR p_option_permission NOT IN ('host', 'all')
    THEN
        RAISE EXCEPTION 'INVALID_ROOM_SETTINGS'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- LOCK USER PROFILE
    -- =====================================================

    -- Serialize room creation requests for the same user.
    -- The lock is automatically released at transaction end.

    PERFORM p.id
    FROM public.profiles AS p
    WHERE p.id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PROFILE_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- CHECK EXISTING ACTIVE ROOM MEMBERSHIP
    -- =================================================

    IF EXISTS (
        SELECT 1
        FROM public.room_members AS rm
        WHERE rm.user_id = v_user_id
        AND rm.status IN (
            'active',
            'disconnected'
        )
    ) THEN
        RAISE EXCEPTION 'ALREADY_IN_ROOM'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- CREATE ROOM WITH UNIQUE INVITE CODE
    -- =================================================

    FOR v_attempt IN 1..v_max_attempts
    LOOP

        v_invite_code :=
            private.generate_invite_code();

        INSERT INTO public.rooms AS r (
            host_id,
            name,
            invite_code,
            max_players,
            voting_duration,
            option_permission,
            visibility,
            status
        )
        VALUES (
            v_user_id,
            v_room_name,
            v_invite_code,
            p_max_players::smallint,
            p_voting_duration::smallint,
            p_option_permission,
            'private',
            'waiting'
        )
        ON CONFLICT ON CONSTRAINT rooms_invite_code_key
        DO NOTHING
        RETURNING r.id
        INTO v_room_id;

        EXIT WHEN v_room_id IS NOT NULL;

    END LOOP;


    IF v_room_id IS NULL THEN
        RAISE EXCEPTION 'INVITE_CODE_GENERATION_FAILED'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- CREATE HOST MEMBERSHIP
    -- =================================================

    INSERT INTO public.room_members (
        room_id,
        user_id,
        is_ready,
        status
    )
    VALUES (
        v_room_id,
        v_user_id,
        false,
        'active'
    );


    -- =================================================
    -- CREATE INITIAL TOURNAMENT
    -- =================================================

    INSERT INTO public.tournaments (
        room_id,
        status,
        voting_duration,
        option_permission,
        total_matches,
        completed_matches
    )
    VALUES (
        v_room_id,
        'pending',
        p_voting_duration::smallint,
        p_option_permission,
        0,
        0
    );


    -- =================================================
    -- RETURN RESULT
    -- =================================================

    RETURN QUERY
    SELECT
        v_room_id,
        v_invite_code;

END;
$$;


-- =====================================================
-- 2. FUNCTION DOCUMENTATION
-- =====================================================

COMMENT ON FUNCTION public.create_room(
    text,
    integer,
    integer,
    text
)
IS
    'Creates a private room, host membership and pending tournament in a single transaction.';


-- =====================================================
-- 3. FUNCTION PERMISSIONS
-- =====================================================

REVOKE ALL ON FUNCTION public.create_room(
    text,
    integer,
    integer,
    text
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION public.create_room(
    text,
    integer,
    integer,
    text
)
TO authenticated;


-- =====================================================
-- 4. VERIFY FUNCTION PERMISSIONS
-- =====================================================

DO $$
BEGIN

    IF pg_catalog.has_function_privilege(
        'anon',
        'public.create_room(text,integer,integer,text)',
        'EXECUTE'
    ) THEN

        RAISE EXCEPTION
            'Anonymous role must not execute create_room';

    END IF;


    IF NOT pg_catalog.has_function_privilege(
        'authenticated',
        'public.create_room(text,integer,integer,text)',
        'EXECUTE'
    ) THEN

        RAISE EXCEPTION
            'Authenticated role must execute create_room';

    END IF;

END;
$$;


COMMIT;
