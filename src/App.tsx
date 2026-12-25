import React, { useEffect, useState } from 'react';
import { preloadAllAssets, getMissingAssets } from './assets/manifest';
import { musicManager } from './audio/musicManager';
import { CHAPTERS } from './data/catalog';
import type { BattleRunContext, ChapterDef, SaveData, ScreenId } from './data/types';
import { gameStore } from './state/gameStore';
import { TitleScreen } from './screens/TitleScreen';
import { HubScreen } from './screens/HubScreen';
import { QuestsScreen } from './screens/QuestsScreen';
import { BattleScreen } from './screens/BattleScreen';
import { ForgeScreen } from './screens/ForgeScreen';
import { PlazaScreen } from './screens/PlazaScreen';
import { SanctuaryScreen } from './screens/SanctuaryScreen';
import { MissionsScreen } from './screens/MissionsScreen';
import { ChatDrawer, SettingsModal } from './components/Overlays';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => ({ ...gameStore.get() }));
  const [screen, setScreen] = useState<ScreenId>(() => {
    const auto = new URLSearchParams(window.location.search).get('autostart') === '1';
    return auto ? 'hub' : 'title';
  });
  const [missionsTab, setMissionsTab] = useState<'missions' | 'shop'>('missions');
  const [activeRun, setActiveRun] = useState<BattleRunContext | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [missingAssets, setMissingAssets] = useState<string[]>([]);

  useEffect(() => {
    const unsub = gameStore.subscribe((next) => setSave({ ...next }));
    musicManager.setVolumes(save.settings.musicVolume, save.settings.sfxVolume, save.settings.muted);
    preloadAllAssets().then(() => {
      setMissingAssets(getMissingAssets());
    });
    return () => {
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.body.dataset.state = screen === 'title' ? 'title' : screen === 'battle' ? 'playing' : 'playing';
  }, [screen]);

  const launchChapter = (ch: ChapterDef) => {
    const s = gameStore.get();
    if (s.stamina < ch.staminaCost) {
      gameStore.update((d) => { d.stamina = d.maxStamina; });
    }
    gameStore.consumeStamina(ch.staminaCost);
    const freeMax = 3 + (s.ownedGamepasses.includes('master_tactician') ? 2 : 0);
    setActiveRun({
      mode: 'campaign',
      chapterId: ch.id,
      spireFloor: 1,
      difficulty: s.selectedDifficulty,
      pickedCardIds: [],
      freeRerollsLeft: freeMax,
      totalRerollsMax: freeMax,
      wave: 1,
      maxWaves: 2,
      bossName: ch.bossName,
      bossTitle: ch.bossTitle,
      bossSheetIndex: ch.bossSheetIndex,
      arenaAsset: ch.arenaAsset,
      element: ch.element,
      gimmick: ch.bossGimmick,
    });
    setScreen('battle');
  };

  const launchSpire = () => {
    const s = gameStore.get();
    const floor = s.spireBestFloor + 1;
    const ch = CHAPTERS[(floor - 1) % CHAPTERS.length];
    const freeMax = 3 + (s.ownedGamepasses.includes('master_tactician') ? 2 : 0);
    setActiveRun({
      mode: 'spire',
      chapterId: ch.id,
      spireFloor: floor,
      difficulty: s.selectedDifficulty,
      pickedCardIds: [],
      freeRerollsLeft: freeMax,
      totalRerollsMax: freeMax,
      wave: 1,
      maxWaves: 1,
      bossName: `Spire Fl.${floor} · ${ch.bossName}`,
      bossTitle: 'Endless Tower Guardian',
      bossSheetIndex: ch.bossSheetIndex,
      arenaAsset: ch.arenaAsset,
      element: ch.element,
      gimmick: ch.bossGimmick,
    });
    setScreen('battle');
  };

  const cycleLeader = () => {
    const idx = save.activeTeamUids.indexOf(save.leaderUid);
    const nextUid = save.activeTeamUids[(idx + 1) % save.activeTeamUids.length];
    gameStore.setLeader(nextUid);
    musicManager.sfx('ui_snap', 1.15);
  };

  const openShop = () => {
    setMissionsTab('shop');
    setScreen('missions');
  };

  return (
    <div className="w-screen h-screen bg-gradient-to-br from-[#0a0f1f] via-[#17213a] to-[#0b1120] flex items-center justify-center overflow-hidden">
      {/* Strict Portrait 9:16 (390×844) Mobile-First Arcade Frame */}
      <main
        className="relative w-full h-full max-w-[390px] max-h-[844px] overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.65)] sm:rounded-[28px] sm:border-[3px] sm:border-[#334155] bg-[#0f172a]"
      >
        {screen === 'title' && (
          <TitleScreen onStart={() => setScreen('hub')} />
        )}

        {screen === 'hub' && (
          <HubScreen
            save={save}
            onNavigate={setScreen}
            onOpenSettings={() => setShowSettings(true)}
            onOpenShop={openShop}
            onOpenChat={() => setShowChat(true)}
            onCycleLeader={cycleLeader}
          />
        )}

        {screen === 'quests' && (
          <QuestsScreen
            save={save}
            onBack={() => setScreen('hub')}
            onSelectDifficulty={(d) => gameStore.setDifficulty(d)}
            onLaunchChapter={launchChapter}
            onLaunchSpire={launchSpire}
            onOpenSettings={() => setShowSettings(true)}
            onOpenShop={openShop}
          />
        )}

        {screen === 'battle' && activeRun && (
          <BattleScreen
            initialRun={activeRun}
            save={save}
            onExit={() => {
              musicManager.playTrack('hub');
              setScreen('hub');
            }}
            onToggleTurbo={() => {
              gameStore.update((d) => { d.settings.turboMode = !d.settings.turboMode; });
            }}
            onSpendRerollOrb={() => {
              let ok = false;
              gameStore.update((d) => {
                if (d.orbs >= 2) { d.orbs -= 2; ok = true; }
              });
              return ok;
            }}
            onRecordRunRewards={(params) => gameStore.recordBattleRewards(params)}
            onBattleComplete={() => {
              musicManager.playTrack('hub');
              setScreen(activeRun.mode === 'spire' ? 'plaza' : 'quests');
            }}
          />
        )}

        {screen === 'forge' && (
          <ForgeScreen
            save={save}
            onBack={() => setScreen('hub')}
            onOpenSettings={() => setShowSettings(true)}
            onOpenShop={openShop}
          />
        )}

        {screen === 'plaza' && (
          <PlazaScreen
            save={save}
            onBack={() => setScreen('hub')}
            onLaunchSpire={launchSpire}
            onOpenChat={() => setShowChat(true)}
            onOpenSettings={() => setShowSettings(true)}
            onOpenShop={openShop}
          />
        )}

        {screen === 'sanctuary' && (
          <SanctuaryScreen
            save={save}
            onBack={() => setScreen('hub')}
            onOpenSettings={() => setShowSettings(true)}
            onOpenShop={openShop}
          />
        )}

        {screen === 'missions' && (
          <MissionsScreen
            save={save}
            initialTab={missionsTab}
            onBack={() => setScreen('hub')}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        {/* Global Overlays */}
        {showChat && <ChatDrawer save={save} onClose={() => setShowChat(false)} />}
        {showSettings && <SettingsModal save={save} onClose={() => setShowSettings(false)} />}

        {/* Visible Missing-Asset Guard Banner (only appears if any PNG fails to load) */}
        {missingAssets.length > 0 && (
          <div className="absolute top-0 inset-x-0 z-50 bg-black border-b-2 border-[#ff00ff] px-2 py-1 text-[10px] font-mono font-bold text-[#ff00ff] text-center">
            MISSING ASSETS: {missingAssets.join(', ')}
          </div>
        )}
      </main>
    </div>
  );
}
