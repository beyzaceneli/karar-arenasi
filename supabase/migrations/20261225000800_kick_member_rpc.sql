BEGIN;

-- =====================================================
-- KICK MEMBER RPC
-- =====================================================

CREATE FUNCTION public.kick_member(
    p_room_id uuid,
    p_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_actor_id uuid;
    v_room public.rooms%ROWTYPE;
    v_target_member public.room_members%ROWTYPE;
    v_now timestamptz;
BEGIN

    -- =================================================
    -- 1. AUTHENTICATION
    -- =================================================

    v_actor_id := auth.uid();

    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 2. LOCK ACTOR PROFILE
    -- =================================================

    PERFORM p.id
    FROM public.profiles AS p
    WHERE p.id = v_actor_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PROFILE_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 3. LOCK ROOM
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
    -- 4. CHECK HOST PERMISSION
    -- =================================================

    IF v_room.host_id <> v_actor_id THEN
        RAISE EXCEPTION 'NOT_ROOM_HOST'
            USING ERRCODE = 'P0001';
    END IF;


    -- Oda sahibi aktif bir oda üyesi olmalıdır.

    IF NOT EXISTS (
        SELECT 1
        FROM public.room_members AS rm
        WHERE rm.room_id = p_room_id
          AND rm.user_id = v_actor_id
          AND rm.status = 'active'
    ) THEN
        RAISE EXCEPTION 'NOT_ROOM_MEMBER'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 5. CHECK ROOM STATUS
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
    -- 6. PREVENT SELF KICK
    -- =================================================

    IF p_user_id = v_actor_id THEN
        RAISE EXCEPTION 'CANNOT_KICK_SELF'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 7. FIND TARGET MEMBER
    -- =================================================

    SELECT rm.*
    INTO v_target_member
    FROM public.room_members AS rm
    WHERE rm.room_id = p_room_id
      AND rm.user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PLAYER_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 8. CHECK TARGET STATUS
    -- =================================================

    -- Oyuncu zaten çıkarılmışsa işlemi tekrarlama.

    IF v_target_member.status = 'kicked' THEN
        RETURN;
    END IF;

    -- Ayrılmış oyuncuya çıkarma işlemi uygulama.

    IF v_target_member.status NOT IN (
        'active',
        'disconnected'
    ) THEN
        RAISE EXCEPTION 'PLAYER_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 9. UPDATE MEMBER STATUS
    -- =================================================

    v_now := pg_catalog.clock_timestamp();

    UPDATE public.room_members AS rm
    SET
        status = 'kicked',
        is_ready = false,
        left_at = v_now,
        disconnected_at = NULL,
        reconnect_deadline_at = NULL
    WHERE rm.id = v_target_member.id;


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

COMMENT ON FUNCTION public.kick_member(uuid, uuid)
IS 'Allows an active room host to remove another player from a waiting room.';


-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL ON FUNCTION public.kick_member(uuid, uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.kick_member(uuid, uuid)
TO authenticated;


-- =====================================================
-- VERIFY FUNCTION PERMISSIONS
-- =====================================================

DO $$
BEGIN

    IF pg_catalog.has_function_privilege(
        'anon',
        'public.kick_member(uuid, uuid)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: anon can execute kick_member';
    END IF;

    IF NOT pg_catalog.has_function_privilege(
        'authenticated',
        'public.kick_member(uuid, uuid)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: authenticated cannot execute kick_member';
    END IF;

END;
$$;

COMMIT;