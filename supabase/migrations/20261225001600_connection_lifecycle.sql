BEGIN;
-- Room row is the serialization lock shared with stage 46.
CREATE FUNCTION private.remove_game_member(p_room uuid,p_tournament uuid,p_user uuid,p_reason text,p_now timestamptz)
RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 UPDATE public.room_members SET status='left',is_ready=false,left_at=p_now,disconnected_at=NULL,reconnect_deadline_at=NULL WHERE room_id=p_room AND user_id=p_user AND status IN ('active','disconnected');
 UPDATE public.tournament_members SET status='removed',removed_at=p_now,removal_reason=p_reason,disconnected_at=NULL,reconnect_deadline_at=NULL WHERE tournament_id=p_tournament AND user_id=p_user AND status IN ('active','disconnected');
 UPDATE public.voting_session_members e SET is_eligible=false,excluded_at=p_now FROM public.voting_sessions s WHERE e.voting_session_id=s.id AND s.tournament_id=p_tournament AND s.status IN ('open','paused') AND e.user_id=p_user AND e.is_eligible;
 UPDATE public.voting_sessions s SET submitted_votes_count=(SELECT count(*) FROM public.votes v JOIN public.voting_session_members e ON e.voting_session_id=v.voting_session_id AND e.user_id=v.user_id WHERE v.voting_session_id=s.id AND e.is_eligible) WHERE s.tournament_id=p_tournament AND s.status IN ('open','paused');
END $$;

CREATE FUNCTION private.reconcile_game_connection(p_room uuid)
RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE r public.rooms%ROWTYPE; t public.tournaments%ROWTYPE; stamp timestamptz; member record; active_count integer; disconnected_count integer; next_host uuid; deadline timestamptz; session_id uuid;
BEGIN
 SELECT * INTO r FROM public.rooms WHERE id=p_room FOR UPDATE;
 IF NOT FOUND OR r.status='closed' THEN RETURN; END IF;
 stamp:=clock_timestamp();
 IF r.status='waiting' AND r.last_activity_at <= stamp-interval '24 hours' THEN
  UPDATE public.room_members SET status='left',is_ready=false,left_at=stamp,disconnected_at=NULL,reconnect_deadline_at=NULL WHERE room_id=p_room AND status IN ('active','disconnected');
  UPDATE public.tournaments SET status='cancelled',cancelled_at=stamp WHERE room_id=p_room AND status='pending';
  UPDATE public.rooms SET status='closed',closed_at=stamp,last_activity_at=stamp WHERE id=p_room;
  RETURN;
 END IF;
 IF r.status<>'playing' THEN RETURN; END IF;
 SELECT * INTO t FROM public.tournaments WHERE room_id=p_room AND status IN ('playing','paused');
 IF NOT FOUND THEN RETURN; END IF;
 -- 10-second heartbeat; allow 30 seconds of silence before detection.
 UPDATE public.room_members SET status='disconnected',is_ready=false,disconnected_at=stamp,reconnect_deadline_at=stamp+interval '60 seconds' WHERE room_id=p_room AND status='active' AND last_seen_at <= stamp-interval '30 seconds';
 UPDATE public.tournament_members tm SET status='disconnected',disconnected_at=rm.disconnected_at,reconnect_deadline_at=rm.reconnect_deadline_at FROM public.room_members rm WHERE tm.tournament_id=t.id AND tm.user_id=rm.user_id AND rm.room_id=p_room AND rm.status='disconnected' AND tm.status='active';
 FOR member IN SELECT user_id FROM public.room_members WHERE room_id=p_room AND status='disconnected' AND reconnect_deadline_at<=stamp LOOP
  PERFORM private.remove_game_member(p_room,t.id,member.user_id,'disconnect_timeout',stamp);
 END LOOP;
 SELECT count(*) FILTER (WHERE status='active'),count(*) FILTER (WHERE status='disconnected'),max(reconnect_deadline_at) FILTER (WHERE status='disconnected') INTO active_count,disconnected_count,deadline FROM public.room_members WHERE room_id=p_room;
 IF NOT EXISTS(SELECT 1 FROM public.room_members WHERE room_id=p_room AND user_id=r.host_id AND status IN ('active','disconnected')) THEN
  SELECT user_id INTO next_host FROM public.room_members WHERE room_id=p_room AND status='active' ORDER BY joined_at,id LIMIT 1;
  IF next_host IS NOT NULL THEN UPDATE public.rooms SET host_id=next_host WHERE id=p_room; END IF;
 END IF;
 IF active_count+disconnected_count=0 OR (disconnected_count=0 AND active_count<2 AND t.status='paused' AND t.pause_reason='insufficient_players' AND t.pause_deadline_at<=stamp) THEN
  UPDATE public.voting_sessions SET status='cancelled',closed_at=stamp,paused_at=NULL,remaining_milliseconds=NULL WHERE tournament_id=t.id AND status IN ('open','paused');
  UPDATE public.tournaments SET status='cancelled',cancelled_at=stamp,paused_at=NULL,pause_reason=NULL,pause_deadline_at=NULL WHERE id=t.id;
  UPDATE public.tournament_members SET status='removed',removed_at=stamp,removal_reason='disconnect_timeout',disconnected_at=NULL,reconnect_deadline_at=NULL WHERE tournament_id=t.id AND status='disconnected';
  UPDATE public.room_members SET status='left',is_ready=false,left_at=stamp,disconnected_at=NULL,reconnect_deadline_at=NULL WHERE room_id=p_room AND status IN ('active','disconnected');
  UPDATE public.rooms SET status='closed',closed_at=stamp,last_activity_at=stamp WHERE id=p_room;
  RETURN;
 END IF;
 IF disconnected_count>0 OR active_count<2 THEN
  UPDATE public.voting_sessions SET status='paused',paused_at=stamp,remaining_milliseconds=CASE WHEN ends_at IS NULL THEN NULL ELSE least(120000,greatest(0,ceil(extract(epoch FROM ends_at-stamp)*1000)))::integer END,ends_at=NULL WHERE tournament_id=t.id AND status='open';
  IF disconnected_count>0 THEN
   UPDATE public.tournaments SET status='paused',paused_at=coalesce(paused_at,stamp),pause_reason='player_disconnected',pause_deadline_at=deadline WHERE id=t.id AND (status<>'paused' OR pause_reason IS DISTINCT FROM 'player_disconnected' OR pause_deadline_at IS DISTINCT FROM deadline);
  ELSIF t.status<>'paused' OR t.pause_reason IS DISTINCT FROM 'insufficient_players' THEN
   UPDATE public.tournaments SET status='paused',paused_at=stamp,pause_reason='insufficient_players',pause_deadline_at=stamp+interval '5 minutes' WHERE id=t.id;
  END IF;
 ELSIF t.status='paused' THEN
  UPDATE public.tournaments SET status='playing',paused_at=NULL,pause_reason=NULL,pause_deadline_at=NULL WHERE id=t.id;
  UPDATE public.voting_sessions SET status='open',ends_at=CASE WHEN remaining_milliseconds IS NULL THEN NULL ELSE stamp+remaining_milliseconds*interval '1 millisecond' END,paused_at=NULL,remaining_milliseconds=NULL WHERE tournament_id=t.id AND status='paused' RETURNING id INTO session_id;
  IF session_id IS NOT NULL THEN PERFORM private.advance_vote(p_room,session_id); END IF;
 ELSE
  SELECT id INTO session_id FROM public.voting_sessions WHERE tournament_id=t.id AND status='open';
  IF session_id IS NOT NULL THEN PERFORM private.advance_vote(p_room,session_id); END IF;
 END IF;
END $$;

CREATE FUNCTION public.heartbeat(p_room_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); r public.rooms%ROWTYPE; m public.room_members%ROWTYPE; stamp timestamptz;
BEGIN
 SELECT * INTO r FROM public.rooms WHERE id=p_room_id FOR UPDATE;
 IF NOT FOUND OR r.status='closed' THEN RAISE EXCEPTION 'ROOM_CLOSED'; END IF;
 SELECT * INTO m FROM public.room_members WHERE room_id=p_room_id AND user_id=u;
 IF NOT FOUND OR m.status NOT IN ('active','disconnected') THEN RAISE EXCEPTION 'NOT_ROOM_MEMBER'; END IF;
 stamp:=clock_timestamp();
 IF m.status='disconnected' AND m.reconnect_deadline_at<=stamp THEN RAISE EXCEPTION 'RECONNECT_EXPIRED'; END IF;
 UPDATE public.room_members SET last_seen_at=stamp,status='active',disconnected_at=NULL,reconnect_deadline_at=NULL WHERE id=m.id;
 IF m.status='disconnected' THEN
  UPDATE public.tournament_members tm SET status='active',disconnected_at=NULL,reconnect_deadline_at=NULL FROM public.tournaments t WHERE tm.tournament_id=t.id AND t.room_id=p_room_id AND t.status='paused' AND tm.user_id=u AND tm.status='disconnected';
  PERFORM private.reconcile_game_connection(p_room_id);
 END IF;
END $$;

-- Preserve the original waiting/completed leave implementation.
ALTER FUNCTION public.leave_room(uuid) RENAME TO leave_room_before_connection_lifecycle;
ALTER FUNCTION public.leave_room_before_connection_lifecycle(uuid) SET SCHEMA private;
REVOKE ALL ON FUNCTION private.leave_room_before_connection_lifecycle(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.leave_room(p_room_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); r public.rooms%ROWTYPE; tid uuid;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
 PERFORM id FROM public.profiles WHERE id=u FOR UPDATE;
 SELECT * INTO r FROM public.rooms WHERE id=p_room_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'ROOM_NOT_FOUND'; END IF;
 IF r.status<>'playing' THEN PERFORM private.leave_room_before_connection_lifecycle(p_room_id); RETURN; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.room_members WHERE room_id=p_room_id AND user_id=u AND status IN ('active','disconnected')) THEN RAISE EXCEPTION 'NOT_ROOM_MEMBER'; END IF;
 SELECT id INTO tid FROM public.tournaments WHERE room_id=p_room_id AND status IN ('playing','paused');
 IF tid IS NULL THEN RAISE EXCEPTION 'TOURNAMENT_NOT_FOUND'; END IF;
 PERFORM private.remove_game_member(p_room_id,tid,u,'voluntary_leave',clock_timestamp());
 PERFORM private.reconcile_game_connection(p_room_id);
END $$;

-- Refresh timestamps at start so waiting-room idle time cannot pause a new game.
CREATE OR REPLACE FUNCTION public.start_tournament(p_room_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM private.prepare_tournament(p_room_id,auth.uid());
 UPDATE public.room_members SET last_seen_at=clock_timestamp() WHERE room_id=p_room_id AND status='active';
END $$;

CREATE FUNCTION private.connection_scheduler() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item record;
BEGIN
 FOR item IN SELECT id FROM public.rooms WHERE status='playing' OR (status='waiting' AND last_activity_at<=clock_timestamp()-interval '24 hours') ORDER BY id FOR UPDATE SKIP LOCKED LOOP
  BEGIN PERFORM private.reconcile_game_connection(item.id); EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Connection scheduler room %: %',item.id,SQLERRM; END;
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION private.remove_game_member(uuid,uuid,uuid,text,timestamptz),private.reconcile_game_connection(uuid),private.connection_scheduler() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.heartbeat(uuid),public.leave_room(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.heartbeat(uuid),public.leave_room(uuid) TO authenticated;
-- Avoid counting removed players' votes in the public submitted count.
CREATE OR REPLACE FUNCTION public.cast_vote(p_room_id uuid,p_session_id uuid,p_option_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s public.voting_sessions%ROWTYPE; m public.matches%ROWTYPE; u uuid:=auth.uid();
BEGIN
 PERFORM id FROM public.rooms WHERE id=p_room_id AND status='playing' FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'ROOM_NOT_PLAYING'; END IF;
 SELECT vs.* INTO s FROM public.voting_sessions vs JOIN public.tournaments t ON t.id=vs.tournament_id WHERE vs.id=p_session_id AND t.room_id=p_room_id AND t.status='playing' AND vs.status='open'; IF NOT FOUND THEN RAISE EXCEPTION 'VOTING_CLOSED'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.voting_session_members WHERE voting_session_id=s.id AND user_id=u AND is_eligible) OR NOT EXISTS(SELECT 1 FROM public.room_members WHERE room_id=p_room_id AND user_id=u AND status='active') THEN RAISE EXCEPTION 'PERMISSION_DENIED'; END IF;
 IF s.ends_at IS NOT NULL AND clock_timestamp()>=s.ends_at THEN RAISE EXCEPTION 'VOTING_CLOSED'; END IF;
 SELECT * INTO m FROM public.matches WHERE id=s.match_id;
 IF p_option_id IS NULL OR (p_option_id IS DISTINCT FROM m.option_a_id AND p_option_id IS DISTINCT FROM m.option_b_id) THEN RAISE EXCEPTION 'INVALID_OPTION'; END IF;
 INSERT INTO public.votes(voting_session_id,tournament_id,match_id,user_id,option_id) VALUES(s.id,s.tournament_id,m.id,u,p_option_id) ON CONFLICT(voting_session_id,user_id) DO NOTHING;
 UPDATE public.voting_sessions SET submitted_votes_count=(SELECT count(*) FROM public.votes v JOIN public.voting_session_members e ON e.voting_session_id=v.voting_session_id AND e.user_id=v.user_id WHERE v.voting_session_id=s.id AND e.is_eligible) WHERE id=s.id;
 PERFORM private.advance_vote(p_room_id,s.id);
END $$;

SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname='karar-arenasi-voting-scheduler';
SELECT cron.schedule('karar-arenasi-connection-scheduler','5 seconds','SELECT private.connection_scheduler();');
COMMIT;
