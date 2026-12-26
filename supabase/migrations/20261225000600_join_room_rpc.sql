BEGIN;

-- =====================================================
-- JOIN ROOM RPC
-- =====================================================

CREATE FUNCTION public.join_room(
    p_invite_code text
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
    v_invite_code text;
    v_room public.rooms%ROWTYPE;
    v_existing_member public.room_members%ROWTYPE;
    v_active_room_id uuid;
    v_player_count integer;
    v_has_membership boolean;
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
    -- 2. INVITE CODE VALIDATION
    -- =================================================

    v_invite_code := pg_catalog.translate(
        pg_catalog.btrim(
            COALESCE(p_invite_code, '')
        ),
        'abcdefghijklmnopqrstuvwxyz',
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    );

    IF v_invite_code !~ '^[A-Z0-9]{6}$' THEN
        RAISE EXCEPTION 'INVALID_ROOM_CODE'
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
    -- 4. FIND AND LOCK ROOM
    -- =================================================

    SELECT r.*
    INTO v_room
    FROM public.rooms AS r
    WHERE r.invite_code = v_invite_code
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'ROOM_NOT_FOUND'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 5. CHECK ROOM STATUS
    -- =================================================

    IF v_room.status = 'closed' THEN
        RAISE EXCEPTION 'ROOM_CLOSED'
            USING ERRCODE = 'P0001';
    END IF;

    IF v_room.status <> 'waiting' THEN
        RAISE EXCEPTION 'ROOM_ALREADY_STARTED'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 6. CHECK EXISTING MEMBERSHIP
    -- =================================================

    SELECT rm.*
    INTO v_existing_member
    FROM public.room_members AS rm
    WHERE rm.room_id = v_room.id
      AND rm.user_id = v_user_id
    FOR UPDATE;

    v_has_membership := FOUND;

    IF v_has_membership THEN

        -- Atılan oyuncu tekrar katılamaz.

        IF v_existing_member.status = 'kicked' THEN
            RAISE EXCEPTION 'ROOM_KICKED'
                USING ERRCODE = 'P0001';
        END IF;

        -- Zaten odadaysa mevcut bilgileri döndür.

        IF v_existing_member.status = 'active' THEN
            RETURN QUERY
            SELECT
                v_room.id,
                v_room.invite_code;

            RETURN;
        END IF;

        -- Bağlantısı kopan oyuncu reconnect kullanmalı.

        IF v_existing_member.status = 'disconnected' THEN
            RAISE EXCEPTION 'RECONNECT_REQUIRED'
                USING ERRCODE = 'P0001';
        END IF;

    END IF;


    -- =================================================
    -- 7. CHECK OTHER ACTIVE ROOMS
    -- =================================================

    SELECT rm.room_id
    INTO v_active_room_id
    FROM public.room_members AS rm
    WHERE rm.user_id = v_user_id
      AND rm.status IN ('active', 'disconnected');

    IF FOUND THEN
        RAISE EXCEPTION 'ALREADY_IN_ROOM'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 8. CHECK ROOM CAPACITY
    -- =================================================

    SELECT pg_catalog.count(*)::integer
    INTO v_player_count
    FROM public.room_members AS rm
    WHERE rm.room_id = v_room.id
      AND rm.status IN ('active', 'disconnected');

    IF v_player_count >= v_room.max_players THEN
        RAISE EXCEPTION 'ROOM_FULL'
            USING ERRCODE = 'P0001';
    END IF;


    -- =================================================
    -- 9. CREATE OR RESTORE MEMBERSHIP
    -- =================================================

    IF v_has_membership THEN

        -- Kendi isteğiyle ayrılan oyuncuyu geri al.

        UPDATE public.room_members AS rm
        SET
            status = 'active',
            is_ready = false,
            joined_at = pg_catalog.now(),
            last_seen_at = pg_catalog.now(),
            disconnected_at = NULL,
            reconnect_deadline_at = NULL,
            left_at = NULL
        WHERE rm.id = v_existing_member.id
          AND rm.status = 'left';

        IF NOT FOUND THEN
            RAISE EXCEPTION 'INVALID_MEMBER_STATUS'
                USING ERRCODE = 'P0001';
        END IF;

    ELSE

        -- İlk defa katılan oyuncuyu kaydet.

        INSERT INTO public.room_members (
            room_id,
            user_id,
            is_ready,
            status
        )
        VALUES (
            v_room.id,
            v_user_id,
            false,
            'active'
        );

    END IF;


    -- =================================================
    -- 10. UPDATE ROOM ACTIVITY
    -- =================================================

    UPDATE public.rooms AS r
    SET last_activity_at = pg_catalog.now()
    WHERE r.id = v_room.id;


    -- =================================================
    -- 11. RETURN ROOM INFORMATION
    -- =================================================

    RETURN QUERY
    SELECT
        v_room.id,
        v_room.invite_code;

END;
$$;


-- =====================================================
-- FUNCTION DESCRIPTION
-- =====================================================

COMMENT ON FUNCTION public.join_room(text)
IS 'Allows an authenticated player to join a private waiting room using its invite code.';


-- =====================================================
-- FUNCTION SECURITY
-- =====================================================

REVOKE ALL ON FUNCTION public.join_room(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.join_room(text)
TO authenticated;


-- =====================================================
-- VERIFY FUNCTION PERMISSIONS
-- =====================================================

DO $$
BEGIN

    IF pg_catalog.has_function_privilege(
        'anon',
        'public.join_room(text)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: anon can execute join_room';
    END IF;

    IF NOT pg_catalog.has_function_privilege(
        'authenticated',
        'public.join_room(text)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION
            'Security error: authenticated cannot execute join_room';
    END IF;

END;
$$;

COMMIT;