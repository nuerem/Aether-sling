import React, { useEffect, useState } from 'react';
import { ArrowLeft, Castle, MessageCircle, UserPlus, Check } from 'lucide-react';
import { COOP_ALLIES, NPC_BANTER } from '../data/catalog';
import type { SaveData } from '../data/types';
import { gameStore } from '../state/gameStore';
import { TopHudBar } from '../components/TopHudBar';
import { SpriteSlice } from '../components/SpriteIcon';
import { musicManager } from '../audio/musicManager';
import { assetUrl } from '../assets/manifest';

interface PlazaScreenProps {
  save: SaveData;
  onBack: () => void;
  onLaunchSpire: () => void;
  onOpenChat: () => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
}

const WANDERERS = [
  { name: 'Pyra', sheetIdx: 0, startX: 16, y: 66, speed: 0.45 },
  { name: 'Lirael', sheetIdx: 5, startX: 62, y: 71, speed: -0.35 },
  { name: 'Haruto', sheetIdx: 6, startX: 38, y: 78, speed: 0.28 },
  { name: 'Yukimaru', sheetIdx: 7, startX: 76, y: 64, speed: -0.4 },
];

export const PlazaScreen: React.FC<PlazaScreenProps> = ({
  save,
  onBack,
  onLaunchSpire,
  onOpenChat,
  onOpenSettings,
  onOpenShop,
}) => {
  const [tick, setTick] = useState(0);
  const [bubbleIdx, setBubbleIdx] = useState(0);
  const [showInvite, setShowInvite] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
      if (Math.random() < 0.08) setBubbleIdx((b) => (b + 1) % NPC_BANTER.length);
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden">
      <img
        src={assetUrl('bg_town_plaza.png')}
        alt="Sunlit cobblestone town plaza and towering Soulbound Spire"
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
        <div className="px-3 py-1 rounded-xl bg-[#4c1d95]/90 border-2 border-[#fef08a] text-[#fef08a] font-display font-black text-xs">
          Town Plaza · Spire
        </div>
        <button
          type="button"
          onClick={onOpenChat}
          aria-label="Open Squad Chat Drawer"
          className="p-2 rounded-xl bg-white arcade-btn text-[#1e3a8a] cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* Spire Portal Trigger floating over the tower */}
      <div className="relative z-10 flex flex-col items-center mt-8">
        <button
          type="button"
          onClick={() => { musicManager.sfx('cutin', 1.0); onLaunchSpire(); }}
          className="px-5 py-2.5 rounded-2xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#a855f7] arcade-btn text-[#1b162a] flex items-center gap-2 cursor-pointer"
        >
          <Castle className="w-5 h-5 stroke-[2.5]" />
          <div className="text-left leading-tight">
            <div className="font-display font-black text-sm">Soulbound Spire</div>
            <div className="text-[10px] font-bold">Climb Floor {save.spireBestFloor + 1}</div>
          </div>
        </button>
      </div>

      {/* Wandering Chibi Heroes in Cobblestone Courtyard + Live Speech Bubble */}
      <div className="relative flex-1 z-10 pointer-events-none">
        {WANDERERS.map((w, i) => {
          const xPct = 14 + (((w.startX + tick * w.speed) % 72) + 72) % 72;
          const bob = Math.sin(tick * 0.35 + i * 2) * 3;
          return (
            <div
              key={w.name}
              className="absolute flex flex-col items-center"
              style={{
                left: `${xPct}%`,
                top: `${w.y - 30}%`,
                transform: `translate(-50%, ${bob}px)`,
              }}
            >
              {i === 0 && (
                <div className="mb-1 max-w-[140px] px-2 py-1 rounded-xl bg-white border-2 border-[#1b162a] text-[9px] font-bold text-[#1b162a] leading-tight shadow-md text-center">
                  {NPC_BANTER[bubbleIdx]}
                </div>
              )}
              <SpriteSlice
                sheet="heroes_battle_tokens_sheet"
                index={w.sheetIdx}
                size={68}
                alt={w.name}
                className="drop-shadow-[0_4px_4px_rgba(0,0,0,0.35)]"
              />
              <span className="px-1.5 rounded bg-[#1b162a]/75 text-white text-[8px] font-black">{w.name}</span>
            </div>
          );
        })}
      </div>

      {/* Bottom Plaza Action Strip */}
      <div className="relative z-20 px-3 pb-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => { musicManager.sfx('ui_snap', 1.1); setShowInvite(true); }}
          className="py-3 rounded-2xl bg-gradient-to-b from-[#4ade80] to-[#16a34a] arcade-btn text-white font-display font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-4 h-4 stroke-[2.5]" />
          <span>{save.coopAllyTemplateId ? 'Ally Ready!' : 'Co-Op Invite'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenChat}
          className="py-3 rounded-2xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] arcade-btn text-white font-display font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 stroke-[2.5]" />
          <span>Squad Chat</span>
        </button>
      </div>

      {/* AI Co-Op Ally Invite Modal */}
      {showInvite && (
        <div className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-[330px] p-4 rounded-3xl bg-[#fffbeb] ink-box space-y-2.5">
            <h2 className="font-display font-black text-lg text-[#1b162a] text-center">Invite Co-Op Ally</h2>
            {COOP_ALLIES.map((a) => {
              const selected = save.coopAllyTemplateId === a.templateId;
              return (
                <button
                  key={a.templateId}
                  type="button"
                  onClick={() => {
                    gameStore.setCoopAlly(selected ? null : a.templateId);
                    musicManager.sfx('bump', 1.2);
                    setShowInvite(false);
                  }}
                  className={`w-full p-2.5 rounded-xl border-2 border-[#1b162a] flex items-center justify-between text-left cursor-pointer ${
                    selected ? 'bg-emerald-200' : 'bg-white'
                  }`}
                >
                  <div>
                    <div className="font-display font-black text-sm text-[#1b162a]">{a.playerName}</div>
                    <div className="text-[10px] font-bold text-slate-600">{a.title}</div>
                  </div>
                  {selected && <Check className="w-5 h-5 text-emerald-700 stroke-[3]" />}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowInvite(false)}
              className="w-full py-2 rounded-xl bg-slate-200 arcade-btn text-[#1b162a] font-black text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
