BEGIN;

-- =====================================================
-- LEAVE ROOM RPC
-- =====================================================

CREATE FUNCTION public.leave_room(
    p_room_id uuid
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
    v_next_host_id uuid;
    v_remaining_players integer;
    v_now timestamptz;
BEGIN

    -- 1. AUTHENTICATION

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED'
            USING ERRCODE = 'P0001';
    END IF;


    -- 2. LOCK USER PROFILE

    PERFORM p.id
    FROM public.profiles AS p
    WHERE p.id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PROFILE_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- 3. LOCK ROOM

    SELECT r.*
    INTO v_room
    FROM public.rooms AS r
    WHERE r.id = p_room_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'ROOM_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- 4. CHECK MEMBERSHIP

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


    -- 5. PREVENT DUPLICATE LEAVE

    IF v_member.status IN ('left', 'kicked') THEN
        RETURN;
    END IF;


    -- 6. CHECK ROOM AND TOURNAMENT STATUS

    -- Aktif turnuvadan ayrılma işlemi
    -- multiplayer oyun motorunda geliştirilecek.

    IF v_room.status = 'playing'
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

    IF v_room.status = 'closed' THEN
        RAISE EXCEPTION 'ROOM_CLOSED'
            USING ERRCODE = 'P0001';
    END IF;

    v_now := pg_catalog.clock_timestamp();


    -- 7. UPDATE MEMBERSHIP

    UPDATE public.room_members AS rm
    SET
        status = 'left',
        is_ready = false,
        left_at = v_now,
        last_seen_at = v_now,
        disconnected_at = NULL,
        reconnect_deadline_at = NULL
    WHERE rm.id = v_member.id;


    -- 8. COUNT REMAINING PLAYERS

    SELECT pg_catalog.count(*)::integer
    INTO v_remaining_players
    FROM public.room_members AS rm
    WHERE rm.room_id = p_room_id
      AND rm.status IN ('active', 'disconnected');


    -- 9. CLOSE EMPTY ROOM

    IF v_remaining_players = 0 THEN

        UPDATE public.tournaments AS t
        SET
            status = 'cancelled',
            cancelled_at = v_now
        WHERE t.room_id = p_room_id
          AND t.status = 'pending';

        UPDATE public.rooms AS r
        SET
            status = 'closed',
            closed_at = v_now,
            last_activity_at = v_now
        WHERE r.id = p_room_id;

        RETURN;

    END IF;


    -- 10. TRANSFER HOST OWNERSHIP

    IF v_room.host_id = v_user_id THEN

        SELECT rm.user_id
        INTO v_next_host_id
        FROM public.room_members AS rm
        WHERE rm.room_id = p_room_id
          AND rm.status = 'active'
        ORDER BY
            rm.joined_at ASC,
            rm.id ASC
        LIMIT 1;

        IF v_next_host_id IS NOT NULL THEN

            UPDATE public.rooms AS r
            SET
                host_id = v_next_host_id,
                last_activity_at = v_now
            WHERE r.id = p_room_id;

        ELSE

            -- Aktif oyuncu yok ancak bağlantısı
            -- kopmuş oyuncular bulunuyor.
            -- Sahiplik reconnect aşamasında çözülecek.

            UPDATE public.rooms AS r
            SET last_activity_at = v_now
            WHERE r.id = p_room_id;

        END IF;

    ELSE

        UPDATE public.rooms AS r
        SET last_activity_at = v_now
        WHERE r.id = p_room_id;

    END IF;

END;
$$;


-- =====================================================
-- FUNCTION DESCRIPTION
-- =====================================================

COMMENT ON FUNCTION public.leave_room(uuid)
IS 'Allows an authenticated player to leave a room outside an active tournament, transfers ownership when possible and closes empty rooms.';


-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL ON FUNCTION public.leave_room(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.leave_room(uuid)
TO authenticated;


-- =====================================================
-- VERIFY FUNCTION PERMISSIONS
-- =====================================================

DO $$
BEGIN

    IF pg_catalog.has_function_privilege(
        'anon',
        'public.leave_room(uuid)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: anon can execute leave_room';
    END IF;

    IF NOT pg_catalog.has_function_privilege(
        'authenticated',
        'public.leave_room(uuid)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: authenticated cannot execute leave_room';
    END IF;

END;
$$;

COMMIT;