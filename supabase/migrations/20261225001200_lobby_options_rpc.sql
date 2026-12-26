BEGIN;
CREATE FUNCTION public.add_tournament_option(p_room_id uuid, p_label text) RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_tournament uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
  PERFORM id FROM public.profiles WHERE id = v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_NOT_FOUND'; END IF;
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ROOM_NOT_FOUND'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.room_members WHERE room_id = p_room_id AND user_id = v_user AND status = 'active') THEN
    RAISE EXCEPTION 'NOT_ROOM_MEMBER';
  END IF;
  IF v_room.status <> 'waiting' THEN RAISE EXCEPTION 'ROOM_ALREADY_STARTED'; END IF;
  SELECT id INTO v_tournament FROM public.tournaments WHERE room_id = p_room_id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOURNAMENT_NOT_FOUND'; END IF;
  IF v_room.option_permission = 'host' AND v_room.host_id <> v_user THEN RAISE EXCEPTION 'NOT_ROOM_HOST'; END IF;
  IF p_label IS NULL OR char_length(btrim(p_label)) NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'INVALID_OPTION'; END IF;
  IF (SELECT count(*) FROM public.tournament_options WHERE tournament_id = v_tournament) >= 16 THEN RAISE EXCEPTION 'OPTION_LIMIT'; END IF;
  INSERT INTO public.tournament_options(tournament_id, created_by, label) VALUES (v_tournament, v_user, btrim(p_label));
  UPDATE public.room_members SET is_ready = false WHERE room_id = p_room_id AND status = 'active' AND is_ready;
  UPDATE public.rooms SET last_activity_at = pg_catalog.clock_timestamp() WHERE id = p_room_id;
END;
$$;
REVOKE ALL ON FUNCTION public.add_tournament_option(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_tournament_option(uuid, text) TO authenticated;
CREATE FUNCTION public.remove_tournament_option(p_room_id uuid, p_option_id uuid) RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_tournament uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
  PERFORM id FROM public.profiles WHERE id = v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_NOT_FOUND'; END IF;
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ROOM_NOT_FOUND'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.room_members WHERE room_id = p_room_id AND user_id = v_user AND status = 'active') THEN
    RAISE EXCEPTION 'NOT_ROOM_MEMBER';
  END IF;
  IF v_room.status <> 'waiting' THEN RAISE EXCEPTION 'ROOM_ALREADY_STARTED'; END IF;
  SELECT id INTO v_tournament FROM public.tournaments WHERE room_id = p_room_id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOURNAMENT_NOT_FOUND'; END IF;
  DELETE FROM public.tournament_options WHERE id = p_option_id AND tournament_id = v_tournament AND (created_by = v_user OR v_room.host_id = v_user);
  IF NOT FOUND THEN RAISE EXCEPTION 'OPTION_NOT_FOUND'; END IF;
  UPDATE public.room_members SET is_ready = false WHERE room_id = p_room_id AND status = 'active' AND is_ready;
  UPDATE public.rooms SET last_activity_at = pg_catalog.clock_timestamp() WHERE id = p_room_id;
END;
$$;
REVOKE ALL ON FUNCTION public.remove_tournament_option(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.remove_tournament_option(uuid, uuid) TO authenticated;
COMMIT;
