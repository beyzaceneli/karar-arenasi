
BEGIN;

-- =====================================================
-- KARAR ARENASI V2
-- Migration 004: Secure invite code generation
-- =====================================================


-- =====================================================
-- 1. ENABLE PGCRYPTO
-- =====================================================

CREATE SCHEMA IF NOT EXISTS extensions;

CREATE EXTENSION IF NOT EXISTS pgcrypto
WITH SCHEMA extensions;


-- Verify that the expected function is available.

DO $$
BEGIN
    IF pg_catalog.to_regprocedure(
        'extensions.gen_random_bytes(integer)'
    ) IS NULL THEN
        RAISE EXCEPTION
            'pgcrypto gen_random_bytes is not available in extensions schema';
    END IF;
END;
$$;


-- =====================================================
-- 2. INVITE CODE FORMAT CONSTRAINT
-- =====================================================

ALTER TABLE public.rooms
    ALTER COLUMN invite_code SET NOT NULL;

ALTER TABLE public.rooms
    ADD CONSTRAINT rooms_invite_code_format_v2_check
    CHECK (
        pg_catalog.char_length(invite_code) = 6
        AND invite_code COLLATE "C" ~ '^[A-Z0-9]{6}$'
    );


-- =====================================================
-- 3. VERIFY GLOBAL INVITE CODE UNIQUENESS
-- =====================================================

-- Reuse an existing valid unique index if available.
-- Otherwise create a new one.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_index AS i
        JOIN pg_catalog.pg_attribute AS a
            ON a.attrelid = i.indrelid
        WHERE i.indrelid =
            'public.rooms'::pg_catalog.regclass
        AND a.attname = 'invite_code'
        AND i.indisunique
        AND i.indisvalid
        AND i.indisready
        AND i.indimmediate
        AND i.indnkeyatts = 1
        AND i.indkey[0] = a.attnum
        AND i.indpred IS NULL
        AND i.indexprs IS NULL
    ) THEN

        CREATE UNIQUE INDEX rooms_invite_code_global_unique_idx
        ON public.rooms (invite_code);

    END IF;
END;
$$;


-- =====================================================
-- 4. SECURE RANDOM CODE GENERATOR
-- =====================================================

-- Generate a uniformly distributed six-character code.
-- This function does not query or modify any table.

CREATE FUNCTION private.generate_random_invite_code()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SET search_path = ''
AS $$
DECLARE
    v_alphabet CONSTANT text :=
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

    v_alphabet_length CONSTANT integer := 36;

    v_code_length CONSTANT integer := 6;

    v_acceptance_limit CONSTANT integer := 252;

    v_code text := '';

    v_random_bytes bytea;

    v_byte integer;

    v_character_index integer;

    v_index integer;
BEGIN

    WHILE pg_catalog.char_length(v_code)
        < v_code_length
    LOOP

        v_random_bytes :=
            extensions.gen_random_bytes(16);

        FOR v_index IN 0..15
        LOOP

            v_byte := pg_catalog.get_byte(
                v_random_bytes,
                v_index
            );

            -- Reject values that would introduce
            -- modulo bias.

            IF v_byte < v_acceptance_limit THEN

                v_character_index :=
                    (v_byte % v_alphabet_length) + 1;

                v_code :=
                    v_code ||
                    pg_catalog.substr(
                        v_alphabet,
                        v_character_index,
                        1
                    );

            END IF;

            EXIT WHEN
                pg_catalog.char_length(v_code)
                = v_code_length;

        END LOOP;

    END LOOP;

    RETURN v_code;

END;
$$;


-- =====================================================
-- 5. AVAILABLE INVITE CODE GENERATOR
-- =====================================================

-- Find a code that is not currently used by any room.
--
-- Important:
-- This function does not reserve the generated code.
-- The final INSERT must still handle unique conflicts.

CREATE FUNCTION private.generate_invite_code()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SET search_path = ''
AS $$
DECLARE
    v_max_attempts CONSTANT integer := 20;

    v_invite_code text;

    v_attempt integer;
BEGIN

    FOR v_attempt IN 1..v_max_attempts
    LOOP

        v_invite_code :=
            private.generate_random_invite_code();

        IF NOT EXISTS (
            SELECT 1
            FROM public.rooms AS r
            WHERE r.invite_code = v_invite_code
        ) THEN

            RETURN v_invite_code;

        END IF;

    END LOOP;

    RAISE EXCEPTION
        'INVITE_CODE_GENERATION_FAILED'
        USING ERRCODE = 'P0001';

END;
$$;


-- =====================================================
-- 6. FUNCTION DOCUMENTATION
-- =====================================================

COMMENT ON FUNCTION
    private.generate_random_invite_code()
IS
    'Generates a secure, uniformly distributed six-character invite code.';


COMMENT ON FUNCTION
    private.generate_invite_code()
IS
    'Finds an unused invite code. Does not reserve it. Must be called from a trusted server-side room creation function.';


-- =====================================================
-- 7. FUNCTION SECURITY
-- =====================================================

-- These functions must not be called directly
-- by frontend users.

REVOKE ALL ON FUNCTION
    private.generate_random_invite_code()
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
    private.generate_invite_code()
FROM PUBLIC, anon, authenticated;


-- =====================================================
-- 8. BASIC SECURITY VERIFICATION
-- =====================================================

DO $$
BEGIN

    IF pg_catalog.has_function_privilege(
        'anon',
        'private.generate_random_invite_code()',
        'EXECUTE'
    )
    OR pg_catalog.has_function_privilege(
        'authenticated',
        'private.generate_random_invite_code()',
        'EXECUTE'
    ) THEN

        RAISE EXCEPTION
            'Unexpected client access to random invite code generator';

    END IF;


    IF pg_catalog.has_function_privilege(
        'anon',
        'private.generate_invite_code()',
        'EXECUTE'
    )
    OR pg_catalog.has_function_privilege(
        'authenticated',
        'private.generate_invite_code()',
        'EXECUTE'
    ) THEN

        RAISE EXCEPTION
            'Unexpected client access to invite code generator';

    END IF;

END;
$$;


COMMIT;
