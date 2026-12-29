import { useEffect } from 'react';
import { BARTENDERS } from './data/bartenders';
import { useAssetLoader } from './hooks/useAssetLoader';
import { useGameState } from './hooks/useGameState';
import { SetupScreen } from './components/SetupScreen';
import { BarTableScreen } from './components/BarTableScreen';
import { BarReceiptScreen } from './components/BarReceiptScreen';

export function App() {
  const {
    screen,
    config,
    session,
    updateConfig,
    startSession,
    triggerPour,
    finishMixing,
    finishGachaReveal,
    acceptDrink,
    refuseDrink,
    pickCoaster,
    completePunishment,
    chickenOutOfPunishment,
    completeDoubleDown,
    completeOnTheHouse,
    closeBar,
    restartWithSameSetup,
    returnToSetup,
  } = useGameState();

  const {
    getSpriteUrl,
    barBgUrl,
    entries,
    loadedCount,
    totalCount,
    isScanning,
    rescan,
  } = useAssetLoader();

  const activeBartenderId = session?.bartenderId ?? config.bartenderId;

  // Keep html bartender theme attribute + mobile PWA theme-color synced with active bartender
  useEffect(() => {
    document.documentElement.dataset.bartender = activeBartenderId;
    const profile = BARTENDERS[activeBartenderId];
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta && profile) {
      meta.content = profile.theme.bgTop;
    }
  }, [activeBartenderId]);

  const handleToggleSound = () => {
    updateConfig((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  return (
    <div className="app-shell" data-bartender={activeBartenderId}>
      {screen === 'setup' && (
        <SetupScreen
          config={config}
          onUpdateConfig={updateConfig}
          onStart={startSession}
          getSpriteUrl={getSpriteUrl}
          assetEntries={entries}
          loadedAssets={loadedCount}
          totalAssets={totalCount}
          isScanningAssets={isScanning}
          onRescanAssets={rescan}
        />
      )}

      {screen === 'playing' && session && (
        <BarTableScreen
          session={session}
          config={config}
          getSpriteUrl={getSpriteUrl}
          barBgUrl={barBgUrl}
          onPour={triggerPour}
          onFinishMixing={finishMixing}
          onFinishGachaReveal={finishGachaReveal}
          onAcceptDrink={acceptDrink}
          onRefuseDrink={refuseDrink}
          onPickCoaster={pickCoaster}
          onCompletePunishment={completePunishment}
          onChickenOut={chickenOutOfPunishment}
          onCompleteDoubleDown={completeDoubleDown}
          onCompleteOnTheHouse={completeOnTheHouse}
          onToggleSound={handleToggleSound}
          onCloseBar={closeBar}
        />
      )}

      {screen === 'receipt' && session && (
        <BarReceiptScreen
          session={session}
          onPlayAgain={restartWithSameSetup}
          onBackToSetup={returnToSetup}
        />
      )}
    </div>
  );
}

export default App;
