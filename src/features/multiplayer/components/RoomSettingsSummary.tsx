import type { Room } from '../types/multiplayer.types';

export default function RoomSettingsSummary({ room }: { room: Room }) {
  const settings = [
    ['Oylama süresi', room.votingDuration === null ? 'Sınırsız' : `${room.votingDuration} saniye`],
    ['Seçenek ekleme', room.optionPermission === 'host' ? 'Sadece oda sahibi' : 'Tüm oyuncular'],
    ['Oda türü', 'Özel oda'],
    ['Kapasite', `${room.maxPlayers} oyuncu`],
  ];
  return (
    <section className="rounded-2xl border-2 border-[#20202A] bg-white p-5 shadow-[3px_3px_0px_#20202A]">
      <h2 className="mb-3 text-xl font-extrabold">Oda Ayarları</h2>
      <dl className="divide-y divide-[#E5E0DA]">
        {settings.map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><dt>{label}</dt><dd className="font-bold">{value}</dd></div>)}
      </dl>
    </section>
  );
}
