import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Button from '../components/Button';
import Input from '../components/Input';
import { useAuth } from '../features/auth/hooks/useAuth';
import { getGameHistory, updateUsername, refreshProfileSession } from '../features/profile/services/profile.service';
import type { GameHistory } from '../features/profile/services/profile.service';

interface Props { onBack: () => void; onUpgrade: () => void }
const panel = 'rounded-2xl border-2 border-[#20202A] bg-white p-5 shadow-[4px_4px_0px_#20202A]';
function MemberProfile({ username, email }: { username: string; email: string }) {
  const [name, setName] = useState(username);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState('');
  const [offset, setOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const [history, setHistory] = useState<GameHistory | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void getGameHistory(offset).then(data => { if (active) setHistory(data); }).catch(() => { if (active) setError('Oyun geçmişi yüklenemedi.'); });
    return () => { active = false; };
  }, [offset, retry]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const value = name.trim();
    setNotice(''); setSaveError('');
    if (Array.from(value).length < 3 || Array.from(value).length > 20 || !/^[\p{L}\p{N}_ ]+$/u.test(value)) { setSaveError('3–20 karakter; harf, sayı, boşluk veya alt çizgi kullan.'); return; }
    setSaving(true);
    try {
      setName(await updateUsername(value));
      try { await refreshProfileSession(); setNotice('Kullanıcı adın güncellendi.'); }
      catch { setNotice('Kaydedildi. Oturum bilgisini yenilemek için yeniden giriş yap.'); }
    } catch { setSaveError('Kullanıcı adı kaydedilemedi. Tekrar dene.'); }
    finally { setSaving(false); }
  }
  function loadPage(next: number) { setHistory(null); setError(''); setOffset(next); setRetry(v => v + 1); }
  return <>
    <form className={`${panel} flex flex-col gap-4`} onSubmit={save}>
      <h2 className="text-xl font-extrabold">Hesap bilgileri</h2><p className="break-all">{email}</p>
      <Input label="Kullanıcı adı" value={name} onChange={e => setName(e.target.value)} maxLength={20} disabled={saving} fullWidth />
      <Button type="submit" disabled={saving}>{saving ? 'Kaydediliyor…' : 'Kaydet'}</Button>
      {saveError && <p role="alert">{saveError}</p>}{notice && <p role="status">{notice}</p>}
    </form>
    <section className={`${panel} flex flex-col gap-4`}><h2 className="text-xl font-extrabold">Oyun geçmişi</h2>
      {error ? <><p role="alert">{error}</p><Button onClick={() => loadPage(offset)}>Tekrar dene</Button></> : !history ? <p role="status">Yükleniyor…</p> : <>
        <div className="grid grid-cols-3 gap-2 text-center">{[['Toplam',history.total],['Tamamlanan',history.completed],['Yönettiğin',history.hosted]].map(([label,count]) => <div key={label} className="rounded-lg border-2 bg-[#F0E7FF] p-2"><p className="text-xl font-extrabold">{count}</p><p className="text-xs">{label}</p></div>)}</div>
        {history.unknownHost > 0 && <p className="text-sm">Eski {history.unknownHost} oyunun başlangıçtaki oda sahibi kaydedilmemiştir.</p>}
        {!history.games.length && <p>Henüz bitmiş bir multiplayer turnuvan yok.</p>}
        {history.games.map(game => <details key={game.id} className="rounded-xl border-2 p-3"><summary className="cursor-pointer font-bold">{new Date(game.startedAt).toLocaleString('tr-TR')} · {game.status === 'completed' ? 'Tamamlandı' : 'İptal edildi'}</summary><div className="mt-3 flex flex-col gap-2 break-words"><p>Kazanan: {game.winner ?? 'Yok'}</p><p>Seçenekler: {game.options.join(', ')}</p><p>Oyuncular: {game.players.join(', ')}</p></div></details>)}
        <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={offset===0} onClick={() => loadPage(Math.max(0,offset-20))}>Önceki</Button><Button variant="outline" disabled={offset+20>=history.total} onClick={() => loadPage(offset+20)}>Sonraki</Button></div>
      </>}
    </section>
  </>;
}
export default function ProfilePage({onBack,onUpgrade}: Props) {
  const {user,isMember,username} = useAuth();
  return <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6"><Button variant="outline" onClick={onBack}>Online Arena'ya dön</Button><h1 className="text-3xl font-extrabold">Profilim</h1>{isMember && user ? <MemberProfile key={user.id} username={username ?? ''} email={user.email ?? ''}/> : <section className={panel}><p>Profil ve oyun geçmişi için üye hesabına geç.</p><Button onClick={onUpgrade}>Üyeliğe geç</Button></section>}</main>;
}
