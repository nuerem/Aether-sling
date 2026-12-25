import React, { useEffect, useState } from 'react';
import { MessageCircle, Hammer, Anchor, ScrollText, Users, Sparkles } from 'lucide-react';
import { ELEMENT_META, HERO_TEMPLATES } from '../data/catalog';
import type { SaveData, ScreenId } from '../data/types';
import { computeHeroStats, getActiveSynergies, getTotalTeamLuck } from '../game/rules';
import { reportActiveAnimFrame } from '../engine/frame72Animator';
import { TopHudBar } from '../components/TopHudBar';
import { SpriteSlice } from '../components/SpriteIcon';
import { musicManager } from '../audio/musicManager';
import { assetUrl } from '../assets/manifest';

interface HubScreenProps {
  save: SaveData;
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
  onOpenChat: () => void;
  onCycleLeader: () => void;
}

export const HubScreen: React.FC<HubScreenProps> = ({
  save,
  onNavigate,
  onOpenSettings,
  onOpenShop,
  onOpenChat,
  onCycleLeader,
}) => {
  const [animTick, setAnimTick] = useState(0);

  useEffect(() => {
    musicManager.playTrack('hub');
    const id = window.setInterval(() => {
      setAnimTick((t) => {
        const n = (t + 1) % 72;
        reportActiveAnimFrame('idle_72f', n);
        return n;
      });
    }, 60);
    return () => window.clearInterval(id);
  }, []);

  const leader = save.heroes.find((h) => h.uid === save.leaderUid) ?? save.heroes[0];
  const leaderTpl = HERO_TEMPLATES.find((t) => t.id === leader.templateId) ?? HERO_TEMPLATES[0];
  const leaderStats = computeHeroStats(leader, save.gear, save);
  const totalLuck = getTotalTeamLuck(save);

  const flankers = save.activeTeamUids
    .filter((uid) => uid !== leader.uid)
    .slice(0, 2)
    .map((uid) => {
      const h = save.heroes.find((x) => x.uid === uid);
      return h ? HERO_TEMPLATES.find((t) => t.id === h.templateId) ?? null : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const teamTplIds = save.activeTeamUids
    .map((uid) => save.heroes.find((h) => h.uid === uid)?.templateId)
    .filter((x): x is string => Boolean(x));
  const synergies = getActiveSynergies(teamTplIds);

  const elMeta = ELEMENT_META[leaderTpl.element];
  const unclaimedMissions = Object.values(save.missionClaimed).filter(Boolean).length < 6;
  const go = (s: ScreenId) => {
    musicManager.sfx('ui_snap', 1.0);
    onNavigate(s);
  };

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col">
      {/* Sunlit Floating Marble Sky-Temple Backdrop */}
      <img
        src={assetUrl('bg_hub_pedestal.png')}
        alt="Sunlit floating sky temple pedestal"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Top HUD Bar */}
      <TopHudBar save={save} onOpenSettings={onOpenSettings} onOpenShop={onOpenShop} />

      {/* Leader Name, Element, 6-Star Rating & Right Utility Icons */}
      <div className="relative z-10 flex items-start justify-between px-3 pt-2">
        <button
          type="button"
          onClick={onCycleLeader}
          aria-label="Cycle Featured Leader Hero"
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center border-2 border-[#1b162a] shadow-md text-lg"
            style={{ backgroundColor: elMeta.color }}
          >
            {elMeta.symbol}
          </div>
          <div>
            <div className="text-[17px] font-display font-black text-white ink-text leading-tight">
              {leaderTpl.name}
            </div>
            <div className="flex items-center gap-0.5 text-[13px] leading-none mt-0.5">
              {Array.from({ length: 6 }, (_, i) => (
                <span
                  key={i}
                  className={i < leader.stars ? 'text-[#fde047] drop-shadow-[0_1px_0_#1b162a]' : 'text-slate-600/70'}
                >
                  ★
                </span>
              ))}
              <span className="ml-1.5 text-[10px] font-bold text-white ink-text-sm">Tap to swap</span>
            </div>
          </div>
        </button>

        {/* Chat & Co-op Buttons */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onOpenChat}
            aria-label="Open Global and Squad Chat"
            className="w-10 h-10 rounded-full bg-white border-2 border-[#1b162a] shadow-[0_2px_0_#1b162a] flex items-center justify-center text-[#1e3a8a] cursor-pointer hover:bg-sky-50"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => go('plaza')}
            aria-label="Open Town Plaza and Co-op Spire"
            className="w-10 h-10 rounded-full bg-[#fef08a] border-2 border-[#1b162a] shadow-[0_2px_0_#1b162a] flex items-center justify-center text-[#7c2d12] cursor-pointer hover:brightness-105"
          >
            <Users className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Subtle Active Synergy Hint */}
      {synergies.length > 0 && (
        <div className="relative z-10 px-3 mt-1">
          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1b162a]/70 text-[#fef08a] text-[10px] font-bold">
            <Sparkles className="w-3 h-3" />
            <span>{synergies[0].heroName} + {synergies[0].partnerName}: {synergies[0].label}</span>
          </div>
        </div>
      )}

      {/* Centerpiece: Animated Leader + 2 Flanking Heroes on Cream-Marble Rune Pedestal */}
      <div className="relative z-10 flex-1 flex items-center justify-center pointer-events-none">
        {/* Left Flanker */}
        {flankers[0] && (
          <div
            className="absolute left-5 top-[47%]"
            style={{ animation: 'breatheHero 2.2s ease-in-out 0.4s infinite' }}
          >
            <SpriteSlice
              sheet="heroes_battle_tokens_sheet"
              index={flankers[0].sheetIndex}
              size={112}
              alt={flankers[0].name}
              className="drop-shadow-[0_6px_6px_rgba(15,23,42,0.4)]"
            />
          </div>
        )}

        {/* Right Flanker */}
        {flankers[1] && (
          <div
            className="absolute right-5 top-[47%]"
            style={{ animation: 'breatheHero 2.2s ease-in-out 0.9s infinite' }}
          >
            <SpriteSlice
              sheet="heroes_battle_tokens_sheet"
              index={flankers[1].sheetIndex}
              size={112}
              alt={flankers[1].name}
              className="drop-shadow-[0_6px_6px_rgba(15,23,42,0.4)]"
            />
          </div>
        )}

        {/* Leader Center Hero */}
        <div
          className="relative top-[14%]"
          style={{ animation: 'breatheHero 1.8s ease-in-out infinite' }}
        >
          <SpriteSlice
            sheet="heroes_battle_tokens_sheet"
            index={leaderTpl.sheetIndex}
            size={182}
            alt={leaderTpl.name}
            className="drop-shadow-[0_12px_10px_rgba(15,23,42,0.48)]"
          />
        </div>
      </div>

      {/* Slanted Stats Block: Lv., Green Clover +Luck, HP/ATK/SPD bars */}
      <div className="relative z-10 px-3 pb-2">
        <div className="flex items-end gap-2 mb-1">
          <div className="text-[28px] font-display font-black text-white ink-text leading-none font-num">
            Lv.{leader.level}
          </div>
          <div className="flex items-center gap-0.5 text-[20px] font-display font-black text-[#4ade80] ink-text leading-none font-num pb-0.5">
            <span>🍀</span>
            <span>+{totalLuck}</span>
          </div>
          {save.luckBoostActive && (
            <span className="ml-auto px-2 py-0.5 rounded bg-[#16a34a] border-2 border-[#1b162a] text-white text-[9px] font-black">
              LUCK BOOST ON
            </span>
          )}
        </div>

        <div className="space-y-1 max-w-[235px]">
          <StatSlantBar label="HP" value={leaderStats.hp.toLocaleString()} pct={Math.min(100, leaderStats.hp / 240)} grad="from-[#22c55e] to-[#a3e635]" />
          <StatSlantBar label="Attack" value={leaderStats.atk.toLocaleString()} pct={Math.min(100, leaderStats.atk / 32)} grad="from-[#ea580c] to-[#fbbf24]" />
          <StatSlantBar label="Speed" value={leaderStats.spd.toFixed(0)} pct={Math.min(100, leaderStats.spd / 2.6)} grad="from-[#0284c7] to-[#38bdf8]" />
        </div>
      </div>

      {/* Bottom Chunky Angled Dark-Outlined Arcade Navigation Dock */}
      <div className="relative z-20 px-2 pb-2.5 pt-1 bg-gradient-to-t from-[#0f172a]/70 via-[#0f172a]/30 to-transparent">
        <div className="grid grid-cols-5 items-end gap-1.5">
          <button
            type="button"
            onClick={() => go('missions')}
            aria-label="Missions and Gamepasses"
            className="h-14 rounded-xl bg-gradient-to-b from-[#67e8f9] to-[#0284c7] arcade-btn flex flex-col items-center justify-center text-[#1b162a] cursor-pointer relative"
          >
            <ScrollText className="w-5 h-5 stroke-[2.5]" />
            <span className="text-[9px] font-black uppercase leading-none mt-1">Missions</span>
            {unclaimedMissions && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#ef4444] border border-[#1b162a] text-[8px] font-black text-white flex items-center justify-center">
                !
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => go('forge')}
            aria-label="Gear Forge and Summon"
            className="h-14 rounded-xl bg-gradient-to-b from-[#fde047] to-[#d97706] arcade-btn flex flex-col items-center justify-center text-[#1b162a] cursor-pointer"
          >
            <Hammer className="w-5 h-5 stroke-[2.5]" />
            <span className="text-[9px] font-black uppercase leading-none mt-1">Forge</span>
          </button>

          {/* Centerpiece Yellow Arcade Circle: QUESTS */}
          <button
            type="button"
            data-start="true"
            onClick={() => go('quests')}
            aria-label="Open Quests and Chapters"
            className="w-[74px] h-[74px] -mt-4 mx-auto rounded-full bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] border-[3.5px] border-[#1b162a] shadow-[0_4px_0_#1b162a] flex flex-col items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <span className="text-[14px] font-display font-black text-[#1b162a] leading-none">
              QUESTS
            </span>
            <span className="text-[9px] font-bold text-[#7c2d12] mt-0.5">PLAY</span>
          </button>

          <button
            type="button"
            onClick={() => go('plaza')}
            aria-label="Town Plaza and Soulbound Spire"
            className="h-14 rounded-xl bg-gradient-to-b from-[#d8b4fe] to-[#7e22ce] arcade-btn flex flex-col items-center justify-center text-white cursor-pointer"
          >
            <Users className="w-5 h-5 stroke-[2.5]" />
            <span className="text-[9px] font-black uppercase leading-none mt-1">Plaza</span>
          </button>

          <button
            type="button"
            onClick={() => go('sanctuary')}
            aria-label="Sanctuary Fishing Pier"
            className="h-14 rounded-xl bg-gradient-to-b from-[#5eead4] to-[#0f766e] arcade-btn flex flex-col items-center justify-center text-[#042f2e] cursor-pointer"
          >
            <Anchor className="w-5 h-5 stroke-[2.5]" />
            <span className="text-[9px] font-black uppercase leading-none mt-1">Pier</span>
          </button>
        </div>
      </div>

      {/* Live 72-frame animation readout ONLY when enabled in Settings */}
      {save.settings.showAnimFrameCounter && (
        <div className="absolute top-[74px] left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded bg-black/80 text-[#a3e635] text-[10px] font-num border border-[#a3e635]/50 pointer-events-none">
          idle_72f · {animTick}/72
        </div>
      )}
    </div>
  );
};

const StatSlantBar: React.FC<{ label: string; value: string; pct: number; grad: string }> = ({
  label,
  value,
  pct,
  grad,
}) => (
  <div className="flex items-center gap-1.5">
    <div className="w-12 h-[18px] bg-[#1b162a] skew-bar flex items-center justify-center border border-white/25 shrink-0">
      <span className="skew-unskew text-[9px] font-black text-white uppercase">{label}</span>
    </div>
    <div className="relative flex-1 h-[18px] bg-[#1b162a]/90 skew-bar border-[1.5px] border-[#1b162a] overflow-hidden">
      <div className={`h-full bg-gradient-to-r ${grad}`} style={{ width: `${Math.max(12, pct)}%` }} />
      <span className="absolute inset-0 flex items-center pl-2 skew-unskew text-[11px] font-num font-black text-white ink-text-sm">
        {value}
      </span>
    </div>
  </div>
);
