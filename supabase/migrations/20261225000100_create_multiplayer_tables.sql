
BEGIN;

-- =====================================================
-- KARAR ARENASI V2
-- Migration 001: Multiplayer database tables
-- =====================================================


-- =====================================================
-- 1. PROFILES
-- =====================================================

CREATE TABLE public.profiles (
    id uuid PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE RESTRICT,

    username text NOT NULL,

    created_at timestamptz NOT NULL
        DEFAULT now(),

    updated_at timestamptz NOT NULL
        DEFAULT now(),

    CONSTRAINT profiles_username_length_check
        CHECK (
            char_length(btrim(username))
            BETWEEN 3 AND 20
        )
);


-- =====================================================
-- 2. ROOMS
-- =====================================================

CREATE TABLE public.rooms (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    host_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    name text NOT NULL
        DEFAULT 'Karar Arenası',

    invite_code text NOT NULL UNIQUE,

    max_players smallint NOT NULL
        DEFAULT 8,

    voting_duration smallint
        DEFAULT 30,

    option_permission text NOT NULL
        DEFAULT 'all',

    visibility text NOT NULL
        DEFAULT 'private',

    status text NOT NULL
        DEFAULT 'waiting',

    created_at timestamptz NOT NULL
        DEFAULT now(),

    updated_at timestamptz NOT NULL
        DEFAULT now(),

    last_activity_at timestamptz NOT NULL
        DEFAULT now(),

    closed_at timestamptz,

    CONSTRAINT rooms_name_length_check
        CHECK (
            char_length(btrim(name))
            BETWEEN 1 AND 40
        ),

    CONSTRAINT rooms_invite_code_check
        CHECK (
            invite_code ~ '^[A-Z0-9]{6}$'
        ),

    CONSTRAINT rooms_max_players_check
        CHECK (
            max_players BETWEEN 2 AND 16
        ),

    CONSTRAINT rooms_voting_duration_check
        CHECK (
            voting_duration IS NULL
            OR voting_duration IN (
                10, 15, 30, 60, 120
            )
        ),

    CONSTRAINT rooms_option_permission_check
        CHECK (
            option_permission IN ('host', 'all')
        ),

    CONSTRAINT rooms_visibility_check
        CHECK (
            visibility = 'private'
        ),

    CONSTRAINT rooms_status_check
        CHECK (
            status IN (
                'waiting',
                'playing',
                'completed',
                'closed'
            )
        )
);


-- =====================================================
-- 3. ROOM MEMBERS
-- =====================================================

CREATE TABLE public.room_members (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    room_id uuid NOT NULL
        REFERENCES public.rooms(id)
        ON DELETE CASCADE,

    user_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    is_ready boolean NOT NULL
        DEFAULT false,

    status text NOT NULL
        DEFAULT 'active',

    joined_at timestamptz NOT NULL
        DEFAULT now(),

    last_seen_at timestamptz NOT NULL
        DEFAULT now(),

    disconnected_at timestamptz,

    reconnect_deadline_at timestamptz,

    left_at timestamptz,

    CONSTRAINT room_members_unique_user
        UNIQUE (room_id, user_id),

    CONSTRAINT room_members_status_check
        CHECK (
            status IN (
                'active',
                'disconnected',
                'left',
                'kicked'
            )
        )
);


-- =====================================================
-- 4. TOURNAMENTS
-- =====================================================

CREATE TABLE public.tournaments (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    room_id uuid NOT NULL
        REFERENCES public.rooms(id)
        ON DELETE CASCADE,

    status text NOT NULL
        DEFAULT 'pending',

    voting_duration smallint
        DEFAULT 30,

    option_permission text NOT NULL
        DEFAULT 'all',

    winner_option_id uuid,

    total_matches smallint NOT NULL
        DEFAULT 0,

    completed_matches smallint NOT NULL
        DEFAULT 0,

    pause_reason text,

    created_at timestamptz NOT NULL
        DEFAULT now(),

    started_at timestamptz,

    paused_at timestamptz,

    pause_deadline_at timestamptz,

    completed_at timestamptz,

    cancelled_at timestamptz,

    CONSTRAINT tournaments_status_check
        CHECK (
            status IN (
                'pending',
                'playing',
                'paused',
                'completed',
                'cancelled'
            )
        ),

    CONSTRAINT tournaments_duration_check
        CHECK (
            voting_duration IS NULL
            OR voting_duration IN (
                10, 15, 30, 60, 120
            )
        ),

    CONSTRAINT tournaments_permission_check
        CHECK (
            option_permission IN ('host', 'all')
        ),

    CONSTRAINT tournaments_total_matches_check
        CHECK (
            total_matches BETWEEN 0 AND 15
        ),

    CONSTRAINT tournaments_completed_matches_check
        CHECK (
            completed_matches >= 0
            AND completed_matches <= total_matches
        ),

    CONSTRAINT tournaments_pause_reason_check
        CHECK (
            pause_reason IS NULL
            OR pause_reason IN (
                'player_disconnected',
                'insufficient_players'
            )
        )
);


-- =====================================================
-- 5. TOURNAMENT MEMBERS
-- =====================================================

CREATE TABLE public.tournament_members (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    tournament_id uuid NOT NULL
        REFERENCES public.tournaments(id)
        ON DELETE CASCADE,

    user_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    username_snapshot text NOT NULL,

    status text NOT NULL
        DEFAULT 'active',

    joined_at timestamptz NOT NULL
        DEFAULT now(),

    disconnected_at timestamptz,

    reconnect_deadline_at timestamptz,

    removed_at timestamptz,

    removal_reason text,

    CONSTRAINT tournament_members_unique_user
        UNIQUE (tournament_id, user_id),

    CONSTRAINT tournament_members_username_check
        CHECK (
            char_length(btrim(username_snapshot))
            BETWEEN 3 AND 20
        ),

    CONSTRAINT tournament_members_status_check
        CHECK (
            status IN (
                'active',
                'disconnected',
                'removed'
            )
        ),

    CONSTRAINT tournament_members_removal_reason_check
        CHECK (
            removal_reason IS NULL
            OR removal_reason IN (
                'disconnect_timeout',
                'voluntary_leave'
            )
        )
);


-- =====================================================
-- 6. TOURNAMENT OPTIONS
-- =====================================================

CREATE TABLE public.tournament_options (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    tournament_id uuid NOT NULL
        REFERENCES public.tournaments(id)
        ON DELETE CASCADE,

    created_by uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    label text NOT NULL,

    seed smallint,

    created_at timestamptz NOT NULL
        DEFAULT now(),

    CONSTRAINT tournament_options_label_check
        CHECK (
            char_length(btrim(label))
            BETWEEN 1 AND 50
        ),

    CONSTRAINT tournament_options_seed_check
        CHECK (
            seed IS NULL
            OR seed BETWEEN 1 AND 16
        ),

    CONSTRAINT tournament_options_unique_seed
        UNIQUE (tournament_id, seed)
);


-- =====================================================
-- 7. ROUNDS
-- =====================================================

CREATE TABLE public.rounds (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    tournament_id uuid NOT NULL
        REFERENCES public.tournaments(id)
        ON DELETE CASCADE,

    round_number smallint NOT NULL,

    status text NOT NULL
        DEFAULT 'pending',

    created_at timestamptz NOT NULL
        DEFAULT now(),

    started_at timestamptz,

    completed_at timestamptz,

    CONSTRAINT rounds_unique_number
        UNIQUE (tournament_id, round_number),

    CONSTRAINT rounds_number_check
        CHECK (
            round_number BETWEEN 1 AND 4
        ),

    CONSTRAINT rounds_status_check
        CHECK (
            status IN (
                'pending',
                'playing',
                'completed'
            )
        )
);


-- =====================================================
-- 8. MATCHES
-- =====================================================

CREATE TABLE public.matches (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    round_id uuid NOT NULL
        REFERENCES public.rounds(id)
        ON DELETE CASCADE,

    match_number smallint NOT NULL,

    option_a_id uuid
        REFERENCES public.tournament_options(id),

    option_b_id uuid
        REFERENCES public.tournament_options(id),

    winner_option_id uuid
        REFERENCES public.tournament_options(id),

    next_match_id uuid,

    next_match_slot text,

    status text NOT NULL
        DEFAULT 'pending',

    resolution_method text,

    created_at timestamptz NOT NULL
        DEFAULT now(),

    completed_at timestamptz,

    CONSTRAINT matches_unique_number
        UNIQUE (round_id, match_number),

    CONSTRAINT matches_number_check
        CHECK (
            match_number BETWEEN 1 AND 8
        ),

    CONSTRAINT matches_status_check
        CHECK (
            status IN (
                'pending',
                'voting',
                'completed'
            )
        ),

    CONSTRAINT matches_next_slot_check
        CHECK (
            next_match_slot IS NULL
            OR next_match_slot IN ('a', 'b')
        ),

    CONSTRAINT matches_resolution_check
        CHECK (
            resolution_method IS NULL
            OR resolution_method IN (
                'majority',
                'random',
                'bye'
            )
        ),

    CONSTRAINT matches_different_options_check
        CHECK (
            option_a_id IS NULL
            OR option_b_id IS NULL
            OR option_a_id <> option_b_id
        )
);


-- =====================================================
-- 9. VOTING SESSIONS
-- =====================================================

CREATE TABLE public.voting_sessions (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    match_id uuid NOT NULL
        REFERENCES public.matches(id)
        ON DELETE CASCADE,

    attempt_number integer NOT NULL
        DEFAULT 1,

    status text NOT NULL
        DEFAULT 'open',

    result text,

    started_at timestamptz NOT NULL
        DEFAULT now(),

    ends_at timestamptz,

    paused_at timestamptz,

    remaining_milliseconds integer,

    closed_at timestamptz,

    submitted_votes_count smallint NOT NULL
        DEFAULT 0,

    option_a_votes smallint,

    option_b_votes smallint,

    winner_option_id uuid
        REFERENCES public.tournament_options(id),

    CONSTRAINT voting_sessions_unique_attempt
        UNIQUE (match_id, attempt_number),

    CONSTRAINT voting_sessions_attempt_check
        CHECK (
            attempt_number >= 1
        ),

    CONSTRAINT voting_sessions_status_check
        CHECK (
            status IN (
                'open',
                'paused',
                'closed',
                'cancelled'
            )
        ),

    CONSTRAINT voting_sessions_result_check
        CHECK (
            result IS NULL
            OR result IN (
                'majority',
                'tie',
                'no_votes',
                'random'
            )
        ),

    CONSTRAINT voting_sessions_remaining_check
        CHECK (
            remaining_milliseconds IS NULL
            OR remaining_milliseconds
                BETWEEN 0 AND 120000
        ),

    CONSTRAINT voting_sessions_submitted_check
        CHECK (
            submitted_votes_count BETWEEN 0 AND 16
        ),

    CONSTRAINT voting_sessions_option_a_check
        CHECK (
            option_a_votes IS NULL
            OR option_a_votes BETWEEN 0 AND 16
        ),

    CONSTRAINT voting_sessions_option_b_check
        CHECK (
            option_b_votes IS NULL
            OR option_b_votes BETWEEN 0 AND 16
        )
);


-- =====================================================
-- 10. VOTING SESSION MEMBERS
-- =====================================================

CREATE TABLE public.voting_session_members (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    voting_session_id uuid NOT NULL
        REFERENCES public.voting_sessions(id)
        ON DELETE CASCADE,

    user_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    is_eligible boolean NOT NULL
        DEFAULT true,

    created_at timestamptz NOT NULL
        DEFAULT now(),

    excluded_at timestamptz,

    CONSTRAINT voting_session_members_unique_user
        UNIQUE (voting_session_id, user_id)
);


-- =====================================================
-- 11. VOTES
-- =====================================================

CREATE TABLE public.votes (
    id uuid PRIMARY KEY
        DEFAULT gen_random_uuid(),

    voting_session_id uuid NOT NULL
        REFERENCES public.voting_sessions(id)
        ON DELETE CASCADE,

    user_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    option_id uuid NOT NULL
        REFERENCES public.tournament_options(id),

    created_at timestamptz NOT NULL
        DEFAULT now(),

    CONSTRAINT votes_unique_user_per_session
        UNIQUE (voting_session_id, user_id),

    CONSTRAINT votes_session_member_fk
        FOREIGN KEY (voting_session_id, user_id)
        REFERENCES public.voting_session_members(
            voting_session_id,
            user_id
        )
);


-- =====================================================
-- INITIAL SECURITY
-- All tables remain inaccessible to frontend clients
-- until explicit grants and RLS policies are created.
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


COMMIT;
