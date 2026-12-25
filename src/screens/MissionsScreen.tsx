import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Crown, Trophy } from 'lucide-react';
import { GAMEPASSES, MISSIONS } from '../data/catalog';
import type { SaveData } from '../data/types';
import { gameStore } from '../state/gameStore';
import { TopHudBar } from '../components/TopHudBar';
import { musicManager } from '../audio/musicManager';

interface MissionsScreenProps {
  save: SaveData;
  initialTab?: 'missions' | 'shop';
  onBack: () => void;
  onOpenSettings: () => void;
}

export const MissionsScreen: React.FC<MissionsScreenProps> = ({
  save,
  initialTab = 'missions',
  onBack,
  onOpenSettings,
}) => {
  const [tab, setTab] = useState<'missions' | 'shop'>(initialTab);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1900);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-gradient-to-b from-[#bae6fd] via-[#e0f2fe] to-[#fef3c7] overflow-hidden">
      <TopHudBar save={save} onOpenSettings={onOpenSettings} onOpenShop={() => setTab('shop')} />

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
        <div className="flex gap-1 bg-[#1b162a]/85 p-1 rounded-xl border-2 border-[#1b162a]">
          <button
            type="button"
            onClick={() => { musicManager.sfx('ui_snap', 1.1); setTab('missions'); }}
            className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
              tab === 'missions' ? 'bg-[#67e8f9] text-[#1b162a]' : 'text-white'
            }`}
          >
            Bounties
          </button>
          <button
            type="button"
            onClick={() => { musicManager.sfx('ui_snap', 1.1); setTab('shop'); }}
            className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
              tab === 'shop' ? 'bg-[#fef08a] text-[#1b162a]' : 'text-white'
            }`}
          >
            Gamepasses
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-4 space-y-2.5">
        {tab === 'missions' ? (
          <>
            {MISSIONS.map((m) => {
              const cur = Math.min(m.target, save.missionProgress[m.metric] ?? 0);
              const claimed = Boolean(save.missionClaimed[m.id]);
              const ready = cur >= m.target && !claimed;
              const pct = Math.min(100, Math.round((cur / m.target) * 100));
              return (
                <div key={m.id} className="p-3 rounded-2xl bg-[#fffbeb] ink-box">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display font-black text-[13px] text-[#1b162a]">{m.title}</div>
                    <span className="font-num text-[11px] font-black text-sky-800">{cur}/{m.target}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 border border-[#1b162a] overflow-hidden mt-1.5">
                    <div className="h-full bg-gradient-to-r from-[#38bdf8] to-[#22c55e]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="text-[10px] font-num font-bold text-[#78350f]">
                      🪙{m.rewardCoins.toLocaleString()} · 🌈{m.rewardOrbs} · ⚡{m.rewardStamina} · ◆{m.rewardShards}
                    </div>
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => {
                        if (gameStore.claimMission(m.id)) {
                          musicManager.sfx('fanfare', 1.15);
                          showToast(`Claimed ${m.rewardOrbs} Rainbow Orbs!`);
                        }
                      }}
                      className={`px-3 py-1 rounded-lg border-2 border-[#1b162a] text-[10px] font-black cursor-pointer ${
                        claimed
                          ? 'bg-emerald-200 text-emerald-900'
                          : ready
                          ? 'bg-[#facc15] text-[#1b162a] shadow-[0_2px_0_#1b162a]'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {claimed ? 'Claimed' : ready ? 'Claim' : 'In Progress'}
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Secret Achievements Preview */}
            <div className="p-3 rounded-2xl bg-[#1b162a] text-white space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#fef08a]">
                <Trophy className="w-4 h-4" /> Secret Achievements ({save.secretAchievements.length}/1)
              </div>
              <div className="text-[10px] text-slate-300">
                {save.secretAchievements.includes('leviathan_angler')
                  ? '✓ Golden Leviathan Angler — Hooked the pier legend!'
                  : '??? Catch the mythic Golden Leviathan off the Sanctuary Pier.'}
              </div>
            </div>
          </>
        ) : (
          GAMEPASSES.map((gp) => {
            const owned = save.ownedGamepasses.includes(gp.id);
            return (
              <div key={gp.id} className="p-3 rounded-2xl bg-[#fffbeb] ink-box flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-[#fef08a] to-[#f59e0b] border-2 border-[#1b162a] flex items-center justify-center shrink-0">
                  <Crown className="w-6 h-6 text-[#1b162a]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-black text-sm text-[#1b162a]">{gp.name}</span>
                  </div>
                  <div className="text-[10px] font-semibold text-slate-600 leading-snug">{gp.description}</div>
                </div>
                <button
                  type="button"
                  disabled={owned}
                  onClick={() => {
                    if (gameStore.buyGamepass(gp.id)) {
                      musicManager.sfx('fanfare', 1.2);
                      showToast(`Unlocked ${gp.name}!`);
                    } else {
                      showToast(`Need ${gp.costOrbs} Rainbow Orbs!`);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl border-2 border-[#1b162a] text-[11px] font-num font-black shrink-0 cursor-pointer ${
                    owned
                      ? 'bg-emerald-200 text-emerald-900 flex items-center gap-1'
                      : 'bg-gradient-to-b from-[#e879f9] to-[#7e22ce] text-white shadow-[0_2px_0_#1b162a]'
                  }`}
                >
                  {owned ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Owned
                    </>
                  ) : (
                    `${gp.costOrbs} Orbs`
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>

      {toast && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-xl bg-[#1b162a] text-[#fef08a] text-xs font-black border-2 border-[#fef08a] whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
};
