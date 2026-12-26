BEGIN;

-- =====================================================
-- SET PLAYER READY RPC
-- =====================================================

CREATE FUNCTION public.set_player_ready(
    p_room_id uuid,
    p_is_ready boolean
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
    v_member public.room_members%ROWTYPE;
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
    -- 2. VALIDATE READY STATUS
    -- =================================================

    IF p_is_ready IS NULL THEN
        RAISE EXCEPTION 'INVALID_READY_STATUS'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 3. LOCK USER PROFILE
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
    -- 4. LOCK ROOM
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
    -- 5. CHECK MEMBERSHIP
    -- =================================================

    SELECT rm.*
    INTO v_member
    FROM public.room_members AS rm
    WHERE rm.room_id = p_room_id
      AND rm.user_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'NOT_ROOM_MEMBER'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 6. CHECK ROOM STATUS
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
    -- 7. CHECK MEMBER STATUS
    -- =================================================

    IF v_member.status = 'kicked' THEN
        RAISE EXCEPTION 'ROOM_KICKED'
            USING ERRCODE = 'P0001';
    END IF;

    IF v_member.status = 'disconnected' THEN
        RAISE EXCEPTION 'RECONNECT_REQUIRED'
            USING ERRCODE = 'P0001';
    END IF;

    IF v_member.status <> 'active' THEN
        RAISE EXCEPTION 'NOT_ROOM_MEMBER'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 8. PREVENT UNNECESSARY UPDATES
    -- =================================================

    IF v_member.is_ready = p_is_ready THEN
        RETURN;
    END IF;


    -- =================================================
    -- 9. UPDATE PLAYER READY STATUS
    -- =================================================

    v_now := pg_catalog.clock_timestamp();

    UPDATE public.room_members AS rm
    SET
        is_ready = p_is_ready,
        last_seen_at = v_now
    WHERE rm.id = v_member.id;


    -- =================================================
    -- 10. UPDATE ROOM ACTIVITY
    -- =================================================

    UPDATE public.rooms AS r
    SET last_activity_at = v_now
    WHERE r.id = p_room_id;

END;
$$;


-- =====================================================
-- FUNCTION DESCRIPTION
-- =====================================================

COMMENT ON FUNCTION public.set_player_ready(uuid, boolean)
IS 'Allows an active room member to update their own ready status in a waiting room.';


-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL ON FUNCTION
    public.set_player_ready(uuid, boolean)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.set_player_ready(uuid, boolean)
TO authenticated;


-- =====================================================
-- VERIFY FUNCTION PERMISSIONS
-- =====================================================

DO $$
BEGIN

    IF pg_catalog.has_function_privilege(
        'anon',
        'public.set_player_ready(uuid, boolean)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: anon can execute set_player_ready';
    END IF;

    IF NOT pg_catalog.has_function_privilege(
        'authenticated',
        'public.set_player_ready(uuid, boolean)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: authenticated cannot execute set_player_ready';
    END IF;

END;
$$;

COMMIT;