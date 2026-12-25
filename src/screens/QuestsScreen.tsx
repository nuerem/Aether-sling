import React from 'react';
import { ArrowLeft, Swords, Castle, Flame } from 'lucide-react';
import { CHAPTERS, ELEMENT_META } from '../data/catalog';
import type { ChapterDef, Difficulty, SaveData } from '../data/types';
import { getDifficultyMultipliers } from '../game/rules';
import { TopHudBar } from '../components/TopHudBar';
import { SpriteSlice } from '../components/SpriteIcon';
import { musicManager } from '../audio/musicManager';
import { assetUrl } from '../assets/manifest';

interface QuestsScreenProps {
  save: SaveData;
  onBack: () => void;
  onSelectDifficulty: (diff: Difficulty) => void;
  onLaunchChapter: (ch: ChapterDef) => void;
  onLaunchSpire: () => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
}

const DIFFS: { id: Difficulty; label: string; mult: string; color: string }[] = [
  { id: 'normal', label: 'NORMAL', mult: '1× Loot', color: 'from-[#38bdf8] to-[#0284c7]' },
  { id: 'hard', label: 'HARD', mult: '1.75× Gold', color: 'from-[#fb923c] to-[#ea580c]' },
  { id: 'nightmare', label: 'NIGHTMARE', mult: '3× Gold · 2× Orbs', color: 'from-[#e879f9] to-[#7e22ce]' },
];

export const QuestsScreen: React.FC<QuestsScreenProps> = ({
  save,
  onBack,
  onSelectDifficulty,
  onLaunchChapter,
  onLaunchSpire,
  onOpenSettings,
  onOpenShop,
}) => {
  const dm = getDifficultyMultipliers(save.selectedDifficulty);

  return (
    <div className="relative w-full h-full flex flex-col bg-gradient-to-b from-[#0ea5e9] via-[#e0f2fe] to-[#bae6fd] overflow-hidden">
      <TopHudBar save={save} onOpenSettings={onOpenSettings} onOpenShop={onOpenShop} />

      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2">
        <button
          type="button"
          onClick={() => { musicManager.sfx('ui_snap', 0.9); onBack(); }}
          aria-label="Back to Hub"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white arcade-btn text-[#1b162a] font-black text-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" />
          <span>Hub</span>
        </button>
        <h1 className="font-display font-black text-lg text-white ink-text">World Quests</h1>
        <div className="w-14" />
      </div>

      {/* Difficulty Selector */}
      <div className="grid grid-cols-3 gap-1.5 px-3 pb-2">
        {DIFFS.map((d) => {
          const active = save.selectedDifficulty === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => { musicManager.sfx('ui_snap', 1.1); onSelectDifficulty(d.id); }}
              className={`py-1.5 px-1 rounded-xl border-2 border-[#1b162a] text-center cursor-pointer transition-transform ${
                active
                  ? `bg-gradient-to-b ${d.color} text-white shadow-[0_3px_0_#1b162a] -translate-y-0.5`
                  : 'bg-white/90 text-[#1b162a]'
              }`}
            >
              <div className="text-[11px] font-black leading-none">{d.label}</div>
              <div className={`text-[9px] font-bold mt-0.5 ${active ? 'text-[#fef08a]' : 'text-slate-600'}`}>{d.mult}</div>
            </button>
          );
        })}
      </div>

      {/* Scrollable Chapters + Soulbound Spire */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-4 space-y-2.5">
        {/* Soulbound Spire Endless Tower Banner */}
        <button
          type="button"
          onClick={() => { musicManager.sfx('cutin', 1.0); onLaunchSpire(); }}
          className="w-full p-3 rounded-2xl bg-gradient-to-r from-[#581c87] via-[#7c3aed] to-[#a855f7] arcade-btn flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="w-14 h-14 rounded-xl bg-[#fef08a] border-2 border-[#1b162a] flex items-center justify-center shrink-0">
            <Castle className="w-8 h-8 text-[#581c87] stroke-[2.5]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-display font-black text-[#fef08a] ink-text-sm leading-tight">
              Soulbound Spire
            </div>
            <div className="text-[11px] font-bold text-purple-100">
              Endless Boss Tower · Best Floor {save.spireBestFloor}
            </div>
            <div className="text-[10px] font-black text-amber-200 mt-0.5">
              Enter Floor {save.spireBestFloor + 1} · Mythic Gear Drops
            </div>
          </div>
          <Flame className="w-6 h-6 text-[#fde047] shrink-0" />
        </button>

        {/* 5 Elemental Campaign Chapters */}
        {CHAPTERS.map((ch) => {
          const el = ELEMENT_META[ch.element];
          const coinsOut = Math.round(ch.baseCoins * dm.coins);
          const orbsOut = Math.round(ch.baseOrbs * dm.orbs);
          return (
            <div
              key={ch.id}
              className="rounded-2xl bg-[#fffbeb] ink-box overflow-hidden"
            >
              <div className="flex items-stretch">
                <div className="w-[74px] relative overflow-hidden border-r-2 border-[#1b162a] shrink-0 bg-[#1e293b]">
                  <img
                    src={assetUrl(`${ch.arenaAsset}.png`)}
                    alt={ch.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <SpriteSlice sheet="enemies_bosses_sheet" index={ch.bossSheetIndex} size={60} alt={ch.bossName} />
                  </div>
                </div>
                <div className="flex-1 p-2.5 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#1b162a] text-[#fef08a]">
                      Ch.{ch.number}
                    </span>
                    <span className="text-[13px] font-display font-black text-[#1b162a] truncate">
                      {ch.name}
                    </span>
                  </div>
                  <div className="text-[10px] font-bold mt-0.5" style={{ color: el.bg }}>
                    Boss: {ch.bossName} · {el.label}
                  </div>
                  <p className="text-[10px] text-slate-600 leading-snug mt-0.5 line-clamp-2">
                    {ch.lore}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="text-[10px] font-num font-bold text-[#78350f]">
                      🪙 {coinsOut.toLocaleString()} · 🌈 {orbsOut} · ⚡{ch.staminaCost}
                    </div>
                    <button
                      type="button"
                      onClick={() => { musicManager.sfx('ui_snap', 1.15); onLaunchChapter(ch); }}
                      className="flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-b from-[#fef08a] to-[#f59e0b] arcade-btn text-[#1b162a] text-[11px] font-black cursor-pointer whitespace-nowrap"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Fight</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
