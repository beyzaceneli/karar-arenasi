
import {
  MapPinOff,
  House,
  Swords,
} from 'lucide-react';

import {
  useNavigate,
} from 'react-router-dom';

import Button from '../components/Button';

import {
  ROUTES,
} from '../routes/route.constants';

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <main
      className="mx-auto flex w-full
      max-w-md flex-col items-center
      px-4 py-12 text-center
      sm:py-20"
    >
      <div
        className="mb-6 flex size-24
        items-center justify-center
        rounded-2xl border-2 border-ink
        bg-soft-pink
        shadow-[4px_4px_0_0_#20202a]"
      >
        <MapPinOff
          className="size-12 text-primary"
          aria-hidden="true"
        />
      </div>

      <p
        className="mb-2 text-6xl
        font-bold text-primary
        sm:text-7xl"
      >
        404
      </p>

      <h1
        className="text-2xl font-bold
        sm:text-3xl"
      >
        Arenayı Bulamadık!
      </h1>

      <p
        className="mb-8 mt-4
        text-sm leading-relaxed
        text-muted sm:text-base"
      >
        Aradığın sayfa taşınmış
        veya hiç var olmamış olabilir.
        Arenaya geri dönerek
        karar vermeye devam edebilirsin.
      </p>

      <div className="w-full space-y-3">
        <Button
          variant="primary"
          fullWidth
          onClick={() =>
            navigate(
              ROUTES.HOME,
              { replace: true }
            )
          }
        >
          <span
            className="flex items-center
            justify-center gap-2"
          >
            <House
              size={20}
              aria-hidden="true"
            />

            Ana Sayfaya Dön
          </span>
        </Button>

        <Button
          variant="outline"
          fullWidth
          onClick={() =>
            navigate(
              ROUTES.SOLO,
              { replace: true }
            )
          }
        >
          <span
            className="flex items-center
            justify-center gap-2"
          >
            <Swords
              size={20}
              aria-hidden="true"
            />

            Tek Kişilik Oyna
          </span>
        </Button>
      </div>
    </main>
  );
}

export default NotFoundPage;
