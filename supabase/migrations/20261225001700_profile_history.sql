BEGIN;
-- Record the host at start; historical hosts cannot be inferred from current room ownership.
ALTER TABLE public.tournaments ADD COLUMN IF NOT EXISTS started_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT;
CREATE FUNCTION private.capture_tournament_host() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF OLD.started_at IS NULL AND NEW.started_at IS NOT NULL THEN
   SELECT host_id INTO NEW.started_by FROM public.rooms WHERE id=NEW.room_id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION private.capture_tournament_host() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER capture_tournament_host BEFORE UPDATE ON public.tournaments FOR EACH ROW EXECUTE FUNCTION private.capture_tournament_host();
CREATE FUNCTION public.update_my_username(p_username text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid := auth.uid(); n text := btrim(p_username);
BEGIN
 IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id=uid AND NOT is_anonymous AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'PERMISSION_DENIED'; END IF;
 IF n IS NULL OR char_length(n) NOT BETWEEN 3 AND 20 OR n !~ '^[[:alnum:]_ ]+$' THEN RAISE EXCEPTION 'INVALID_USERNAME'; END IF;
 UPDATE public.profiles SET username=n WHERE id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_NOT_FOUND'; END IF;
 UPDATE auth.users SET raw_user_meta_data=coalesce(raw_user_meta_data,'{}'::jsonb)||jsonb_build_object('username',n) WHERE id=uid;
 RETURN n;
END $$;
CREATE FUNCTION public.get_my_game_history(p_limit integer DEFAULT 20,p_offset integer DEFAULT 0) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE uid uuid := auth.uid(); result jsonb;
BEGIN
 IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id=uid AND NOT is_anonymous AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'PERMISSION_DENIED'; END IF;
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50 OR p_offset IS NULL OR p_offset<0 THEN RAISE EXCEPTION 'INVALID_PAGINATION'; END IF;
 WITH mine AS (SELECT t.* FROM public.tournaments t JOIN public.tournament_members m ON m.tournament_id=t.id WHERE m.user_id=uid AND t.started_at IS NOT NULL AND t.status IN ('completed','cancelled')),
 page AS (SELECT * FROM mine ORDER BY started_at DESC,id DESC LIMIT p_limit OFFSET p_offset)
 SELECT jsonb_build_object('total',(SELECT count(*) FROM mine),'completed',(SELECT count(*) FROM mine WHERE status='completed'),'hosted',(SELECT count(*) FROM mine WHERE started_by=uid),'unknownHost',(SELECT count(*) FROM mine WHERE started_by IS NULL),'games',coalesce((SELECT jsonb_agg(jsonb_build_object('id',t.id,'startedAt',t.started_at,'status',t.status,'winner',(SELECT label FROM public.tournament_options WHERE id=t.winner_option_id),'options',(SELECT coalesce(jsonb_agg(label ORDER BY seed,id),'[]'::jsonb) FROM public.tournament_options WHERE tournament_id=t.id),'players',(SELECT coalesce(jsonb_agg(username_snapshot ORDER BY joined_at,id),'[]'::jsonb) FROM public.tournament_members WHERE tournament_id=t.id)) ORDER BY t.started_at DESC,t.id DESC) FROM page t),'[]'::jsonb)) INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.update_my_username(text),public.get_my_game_history(integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.update_my_username(text),public.get_my_game_history(integer,integer) TO authenticated;
COMMIT;
