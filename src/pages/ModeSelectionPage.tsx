
import {
  Swords,
  UserRound,
  Users,
  ArrowRight,
  CheckCircle,
  Zap,
} from 'lucide-react';

import Button from '../components/Button';

interface ModeSelectionPageProps {
  onSoloPlay: () => void;
  onOnlinePlay: () => void;
}

const SOLO_FEATURES = [
  'Üyelik gerekmez',
  '2–16 seçenek',
  'Anında başla',
];

const ONLINE_FEATURES = [
  '2–16 oyuncu',
  'Özel oyun odaları',
  'Birlikte oylama',
];

function ModeSelectionPage({
  onSoloPlay,
  onOnlinePlay,
}: ModeSelectionPageProps) {
  return (
    <main
      className="mx-auto w-full max-w-4xl
      px-4 py-8 sm:px-6 sm:py-12"
    >
      {/* Hero Section */}
      <section
        aria-labelledby="mode-hero-title"
        className="mb-10 text-center sm:mb-12"
      >
        <div
          className="mx-auto mb-6 flex
          size-20 items-center justify-center
          rounded-2xl border-2 border-ink
          bg-soft-purple
          shadow-[4px_4px_0_0_#20202a]
          sm:size-24"
        >
          <Swords
            className="size-10 text-primary
            sm:size-12"
            aria-hidden="true"
          />
        </div>

        <h1
          id="mode-hero-title"
          className="text-3xl font-bold
          leading-tight sm:text-5xl"
        >
          Kararsızlığa Son!

          <span className="mt-2 block text-primary">
            Kararını Arenada Ver.
          </span>
        </h1>

        <p
          className="mx-auto mt-5 max-w-lg
          text-base leading-relaxed
          text-muted sm:text-lg"
        >
          Seçeneklerini yarıştır, favorini seç
          ve kazananı belirle.
          Tek başına ya da arkadaşlarınla!
        </p>
      </section>

      {/* Game Modes */}
      <section aria-labelledby="game-modes-title">
        <h2
          id="game-modes-title"
          className="mb-6 text-center
          text-xl font-bold sm:text-2xl"
        >
          Nasıl oynamak istersin?
        </h2>

        <div
          className="grid grid-cols-1
          gap-6 sm:grid-cols-2"
        >
          {/* Solo Mode */}
          <article
            aria-labelledby="solo-mode-title"
            className="flex flex-col
            rounded-2xl border-2 border-ink
            bg-soft-yellow p-5
            shadow-[4px_4px_0_0_#20202a]
            sm:p-6"
          >
            <div
              className="mb-5 flex size-16
              items-center justify-center
              rounded-xl border-2 border-ink
              bg-secondary"
            >
              <UserRound
                className="size-8 text-ink"
                aria-hidden="true"
              />
            </div>

            <h3
              id="solo-mode-title"
              className="text-2xl font-bold"
            >
              Tek Kişilik
            </h3>

            <p
              className="mt-3 text-sm
              leading-relaxed text-muted
              sm:text-base"
            >
              Kendi seçeneklerini yarıştır
              ve kararını tek başına ver.
            </p>

            <ul
              className="my-6 space-y-3
              border-t border-ink/15 pt-5"
            >
              {SOLO_FEATURES.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center
                  gap-2 text-sm font-medium"
                >
                  <CheckCircle
                    size={18}
                    className="shrink-0 text-ink"
                    aria-hidden="true"
                  />

                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <div className="mt-auto">
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                onClick={onSoloPlay}
              >
                <span
                  className="flex items-center
                  justify-center gap-2"
                >
                  Tek Oyna

                  <ArrowRight
                    size={20}
                    aria-hidden="true"
                  />
                </span>
              </Button>
            </div>
          </article>

          {/* Online Mode */}
          <article
            aria-labelledby="online-mode-title"
            className="flex flex-col
            rounded-2xl border-2 border-ink
            bg-soft-mint p-5
            shadow-[4px_4px_0_0_#20202a]
            sm:p-6"
          >
            <div
              className="mb-5 flex size-16
              items-center justify-center
              rounded-xl border-2 border-ink
              bg-[#a7f3d0]"
            >
              <Users
                className="size-8 text-ink"
                aria-hidden="true"
              />
            </div>

            <h3
              id="online-mode-title"
              className="text-2xl font-bold"
            >
              Online Oyna
            </h3>

            <p
              className="mt-3 text-sm
              leading-relaxed text-muted
              sm:text-base"
            >
              Arkadaşlarınla aynı arenada
              buluş ve birlikte karar ver.
            </p>

            <ul
              className="my-6 space-y-3
              border-t border-ink/15 pt-5"
            >
              {ONLINE_FEATURES.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center
                  gap-2 text-sm font-medium"
                >
                  <CheckCircle
                    size={18}
                    className="shrink-0 text-ink"
                    aria-hidden="true"
                  />

                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <p className="mb-4 text-xs text-muted">
              Online oyun geliştirme aşamasında.
            </p>

            <div className="mt-auto">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={onOnlinePlay}
              >
                <span
                  className="flex items-center
                  justify-center gap-2"
                >
                  Online Oyna

                  <ArrowRight
                    size={20}
                    aria-hidden="true"
                  />
                </span>
              </Button>
            </div>
          </article>
        </div>
      </section>

      {/* Footer Information */}
      <div
        className="mt-10 flex flex-wrap
        items-center justify-center
        gap-2 text-center text-sm text-muted"
      >
        <Zap
          size={18}
          className="text-primary"
          aria-hidden="true"
        />

        <span>Ücretsiz · Hızlı · Eğlenceli</span>
      </div>
    </main>
  );
}

export default ModeSelectionPage;
