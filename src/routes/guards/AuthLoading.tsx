
import { LoaderCircle } from 'lucide-react';

function AuthLoading() {
  return (
    <div
      className="
        flex min-h-dvh w-full
        flex-col items-center justify-center
        gap-4 bg-background p-6
      "
      role="status"
      aria-live="polite"
    >
      <div
        className="
          flex size-16 items-center
          justify-center rounded-2xl
          border-2 border-dark
          bg-soft-purple shadow-brutal-sm
        "
      >
        <LoaderCircle
          className="
            size-8 animate-spin text-primary
            motion-reduce:animate-none
          "
          aria-hidden="true"
        />
      </div>

      <p className="font-heading text-lg font-bold text-ink">
        Arena Hazırlanıyor...
      </p>

      <p className="text-center text-sm text-muted">
        Oturum bilgilerin kontrol ediliyor.
      </p>
    </div>
  );
}

export default AuthLoading;
