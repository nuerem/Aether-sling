import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Pause, Play, RefreshCw, LogOut, Sparkles } from 'lucide-react';
import { ARENA_H, ARENA_W, BattleEngine, type BattleSnapshot } from '../game/battleEngine';
import { ELEMENT_META, RARITY_COLOR } from '../data/catalog';
import { rollPowerUpDraft, getTotalTeamLuck } from '../game/rules';
import { getActiveAnimTelemetry } from '../engine/frame72Animator';
import type { BattleRunContext, GearItem, PowerUpCard, SaveData } from '../data/types';
import { SpriteSlice } from '../components/SpriteIcon';
import { musicManager } from '../audio/musicManager';

interface BattleScreenProps {
  initialRun: BattleRunContext;
  save: SaveData;
  onExit: () => void;
  onToggleTurbo: () => void;
  onBattleComplete: (params: {
    won: boolean;
    combos: number;
    weakCrits: number;
    turns: number;
    coins: number;
    orbs: number;
    droppedGear: GearItem | null;
  }) => void;
  onSpendRerollOrb: () => boolean;
  onRecordRunRewards: (params: {
    coins: number;
    orbs: number;
    exp: number;
    combos: number;
    weakCrits: number;
    won: boolean;
    chapterNum?: number;
    spireFloor?: number;
    dropGear?: boolean;
  }) => GearItem | null;
}

export const BattleScreen: React.FC<BattleScreenProps> = ({
  initialRun,
  save,
  onExit,
  onToggleTurbo,
  onBattleComplete,
  onSpendRerollOrb,
  onRecordRunRewards,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BattleEngine | null>(null);
  const runRef = useRef<BattleRunContext>(initialRun);

  const [snap, setSnap] = useState<BattleSnapshot | null>(null);
  const [paused, setPaused] = useState(false);
  const [draftCards, setDraftCards] = useState<PowerUpCard[] | null>(null);
  const [freeRerolls, setFreeRerolls] = useState(initialRun.freeRerollsLeft);
  const [endResult, setEndResult] = useState<{
    won: boolean;
    combos: number;
    weakCrits: number;
    turns: number;
    coins: number;
    orbs: number;
    droppedGear: GearItem | null;
  } | null>(null);
  const [animTel, setAnimTel] = useState(getActiveAnimTelemetry());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    document.body.dataset.state = 'playing';

    const engine = new BattleEngine({
      canvas,
      run: runRef.current,
      save,
      onSnapshot: (s) => setSnap(s),
      onWaveClear: () => {
        const cards = rollPowerUpDraft(runRef.current.pickedCardIds, getTotalTeamLuck(save), 3);
        setDraftCards(cards);
      },
      onFinish: (res) => {
        document.body.dataset.state = 'gameover';
        const droppedGear = onRecordRunRewards({
          coins: res.coins,
          orbs: res.orbs,
          exp: res.won ? 480 + runRef.current.spireFloor * 120 : 120,
          combos: res.combos,
          weakCrits: res.weakCrits,
          won: res.won,
          chapterNum: runRef.current.mode === 'campaign' ? Number(runRef.current.chapterId.split('_')[1] || 1) : undefined,
          spireFloor: runRef.current.mode === 'spire' ? runRef.current.spireFloor : undefined,
          dropGear: res.won,
        });
        setEndResult({ ...res, droppedGear });
      },
    });
    engineRef.current = engine;
    engine.start();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        setPaused((prev) => {
          const next = !prev;
          engine.setPaused(next);
          document.body.dataset.state = next ? 'paused' : 'playing';
          return next;
        });
      } else if (e.key === ' ') {
        // Quick keyboard launch forward toward boss center for accessibility
        engine.launchTowards(195, 195);
      }
    };
    window.addEventListener('keydown', onKey);

    const telId = save.settings.showAnimFrameCounter
      ? window.setInterval(() => setAnimTel(getActiveAnimTelemetry()), 80)
      : null;

    return () => {
      window.removeEventListener('keydown', onKey);
      if (telId !== null) window.clearInterval(telId);
      engine.destroy();
      engineRef.current = null;
      document.body.dataset.state = 'playing';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePickCard = (card: PowerUpCard) => {
    musicManager.sfx('bump', 1.25);
    const updatedRun: BattleRunContext = {
      ...runRef.current,
      pickedCardIds: [...runRef.current.pickedCardIds, card.id],
      freeRerollsLeft: freeRerolls + (card.mods.freeRerollBonus ?? 0),
    };
    runRef.current = updatedRun;
    setFreeRerolls(updatedRun.freeRerollsLeft);
    setDraftCards(null);
    engineRef.current?.refreshRunMods(updatedRun);
    engineRef.current?.startNextWave(updatedRun.wave + 1);
  };

  const handleReroll = () => {
    if (freeRerolls > 0) {
      setFreeRerolls((r) => r - 1);
      musicManager.sfx('ui_snap', 1.2);
      setDraftCards(rollPowerUpDraft(runRef.current.pickedCardIds, getTotalTeamLuck(save), 3));
    } else if (onSpendRerollOrb()) {
      musicManager.sfx('loot', 1.15);
      setDraftCards(rollPowerUpDraft(runRef.current.pickedCardIds, getTotalTeamLuck(save), 3));
    }
  };

  const hpPct = snap ? Math.max(0, Math.min(100, (snap.teamHp / Math.max(1, snap.teamMaxHp)) * 100)) : 100;
  const bossPct = snap && snap.bossMaxHp > 0 ? Math.max(0, Math.min(100, (snap.bossHp / snap.bossMaxHp) * 100)) : 0;

  return (
    <div className="relative w-full h-full flex flex-col bg-[#0f172a] overflow-hidden select-none">
      {/* Top Boss HP Bar */}
      <div className="relative z-20 px-2.5 pt-2 pb-1.5 bg-[#0f172a] border-b-2 border-[#1b162a] flex items-center gap-2">
        <div className="flex-1 min-w-0">
          {snap && snap.bossMaxHp > 0 ? (
            <div className="relative h-5 rounded-full bg-[#1e1b2e] border-2 border-[#f43f5e] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#facc15] transition-all duration-150"
                style={{ width: `${bossPct}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-between px-2 text-[10px] font-black text-white ink-text-sm truncate">
                <span className="truncate">
                  {ELEMENT_META[snap.bossElement].symbol} BOSS · {snap.bossName}
                </span>
                <span className="font-num ml-1 shrink-0">{Math.round(bossPct)}%</span>
              </div>
            </div>
          ) : (
            <div className="text-[12px] font-display font-black text-[#fef08a] ink-text-sm">
              Wave {snap?.wave ?? 1}/{snap?.maxWaves ?? 2} · Clear Minions!
            </div>
          )}
        </div>

        {/* Turbo & Pause */}
        {save.ownedGamepasses.includes('turbo_mode') && (
          <button
            type="button"
            onClick={onToggleTurbo}
            aria-label="Toggle Turbo Speed"
            className={`w-7 h-7 rounded-lg border-2 border-[#1b162a] flex items-center justify-center cursor-pointer ${
              snap?.turboActive ? 'bg-[#facc15] text-[#1b162a]' : 'bg-slate-700 text-white'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            const next = !paused;
            setPaused(next);
            engineRef.current?.setPaused(next);
            document.body.dataset.state = next ? 'paused' : 'playing';
          }}
          aria-label="Pause Battle"
          className="w-7 h-7 rounded-lg bg-slate-700 border-2 border-[#1b162a] text-white flex items-center justify-center cursor-pointer"
        >
          <Pause className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main 60 FPS Canvas Arena */}
      <div className="relative flex-1 bg-[#0b1120] flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          data-testid="battle-canvas"
          className="w-full h-full object-cover cursor-crosshair"
        />

        {/* Skippable 3-Phase Boss Cutscene Overlay (Entrance / Phase 2 Enrage / Defeat) */}
        {snap && snap.canSkipCutscene && (
          <button
            type="button"
            onClick={() => engineRef.current?.skipCutscene()}
            aria-label="Skip Boss Cutscene"
            className="absolute inset-0 z-30 flex flex-col justify-between pointer-events-auto cursor-pointer bg-black/35"
          >
            <div className="h-12 w-full bg-black flex items-center justify-end px-3">
              <span className="text-[11px] font-black text-[#fef08a] uppercase tracking-wider">Tap to Skip ›</span>
            </div>
            <div className="flex flex-col items-center px-4 text-center">
              <SpriteSlice
                sheet="enemies_bosses_sheet"
                index={snap.cutsceneBossIdx}
                size={150}
                alt={snap.cutsceneTitle}
                className="drop-shadow-[0_10px_24px_rgba(250,204,21,0.55)]"
              />
              <div className="mt-2 px-4 py-1 -rotate-2 bg-gradient-to-r from-[#dc2626] via-[#f59e0b] to-[#dc2626] border-[3px] border-[#1b162a] shadow-[0_5px_0_#1b162a]">
                <div className="text-[22px] font-display font-black text-white ink-text leading-tight">
                  {snap.cutsceneTitle}
                </div>
              </div>
              <div className="mt-2 text-[13px] font-bold text-[#fef08a] ink-text-sm">
                {snap.cutsceneSubtitle}
              </div>
            </div>
            <div className="h-12 w-full bg-black" />
          </button>
        )}

        {/* 90-Frame Anime Strike Shot Cut-In Banner */}
        {snap?.cutInHero && (
          <div className="pointer-events-none absolute inset-x-0 top-[30%] z-30 overflow-hidden">
            <div className="w-full py-2.5 px-3 bg-gradient-to-r from-[#1b162a] via-[#f59e0b] to-[#1b162a] border-y-4 border-[#fef08a] flex items-center gap-3 shadow-2xl">
              <div className="w-16 h-16 rounded-xl border-2 border-white overflow-hidden bg-slate-900 shrink-0">
                <SpriteSlice sheet="heroes_portraits_sheet" index={snap.cutInHero.sheetIndex} size={64} alt={snap.cutInHero.name} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-black text-[#fef08a] uppercase tracking-wider">
                  STRIKE SHOT · {snap.cutInHero.name}!
                </div>
                <div className="text-[16px] font-display font-black text-white ink-text-sm leading-tight">
                  “{snap.cutInHero.line}”
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Live Anim Frame Counter (Settings toggle) */}
        {save.settings.showAnimFrameCounter && (
          <div className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded bg-black/80 text-[#a3e635] text-[10px] font-num border border-[#a3e635]/50 pointer-events-none">
            {animTel.timeline} · {animTel.frame}/{animTel.totalFrames}
          </div>
        )}
      </div>

      {/* Bottom Lime Team HP Bar + Speed Clear Counter */}
      <div className="relative z-20 px-2 pt-1.5 pb-1 bg-[#1e1b2e] border-t-2 border-[#1b162a]">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative h-4 rounded-full bg-[#0f172a] border-2 border-[#1b162a] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#22c55e] to-[#bef264] transition-all duration-150"
              style={{ width: `${hpPct}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-between px-2 text-[9px] font-black text-white ink-text-sm font-num">
              <span>HP</span>
              <span>
                {(snap?.teamHp ?? 0).toLocaleString()}/{(snap?.teamMaxHp ?? 0).toLocaleString()}
                {(snap?.teamShield ?? 0) > 0 ? ` (+${snap?.teamShield})` : ''}
              </span>
            </div>
          </div>
          <div className="px-2 py-0.5 rounded bg-[#0f172a] border border-white/30 text-[10px] font-black text-[#fef08a] font-num whitespace-nowrap shrink-0">
            TURN {snap?.turnCount ?? 1}/{snap?.speedClearTarget ?? 15}
          </div>
        </div>

        {/* 4-Hero Bottom Portrait Strip with Circular Strike Shot Cooldowns */}
        <div className="grid grid-cols-4 gap-1.5 mt-1.5 pb-1">
          {(snap?.heroes ?? []).map((h, idx) => {
            const isActive = snap?.activeHeroIdx === idx;
            const ready = h.strikeCd === 0;
            return (
              <button
                key={h.uid}
                type="button"
                onClick={() => engineRef.current?.triggerStrikeShot(idx)}
                aria-label={`${h.name} Strike Shot ${ready ? 'Ready' : `${h.strikeCd} turns`}`}
                className={`relative h-[70px] rounded-xl overflow-hidden border-[2.5px] cursor-pointer transition-transform ${
                  isActive
                    ? ready
                      ? 'border-[#fde047] -translate-y-1 shadow-[0_0_12px_rgba(253,224,71,0.9)]'
                      : 'border-[#a3e635] -translate-y-0.5'
                    : 'border-[#1b162a] opacity-95'
                }`}
                style={{
                  background: `linear-gradient(180deg, ${ELEMENT_META[h.element].color}33 0%, ${ELEMENT_META[h.element].bg} 100%)`,
                }}
              >
                <div className="w-full h-full flex items-center justify-center bg-white">
                  <SpriteSlice
                    sheet="heroes_portraits_sheet"
                    index={h.sheetIndex}
                    alt={h.name}
                    className="w-full h-full"
                  />
                </div>
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-black/75 to-transparent flex items-end justify-center pb-0.5"
                >
                  <span className="text-[8px] font-black text-white uppercase tracking-wide leading-none">
                    {h.name}
                  </span>
                </div>
                {/* Circular Strike Shot Cooldown Badge */}
                <div
                  className={`absolute top-1 left-1 w-6 h-6 rounded-full border-2 border-[#1b162a] flex items-center justify-center text-[9px] font-black font-num ${
                    h.strikeArmed
                      ? 'bg-[#ef4444] text-white'
                      : ready
                      ? 'bg-[#facc15] text-[#1b162a]'
                      : 'bg-[#1b162a]/90 text-white'
                  }`}
                >
                  {h.strikeArmed ? 'ON' : ready ? 'GO' : h.strikeCd}
                </div>
                {h.frozenTapsLeft > 0 && (
                  <div className="absolute inset-0 bg-sky-400/50 flex items-center justify-center text-[10px] font-black text-white ink-text-sm">
                    ICE {h.frozenTapsLeft}×
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Post-Wave 3-Card Power-Up Draft Modal (68 unique wired cards!) */}
      {draftCards && (
        <div className="absolute inset-0 z-40 bg-black/75 flex flex-col items-center justify-center p-3">
          <div className="flex items-center gap-1.5 text-[#fef08a] font-display font-black text-xl ink-text mb-1">
            <Sparkles className="w-5 h-5" />
            <span>PICK A POWER-UP</span>
          </div>
          <div className="text-[11px] font-bold text-sky-200 mb-3">
            Wave Cleared · {runRef.current.pickedCardIds.length} cards active
          </div>
          <div className="w-full space-y-2.5">
            {draftCards.map((card) => {
              const rc = RARITY_COLOR[card.rarity];
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handlePickCard(card)}
                  className="w-full p-3 rounded-2xl text-left arcade-btn cursor-pointer"
                  style={{ backgroundColor: rc.bg, borderColor: rc.border }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-black text-[15px] text-[#1b162a]">{card.name}</span>
                    <span
                      className="px-2 py-0.5 rounded text-[9px] font-black uppercase text-white"
                      style={{ backgroundColor: rc.border }}
                    >
                      {rc.label}
                    </span>
                  </div>
                  <div className="text-[13px] font-black text-[#b45309] mt-0.5">{card.statText}</div>
                  <div className="text-[11px] font-semibold text-slate-700 mt-0.5">{card.description}</div>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleReroll}
            className="mt-4 px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#fef08a] to-[#f59e0b] arcade-btn text-[#1b162a] font-black text-sm flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>
              {freeRerolls > 0
                ? `Free Reroll (${freeRerolls}/${runRef.current.totalRerollsMax})`
                : 'Reroll (2 Orbs)'}
            </span>
          </button>
        </div>
      )}

      {/* Pause Modal */}
      {paused && !endResult && (
        <div className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center p-5">
          <div className="w-full max-w-[300px] p-5 rounded-3xl bg-[#fffbeb] ink-box text-center space-y-3">
            <h2 className="font-display font-black text-2xl text-[#1b162a]">Battle Paused</h2>
            <div className="text-xs font-bold text-slate-600">
              Pull back to aim · Tap READY portrait for Strike Shot · Tap frozen allies 3×
            </div>
            <button
              type="button"
              onClick={() => {
                setPaused(false);
                engineRef.current?.setPaused(false);
                document.body.dataset.state = 'playing';
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#4ade80] to-[#16a34a] arcade-btn text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Resume Battle</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="w-full py-2.5 rounded-xl bg-slate-200 arcade-btn text-[#1b162a] font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Return to Hub</span>
            </button>
          </div>
        </div>
      )}

      {/* Victory / Defeat Loot-Shower Modal */}
      {endResult && (
        <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-[330px] p-5 rounded-3xl bg-[#fffbeb] ink-box text-center space-y-3">
            <div
              className={`font-display font-black text-3xl ink-text ${
                endResult.won ? 'text-[#fde047]' : 'text-[#f87171]'
              }`}
            >
              {endResult.won ? 'VICTORY!' : 'DEFEATED'}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center font-num">
              <div className="p-2 rounded-xl bg-amber-100 border-2 border-[#1b162a]">
                <div className="text-[10px] font-bold text-amber-800">TURNS</div>
                <div className="text-base font-black text-[#1b162a]">{endResult.turns}</div>
              </div>
              <div className="p-2 rounded-xl bg-emerald-100 border-2 border-[#1b162a]">
                <div className="text-[10px] font-bold text-emerald-800">COMBOS</div>
                <div className="text-base font-black text-[#1b162a]">{endResult.combos}</div>
              </div>
              <div className="p-2 rounded-xl bg-rose-100 border-2 border-[#1b162a]">
                <div className="text-[10px] font-bold text-rose-800">CRITS</div>
                <div className="text-base font-black text-[#1b162a]">{endResult.weakCrits}</div>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#1b162a] text-white space-y-1.5">
              <div className="text-[11px] font-bold text-amber-300 uppercase">Loot Collected</div>
              <div className="flex items-center justify-center gap-4 text-sm font-black font-num">
                <span>🪙 +{endResult.coins.toLocaleString()}</span>
                <span className="flex items-center gap-1">
                  <SpriteSlice sheet="mythic_gear_sheet" index={6} size={18} alt="Orbs" /> +{endResult.orbs}
                </span>
              </div>
              {endResult.droppedGear && (
                <div className="flex items-center justify-center gap-2 pt-1 text-xs font-bold text-[#fef08a]">
                  <SpriteSlice sheet="mythic_gear_sheet" index={endResult.droppedGear.iconIndex} size={24} alt="Dropped gear" />
                  <span>{endResult.droppedGear.name} ({RARITY_COLOR[endResult.droppedGear.rarity].label})</span>
                </div>
              )}
            </div>

            <button
              type="button"
              data-start="true"
              onClick={() => onBattleComplete(endResult)}
              className="w-full py-3 rounded-xl bg-gradient-to-b from-[#fef08a] to-[#f59e0b] arcade-btn text-[#1b162a] font-black text-base cursor-pointer"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
