import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Anchor, Sparkles, Home } from 'lucide-react';
import { FISH_SPECIES, HERO_TEMPLATES, RARITY_COLOR, SANCTUARY_PROPS } from '../data/catalog';
import type { FishSpecies, SaveData } from '../data/types';
import { gameStore } from '../state/gameStore';
import { reportActiveAnimFrame } from '../engine/frame72Animator';
import { TopHudBar } from '../components/TopHudBar';
import { SpriteSlice } from '../components/SpriteIcon';
import { musicManager } from '../audio/musicManager';
import { assetUrl } from '../assets/manifest';

interface SanctuaryScreenProps {
  save: SaveData;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
}

type FishPhase = 'idle' | 'casting' | 'waiting' | 'bite' | 'reeling' | 'caught';

export const SanctuaryScreen: React.FC<SanctuaryScreenProps> = ({
  save,
  onBack,
  onOpenSettings,
  onOpenShop,
}) => {
  const [tab, setTab] = useState<'pier' | 'island' | 'log'>('pier');
  const [phase, setPhase] = useState<FishPhase>('idle');
  const [ringSize, setRingSize] = useState(140);
  const [sweetMin] = useState(64);
  const [sweetMax] = useState(96);
  const [catchCard, setCatchCard] = useState<{ species: FishSpecies; lengthCm: number; coins: number; orbGained: number; isRecord: boolean } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const frameRef = useRef(0);

  useEffect(() => {
    musicManager.playTrack('sanctuary');
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      musicManager.playTrack('hub');
    };
  }, []);

  // Shrinking Sweet-Spot Reel Ring animation loop (72f+)
  useEffect(() => {
    if (phase !== 'reeling') return;
    let raf = 0;
    let size = 148;
    const step = () => {
      size -= 1.45;
      frameRef.current = (frameRef.current + 1) % 72;
      reportActiveAnimFrame('fishing_reel_72f', frameRef.current);
      if (size <= 38) {
        size = 148;
      }
      setRingSize(size);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1900);
  };

  const handleCast = () => {
    if (phase !== 'idle') return;
    setPhase('casting');
    musicManager.sfx('launch', 1.25);
    reportActiveAnimFrame('fishing_cast_72f', 0);

    timerRef.current = window.setTimeout(() => {
      musicManager.sfx('splash', 1.0);
      setPhase('waiting');
      const waitMs = 1100 + Math.random() * 1400;
      timerRef.current = window.setTimeout(() => {
        musicManager.sfx('bump', 1.5);
        reportActiveAnimFrame('fishing_bite_72f', 0);
        setPhase('bite');
      }, waitMs);
    }, 520);
  };

  const handleHook = () => {
    if (phase === 'bite') {
      musicManager.sfx('ui_snap', 1.35);
      setRingSize(148);
      setPhase('reeling');
    } else if (phase === 'reeling') {
      // Determine catch rarity boosted by hit timing + Golden Lure Rack!
      const inSweet = ringSize >= sweetMin && ringSize <= sweetMax;
      const lureLv = save.sanctuaryLevels.golden_lure_rack ?? 1;
      const bonus = (inSweet ? 0.25 : 0) + lureLv * 0.04 + (save.luckBoostActive ? 0.14 : 0);
      const r = Math.random() + bonus;
      const sp =
        r > 1.08 ? FISH_SPECIES[3]
        : r > 0.82 ? FISH_SPECIES[2]
        : r > 0.48 ? FISH_SPECIES[1]
        : FISH_SPECIES[0];

      const lengthCm = Math.round(sp.minCm + Math.random() * (sp.maxCm - sp.minCm));
      const out = gameStore.recordFishCatch(sp.id, lengthCm);
      reportActiveAnimFrame('fishing_catch_72f', 0);
      musicManager.sfx('fanfare', sp.rarity === 'mythic' ? 1.25 : 1.05);
      setCatchCard({
        species: sp,
        lengthCm,
        coins: out.coins,
        orbGained: out.orbGained,
        isRecord: out.fish.isRecord,
      });
      setPhase('caught');
    }
  };

  const pendingBakery = gameStore.getPendingBakeryCoins();
  const isVip = save.ownedGamepasses.includes('vip_sanctuary');

  return (
    <div className={`relative w-full h-full flex flex-col overflow-hidden ${isVip ? 'ring-4 ring-inset ring-[#fbbf24]' : ''}`}>
      <img
        src={assetUrl('bg_sanctuary_pier.png')}
        alt="Crystal turquoise ocean wooden fishing dock"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      <TopHudBar save={save} onOpenSettings={onOpenSettings} onOpenShop={onOpenShop} />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-3 pt-2">
        <button
          type="button"
          onClick={() => { musicManager.sfx('ui_snap', 0.9); onBack(); }}
          aria-label="Back to Hub"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white arcade-btn text-[#1b162a] font-black text-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" />
          <span>Hub</span>
        </button>
        <div className="flex gap-1 bg-[#1b162a]/80 p-1 rounded-xl border-2 border-[#1b162a]">
          {([
            ['pier', 'Pier'],
            ['island', 'Island'],
            ['log', 'Log'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => { musicManager.sfx('ui_snap', 1.1); setTab(id); }}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                tab === id ? 'bg-[#fef08a] text-[#1b162a]' : 'text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'pier' && (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-between py-6 px-4">
          {/* Top water prompt / Bite ! */}
          <div className="h-24 flex items-center justify-center">
            {phase === 'waiting' && (
              <div className="px-4 py-1.5 rounded-2xl bg-white/90 border-2 border-[#1b162a] text-sm font-black text-[#0369a1]">
                Bobber floating… wait for !
              </div>
            )}
            {phase === 'bite' && (
              <button
                type="button"
                onClick={handleHook}
                className="w-20 h-20 rounded-full bg-gradient-to-b from-[#fef08a] to-[#ef4444] border-4 border-[#1b162a] text-white font-display font-black text-4xl ink-text shadow-xl animate-bounce cursor-pointer"
              >
                !
              </button>
            )}
            {phase === 'reeling' && (
              <button
                type="button"
                onClick={handleHook}
                aria-label="Reel Fish in Sweet Spot"
                className="relative w-40 h-40 flex items-center justify-center cursor-pointer"
              >
                {/* Sweet spot target ring */}
                <div
                  className="absolute rounded-full border-[10px] border-[#4ade80]/80"
                  style={{ width: (sweetMin + sweetMax) / 2, height: (sweetMin + sweetMax) / 2 }}
                />
                {/* Shrinking reel ring */}
                <div
                  className="absolute rounded-full border-4 border-[#fef08a] shadow-[0_0_12px_#fef08a]"
                  style={{ width: ringSize, height: ringSize }}
                />
                <span className="text-xs font-black text-white ink-text-sm">TAP NOW!</span>
              </button>
            )}
          </div>

          {/* Cozy Chibi Hero on the Wooden Dock */}
          <div className="flex flex-col items-center">
            <div style={{ animation: 'breatheHero 2s ease-in-out infinite' }}>
              <SpriteSlice
                sheet="heroes_battle_tokens_sheet"
                index={(() => {
                  const leader = save.heroes.find((h) => h.uid === save.leaderUid) ?? save.heroes[0];
                  return HERO_TEMPLATES.find((t) => t.id === leader?.templateId)?.sheetIndex ?? 0;
                })()}
                size={112}
                alt="Angler hero"
                className="drop-shadow-[0_6px_6px_rgba(0,0,0,0.45)]"
              />
            </div>

            {phase === 'idle' && (
              <button
                type="button"
                onClick={handleCast}
                className="mt-3 px-8 py-3 rounded-2xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#0ea5e9] arcade-btn text-[#1b162a] font-display font-black text-lg flex items-center gap-2 cursor-pointer"
              >
                <Anchor className="w-5 h-5 stroke-[2.5]" />
                <span>Cast Line</span>
              </button>
            )}
            {phase === 'casting' && (
              <div className="mt-3 px-5 py-2 rounded-xl bg-[#1b162a]/85 text-[#fef08a] font-black text-sm">
                Casting…
              </div>
            )}
            {(phase === 'bite' || phase === 'reeling') && (
              <button
                type="button"
                onClick={handleHook}
                className="mt-3 px-8 py-3 rounded-2xl bg-gradient-to-b from-[#4ade80] to-[#16a34a] arcade-btn text-white font-display font-black text-lg cursor-pointer"
              >
                {phase === 'bite' ? 'HOOK!' : 'REEL!'}
              </button>
            )}
          </div>
        </div>
      )}

      {tab === 'island' && (
        <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
          {/* Passive Bakery Coins Claim Card */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-[#fef08a] to-[#f59e0b] ink-box flex items-center justify-between">
            <div>
              <div className="font-display font-black text-sm text-[#1b162a] flex items-center gap-1">
                <Home className="w-4 h-4" /> Sky Mill Bakery Payout
              </div>
              <div className="text-[11px] font-num font-bold text-[#78350f]">
                Ready: 🪙 {pendingBakery.toLocaleString()} Coins
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const amt = gameStore.claimBakeryCoins();
                musicManager.sfx('loot', 1.2);
                showToast(`Collected +${amt.toLocaleString()} Coins!`);
              }}
              className="px-3 py-1.5 rounded-xl bg-white arcade-btn text-[#1b162a] text-xs font-black cursor-pointer"
            >
              Claim
            </button>
          </div>

          {SANCTUARY_PROPS.map((prop) => {
            const lv = save.sanctuaryLevels[prop.id] ?? 1;
            const cost = Math.round(prop.baseCost * (1 + lv * 0.65));
            const maxed = lv >= prop.maxLevel;
            return (
              <div key={prop.id} className="p-3 rounded-2xl bg-[#fffbeb]/95 ink-box flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="font-display font-black text-sm text-[#1b162a]">
                    {prop.name} <span className="font-num text-xs text-amber-700">Lv.{lv}/{prop.maxLevel}</span>
                  </div>
                  <div className="text-[10px] font-semibold text-slate-600">{prop.description}</div>
                </div>
                <button
                  type="button"
                  disabled={maxed}
                  onClick={() => {
                    if (gameStore.upgradeSanctuaryProp(prop.id)) {
                      musicManager.sfx('fanfare', 1.05);
                      showToast(`Upgraded ${prop.name}!`);
                    } else showToast(`Need ${cost.toLocaleString()} Coins!`);
                  }}
                  className={`px-3 py-1.5 rounded-xl border-2 border-[#1b162a] text-[11px] font-num font-black shrink-0 cursor-pointer ${
                    maxed ? 'bg-slate-200 text-slate-500' : 'bg-[#4ade80] text-[#1b162a] shadow-[0_2px_0_#1b162a]'
                  }`}
                >
                  {maxed ? 'MAX' : `🪙 ${cost.toLocaleString()}`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'log' && (
        <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
          <div className="text-xs font-black text-white ink-text-sm">
            Total Caught: {save.totalFishCaught}
          </div>
          {FISH_SPECIES.map((sp) => {
            const best = save.fishRecords[sp.id] ?? 0;
            const rc = RARITY_COLOR[sp.rarity];
            return (
              <div key={sp.id} className="p-2.5 rounded-2xl bg-[#fffbeb]/95 ink-box flex items-center gap-3">
                <SpriteSlice sheet="fish_sheet" index={sp.sheetIndex} size={54} alt={sp.name} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-black text-sm text-[#1b162a]">{sp.name}</span>
                    <span className="text-[9px] font-black uppercase px-1.5 rounded text-white" style={{ backgroundColor: rc.border }}>
                      {rc.label}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-600 leading-snug">{sp.lore}</div>
                  <div className="text-[10px] font-num font-black text-[#0369a1] mt-0.5">
                    Best Length: {best > 0 ? `${best} cm` : '—'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Catch Card Modal */}
      {catchCard && (
        <button
          type="button"
          onClick={() => {
            setCatchCard(null);
            setPhase('idle');
          }}
          className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center p-5 cursor-pointer"
        >
          <div className="w-full max-w-[290px] p-5 rounded-3xl bg-[#fffbeb] border-4 border-[#38bdf8] shadow-2xl text-center">
            <div className="flex items-center justify-center gap-1 text-xs font-black text-[#0284c7] uppercase">
              <Sparkles className="w-4 h-4" />
              <span>{catchCard.isRecord ? 'NEW RECORD CATCH!' : 'NICE CATCH!'}</span>
            </div>
            <div className="my-3 flex justify-center">
              <SpriteSlice sheet="fish_sheet" index={catchCard.species.sheetIndex} size={116} alt={catchCard.species.name} />
            </div>
            <div className="font-display font-black text-2xl text-[#1b162a]">{catchCard.species.name}</div>
            <div className="text-lg font-num font-black text-[#0369a1] mt-0.5">{catchCard.lengthCm} cm</div>
            <div className="mt-2 text-xs font-num font-bold text-[#78350f]">
              🪙 +{catchCard.coins.toLocaleString()} {catchCard.orbGained > 0 ? `· 🌈 +${catchCard.orbGained} Orbs!` : ''}
            </div>
            <div className="mt-4 text-[11px] font-black text-slate-500">Tap to keep fishing</div>
          </div>
        </button>
      )}

      {toast && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-xl bg-[#1b162a] text-[#fef08a] text-xs font-black border-2 border-[#fef08a] whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
};
