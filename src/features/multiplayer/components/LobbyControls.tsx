import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import Button from '../../../components/Button';
import ConfirmModal from '../../../components/ConfirmModal';
import { useRoom } from '../hooks/useRoom';
import { roomService } from '../services/room.service';
import { VOTING_DURATION_OPTIONS } from '../constants';
import type { RoomServiceResult, RoomSettings, VotingDuration } from '../types/multiplayer.types';

interface Props { userId: string; disabled: boolean; onBusyChange: (busy: boolean) => void }
const panel = 'rounded-2xl border-2 border-[#20202A] bg-white p-5 shadow-[3px_3px_0px_#20202A]';
const field = 'w-full rounded-lg border-2 border-[#20202A] bg-white p-2';

export default function LobbyControls({ userId, disabled, onBusyChange }: Props) {
  const { roomDetails, refresh, isRefreshing } = useRoom();
  const { room, players, options, currentTournament } = roomDetails;
  const me = players.find(p => p.userId === userId);
  const host = room.hostId === userId;
  const waiting = room.status === 'waiting' && currentTournament?.status === 'pending';
  const active = waiting && me?.status === 'active';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [label, setLabel] = useState('');
  const [settings, setSettings] = useState<RoomSettings | null>(null);
  const [kickId, setKickId] = useState<string | null>(null);
  const scope = useRef<{ pending: boolean } | null>(null);
  useEffect(() => {
    const current = { pending: false };
    scope.current = current;
    return () => { scope.current = null; onBusyChange(false); };
  }, [room.id, userId, onBusyChange]);
  const blocked = disabled || busy || isRefreshing || !active;
  const readyCount = players.filter(p => p.status === 'active' && p.isReady).length;
  const canStart = active && host && players.length >= 2 && players.length <= 16 && readyCount === players.length && options.length >= 2 && options.length <= 16;
  async function run(action: () => Promise<RoomServiceResult<null>>, onSuccess?: () => void) {
    const current = scope.current;
    if (!current || current.pending || blocked) return;
    current.pending = true;
    setBusy(true); onBusyChange(true); setError('');
    try {
      const result = await action();
      if (scope.current !== current) return;
      if (result.success) onSuccess?.();
      else setError(result.error.message);
      await refresh();
    } catch {
      if (scope.current === current) setError('İşlem doğrulanamadı. Oda bilgilerini yenile.');
    } finally {
      current.pending = false;
      if (scope.current === current) { setBusy(false); onBusyChange(false); }
    }
  }
  const kickTarget = players.find(p => p.userId === kickId && p.userId !== userId);
  return <>
    {error && <p role="alert" className="rounded-xl bg-[#FFE3EC] p-4">{error}</p>}
    <section className={panel}>
      <h2 className="mb-3 text-xl font-extrabold">Oyuncular · {readyCount}/{players.length} hazır</h2>
      <ul className="flex flex-col gap-3">{players.map(p => <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-xl border bg-[#FFF9F0] p-3">
        <span className="min-w-0 flex-1 break-words font-bold">{p.username ?? 'Oyuncu'}{p.userId === userId ? ' (Sen)' : ''}{p.isHost ? ' · Oda sahibi' : ''}</span>
        <span className="text-sm">{p.status === 'disconnected' ? 'Bağlantısı kesildi' : p.isReady ? '✓ Hazır' : 'Hazır değil'}</span>
        {host && waiting && p.userId !== userId && <Button size="sm" variant="danger" disabled={blocked} onClick={() => setKickId(p.userId)}>Çıkar</Button>}
      </li>)}</ul>
      <div className="mt-4"><Button fullWidth disabled={blocked} onClick={() => void run(() => roomService.setPlayerReady(room.id, !me?.isReady))}>{me?.isReady ? 'Hazır Değilim' : 'Hazırım'}</Button></div>
    </section>
    {host && waiting && <section className={panel}>
      <h2 className="mb-3 text-xl font-extrabold">Oda ayarlarını düzenle</h2>
      {!settings ? <Button variant="outline" disabled={blocked} onClick={() => setSettings({ name: room.name, maxPlayers: room.maxPlayers, votingDuration: room.votingDuration, optionPermission: room.optionPermission })}>Düzenle</Button> :
      <form className="flex flex-col gap-3" onSubmit={e => { e.preventDefault(); void run(() => roomService.updateRoomSettings(room.id, settings), () => setSettings(null)); }}>
        <fieldset disabled={blocked} className="flex flex-col gap-3">
          <label>Oda adı<input className={field} maxLength={40} value={settings.name} onChange={e => setSettings({...settings, name:e.target.value})}/></label>
          <label>Kapasite<input className={field} type="number" required min={Math.max(2,players.length)} max={16} value={settings.maxPlayers} onChange={e => setSettings({...settings,maxPlayers:Number(e.target.value)})}/></label>
          <label>Oylama süresi<select className={field} value={settings.votingDuration ?? 'unlimited'} onChange={e => setSettings({...settings,votingDuration:e.target.value === 'unlimited' ? null : Number(e.target.value) as VotingDuration})}>{VOTING_DURATION_OPTIONS.map(o => <option key={o.value ?? 'unlimited'} value={o.value ?? 'unlimited'}>{o.label}</option>)}</select></label>
          <label>Seçenek ekleme<select className={field} value={settings.optionPermission} onChange={e => setSettings({...settings,optionPermission:e.target.value === 'host' ? 'host' : 'all'})}><option value="host">Sadece oda sahibi</option><option value="all">Tüm oyuncular</option></select></label>
          <Button type="submit" fullWidth>Kaydet</Button><Button variant="outline" onClick={() => setSettings(null)}>Vazgeç</Button>
        </fieldset>
      </form>}
    </section>}
    <section className={panel}>
      <h2 className="mb-3 text-xl font-extrabold">Seçenekler · {options.length}/16</h2>
      <ul className="flex flex-col gap-2">{options.map(o => <li key={o.id} className="flex items-center gap-2 rounded-lg border bg-[#F0E7FF] p-3"><span className="min-w-0 flex-1 break-words">{o.label}</span>{waiting && (host || o.createdBy === userId) && <Button size="sm" variant="danger" disabled={blocked} onClick={() => void run(() => roomService.removeTournamentOption(room.id,o.id))}>Sil</Button>}</li>)}</ul>
      {waiting && (host || room.optionPermission === 'all') && <form className="mt-3 flex flex-col gap-2" onSubmit={e => {e.preventDefault(); void run(() => roomService.addTournamentOption(room.id,label), () => setLabel(''));}}><label>Yeni seçenek<input className={field} value={label} maxLength={50} disabled={blocked} onChange={e => setLabel(e.target.value)} required /></label><Button type="submit" disabled={blocked || !label.trim() || options.length >= 16}>Seçenek Ekle</Button></form>}
      <p className="mt-3 text-sm text-[#66616E]">Seçenek değişiklikleri hazır olma durumlarını sıfırlar.</p>
    </section>
    <section className={panel}>
      <h2 className="font-extrabold">Turnuva hazırlığı</h2>
      <p className="mt-2 text-sm">{canStart ? 'Başlangıç koşulları sağlandı.' : 'En az iki oyuncu, iki seçenek ve tüm oyuncuların hazır olması gerekiyor.'}</p>
      {host && <div className="mt-3"><Button fullWidth disabled={blocked || !canStart} onClick={() => void run(async () => { const { error } = await supabase.rpc('start_tournament', { p_room_id: room.id }); return error ? { success: false, data: null, error: { code: 'DATABASE_ERROR', message: 'Turnuva başlatılamadı. Hazırlık koşullarını kontrol et.' } } : { success: true, data: null, error: null }; })}>Turnuvayı Başlat</Button></div>}
    </section>
    <ConfirmModal isOpen={Boolean(kickTarget && host && !blocked)} title="Oyuncuyu çıkar" description={`${kickTarget?.username ?? 'Oyuncu'} bu odaya tekrar katılamayacak.`} confirmText="Çıkar" onCancel={() => setKickId(null)} onConfirm={() => { if (!kickTarget || !host || blocked) return; setKickId(null); void run(() => roomService.kickMember(room.id,kickTarget.userId)); }}/>
  </>;
}
