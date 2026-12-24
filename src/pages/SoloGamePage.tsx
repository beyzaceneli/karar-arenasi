
import { useState } from 'react';

import Header from '../components/Header';
import ConfirmModal from '../components/ConfirmModal';

import HomePage from './HomePage';
import BattlePage from './BattlePage';
import WinnerPage from './WinnerPage';

import useTournament from '../features/tournament/hooks/useTournament';

interface SoloGamePageProps {
  onGoHome?: () => void;
}

function SoloGamePage({
  onGoHome,
}: SoloGamePageProps) {
  const [isExitModalOpen, setIsExitModalOpen] =
    useState(false);

  const [isHomeModalOpen, setIsHomeModalOpen] =
    useState(false);

  const {
    status,
    currentRound,
    currentMatch,
    winner,
    progress,
    totalMatches,
    completedMatches,
    startTournament,
    selectWinner,
    resetTournament,
  } = useTournament();

  const handleBack = () => {
    setIsExitModalOpen(true);
  };

  const handleCancelExit = () => {
    setIsExitModalOpen(false);
  };

  const handleConfirmExit = () => {
    setIsExitModalOpen(false);
    resetTournament();
  };

  const handleGoHome = () => {
    if (!onGoHome) {
      return;
    }

    if (status === 'playing') {
      setIsHomeModalOpen(true);
      return;
    }

    onGoHome();
  };

  const handleCancelHome = () => {
    setIsHomeModalOpen(false);
  };

  const handleConfirmHome = () => {
    setIsHomeModalOpen(false);
    onGoHome?.();
  };

  return (
    <div className="min-h-dvh w-full min-w-0 bg-background">
      <Header
        onHome={onGoHome ? handleGoHome : undefined}
      />

      {status === 'idle' && (
        <HomePage onStart={startTournament} />
      )}

      {status === 'playing' &&
        currentMatch &&
        currentRound && (
          <BattlePage
            match={currentMatch}
            round={currentRound}
            progress={progress}
            totalMatches={totalMatches}
            completedMatches={completedMatches}
            onSelectWinner={selectWinner}
            onBack={handleBack}
          />
        )}

      {status === 'completed' && winner && (
        <WinnerPage
          winner={winner}
          totalMatches={totalMatches}
          onRestart={resetTournament}
        />
      )}

      <ConfirmModal
        isOpen={isExitModalOpen}
        title="Turnuvadan ayrılmak istiyor musun?"
        description="Mevcut turnuvan ve yaptığın seçimler silinecek. Bu işlem geri alınamaz."
        confirmText="Turnuvadan Ayrıl"
        cancelText="Turnuvaya Devam Et"
        onConfirm={handleConfirmExit}
        onCancel={handleCancelExit}
      />

      <ConfirmModal
        isOpen={isHomeModalOpen}
        title="Ana menüye dönmek istiyor musun?"
        description="Mevcut turnuvan ve yaptığın seçimler korunacak. Daha sonra tek kişilik oyun moduna dönerek kaldığın yerden devam edebilirsin."
        confirmText="Ana Menüye Dön"
        cancelText="Turnuvaya Devam Et"
        onConfirm={handleConfirmHome}
        onCancel={handleCancelHome}
      />
    </div>
  );
}

export default SoloGamePage;
