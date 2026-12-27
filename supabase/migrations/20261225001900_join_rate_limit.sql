BEGIN;
-- One rolling cooldown window per identity; failed attempts return a row,
-- rather than raising an exception that would roll back the counter.
CREATE TABLE private.join_rate_limits (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 window_started_at timestamptz NOT NULL,
 attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 10)
);
ALTER TABLE private.join_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.join_rate_limits FROM PUBLIC, anon, authenticated;
ALTER FUNCTION public.join_room(text) SET SCHEMA private;
REVOKE ALL ON FUNCTION private.join_room(text) FROM PUBLIC, anon, authenticated;
CREATE FUNCTION public.join_room(p_invite_code text)
RETURNS TABLE(room_id uuid, invite_code text, error_code text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); stamp timestamptz; used integer; reason text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
 PERFORM id FROM public.profiles WHERE id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_NOT_FOUND'; END IF;
 stamp:=clock_timestamp();
 INSERT INTO private.join_rate_limits AS l(user_id,window_started_at,attempts)
 VALUES(u,stamp,1)
 ON CONFLICT(user_id) DO UPDATE SET
 window_started_at=CASE WHEN l.window_started_at<=stamp-interval '60 seconds' THEN stamp ELSE l.window_started_at END,
 attempts=CASE WHEN l.window_started_at<=stamp-interval '60 seconds' THEN 1 ELSE least(l.attempts+1,10) END
 WHERE l.window_started_at<=stamp-interval '60 seconds' OR l.attempts<10
 RETURNING attempts INTO used;
 IF NOT FOUND THEN RETURN QUERY SELECT NULL::uuid,NULL::text,'RATE_LIMITED'::text; RETURN; END IF;
 BEGIN
  RETURN QUERY SELECT j.room_id,j.invite_code,NULL::text FROM private.join_room(p_invite_code) j;
 EXCEPTION WHEN SQLSTATE 'P0001' THEN
  GET STACKED DIAGNOSTICS reason=MESSAGE_TEXT;
  IF reason NOT IN ('INVALID_ROOM_CODE','ROOM_NOT_FOUND','ROOM_CLOSED','ROOM_ALREADY_STARTED','ROOM_KICKED','RECONNECT_REQUIRED','ALREADY_IN_ROOM','ROOM_FULL','INVALID_MEMBER_STATUS','PROFILE_NOT_FOUND') THEN RAISE; END IF;
  RETURN QUERY SELECT NULL::uuid,NULL::text,reason;
 END;
END $$;
REVOKE ALL ON FUNCTION public.join_room(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.join_room(text) TO authenticated;
COMMIT;
