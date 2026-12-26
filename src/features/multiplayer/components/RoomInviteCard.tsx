import { useRef, useState } from 'react';
import { Copy, Share2 } from 'lucide-react';
import Button from '../../../components/Button';
import { copyRoomInvite, createRoomInviteUrl, shareRoomInvite } from '../utils/room.invite.utils';

export default function RoomInviteCard({ code, disabled = false }: { code: string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(false);
  async function run(action: 'code' | 'link' | 'share') {
    if (disabled || pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      if (action === 'share') {
        const result = await shareRoomInvite(code);
        setMessage(result === 'copied' ? 'Davet bağlantısı kopyalandı.' : result === 'shared' ? 'Paylaşım tamamlandı.' : '');
      } else {
        await copyRoomInvite(action === 'code' ? code : createRoomInviteUrl(code));
        setMessage(action === 'code' ? 'Davet kodu kopyalandı.' : 'Davet bağlantısı kopyalandı.');
      }
    } catch {
      setMessage('Paylaşım veya kopyalama başarısız. Bağlantıyı elle seçip kopyalayabilirsin.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="flex flex-col gap-3 rounded-xl border-2 border-[#20202A] bg-white p-4 text-center">
      <h2 className="text-sm font-bold text-[#66616E]">Davet Kodu</h2>
      <p className="select-all font-mono text-3xl font-extrabold tracking-widest">{code}</p>
      <label className="text-left text-xs font-bold">Davet bağlantısı
        <input readOnly value={createRoomInviteUrl(code)} onFocus={(event) => event.currentTarget.select()} className="mt-1 w-full rounded-lg border border-[#20202A] p-2 text-sm" />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="outline" disabled={disabled || busy} onClick={() => void run('code')}><span className="flex items-center justify-center gap-2"><Copy size={16} aria-hidden="true" /> Kodu Kopyala</span></Button>
        <Button variant="outline" disabled={disabled || busy} onClick={() => void run('link')}>Bağlantıyı Kopyala</Button>
      </div>
      <Button fullWidth disabled={disabled || busy} onClick={() => void run('share')}><span className="flex items-center justify-center gap-2"><Share2 size={18} aria-hidden="true" /> Davet Et</span></Button>
      <p role="status" className="text-sm text-[#66616E]">{message}</p>
    </section>
  );
}
