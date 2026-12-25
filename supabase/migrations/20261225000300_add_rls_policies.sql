
BEGIN;

-- =====================================================
-- KARAR ARENASI V2
-- Migration 003: Row Level Security policies
-- =====================================================


-- =====================================================
-- 1. ENABLE ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.profiles
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.rooms
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.room_members
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.tournaments
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.tournament_members
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.tournament_options
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.rounds
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.matches
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.voting_sessions
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.voting_session_members
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.votes
    ENABLE ROW LEVEL SECURITY;


-- =====================================================
-- 2. RESET CLIENT TABLE PRIVILEGES
-- =====================================================

-- Frontend rollerinin mevcut tablo yetkilerini kaldır.

REVOKE ALL PRIVILEGES ON TABLE
    public.profiles,
    public.rooms,
    public.room_members,
    public.tournaments,
    public.tournament_members,
    public.tournament_options,
    public.rounds,
    public.matches,
    public.voting_sessions,
    public.voting_session_members,
    public.votes
FROM PUBLIC, anon, authenticated;


-- =====================================================
-- 3. PRIVATE SCHEMA SECURITY
-- =====================================================

REVOKE ALL ON SCHEMA private
FROM PUBLIC, anon, authenticated;


-- RLS yardımcı fonksiyonlarının kullanılabilmesi için
-- yalnızca authenticated rolüne schema usage ver.

GRANT USAGE ON SCHEMA private
TO authenticated;


-- Mevcut dahili fonksiyonların istemci erişimini kapat.

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private
FROM PUBLIC, anon, authenticated;


-- =====================================================
-- 4. ROOM MEMBERSHIP HELPER
-- =====================================================

-- Kullanıcı kimliği parametre olarak alınmaz.
-- Her zaman mevcut JWT içindeki auth.uid() kullanılır.
--
-- SECURITY DEFINER, room_members tablosunun kendi
-- RLS politikasını tekrar çağırmasını önler.

CREATE FUNCTION private.is_room_member(
    p_room_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.room_members AS rm
        JOIN public.rooms AS r
            ON r.id = rm.room_id
        WHERE rm.room_id = p_room_id
        AND rm.user_id = (SELECT auth.uid())
        AND rm.status IN (
            'active',
            'disconnected'
        )
        AND r.status <> 'closed'
    );
$$;


-- =====================================================
-- 5. SHARED ROOM HELPER
-- =====================================================

-- İki kullanıcının aynı açık odada
-- mevcut üyeliği olup olmadığını kontrol eder.

CREATE FUNCTION private.shares_active_room(
    p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.room_members AS current_member
        JOIN public.room_members AS target_member
            ON target_member.room_id =
               current_member.room_id
        JOIN public.rooms AS r
            ON r.id = current_member.room_id
        WHERE current_member.user_id =
            (SELECT auth.uid())
        AND target_member.user_id = p_user_id
        AND current_member.status IN (
            'active',
            'disconnected'
        )
        AND target_member.status IN (
            'active',
            'disconnected'
        )
        AND r.status <> 'closed'
    );
$$;


-- =====================================================
-- 6. TOURNAMENT ACCESS HELPER
-- =====================================================

-- Kullanıcı turnuvanın ait olduğu odanın
-- mevcut üyesi olmalıdır.

CREATE FUNCTION private.can_access_tournament(
    p_tournament_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.tournaments AS t
        WHERE t.id = p_tournament_id
        AND private.is_room_member(t.room_id)
    );
$$;


-- =====================================================
-- 7. HELPER FUNCTION PRIVILEGES
-- =====================================================

-- PostgreSQL fonksiyonları varsayılan olarak
-- PUBLIC execute yetkisine sahip olabilir.
-- Bu yetkiyi açıkça kaldır.

REVOKE ALL ON FUNCTION
    private.is_room_member(uuid)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    private.shares_active_room(uuid)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    private.can_access_tournament(uuid)
FROM PUBLIC, anon, authenticated;


-- Yalnızca RLS politikalarının ihtiyaç duyduğu
-- yardımcı fonksiyonlara execute yetkisi ver.

GRANT EXECUTE ON FUNCTION
    private.is_room_member(uuid)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    private.shares_active_room(uuid)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    private.can_access_tournament(uuid)
TO authenticated;


-- =====================================================
-- 8. PROFILES SELECT POLICY
-- =====================================================

-- Kullanıcı kendi profilini ve aynı açık odadaki
-- mevcut oyuncuların profillerini okuyabilir.

CREATE POLICY profiles_select_accessible
ON public.profiles
FOR SELECT
TO authenticated
USING (
    id = (SELECT auth.uid())
    OR private.shares_active_room(id)
);


-- =====================================================
-- 9. ROOMS SELECT POLICY
-- =====================================================

-- Yalnızca ilgili odanın mevcut üyeleri
-- oda bilgilerini okuyabilir.

CREATE POLICY rooms_select_members
ON public.rooms
FOR SELECT
TO authenticated
USING (
    private.is_room_member(id)
);


-- =====================================================
-- 10. ROOM MEMBERS SELECT POLICY
-- =====================================================

-- Kullanıcı kendi odasındaki üyelik kayıtlarını
-- okuyabilir. Diğer odalara erişemez.

CREATE POLICY room_members_select_members
ON public.room_members
FOR SELECT
TO authenticated
USING (
    private.is_room_member(room_id)
);


-- =====================================================
-- 11. TOURNAMENTS SELECT POLICY
-- =====================================================

CREATE POLICY tournaments_select_room_members
ON public.tournaments
FOR SELECT
TO authenticated
USING (
    private.is_room_member(room_id)
);


-- =====================================================
-- 12. TOURNAMENT MEMBERS SELECT POLICY
-- =====================================================

CREATE POLICY tournament_members_select_room_members
ON public.tournament_members
FOR SELECT
TO authenticated
USING (
    private.can_access_tournament(tournament_id)
);


-- =====================================================
-- 13. TOURNAMENT OPTIONS SELECT POLICY
-- =====================================================

CREATE POLICY tournament_options_select_room_members
ON public.tournament_options
FOR SELECT
TO authenticated
USING (
    private.can_access_tournament(tournament_id)
);


-- =====================================================
-- 14. ROUNDS SELECT POLICY
-- =====================================================

CREATE POLICY rounds_select_room_members
ON public.rounds
FOR SELECT
TO authenticated
USING (
    private.can_access_tournament(tournament_id)
);


-- =====================================================
-- 15. MATCHES SELECT POLICY
-- =====================================================

CREATE POLICY matches_select_room_members
ON public.matches
FOR SELECT
TO authenticated
USING (
    private.can_access_tournament(tournament_id)
);


-- =====================================================
-- 16. VOTING SESSIONS SELECT POLICY
-- =====================================================

-- Oylama oturumunun genel durumu okunabilir.
--
-- Açık ve duraklatılmış oylamalarda sonuç
-- sütunlarının NULL kalması Migration 002
-- içindeki constraint ile sağlanmaktadır.

CREATE POLICY voting_sessions_select_room_members
ON public.voting_sessions
FOR SELECT
TO authenticated
USING (
    private.can_access_tournament(tournament_id)
);


-- =====================================================
-- 17. VOTING SESSION MEMBERS SELECT POLICY
-- =====================================================

-- Oyuncu yalnızca kendi oy kullanma hakkını görebilir.

CREATE POLICY voting_session_members_select_own
ON public.voting_session_members
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
    AND private.can_access_tournament(tournament_id)
);


-- =====================================================
-- 18. VOTES SELECT POLICY
-- =====================================================

-- Oyuncu yalnızca kendi oy kaydını okuyabilir.
-- Oda sahibi dahil hiç kimse başka bir oyuncunun
-- ham oy kaydını doğrudan okuyamaz.

CREATE POLICY votes_select_own
ON public.votes
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
    AND private.can_access_tournament(tournament_id)
);


-- =====================================================
-- 19. GRANT READ-ONLY CLIENT ACCESS
-- =====================================================

-- SELECT yetkisi RLS politikalarıyla birlikte çalışır.
-- INSERT, UPDATE ve DELETE yetkileri verilmez.

GRANT SELECT ON TABLE
    public.profiles,
    public.rooms,
    public.room_members,
    public.tournaments,
    public.tournament_members,
    public.tournament_options,
    public.rounds,
    public.matches,
    public.voting_sessions,
    public.voting_session_members,
    public.votes
TO authenticated;


-- =====================================================
-- 20. VERIFY SECURITY CONFIGURATION
-- =====================================================

DO $$
DECLARE
    v_table text;
    v_tables text[] := ARRAY[
        'profiles',
        'rooms',
        'room_members',
        'tournaments',
        'tournament_members',
        'tournament_options',
        'rounds',
        'matches',
        'voting_sessions',
        'voting_session_members',
        'votes'
    ];
BEGIN
    FOREACH v_table IN ARRAY v_tables
    LOOP

        -- RLS etkin olmalıdır.

        IF NOT EXISTS (
            SELECT 1
            FROM pg_catalog.pg_tables
            WHERE schemaname = 'public'
            AND tablename = v_table
            AND rowsecurity = true
        ) THEN
            RAISE EXCEPTION
                'RLS is not enabled for table: %',
                v_table;
        END IF;


        -- Oturum açmamış ziyaretçi tabloyu okuyamaz.

        IF pg_catalog.has_table_privilege(
            'anon',
            'public.' || v_table,
            'SELECT'
        ) THEN
            RAISE EXCEPTION
                'Unexpected anonymous access: %',
                v_table;
        END IF;


        -- Oturum açmış oyuncunun SELECT yetkisi olmalı.

        IF NOT pg_catalog.has_table_privilege(
            'authenticated',
            'public.' || v_table,
            'SELECT'
        ) THEN
            RAISE EXCEPTION
                'Missing authenticated SELECT: %',
                v_table;
        END IF;


        -- Doğrudan yazma yetkisi bulunmamalıdır.

        IF pg_catalog.has_table_privilege(
            'authenticated',
            'public.' || v_table,
            'INSERT'
        )
        OR pg_catalog.has_table_privilege(
            'authenticated',
            'public.' || v_table,
            'UPDATE'
        )
        OR pg_catalog.has_table_privilege(
            'authenticated',
            'public.' || v_table,
            'DELETE'
        )
        OR pg_catalog.has_table_privilege(
            'authenticated',
            'public.' || v_table,
            'TRUNCATE'
        ) THEN
            RAISE EXCEPTION
                'Unexpected client write access: %',
                v_table;
        END IF;

    END LOOP;
END;
$$;


COMMIT;
