BEGIN;
-- Pending options are visible to current room members. Once started,
-- only participants who still belong to the room may read game tables.
-- Former participants use get_my_game_history for completed games.
CREATE OR REPLACE FUNCTION private.can_access_tournament(p_tournament_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS (
  SELECT 1 FROM public.tournaments t
  WHERE t.id = p_tournament_id
    AND private.is_room_member(t.room_id)
    AND (t.status = 'pending' OR EXISTS (
      SELECT 1 FROM public.tournament_members tm
      WHERE tm.tournament_id = t.id AND tm.user_id = (SELECT auth.uid())
    ))
 );
$$;
REVOKE ALL ON FUNCTION private.can_access_tournament(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.can_access_tournament(uuid) TO authenticated;
ALTER POLICY tournaments_select_room_members ON public.tournaments
 USING (private.can_access_tournament(id));
COMMIT;
