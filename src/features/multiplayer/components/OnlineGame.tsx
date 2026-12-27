import { useEffect, useRef, useState } from 'react';
import Button from '../../../components/Button';
import { supabase } from '../../../lib/supabase';
import { useRoom } from '../hooks/useRoom';

type Session = { id: string; match_id: string; attempt_number: number; ends_at: string | null; submitted_votes_count: number };
type PreviousResult = 'tie' | 'no_votes' | null;
type Match = { id: string; option_a_id: string; option_b_id: string };
export default function OnlineGame({ userId }: { userId: string }) {
  const { roomDetails, refresh } = useRoom();
  const { room, currentTournament: tournament, options } = roomDetails;
  const [game, setGame] = useState<{ session: Session; match: Match; voted: boolean; previousResult: PreviousResult } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const lock = useRef(false);
  const tournamentId = tournament?.id;
  useEffect(() => {
    if (!tournamentId || room.status !== 'playing' || tournament?.status !== 'playing') return;
    let disposed = false;
    let reading = false;
    let queued = false;
    async function read() {
      if (disposed) return;
      if (reading) { queued = true; return; }
      reading = true;
      try {
        const { data, error: e } = await supabase.from('voting_sessions').select('id,match_id,attempt_number,ends_at,submitted_votes_count').eq('tournament_id', tournamentId).eq('status','open').maybeSingle();
        if (e) throw e;
        if (!data) { if (!disposed) setGame(null); return; }
        const session = data as Session;
        const [match, vote, previous] = await Promise.all([
          supabase.from('matches').select('id,option_a_id,option_b_id').eq('id',session.match_id).single(),
          supabase.from('votes').select('id').eq('voting_session_id',session.id).eq('user_id',userId).maybeSingle(),
          supabase.from('voting_sessions').select('result').eq('match_id',session.match_id).eq('attempt_number',session.attempt_number - 1).eq('status','closed').maybeSingle(),
        ]);
        if (match.error || vote.error || previous.error) throw match.error ?? vote.error ?? previous.error;
        if (!disposed) { setGame({session,match:match.data as Match,voted:Boolean(vote.data),previousResult: previous.data?.result === 'tie' || previous.data?.result === 'no_votes' ? previous.data.result : null}); setError(''); }
      } catch { if (!disposed) { setGame(null); setError('Oylama bilgileri alınamadı. Yeniden deneniyor.'); } }
      finally { reading = false; if (queued && !disposed) { queued = false; void read(); } }
    }
    void read();
    const channel = supabase.channel(`online-game:${tournamentId}:${crypto.randomUUID()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'voting_sessions', filter: `tournament_id=eq.${tournamentId}` }, () => { void read(); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'voting_sessions', filter: `tournament_id=eq.${tournamentId}` }, () => { void read(); })
      .subscribe(status => { if (status === 'SUBSCRIBED') void read(); });
    const interval = window.setInterval(() => { void read(); }, 10000);
    const clock = window.setInterval(() => setNow(Date.now()), 250);
    return () => { disposed = true; window.clearInterval(interval); window.clearInterval(clock); void supabase.removeChannel(channel); };
  }, [room.id, room.status, tournamentId, tournament?.status, userId]);
  async function mutate(name: string, args: Record<string, string | boolean>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { const result = await supabase.rpc(name,args); if (result.error) throw result.error; setGame(null); await refresh(); }
    catch { setError('İşlem tamamlanamadı. Güncel durumu kontrol et.'); }
    finally { lock.current = false; setBusy(false); }
  }
  const label = (id: string | null | undefined) => options.find(o => o.id === id)?.label ?? 'Seçenek';
  const seconds = game?.session.ends_at ? Math.max(0,Math.ceil((Date.parse(game.session.ends_at)-now)/1000)) : null;
  if (tournament?.status === 'paused') {
    return <section className="rounded-2xl border-2 border-[#20202A] bg-[#FFF1C9] p-5" role="status">
      <h2 className="text-xl font-extrabold">Turnuva duraklatıldı</h2>
      <p>{tournament.pauseReason === 'insufficient_players' ? 'Yeterli oyuncu kalmadı. Turnuva en fazla 5 dakika bekleyecek.' : 'Bir oyuncunun bağlantısı koptu. Yeniden bağlanması bekleniyor.'}</p>
      {tournament.pauseDeadlineAt && <p>Bekleme bitişi: {new Date(tournament.pauseDeadlineAt).toLocaleTimeString('tr-TR')}</p>}
    </section>;
  }
  return <section className="flex flex-col gap-4 rounded-2xl border-2 border-[#20202A] bg-white p-5 shadow-[4px_4px_0px_#20202A]">
    {error && <p role="alert">{error}</p>}
    {room.status === 'completed' ? <><h2 className="text-2xl font-extrabold">🏆 Kazanan: {label(tournament?.winnerOptionId)}</h2>{room.hostId === userId && <><Button disabled={busy} onClick={() => void mutate('restart_tournament',{p_room_id:room.id,p_keep_options:true})}>Aynı seçeneklerle tekrar oyna</Button><Button variant="outline" disabled={busy} onClick={() => void mutate('restart_tournament',{p_room_id:room.id,p_keep_options:false})}>Yeni seçeneklerle oyna</Button></>}</> : <><h2 className="text-xl font-extrabold">Canlı turnuva</h2><p>{tournament?.completedMatches ?? 0}/{tournament?.totalMatches ?? 0} eşleşme tamamlandı</p>{game ? <><p>Oylama {game.session.attempt_number} · {seconds === null ? 'Süresiz' : `${seconds} sn`}</p><p>{game.session.submitted_votes_count} oy verildi</p>{game.previousResult && <p role="status" className="rounded-lg bg-[#FFF1C9] p-3">{game.previousResult === 'tie' ? 'Beraberlik! Yeniden oy verin.' : 'Hiç oy verilmedi. Oylama yeniden başladı.'}</p>}{game.voted ? <p role="status">Oyun kaydedildi. Diğer oyuncular bekleniyor.</p> : <>
          <Button fullWidth disabled={busy || seconds === 0} onClick={() => void mutate('cast_vote', { p_room_id: room.id, p_session_id: game.session.id, p_option_id: game.match.option_a_id })}>
            {label(game.match.option_a_id)}
          </Button>
          <Button fullWidth disabled={busy || seconds === 0} onClick={() => void mutate('cast_vote', { p_room_id: room.id, p_session_id: game.session.id, p_option_id: game.match.option_b_id })}>
            {label(game.match.option_b_id)}
          </Button>
        </>}</> : <p role="status">Eşleşme yükleniyor...</p>}</>}
  </section>;
}
