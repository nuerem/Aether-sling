import React from 'react';
import { Settings, Plus } from 'lucide-react';
import type { SaveData } from '../data/types';
import { SpriteSlice } from './SpriteIcon';

interface TopHudBarProps {
  save: SaveData;
  onOpenSettings: () => void;
  onOpenShop: () => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({ save, onOpenSettings, onOpenShop }) => {
  const stamPct = Math.min(100, Math.round((save.stamina / Math.max(1, save.maxStamina)) * 100));
  const expNeed = save.rank * 350;
  const expLeft = Math.max(0, expNeed - save.exp);
  const expPct = Math.min(100, Math.round((save.exp / Math.max(1, expNeed)) * 100));

  return (
    <div className="relative z-20 px-2 pt-2 pb-1 bg-gradient-to-b from-[#0b2a5b]/90 via-[#1d4e89]/85 to-[#1d4e89]/70 border-b-2 border-[#1b162a]">
      {/* Row 1: Stamina, Gold Coins, Rainbow Orbs +, Settings */}
      <div className="flex items-center gap-1.5">
        {/* Stamina Green Bar */}
        <div className="flex-1 min-w-0">
          <div className="relative h-5 rounded-full bg-[#1b162a] border-2 border-[#1b162a] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#22c55e] to-[#86efac] transition-all duration-200"
              style={{ width: `${stamPct}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-center gap-1 text-[11px] font-bold text-white ink-text-sm font-num">
              <span className="text-[#a3e635]">⚡</span>
              <span>{save.stamina}/{save.maxStamina}</span>
            </div>
          </div>
        </div>

        {/* Gold Coins */}
        <div className="flex items-center gap-1 px-2 h-5 rounded-full bg-[#1b162a]/90 border border-[#fbbf24] text-[#fef08a] text-[11px] font-num font-bold whitespace-nowrap shrink-0">
          <span className="inline-block w-3.5 h-3.5 rounded-full bg-gradient-to-b from-[#fef08a] to-[#d97706] border border-[#1b162a]" />
          <span>{save.coins.toLocaleString()}</span>
        </div>

        {/* Rainbow Orbs + */}
        <button
          type="button"
          onClick={onOpenShop}
          aria-label="Open Rainbow Orbs Shop"
          className="flex items-center gap-1 pl-1.5 pr-1 h-5 rounded-full bg-[#1b162a]/90 border border-[#e879f9] text-white text-[11px] font-num font-bold whitespace-nowrap shrink-0 cursor-pointer hover:brightness-110"
        >
          <SpriteSlice sheet="mythic_gear_sheet" index={6} size={14} alt="Rainbow Orb" />
          <span>{save.orbs}</span>
          <span className="w-3.5 h-3.5 rounded-full bg-[#facc15] text-[#1b162a] flex items-center justify-center">
            <Plus className="w-2.5 h-2.5 stroke-[3]" />
          </span>
        </button>

        {/* Settings */}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="w-6 h-6 rounded-md bg-[#334155] border-2 border-[#1b162a] text-white flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#475569]"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Row 2: Rank Circle + EXP Bar */}
      <div className="flex items-center gap-2 mt-1">
        <span className="text-[10px] font-bold text-white/95 tracking-wide whitespace-nowrap">Striker</span>
        <div className="flex items-center justify-center w-9 h-7 rounded-full bg-gradient-to-b from-[#a855f7] to-[#581c87] border-2 border-[#fef08a] shadow-sm shrink-0">
          <div className="text-center leading-none">
            <div className="text-[6px] font-bold text-[#fef08a] uppercase">Rank</div>
            <div className="text-[11px] font-black text-white font-num leading-none">{save.rank}</div>
          </div>
        </div>
        <div className="flex-1">
          <div className="flex justify-between text-[9px] font-bold text-[#fef08a] leading-none mb-0.5 font-num">
            <span>EXP</span>
            <span>{expLeft.toLocaleString()} left</span>
          </div>
          <div className="h-2 rounded-full bg-[#1b162a] border border-white/25 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#38bdf8] via-[#a855f7] to-[#f472b6]"
              style={{ width: `${expPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
