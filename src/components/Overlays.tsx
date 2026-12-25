import React, { useState } from 'react';
import { X, Send, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { NPC_BANTER } from '../data/catalog';
import type { SaveData } from '../data/types';
import { gameStore } from '../state/gameStore';
import { SpriteSlice } from './SpriteIcon';
import { musicManager } from '../audio/musicManager';

export const ChatDrawer: React.FC<{ save: SaveData; onClose: () => void }> = ({ save, onClose }) => {
  const [channel, setChannel] = useState<'global' | 'squad'>('global');
  const [draft, setDraft] = useState('');

  const msgs = save.chatMessages.filter((m) => m.channel === channel);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    gameStore.addChatMessage('You', channel, draft, 0, true);
    setDraft('');
    musicManager.sfx('ui_snap', 1.25);

    // Lively simulated squad reply!
    window.setTimeout(() => {
      const reply = NPC_BANTER[Math.floor(Math.random() * NPC_BANTER.length)];
      const names = ['MintRune', 'SoraStar', 'KaiNoon', 'VexBlade'];
      gameStore.addChatMessage(names[Math.floor(Math.random() * names.length)], channel, reply, 3 + Math.floor(Math.random() * 4));
    }, 900);
  };

  return (
    <div className="absolute inset-0 z-50 bg-black/65 flex items-end">
      <div className="w-full h-[68%] bg-[#fffbeb] rounded-t-3xl border-t-4 border-[#1b162a] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#1b162a] text-white">
          <div className="flex gap-1.5">
            {(['global', 'squad'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setChannel(c)}
                className={`px-3 py-1 rounded-lg text-[11px] font-black uppercase cursor-pointer ${
                  channel === c ? 'bg-[#fef08a] text-[#1b162a]' : 'bg-slate-700 text-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} aria-label="Close Chat" className="p-1 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
          {msgs.map((m) => (
            <div key={m.id} className={`flex items-start gap-2 ${m.isPlayer ? 'flex-row-reverse' : ''}`}>
              <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-[#1b162a] shrink-0">
                <SpriteSlice sheet="heroes_portraits_sheet" index={m.heroIconIndex} size={32} alt={m.sender} />
              </div>
              <div
                className={`max-w-[75%] px-3 py-1.5 rounded-2xl border-2 border-[#1b162a] text-xs font-semibold ${
                  m.isPlayer ? 'bg-[#fef08a] text-[#1b162a]' : 'bg-white text-[#1b162a]'
                }`}
              >
                <div className="text-[9px] font-black text-amber-800">{m.sender}</div>
                <div>{m.text}</div>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSend} className="p-2.5 bg-amber-100 border-t-2 border-[#1b162a] flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${channel} chat…`}
            className="flex-1 px-3 py-2 rounded-xl bg-white border-2 border-[#1b162a] text-xs font-bold text-[#1b162a] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send Message"
            className="px-3 rounded-xl bg-[#0284c7] arcade-btn text-white cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<{ save: SaveData; onClose: () => void }> = ({ save, onClose }) => {
  const s = save.settings;
  const updateSettings = (patch: Partial<SaveData['settings']>) => {
    gameStore.update((d) => {
      d.settings = { ...d.settings, ...patch };
    });
    musicManager.setVolumes(patch.musicVolume ?? s.musicVolume, patch.sfxVolume ?? s.sfxVolume, patch.muted ?? s.muted);
  };

  return (
    <div className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-[320px] p-5 rounded-3xl bg-[#fffbeb] ink-box space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-black text-xl text-[#1b162a]">Settings</h2>
          <button type="button" onClick={onClose} aria-label="Close Settings" className="p-1 cursor-pointer">
            <X className="w-5 h-5 text-[#1b162a]" />
          </button>
        </div>

        {/* Independent Music & SFX Volume Sliders */}
        <label className="block text-xs font-black text-[#1b162a]">
          <div className="flex justify-between mb-1">
            <span>Music Volume</span>
            <span className="font-num">{Math.round(s.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.musicVolume}
            onChange={(e) => updateSettings({ musicVolume: Number(e.target.value) })}
            className="w-full accent-[#f59e0b]"
          />
        </label>

        <label className="block text-xs font-black text-[#1b162a]">
          <div className="flex justify-between mb-1">
            <span>SFX Volume</span>
            <span className="font-num">{Math.round(s.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.sfxVolume}
            onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
            className="w-full accent-[#0ea5e9]"
          />
        </label>

        {/* Mute Toggle */}
        <button
          type="button"
          onClick={() => updateSettings({ muted: !s.muted })}
          className="w-full py-2 px-3 rounded-xl bg-white border-2 border-[#1b162a] flex items-center justify-between text-xs font-black text-[#1b162a] cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {s.muted ? <VolumeX className="w-4 h-4 text-rose-600" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
            Audio Mute
          </span>
          <span>{s.muted ? 'MUTED' : 'ON'}</span>
        </button>

        {/* Anim Frame Counter Toggle (verifies >=72 frames!) */}
        <button
          type="button"
          onClick={() => updateSettings({ showAnimFrameCounter: !s.showAnimFrameCounter })}
          className="w-full py-2 px-3 rounded-xl bg-white border-2 border-[#1b162a] flex items-center justify-between text-xs font-black text-[#1b162a] cursor-pointer"
        >
          <span>Anim Frame Counter (72f+)</span>
          <span className={s.showAnimFrameCounter ? 'text-emerald-600' : 'text-slate-400'}>
            {s.showAnimFrameCounter ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            gameStore.resetSave();
            musicManager.sfx('ui_snap', 0.8);
            onClose();
          }}
          className="w-full py-2 rounded-xl bg-rose-100 border-2 border-rose-700 text-rose-900 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Save Data</span>
        </button>
      </div>
    </div>
  );
};
