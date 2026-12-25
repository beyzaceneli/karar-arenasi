
BEGIN;

-- =====================================================
-- KARAR ARENASI V2
-- Migration 002: Relationships, constraints and indexes
-- =====================================================


-- =====================================================
-- 1. COMPOSITE RELATIONSHIP COLUMNS
-- =====================================================

-- Turnuva üyeliğinin hangi odaya ait olduğunu sakla.

ALTER TABLE public.tournament_members
    ADD COLUMN room_id uuid;

UPDATE public.tournament_members AS tm
SET room_id = t.room_id
FROM public.tournaments AS t
WHERE t.id = tm.tournament_id;

ALTER TABLE public.tournament_members
    ALTER COLUMN room_id SET NOT NULL;


-- Karşılaşmanın hangi turnuvaya ait olduğunu sakla.

ALTER TABLE public.matches
    ADD COLUMN tournament_id uuid;

UPDATE public.matches AS m
SET tournament_id = r.tournament_id
FROM public.rounds AS r
WHERE r.id = m.round_id;

ALTER TABLE public.matches
    ALTER COLUMN tournament_id SET NOT NULL;


-- Oylama oturumunun hangi turnuvaya ait olduğunu sakla.

ALTER TABLE public.voting_sessions
    ADD COLUMN tournament_id uuid;

UPDATE public.voting_sessions AS vs
SET tournament_id = m.tournament_id
FROM public.matches AS m
WHERE m.id = vs.match_id;

ALTER TABLE public.voting_sessions
    ALTER COLUMN tournament_id SET NOT NULL;


-- Oylama üyeliğinin turnuva ilişkisini sakla.

ALTER TABLE public.voting_session_members
    ADD COLUMN tournament_id uuid;

UPDATE public.voting_session_members AS vsm
SET tournament_id = vs.tournament_id
FROM public.voting_sessions AS vs
WHERE vs.id = vsm.voting_session_id;

ALTER TABLE public.voting_session_members
    ALTER COLUMN tournament_id SET NOT NULL;


-- Oy kaydının turnuva ve karşılaşma ilişkisini sakla.

ALTER TABLE public.votes
    ADD COLUMN tournament_id uuid,
    ADD COLUMN match_id uuid;

UPDATE public.votes AS v
SET
    tournament_id = vs.tournament_id,
    match_id = vs.match_id
FROM public.voting_sessions AS vs
WHERE vs.id = v.voting_session_id;

ALTER TABLE public.votes
    ALTER COLUMN tournament_id SET NOT NULL,
    ALTER COLUMN match_id SET NOT NULL;


-- =====================================================
-- 2. COMPOSITE UNIQUE CONSTRAINTS
-- =====================================================

-- Bileşik foreign key'lerin referans vereceği alanlar.

ALTER TABLE public.tournaments
    ADD CONSTRAINT tournaments_id_room_unique
    UNIQUE (id, room_id);

ALTER TABLE public.tournament_options
    ADD CONSTRAINT tournament_options_id_tournament_unique
    UNIQUE (id, tournament_id);

ALTER TABLE public.rounds
    ADD CONSTRAINT rounds_id_tournament_unique
    UNIQUE (id, tournament_id);

ALTER TABLE public.matches
    ADD CONSTRAINT matches_id_tournament_unique
    UNIQUE (id, tournament_id);

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_id_tournament_unique
    UNIQUE (id, tournament_id);

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_id_match_tournament_unique
    UNIQUE (id, match_id, tournament_id);


-- =====================================================
-- 3. ROOM HOST RELATIONSHIP
-- =====================================================

-- Oda sahibi aynı odanın bir üyesi olmalıdır.
-- Kontrol transaction sonunda yapılır.
-- Böylece önce oda, sonra oda üyeliği oluşturulabilir.

ALTER TABLE public.rooms
    ADD CONSTRAINT rooms_host_membership_fk
    FOREIGN KEY (id, host_id)
    REFERENCES public.room_members(room_id, user_id)
    DEFERRABLE INITIALLY DEFERRED;


-- =====================================================
-- 4. TOURNAMENT MEMBER RELATIONSHIPS
-- =====================================================

-- Turnuva üyesinin room_id değeri,
-- turnuvanın ait olduğu oda ile eşleşmelidir.

ALTER TABLE public.tournament_members
    ADD CONSTRAINT tournament_members_room_tournament_fk
    FOREIGN KEY (tournament_id, room_id)
    REFERENCES public.tournaments(id, room_id)
    ON DELETE CASCADE;


-- Turnuva oyuncusu ilgili odanın üyesi olmalıdır.

ALTER TABLE public.tournament_members
    ADD CONSTRAINT tournament_members_room_user_fk
    FOREIGN KEY (room_id, user_id)
    REFERENCES public.room_members(room_id, user_id)
    DEFERRABLE INITIALLY DEFERRED;


-- =====================================================
-- 5. TOURNAMENT WINNER RELATIONSHIP
-- =====================================================

-- Kazanan seçenek aynı turnuvaya ait olmalıdır.

ALTER TABLE public.tournaments
    ADD CONSTRAINT tournaments_winner_option_fk
    FOREIGN KEY (winner_option_id, id)
    REFERENCES public.tournament_options(id, tournament_id)
    DEFERRABLE INITIALLY DEFERRED;


-- =====================================================
-- 6. MATCH RELATIONSHIPS
-- =====================================================

-- Karşılaşma ve tur aynı turnuvaya ait olmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_round_tournament_fk
    FOREIGN KEY (round_id, tournament_id)
    REFERENCES public.rounds(id, tournament_id)
    ON DELETE CASCADE;


-- Birinci seçenek aynı turnuvaya ait olmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_option_a_tournament_fk
    FOREIGN KEY (option_a_id, tournament_id)
    REFERENCES public.tournament_options(id, tournament_id);


-- İkinci seçenek aynı turnuvaya ait olmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_option_b_tournament_fk
    FOREIGN KEY (option_b_id, tournament_id)
    REFERENCES public.tournament_options(id, tournament_id);


-- Kazanan seçenek aynı turnuvaya ait olmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_winner_tournament_fk
    FOREIGN KEY (winner_option_id, tournament_id)
    REFERENCES public.tournament_options(id, tournament_id);


-- Sonraki karşılaşma aynı turnuvaya ait olmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_next_match_fk
    FOREIGN KEY (next_match_id, tournament_id)
    REFERENCES public.matches(id, tournament_id)
    DEFERRABLE INITIALLY DEFERRED;


-- =====================================================
-- 7. VOTING SESSION RELATIONSHIPS
-- =====================================================

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_match_tournament_fk
    FOREIGN KEY (match_id, tournament_id)
    REFERENCES public.matches(id, tournament_id)
    ON DELETE CASCADE;


ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_winner_tournament_fk
    FOREIGN KEY (winner_option_id, tournament_id)
    REFERENCES public.tournament_options(id, tournament_id);


-- =====================================================
-- 8. VOTING SESSION MEMBER RELATIONSHIPS
-- =====================================================

ALTER TABLE public.voting_session_members
    ADD CONSTRAINT voting_session_members_session_tournament_fk
    FOREIGN KEY (voting_session_id, tournament_id)
    REFERENCES public.voting_sessions(id, tournament_id)
    ON DELETE CASCADE;


-- Oy kullanabilecek kişi ilgili turnuvanın üyesi olmalıdır.

ALTER TABLE public.voting_session_members
    ADD CONSTRAINT voting_session_members_tournament_user_fk
    FOREIGN KEY (tournament_id, user_id)
    REFERENCES public.tournament_members(
        tournament_id,
        user_id
    )
    DEFERRABLE INITIALLY DEFERRED;


-- =====================================================
-- 9. VOTE RELATIONSHIPS
-- =====================================================

-- Oy, doğru oylama oturumu ve karşılaşmaya ait olmalıdır.

ALTER TABLE public.votes
    ADD CONSTRAINT votes_session_match_tournament_fk
    FOREIGN KEY (
        voting_session_id,
        match_id,
        tournament_id
    )
    REFERENCES public.voting_sessions(
        id,
        match_id,
        tournament_id
    )
    ON DELETE CASCADE;


-- Oy verilen seçenek aynı turnuvaya ait olmalıdır.

ALTER TABLE public.votes
    ADD CONSTRAINT votes_option_tournament_fk
    FOREIGN KEY (option_id, tournament_id)
    REFERENCES public.tournament_options(id, tournament_id);


-- =====================================================
-- 10. PARTIAL UNIQUE INDEXES
-- =====================================================

-- Bir oyuncu aynı anda yalnızca bir aktif odada olabilir.
-- Bağlantısı geçici olarak kopmuş oyuncu da
-- oda kapasitesinde ve aktif üyelikte tutulur.

CREATE UNIQUE INDEX room_members_one_active_room_idx
ON public.room_members (user_id)
WHERE status IN ('active', 'disconnected');


-- Bir odada yalnızca bir tamamlanmamış turnuva olabilir.

CREATE UNIQUE INDEX tournaments_one_active_per_room_idx
ON public.tournaments (room_id)
WHERE status IN ('pending', 'playing', 'paused');


-- Bir turnuvada aynı anda yalnızca bir aktif tur olabilir.

CREATE UNIQUE INDEX rounds_one_playing_per_tournament_idx
ON public.rounds (tournament_id)
WHERE status = 'playing';


-- Bir turnuvada aynı anda yalnızca bir karşılaşma
-- oylama durumunda olabilir.

CREATE UNIQUE INDEX matches_one_voting_per_tournament_idx
ON public.matches (tournament_id)
WHERE status = 'voting';


-- Bir karşılaşmada yalnızca bir açık veya
-- duraklatılmış oylama bulunabilir.

CREATE UNIQUE INDEX voting_sessions_one_active_per_match_idx
ON public.voting_sessions (match_id)
WHERE status IN ('open', 'paused');


-- Sonraki karşılaşmanın aynı konumuna
-- birden fazla karşılaşma bağlanamaz.

CREATE UNIQUE INDEX matches_unique_next_slot_idx
ON public.matches (next_match_id, next_match_slot)
WHERE next_match_id IS NOT NULL;


-- =====================================================
-- 11. ROOM CHECK CONSTRAINTS
-- =====================================================

ALTER TABLE public.rooms
    ADD CONSTRAINT rooms_closed_at_consistency_check
    CHECK (
        (status = 'closed' AND closed_at IS NOT NULL)
        OR
        (status <> 'closed' AND closed_at IS NULL)
    );


-- =====================================================
-- 12. ROOM MEMBER CHECK CONSTRAINTS
-- =====================================================

ALTER TABLE public.room_members
    ADD CONSTRAINT room_members_ready_status_check
    CHECK (
        NOT is_ready
        OR status = 'active'
    );


ALTER TABLE public.room_members
    ADD CONSTRAINT room_members_disconnect_consistency_check
    CHECK (
        status <> 'disconnected'
        OR (
            disconnected_at IS NOT NULL
            AND reconnect_deadline_at IS NOT NULL
            AND reconnect_deadline_at >= disconnected_at
        )
    );


ALTER TABLE public.room_members
    ADD CONSTRAINT room_members_left_at_check
    CHECK (
        (
            status IN ('left', 'kicked')
            AND left_at IS NOT NULL
        )
        OR
        (
            status IN ('active', 'disconnected')
            AND left_at IS NULL
        )
    );


-- =====================================================
-- 13. TOURNAMENT CHECK CONSTRAINTS
-- =====================================================

ALTER TABLE public.tournaments
    ADD CONSTRAINT tournaments_started_at_check
    CHECK (
        status NOT IN ('playing', 'paused', 'completed')
        OR started_at IS NOT NULL
    );


ALTER TABLE public.tournaments
    ADD CONSTRAINT tournaments_completed_consistency_check
    CHECK (
        (
            status = 'completed'
            AND winner_option_id IS NOT NULL
            AND completed_at IS NOT NULL
            AND total_matches > 0
            AND completed_matches = total_matches
        )
        OR
        (
            status <> 'completed'
            AND winner_option_id IS NULL
            AND completed_at IS NULL
        )
    );


ALTER TABLE public.tournaments
    ADD CONSTRAINT tournaments_cancelled_at_check
    CHECK (
        (status = 'cancelled' AND cancelled_at IS NOT NULL)
        OR
        (status <> 'cancelled' AND cancelled_at IS NULL)
    );


ALTER TABLE public.tournaments
    ADD CONSTRAINT tournaments_paused_consistency_check
    CHECK (
        (
            status = 'paused'
            AND paused_at IS NOT NULL
            AND pause_reason IS NOT NULL
            AND pause_deadline_at IS NOT NULL
            AND pause_deadline_at >= paused_at
        )
        OR
        (
            status <> 'paused'
            AND paused_at IS NULL
            AND pause_reason IS NULL
            AND pause_deadline_at IS NULL
        )
    );


-- =====================================================
-- 14. TOURNAMENT MEMBER CHECK CONSTRAINTS
-- =====================================================

ALTER TABLE public.tournament_members
    ADD CONSTRAINT tournament_members_disconnect_check
    CHECK (
        status <> 'disconnected'
        OR (
            disconnected_at IS NOT NULL
            AND reconnect_deadline_at IS NOT NULL
            AND reconnect_deadline_at >= disconnected_at
        )
    );


ALTER TABLE public.tournament_members
    ADD CONSTRAINT tournament_members_removed_check
    CHECK (
        (
            status = 'removed'
            AND removed_at IS NOT NULL
            AND removal_reason IS NOT NULL
        )
        OR
        (
            status <> 'removed'
            AND removed_at IS NULL
            AND removal_reason IS NULL
        )
    );


-- =====================================================
-- 15. ROUND CHECK CONSTRAINTS
-- =====================================================

ALTER TABLE public.rounds
    ADD CONSTRAINT rounds_started_at_check
    CHECK (
        status NOT IN ('playing', 'completed')
        OR started_at IS NOT NULL
    );


ALTER TABLE public.rounds
    ADD CONSTRAINT rounds_completed_at_check
    CHECK (
        (status = 'completed' AND completed_at IS NOT NULL)
        OR
        (status <> 'completed' AND completed_at IS NULL)
    );


-- =====================================================
-- 16. MATCH CHECK CONSTRAINTS
-- =====================================================

-- Karşılaşma kendisini sonraki karşılaşma olarak gösteremez.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_no_self_reference_check
    CHECK (
        next_match_id IS NULL
        OR next_match_id <> id
    );


-- Sonraki karşılaşma ve konumu birlikte belirtilmelidir.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_next_slot_consistency_check
    CHECK (
        (
            next_match_id IS NULL
            AND next_match_slot IS NULL
        )
        OR
        (
            next_match_id IS NOT NULL
            AND next_match_slot IS NOT NULL
        )
    );


-- Kazanan, karşılaşmadaki iki seçenekten biri olmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_winner_is_participant_check
    CHECK (
        winner_option_id IS NULL
        OR winner_option_id IS NOT DISTINCT FROM option_a_id
        OR winner_option_id IS NOT DISTINCT FROM option_b_id
    );


-- Oylama başlatmak için iki seçenek bulunmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_voting_options_check
    CHECK (
        status <> 'voting'
        OR (
            option_a_id IS NOT NULL
            AND option_b_id IS NOT NULL
        )
    );


-- Tamamlanan karşılaşmada sonuç bulunmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_completed_consistency_check
    CHECK (
        (
            status = 'completed'
            AND winner_option_id IS NOT NULL
            AND resolution_method IS NOT NULL
            AND completed_at IS NOT NULL
        )
        OR
        (
            status <> 'completed'
            AND winner_option_id IS NULL
            AND resolution_method IS NULL
            AND completed_at IS NULL
        )
    );


-- Rakipsiz geçişte yalnızca bir seçenek bulunabilir.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_bye_consistency_check
    CHECK (
        resolution_method IS DISTINCT FROM 'bye'
        OR (
            (option_a_id IS NOT NULL AND option_b_id IS NULL)
            OR
            (option_a_id IS NULL AND option_b_id IS NOT NULL)
        )
    );


-- Normal veya rastgele kazanmada iki seçenek bulunmalıdır.

ALTER TABLE public.matches
    ADD CONSTRAINT matches_resolution_options_check
    CHECK (
        resolution_method IS NULL
        OR resolution_method = 'bye'
        OR (
            option_a_id IS NOT NULL
            AND option_b_id IS NOT NULL
        )
    );


-- =====================================================
-- 17. VOTING SESSION CHECK CONSTRAINTS
-- =====================================================

-- Açık ve duraklatılmış oylamalarda sonuçlar gizli kalır.
-- İptal edilen oylamalarda da sonuç açıklanmaz.

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_hidden_results_check
    CHECK (
        status = 'closed'
        OR (
            result IS NULL
            AND option_a_votes IS NULL
            AND option_b_votes IS NULL
            AND winner_option_id IS NULL
        )
    );


-- Kapanan oylamada sonuç ve oy sayıları bulunmalıdır.

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_closed_result_check
    CHECK (
        status <> 'closed'
        OR (
            result IS NOT NULL
            AND option_a_votes IS NOT NULL
            AND option_b_votes IS NOT NULL
        )
    );


ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_closed_at_check
    CHECK (
        (
            status IN ('closed', 'cancelled')
            AND closed_at IS NOT NULL
        )
        OR
        (
            status IN ('open', 'paused')
            AND closed_at IS NULL
        )
    );


-- Beraberlik ve sıfır oy durumunda kazanan bulunmaz.

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_winner_result_check
    CHECK (
        (
            result IN ('majority', 'random')
            AND winner_option_id IS NOT NULL
        )
        OR
        (
            (
                result IS NULL
                OR result IN ('tie', 'no_votes')
            )
            AND winner_option_id IS NULL
        )
    );


-- Açıklanan oyların toplamı 16'yı geçemez.

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_total_votes_check
    CHECK (
        option_a_votes IS NULL
        OR option_b_votes IS NULL
        OR option_a_votes + option_b_votes <= 16
    );


-- Sonuç türü açıklanan oylarla uyumlu olmalıdır.

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_result_counts_check
    CHECK (
        result IS NULL
        OR (
            option_a_votes IS NOT NULL
            AND option_b_votes IS NOT NULL
            AND (
                (
                    result = 'no_votes'
                    AND option_a_votes = 0
                    AND option_b_votes = 0
                )
                OR
                (
                    result IN ('tie', 'random')
                    AND option_a_votes = option_b_votes
                    AND option_a_votes > 0
                )
                OR
                (
                    result = 'majority'
                    AND option_a_votes <> option_b_votes
                )
            )
        )
    );


-- Duraklatılan oylamada bitiş zamanı geçici olarak kaldırılır.
-- Sınırsız oylamada kalan süre NULL olabilir.

ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_pause_check
    CHECK (
        (
            status = 'paused'
            AND paused_at IS NOT NULL
            AND ends_at IS NULL
        )
        OR
        (
            status <> 'paused'
            AND paused_at IS NULL
            AND remaining_milliseconds IS NULL
        )
    );


ALTER TABLE public.voting_sessions
    ADD CONSTRAINT voting_sessions_ends_at_check
    CHECK (
        ends_at IS NULL
        OR ends_at >= started_at
    );


-- =====================================================
-- 18. VOTING SESSION MEMBER CHECK CONSTRAINTS
-- =====================================================

ALTER TABLE public.voting_session_members
    ADD CONSTRAINT voting_session_members_eligibility_check
    CHECK (
        (is_eligible AND excluded_at IS NULL)
        OR
        (NOT is_eligible AND excluded_at IS NOT NULL)
    );


-- =====================================================
-- 19. PERFORMANCE INDEXES
-- =====================================================

CREATE INDEX rooms_host_id_idx
ON public.rooms (host_id);

CREATE INDEX rooms_waiting_activity_idx
ON public.rooms (last_activity_at)
WHERE status = 'waiting';

CREATE INDEX room_members_user_id_idx
ON public.room_members (user_id);

CREATE INDEX room_members_room_status_idx
ON public.room_members (room_id, status);

CREATE INDEX room_members_last_seen_idx
ON public.room_members (last_seen_at)
WHERE status = 'active';

CREATE INDEX room_members_reconnect_deadline_idx
ON public.room_members (reconnect_deadline_at)
WHERE status = 'disconnected';

CREATE INDEX tournaments_room_id_idx
ON public.tournaments (room_id);

CREATE INDEX tournaments_pause_deadline_idx
ON public.tournaments (pause_deadline_at)
WHERE status = 'paused';

CREATE INDEX tournament_members_user_id_idx
ON public.tournament_members (user_id);

CREATE INDEX tournament_members_room_user_idx
ON public.tournament_members (room_id, user_id);

CREATE INDEX tournament_members_reconnect_deadline_idx
ON public.tournament_members (reconnect_deadline_at)
WHERE status = 'disconnected';

CREATE INDEX tournament_options_created_by_idx
ON public.tournament_options (created_by);

CREATE INDEX matches_tournament_id_idx
ON public.matches (tournament_id);

CREATE INDEX matches_option_a_id_idx
ON public.matches (option_a_id);

CREATE INDEX matches_option_b_id_idx
ON public.matches (option_b_id);

CREATE INDEX matches_winner_option_id_idx
ON public.matches (winner_option_id);

CREATE INDEX voting_sessions_tournament_id_idx
ON public.voting_sessions (tournament_id);

CREATE INDEX voting_sessions_ends_at_idx
ON public.voting_sessions (ends_at)
WHERE status = 'open'
AND ends_at IS NOT NULL;

CREATE INDEX voting_session_members_user_id_idx
ON public.voting_session_members (user_id);

CREATE INDEX voting_session_members_tournament_user_idx
ON public.voting_session_members (tournament_id, user_id);

CREATE INDEX votes_user_id_idx
ON public.votes (user_id);

CREATE INDEX votes_option_id_idx
ON public.votes (option_id);

CREATE INDEX votes_tournament_id_idx
ON public.votes (tournament_id);


-- =====================================================
-- 20. PRIVATE SCHEMA
-- =====================================================

-- Dahili yardımcı fonksiyonları public API dışında tut.

CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private
FROM PUBLIC, anon, authenticated;


-- =====================================================
-- 21. AUTOMATIC UPDATED_AT TRIGGER
-- =====================================================

CREATE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := pg_catalog.now();

    RETURN NEW;
END;
$$;


CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION private.set_updated_at();


CREATE TRIGGER rooms_set_updated_at
BEFORE UPDATE ON public.rooms
FOR EACH ROW
EXECUTE FUNCTION private.set_updated_at();


-- =====================================================
-- 22. VOTE OPTION VALIDATION TRIGGER
-- =====================================================

-- Oy verilen seçenek, ilgili karşılaşmanın
-- iki seçeneğinden biri olmalıdır.

CREATE FUNCTION private.validate_vote_option()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_option_a_id uuid;
    v_option_b_id uuid;
BEGIN
    SELECT
        m.option_a_id,
        m.option_b_id
    INTO
        v_option_a_id,
        v_option_b_id
    FROM public.matches AS m
    WHERE m.id = NEW.match_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Match not found'
            USING ERRCODE = '23503';
    END IF;

    IF NEW.option_id IS DISTINCT FROM v_option_a_id
       AND NEW.option_id IS DISTINCT FROM v_option_b_id
    THEN
        RAISE EXCEPTION 'Invalid option for this match'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;


CREATE TRIGGER votes_validate_option
BEFORE INSERT OR UPDATE ON public.votes
FOR EACH ROW
EXECUTE FUNCTION private.validate_vote_option();


-- =====================================================
-- 23. VOTING SESSION WINNER VALIDATION
-- =====================================================

CREATE FUNCTION private.validate_session_winner()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_option_a_id uuid;
    v_option_b_id uuid;
BEGIN
    IF NEW.winner_option_id IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT
        m.option_a_id,
        m.option_b_id
    INTO
        v_option_a_id,
        v_option_b_id
    FROM public.matches AS m
    WHERE m.id = NEW.match_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Match not found'
            USING ERRCODE = '23503';
    END IF;

    IF NEW.winner_option_id IS DISTINCT FROM v_option_a_id
       AND NEW.winner_option_id IS DISTINCT FROM v_option_b_id
    THEN
        RAISE EXCEPTION 'Invalid winner for this match'
            USING ERRCODE = '23514';
    END IF;

    IF NEW.result = 'majority' THEN

        IF NEW.option_a_votes > NEW.option_b_votes
           AND NEW.winner_option_id
               IS DISTINCT FROM v_option_a_id
        THEN
            RAISE EXCEPTION 'Winner does not match vote counts'
                USING ERRCODE = '23514';
        END IF;

        IF NEW.option_b_votes > NEW.option_a_votes
           AND NEW.winner_option_id
               IS DISTINCT FROM v_option_b_id
        THEN
            RAISE EXCEPTION 'Winner does not match vote counts'
                USING ERRCODE = '23514';
        END IF;

    END IF;

    RETURN NEW;
END;
$$;


CREATE TRIGGER voting_sessions_validate_winner
BEFORE INSERT OR UPDATE ON public.voting_sessions
FOR EACH ROW
EXECUTE FUNCTION private.validate_session_winner();


-- =====================================================
-- 24. PROFILE USERNAME HELPER
-- =====================================================

-- Auth metadata kullanıcının kontrolünde olabilir.
-- Geçersiz kullanıcı adı gelirse güvenli varsayılan üret.

CREATE FUNCTION private.resolve_profile_username(
    p_user_id uuid,
    p_metadata jsonb
)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
    v_username text;
BEGIN
    IF pg_catalog.jsonb_typeof(
        p_metadata -> 'username'
    ) = 'string'
    THEN
        v_username := pg_catalog.btrim(
            p_metadata ->> 'username'
        );
    END IF;

    IF v_username IS NULL
       OR pg_catalog.char_length(v_username) NOT BETWEEN 3 AND 20
       OR v_username !~ '^[[:alnum:]_ ]+$'
    THEN
        v_username :=
            'Oyuncu_' ||
            pg_catalog.left(
                pg_catalog.replace(
                    p_user_id::text,
                    '-',
                    ''
                ),
                8
            );
    END IF;

    RETURN v_username;
END;
$$;


-- =====================================================
-- 25. AUTOMATIC PROFILE CREATION
-- =====================================================

-- Yeni üye veya misafir oluşturulduğunda
-- aynı kullanıcı ID'siyle profil oluştur.

CREATE FUNCTION private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        username
    )
    VALUES (
        NEW.id,
        private.resolve_profile_username(
            NEW.id,
            NEW.raw_user_meta_data
        )
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;


CREATE TRIGGER karar_arenasi_create_profile
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION private.handle_new_auth_user();


-- =====================================================
-- 26. EXISTING USER PROFILE BACKFILL
-- =====================================================

-- Daha önce oluşturulmuş kullanıcıların profillerini ekle.
-- Mevcut profil kayıtlarını değiştirme.

INSERT INTO public.profiles (
    id,
    username,
    created_at
)
SELECT
    u.id,
    private.resolve_profile_username(
        u.id,
        u.raw_user_meta_data
    ),
    COALESCE(u.created_at, pg_catalog.now())
FROM auth.users AS u
ON CONFLICT (id) DO NOTHING;


-- =====================================================
-- 27. INTERNAL FUNCTION SECURITY
-- =====================================================

REVOKE ALL ON FUNCTION
    private.set_updated_at()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    private.validate_vote_option()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    private.validate_session_winner()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    private.resolve_profile_username(uuid, jsonb)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    private.handle_new_auth_user()
FROM PUBLIC, anon, authenticated;


COMMIT;
