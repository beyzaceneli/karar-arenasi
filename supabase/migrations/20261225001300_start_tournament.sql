BEGIN;
-- Stage 46: atomic bracket creation and voting.
CREATE FUNCTION private.prepare_tournament(p_room_id uuid, p_user_id uuid)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  r public.rooms%ROWTYPE;
  t public.tournaments%ROWTYPE;
  opts uuid[];
  n integer;
  slots integer := 2;
  levels integer := 1;
  lvl integer;
  j integer;
  width integer;
  rid uuid;
  parent_id uuid;
  a uuid;
  b uuid;
  first_match uuid;
  session_id uuid;
  stamp timestamptz;
BEGIN
  PERFORM id FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
  SELECT * INTO r FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ROOM_NOT_FOUND'; END IF;
  IF r.host_id <> p_user_id THEN RAISE EXCEPTION 'NOT_ROOM_HOST'; END IF;
  IF r.status <> 'waiting' THEN RAISE EXCEPTION 'ROOM_ALREADY_STARTED'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.room_members WHERE room_id=r.id AND user_id=p_user_id AND status='active') THEN RAISE EXCEPTION 'NOT_ROOM_MEMBER'; END IF;
  IF (SELECT count(*) FROM public.room_members WHERE room_id=r.id AND status='active') < 2 OR EXISTS (SELECT 1 FROM public.room_members WHERE room_id=r.id AND (status='disconnected' OR (status='active' AND NOT is_ready))) THEN RAISE EXCEPTION 'PLAYERS_NOT_READY'; END IF;
  SELECT * INTO t FROM public.tournaments WHERE room_id=r.id AND status='pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOURNAMENT_NOT_FOUND'; END IF;
  SELECT array_agg(id ORDER BY pg_catalog.random()) INTO opts FROM public.tournament_options WHERE tournament_id=t.id;
  n := coalesce(array_length(opts,1),0);
  IF n NOT BETWEEN 2 AND 16 THEN RAISE EXCEPTION 'INVALID_OPTION_COUNT'; END IF;
  WHILE slots < n LOOP slots := slots*2; levels := levels+1; END LOOP;
  stamp := pg_catalog.clock_timestamp();
  UPDATE public.tournaments SET status='playing', started_at=stamp,total_matches=n-1,completed_matches=0 WHERE id=t.id;
  INSERT INTO public.tournament_members(tournament_id,room_id,user_id,username_snapshot)
    SELECT t.id,r.id,m.user_id,p.username FROM public.room_members m JOIN public.profiles p ON p.id=m.user_id WHERE m.room_id=r.id AND m.status='active';
  FOR j IN 1..n LOOP UPDATE public.tournament_options SET seed=j WHERE id=opts[j]; END LOOP;
  -- Build from final backwards so parent foreign keys already exist.
  FOR lvl IN REVERSE levels..1 LOOP
    INSERT INTO public.rounds(tournament_id,round_number,status,started_at) VALUES(t.id,lvl,CASE WHEN lvl=1 THEN 'playing' ELSE 'pending' END,CASE WHEN lvl=1 THEN stamp ELSE NULL END) RETURNING id INTO rid;
    width := slots / (2 ^ lvl)::integer;
    FOR j IN 1..width LOOP
      parent_id := NULL; a := NULL; b := NULL;
      IF lvl < levels THEN SELECT m.id INTO parent_id FROM public.matches m JOIN public.rounds rr ON rr.id=m.round_id WHERE rr.tournament_id=t.id AND rr.round_number=lvl+1 AND m.match_number=(j+1)/2; END IF;
      IF lvl=1 THEN a:=opts[j]; b:=opts[j+width]; END IF;
      INSERT INTO public.matches(round_id,tournament_id,match_number,option_a_id,option_b_id,next_match_id,next_match_slot,status,winner_option_id,resolution_method,completed_at)
      VALUES(rid,t.id,j,a,b,parent_id,CASE WHEN parent_id IS NULL THEN NULL WHEN j%2=1 THEN 'a' ELSE 'b' END,CASE WHEN lvl=1 AND b IS NULL THEN 'completed' ELSE 'pending' END,CASE WHEN lvl=1 AND b IS NULL THEN a ELSE NULL END,CASE WHEN lvl=1 AND b IS NULL THEN 'bye' ELSE NULL END,CASE WHEN lvl=1 AND b IS NULL THEN stamp ELSE NULL END);
      IF lvl=1 AND b IS NULL THEN
        IF j%2=1 THEN UPDATE public.matches SET option_a_id=a WHERE id=parent_id; ELSE UPDATE public.matches SET option_b_id=a WHERE id=parent_id; END IF;
      END IF;
    END LOOP;
  END LOOP;
  SELECT m.id INTO first_match FROM public.matches m JOIN public.rounds rr ON rr.id=m.round_id WHERE rr.tournament_id=t.id AND rr.round_number=1 AND m.status='pending' ORDER BY m.match_number LIMIT 1;
  UPDATE public.matches SET status='voting' WHERE id=first_match;
  INSERT INTO public.voting_sessions(match_id,tournament_id,attempt_number,status,started_at,ends_at) VALUES(first_match,t.id,1,'open',stamp,CASE WHEN t.voting_duration IS NULL THEN NULL ELSE stamp+pg_catalog.make_interval(secs=>t.voting_duration) END) RETURNING id INTO session_id;
  INSERT INTO public.voting_session_members(voting_session_id,tournament_id,user_id) SELECT session_id,t.id,user_id FROM public.tournament_members WHERE tournament_id=t.id AND status='active';
  UPDATE public.rooms SET status='playing',last_activity_at=stamp WHERE id=r.id;
  RETURN t.id;
END;
$$;
REVOKE ALL ON FUNCTION private.prepare_tournament(uuid,uuid) FROM PUBLIC,anon,authenticated;
-- All mutations serialize on the room row. No client controls results.
CREATE FUNCTION private.open_match_session(p_match uuid,p_tournament uuid,p_attempt integer) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE s uuid; d integer; stamp timestamptz:=clock_timestamp();
BEGIN
 SELECT voting_duration INTO d FROM public.tournaments WHERE id=p_tournament;
 UPDATE public.matches SET status='voting' WHERE id=p_match;
 INSERT INTO public.voting_sessions(match_id,tournament_id,attempt_number,status,started_at,ends_at) VALUES(p_match,p_tournament,p_attempt,'open',stamp,stamp+make_interval(secs=>d)) RETURNING id INTO s;
 INSERT INTO public.voting_session_members(voting_session_id,tournament_id,user_id) SELECT s,p_tournament,user_id FROM public.tournament_members WHERE tournament_id=p_tournament AND status='active';
END $$;
CREATE FUNCTION private.advance_vote(p_room uuid,p_session uuid) RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE s public.voting_sessions%ROWTYPE; m public.matches%ROWTYPE; t public.tournaments%ROWTYPE; a integer; b integer; eligible integer; w uuid; outcome text; stamp timestamptz; next_id uuid; next_round uuid;
BEGIN
 PERFORM id FROM public.rooms WHERE id=p_room AND status='playing' FOR UPDATE;
 IF NOT FOUND THEN RETURN; END IF;
 SELECT * INTO s FROM public.voting_sessions WHERE id=p_session AND status='open'; IF NOT FOUND THEN RETURN; END IF;
 SELECT * INTO t FROM public.tournaments WHERE id=s.tournament_id AND room_id=p_room AND status='playing'; IF NOT FOUND THEN RETURN; END IF;
 SELECT * INTO m FROM public.matches WHERE id=s.match_id AND status='voting'; IF NOT FOUND THEN RETURN; END IF;
 stamp:=clock_timestamp();
 SELECT count(*) INTO eligible FROM public.voting_session_members WHERE voting_session_id=s.id AND is_eligible;
 SELECT count(*) FILTER (WHERE v.option_id=m.option_a_id),count(*) FILTER (WHERE v.option_id=m.option_b_id) INTO a,b FROM public.votes v JOIN public.voting_session_members e ON e.voting_session_id=v.voting_session_id AND e.user_id=v.user_id WHERE v.voting_session_id=s.id AND e.is_eligible;
 IF a+b<eligible AND (s.ends_at IS NULL OR stamp<s.ends_at) THEN RETURN; END IF;
 IF a+b=0 THEN outcome:='no_votes'; ELSIF a=b THEN
 IF (SELECT count(*) FROM public.voting_sessions WHERE match_id=m.id AND result='tie')>=2 THEN outcome:='random'; w:=CASE WHEN random()<0.5 THEN m.option_a_id ELSE m.option_b_id END; ELSE outcome:='tie'; END IF;
 ELSE outcome:='majority'; w:=CASE WHEN a>b THEN m.option_a_id ELSE m.option_b_id END; END IF;
 UPDATE public.voting_sessions SET status='closed',closed_at=stamp,result=outcome,option_a_votes=a,option_b_votes=b,winner_option_id=w,submitted_votes_count=a+b WHERE id=s.id;
 IF w IS NULL THEN PERFORM private.open_match_session(m.id,t.id,s.attempt_number+1);
 ELSE
 UPDATE public.matches SET status='completed',winner_option_id=w,resolution_method=outcome,completed_at=stamp WHERE id=m.id;
 UPDATE public.tournaments SET completed_matches=completed_matches+1 WHERE id=t.id;
 IF m.next_match_id IS NOT NULL THEN
 IF m.next_match_slot='a' THEN UPDATE public.matches SET option_a_id=w WHERE id=m.next_match_id; ELSE UPDATE public.matches SET option_b_id=w WHERE id=m.next_match_id; END IF;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.matches WHERE round_id=m.round_id AND status<>'completed') THEN UPDATE public.rounds SET status='completed',completed_at=stamp WHERE id=m.round_id; END IF;
 IF m.next_match_id IS NULL THEN
 UPDATE public.tournaments SET status='completed',winner_option_id=w,completed_at=stamp WHERE id=t.id;
 UPDATE public.rooms SET status='completed' WHERE id=p_room;
 ELSE
 SELECT mm.id,rr.id INTO next_id,next_round FROM public.matches mm JOIN public.rounds rr ON rr.id=mm.round_id WHERE mm.tournament_id=t.id AND mm.status='pending' ORDER BY rr.round_number,mm.match_number LIMIT 1;
 UPDATE public.rounds SET status='playing',started_at=stamp WHERE id=next_round AND status='pending';
 PERFORM private.open_match_session(next_id,t.id,1);
 END IF;
 END IF;
 UPDATE public.rooms SET last_activity_at=stamp WHERE id=p_room;
END $$;
CREATE FUNCTION public.start_tournament(p_room_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN PERFORM private.prepare_tournament(p_room_id,auth.uid()); END $$;
CREATE FUNCTION public.cast_vote(p_room_id uuid,p_session_id uuid,p_option_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s public.voting_sessions%ROWTYPE; m public.matches%ROWTYPE; u uuid:=auth.uid();
BEGIN
 PERFORM id FROM public.rooms WHERE id=p_room_id AND status='playing' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'ROOM_NOT_PLAYING'; END IF;
 SELECT vs.* INTO s FROM public.voting_sessions vs JOIN public.tournaments t ON t.id=vs.tournament_id WHERE vs.id=p_session_id AND t.room_id=p_room_id AND t.status='playing' AND vs.status='open'; IF NOT FOUND THEN RAISE EXCEPTION 'VOTING_CLOSED'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.voting_session_members WHERE voting_session_id=s.id AND user_id=u AND is_eligible) OR NOT EXISTS(SELECT 1 FROM public.room_members WHERE room_id=p_room_id AND user_id=u AND status='active') THEN RAISE EXCEPTION 'PERMISSION_DENIED'; END IF;
 IF s.ends_at IS NOT NULL AND clock_timestamp()>=s.ends_at THEN RAISE EXCEPTION 'VOTING_CLOSED'; END IF;
 SELECT * INTO m FROM public.matches WHERE id=s.match_id;
 IF p_option_id IS NULL OR (p_option_id IS DISTINCT FROM m.option_a_id AND p_option_id IS DISTINCT FROM m.option_b_id) THEN RAISE EXCEPTION 'INVALID_OPTION'; END IF;
 INSERT INTO public.votes(voting_session_id,tournament_id,match_id,user_id,option_id) VALUES(s.id,s.tournament_id,m.id,u,p_option_id) ON CONFLICT(voting_session_id,user_id) DO NOTHING;
 UPDATE public.voting_sessions SET submitted_votes_count=(SELECT count(*) FROM public.votes WHERE voting_session_id=s.id) WHERE id=s.id;
 PERFORM private.advance_vote(p_room_id,s.id);
END $$;
CREATE FUNCTION public.finalize_voting(p_room_id uuid,p_session_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.room_members WHERE room_id=p_room_id AND user_id=auth.uid() AND status='active') THEN RAISE EXCEPTION 'PERMISSION_DENIED'; END IF;
 PERFORM private.advance_vote(p_room_id,p_session_id);
END $$;
REVOKE ALL ON FUNCTION private.open_match_session(uuid,uuid,integer),private.advance_vote(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.start_tournament(uuid),public.cast_vote(uuid,uuid,uuid),public.finalize_voting(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.start_tournament(uuid),public.cast_vote(uuid,uuid,uuid),public.finalize_voting(uuid,uuid) TO authenticated;

CREATE FUNCTION public.restart_tournament(p_room_id uuid,p_keep_options boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.rooms%ROWTYPE; old_id uuid; new_id uuid;
BEGIN
 SELECT * INTO r FROM public.rooms WHERE id=p_room_id FOR UPDATE;
 IF NOT FOUND OR r.host_id IS DISTINCT FROM auth.uid() OR r.status<>'completed' OR NOT EXISTS(SELECT 1 FROM public.room_members WHERE room_id=p_room_id AND user_id=auth.uid() AND status='active') THEN RAISE EXCEPTION 'PERMISSION_DENIED'; END IF;
 SELECT id INTO old_id FROM public.tournaments WHERE room_id=r.id AND status='completed' ORDER BY completed_at DESC LIMIT 1;
 INSERT INTO public.tournaments(room_id,voting_duration,option_permission) VALUES(r.id,r.voting_duration,r.option_permission) RETURNING id INTO new_id;
 IF p_keep_options THEN INSERT INTO public.tournament_options(tournament_id,created_by,label) SELECT new_id,created_by,label FROM public.tournament_options WHERE tournament_id=old_id; END IF;
 UPDATE public.room_members SET is_ready=false WHERE room_id=r.id AND status='active';
 UPDATE public.rooms SET status='waiting',last_activity_at=clock_timestamp() WHERE id=r.id;
END $$;
REVOKE ALL ON FUNCTION public.restart_tournament(uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.restart_tournament(uuid,boolean) TO authenticated;
COMMIT;
