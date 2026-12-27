import { Turnstile } from '@marsidev/react-turnstile';
import { useState } from 'react';

const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();

export default function AuthCaptcha({ onToken }: { onToken: (token: string) => void }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  if (!siteKey) return <p role="alert">Güvenlik doğrulaması yapılandırılmamış.</p>;
  return (
    <div className="min-w-0">
      <Turnstile key={attempt} siteKey={siteKey} options={{ size: 'flexible' }}
        onSuccess={(token) => { setFailed(false); onToken(token); }}
        onExpire={() => { onToken(''); setFailed(true); }}
        onError={() => { onToken(''); setFailed(true); }} />
      {failed && <div role="status" className="text-sm">Güvenlik doğrulamasını yenile.
        <button type="button" className="underline ml-2" onClick={() => { onToken(''); setFailed(false); setAttempt(n => n + 1); }}>Tekrar dene</button>
      </div>}
    </div>
  );
}
