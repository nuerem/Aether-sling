import React, { useState } from 'react';
import { ArrowLeft, Sparkles, ArrowUpCircle, Trash2, ShieldCheck, Clover } from 'lucide-react';
import { GEAR_SLOT_META, HERO_TEMPLATES, RARITY_COLOR } from '../data/catalog';
import type { GearItem, GearSlot, SaveData } from '../data/types';
import { computeGearStats, computeHeroStats, computeSummonOdds, getTotalTeamLuck } from '../game/rules';
import { gameStore } from '../state/gameStore';
import { TopHudBar } from '../components/TopHudBar';
import { SpriteSlice } from '../components/SpriteIcon';
import { musicManager } from '../audio/musicManager';

interface ForgeScreenProps {
  save: SaveData;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
}

const SLOTS_LEFT: GearSlot[] = ['weapon', 'armor', 'helm'];
const SLOTS_RIGHT: GearSlot[] = ['relic', 'boots', 'ring'];

export const ForgeScreen: React.FC<ForgeScreenProps> = ({ save, onBack, onOpenSettings, onOpenShop }) => {
  const [tab, setTab] = useState<'gear' | 'heroes' | 'summon'>('gear');
  const [selectedHeroUid, setSelectedHeroUid] = useState(save.leaderUid);
  const [filterSlot, setFilterSlot] = useState<GearSlot | 'all'>('all');
  const [toast, setToast] = useState<string | null>(null);
  const [summonResult, setSummonResult] = useState<{ label: string; rarity: string; iconSheet: 'heroes_portraits_sheet' | 'mythic_gear_sheet'; iconIndex: number; sub: string } | null>(null);

  const hero = save.heroes.find((h) => h.uid === selectedHeroUid) ?? save.heroes[0];
  const tpl = HERO_TEMPLATES.find((t) => t.id === hero.templateId) ?? HERO_TEMPLATES[0];
  const stats = computeHeroStats(hero, save.gear, save);
  const totalLuck = getTotalTeamLuck(save);
  const odds = computeSummonOdds(totalLuck);
  const baseOdds = computeSummonOdds(totalLuck - (save.luckBoostActive ? 10 : 0));

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1900);
  };

  const renderSlot = (slot: GearSlot) => {
    const gUid = hero.equippedSlots[slot];
    const item = gUid ? save.gear.find((g) => g.uid === gUid) : null;
    const rc = item ? RARITY_COLOR[item.rarity] : null;
    return (
      <button
        key={slot}
        type="button"
        onClick={() => {
          musicManager.sfx('ui_snap', 1.0);
          setFilterSlot(filterSlot === slot ? 'all' : slot);
        }}
        aria-label={`${GEAR_SLOT_META[slot].label} slot`}
        className={`w-[58px] h-[58px] rounded-xl border-[2.5px] flex flex-col items-center justify-center relative cursor-pointer ${
          filterSlot === slot ? 'ring-2 ring-[#fef08a] scale-105' : ''
        }`}
        style={{
          backgroundColor: rc ? rc.bg : '#fef3c7',
          borderColor: rc ? rc.border : '#92400e',
          boxShadow: '0 2px 0 #1b162a',
        }}
      >
        <SpriteSlice
          sheet="mythic_gear_sheet"
          index={GEAR_SLOT_META[slot].iconIndex}
          size={36}
          alt={GEAR_SLOT_META[slot].label}
          className={item ? '' : 'opacity-30 grayscale'}
        />
        <span className="text-[8px] font-black text-[#1b162a] leading-none">
          {item ? `+${item.level}` : GEAR_SLOT_META[slot].label}
        </span>
      </button>
    );
  };

  const filteredGear = save.gear.filter((g) => filterSlot === 'all' || g.slot === filterSlot);

  const handleSummonGear = (currency: 'coins' | 'orbs') => {
    const item = gameStore.summonGear(currency);
    if (!item) {
      showToast(currency === 'coins' ? 'Need 1,500 Gold Coins!' : 'Need 3 Rainbow Orbs!');
      return;
    }
    musicManager.sfx('fanfare', item.rarity === 'mythic' ? 1.2 : 1.0);
    setSummonResult({
      label: item.name,
      rarity: item.rarity,
      iconSheet: 'mythic_gear_sheet',
      iconIndex: item.iconIndex,
      sub: `${GEAR_SLOT_META[item.slot].label} · +${item.atkBonus} ATK / +${item.hpBonus} HP`,
    });
  };

  const handleSummonHero = () => {
    const out = gameStore.summonHero();
    if (!out) {
      showToast('Need 5 Rainbow Orbs!');
      return;
    }
    const hTpl = HERO_TEMPLATES.find((t) => t.id === out.hero.templateId) ?? HERO_TEMPLATES[0];
    musicManager.sfx('fanfare', hTpl.rarity === 'mythic' ? 1.25 : 1.05);
    setSummonResult({
      label: hTpl.name,
      rarity: hTpl.rarity,
      iconSheet: 'heroes_portraits_sheet',
      iconIndex: hTpl.sheetIndex,
      sub: out.isDuplicate ? `Duplicate → +1 Luck & +${out.shardsGained} Shards!` : `NEW HERO! ${hTpl.title}`,
    });
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-gradient-to-b from-[#fef3c7] via-[#fde68a] to-[#f5d0a9] overflow-hidden">
      <TopHudBar save={save} onOpenSettings={onOpenSettings} onOpenShop={onOpenShop} />

      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b-2 border-[#78350f]/40">
        <button
          type="button"
          onClick={() => { musicManager.sfx('ui_snap', 0.9); onBack(); }}
          aria-label="Back to Hub"
          className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white arcade-btn text-[#1b162a] font-black text-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" />
          <span>Hub</span>
        </button>
        <h1 className="font-display font-black text-lg text-[#78350f]">Mythic Forge</h1>
        <div className="text-[11px] font-black font-num text-[#065f46] flex items-center gap-0.5">
          <Clover className="w-3.5 h-3.5" />+{totalLuck}
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-3 gap-1.5 px-3 py-1.5">
        {([
          ['gear', 'Gear (6)'],
          ['heroes', 'Heroes'],
          ['summon', 'Summon & Odds'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => { musicManager.sfx('ui_snap', 1.1); setTab(id); }}
            className={`py-1.5 rounded-xl border-2 border-[#1b162a] text-[11px] font-black cursor-pointer ${
              tab === id ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#1b162a] shadow-[0_2px_0_#1b162a]' : 'bg-white/85 text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'gear' && (
        <div className="flex-1 flex flex-col min-h-0 px-3 pb-2 gap-2">
          {/* Gold-Beveled Parchment Hero Showcase with 6 Gear Slots */}
          <div className="p-2.5 rounded-2xl bg-gradient-to-b from-[#78350f] via-[#451a03] to-[#290f02] border-[3px] border-[#fbbf24] shadow-[0_4px_0_#1b162a]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col gap-1.5">{SLOTS_LEFT.map(renderSlot)}</div>
              <div className="flex-1 flex flex-col items-center">
                <div style={{ animation: 'breatheHero 2s ease-in-out infinite' }}>
                  <SpriteSlice sheet="heroes_battle_tokens_sheet" index={tpl.sheetIndex} size={118} alt={tpl.name} />
                </div>
                <div className="text-[13px] font-display font-black text-[#fef08a] leading-none mt-1">{tpl.name}</div>
                <div className="text-[10px] font-num font-bold text-amber-100 mt-0.5">
                  HP {stats.hp.toLocaleString()} · ATK {stats.atk.toLocaleString()} · SPD {stats.spd}
                </div>
                <div className="flex gap-1.5 mt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const c = gameStore.autoEquipBest(hero.uid);
                      musicManager.sfx('bump', 1.2);
                      showToast(c > 0 ? `Auto-equipped ${c} best items!` : 'Already wearing best gear!');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-gradient-to-b from-[#4ade80] to-[#16a34a] border-2 border-[#1b162a] text-white text-[10px] font-black cursor-pointer"
                  >
                    Auto-Equip Best
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (gameStore.levelUpHero(hero.uid)) {
                        musicManager.sfx('loot', 1.15);
                        showToast(`${tpl.name} reached Lv.${hero.level + 1}!`);
                      } else {
                        showToast('Not enough Gold Coins!');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-gradient-to-b from-[#fef08a] to-[#f59e0b] border-2 border-[#1b162a] text-[#1b162a] text-[10px] font-black cursor-pointer"
                  >
                    Lv.Up ({350 + hero.level * 55})
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">{SLOTS_RIGHT.map(renderSlot)}</div>
            </div>
          </div>

          {/* Gear Inventory List */}
          <div className="flex items-center justify-between text-[11px] font-black text-[#78350f]">
            <span>{filterSlot === 'all' ? 'All Gear' : `${GEAR_SLOT_META[filterSlot].label} Filter`} ({filteredGear.length})</span>
            {filterSlot !== 'all' && (
              <button type="button" onClick={() => setFilterSlot('all')} className="underline cursor-pointer">Show All</button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5 pb-1">
            {filteredGear.map((item: GearItem) => {
              const rc = RARITY_COLOR[item.rarity];
              const gs = computeGearStats(item);
              const isEquippedHere = item.equippedByHeroUid === hero.uid;
              return (
                <div
                  key={item.uid}
                  className="p-2 rounded-xl border-2 border-[#1b162a] flex items-center gap-2"
                  style={{ backgroundColor: rc.bg }}
                >
                  <div className="w-10 h-10 rounded-lg bg-white/75 border-2 border-[#1b162a] flex items-center justify-center shrink-0">
                    <SpriteSlice sheet="mythic_gear_sheet" index={item.iconIndex} size={32} alt={item.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-display font-black text-[#1b162a] truncate">
                      {item.name} +{item.level}
                    </div>
                    <div className="text-[9px] font-num font-bold text-slate-700">
                      {rc.label} · ATK+{gs.atk} HP+{gs.hp} SPD+{gs.spd}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (gameStore.enhanceGear(item.uid)) {
                          musicManager.sfx('loot', 1.2);
                          showToast(`Enhanced to +${item.level + 1}!`);
                        } else showToast(`Need ${450 * item.level} Coins!`);
                      }}
                      aria-label={`Enhance ${item.name}`}
                      className="p-1.5 rounded-lg bg-[#fbbf24] border-2 border-[#1b162a] text-[#1b162a] cursor-pointer"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                    </button>
                    {isEquippedHere ? (
                      <span className="px-2 py-1 rounded-lg bg-[#16a34a] border-2 border-[#1b162a] text-white text-[9px] font-black flex items-center gap-0.5">
                        <ShieldCheck className="w-3 h-3" /> ON
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          gameStore.equipGear(hero.uid, item.uid);
                          musicManager.sfx('ui_snap', 1.2);
                          showToast(`Equipped ${item.name}!`);
                        }}
                        className="px-2 py-1 rounded-lg bg-white border-2 border-[#1b162a] text-[#1b162a] text-[10px] font-black cursor-pointer"
                      >
                        Equip
                      </button>
                    )}
                    {!item.equippedByHeroUid && (
                      <button
                        type="button"
                        onClick={() => {
                          const sh = gameStore.salvageGear(item.uid);
                          musicManager.sfx('ui_snap', 0.8);
                          showToast(`Salvaged +${sh} Shards`);
                        }}
                        aria-label={`Salvage ${item.name}`}
                        className="p-1.5 rounded-lg bg-rose-200 border-2 border-[#1b162a] text-rose-900 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'heroes' && (
        <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-3 space-y-2">
          <div className="text-[11px] font-bold text-[#78350f]">
            Shards: <span className="font-num font-black">{save.shards}</span> · Tap a hero to inspect, ascend, or toggle in Squad (4 max)
          </div>
          {save.heroes.map((h) => {
            const ht = HERO_TEMPLATES.find((t) => t.id === h.templateId) ?? HERO_TEMPLATES[0];
            const hs = computeHeroStats(h, save.gear, save);
            const inSquad = save.activeTeamUids.includes(h.uid);
            const isLeader = save.leaderUid === h.uid;
            return (
              <div key={h.uid} className="p-2.5 rounded-2xl bg-[#fffbeb] ink-box flex items-center gap-2.5">
                <div className="w-14 h-14 rounded-xl border-2 border-[#1b162a] overflow-hidden shrink-0">
                  <SpriteSlice sheet="heroes_portraits_sheet" index={ht.sheetIndex} size={56} alt={ht.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="font-display font-black text-[13px] text-[#1b162a] truncate">{ht.name}</span>
                    <span className="text-[10px] font-black text-amber-600">Lv.{h.level}</span>
                  </div>
                  <div className="text-[10px] text-slate-600 truncate">{ht.archetype.toUpperCase()} · {ht.title}</div>
                  <div className="text-[9px] font-num font-bold text-slate-800 mt-0.5">
                    HP {hs.hp.toLocaleString()} · ATK {hs.atk.toLocaleString()} · 🍀+{hs.luck}
                  </div>
                  <div className="flex gap-1 mt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedHeroUid(h.uid);
                        gameStore.setLeader(h.uid);
                        musicManager.sfx('ui_snap', 1.15);
                        showToast(`${ht.name} set as Leader!`);
                      }}
                      className={`px-2 py-0.5 rounded border border-[#1b162a] text-[9px] font-black cursor-pointer ${
                        isLeader ? 'bg-[#facc15] text-[#1b162a]' : 'bg-white text-slate-700'
                      }`}
                    >
                      {isLeader ? 'LEADER' : 'Lead'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameStore.toggleTeamMember(h.uid);
                        musicManager.sfx('ui_snap', 1.0);
                      }}
                      className={`px-2 py-0.5 rounded border border-[#1b162a] text-[9px] font-black cursor-pointer ${
                        inSquad ? 'bg-[#16a34a] text-white' : 'bg-slate-200 text-slate-800'
                      }`}
                    >
                      {inSquad ? 'In Squad' : 'Add'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (gameStore.ascendHero(h.uid)) {
                          musicManager.sfx('fanfare', 1.1);
                          showToast(`Ascended ${ht.name}!`);
                        } else showToast(`Need ${15 + h.ascension * 15} Shards`);
                      }}
                      className="px-2 py-0.5 rounded bg-[#a855f7] border border-[#1b162a] text-white text-[9px] font-black cursor-pointer"
                    >
                      Ascend ({15 + h.ascension * 15})
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'summon' && (
        <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-3 space-y-2.5">
          {/* +10 Luck Boost Toggle */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-[#064e3b] to-[#15803d] ink-box flex items-center justify-between gap-2 text-white">
            <div>
              <div className="font-display font-black text-sm flex items-center gap-1">
                <span>🍀 +10 Luck Boost</span>
                {save.luckBoostActive && <span className="text-[10px] text-[#fef08a]">(ACTIVE)</span>}
              </div>
              <div className="text-[10px] text-emerald-100">
                Visibly shifts Mythic & Legendary RNG odds upward!
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const res = gameStore.toggleLuckBoost();
                musicManager.sfx(res.active ? 'fanfare' : 'ui_snap', 1.15);
                showToast(res.message);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#fef08a] arcade-btn text-[#1b162a] text-[11px] font-black whitespace-nowrap cursor-pointer"
            >
              {save.luckBoostActive ? 'Turn Off' : '5 Orbs'}
            </button>
          </div>

          {/* Live Odds % Table */}
          <div className="p-3 rounded-2xl bg-[#fffbeb] ink-box">
            <div className="flex items-center justify-between text-xs font-black text-[#78350f] mb-1.5">
              <span>Live Summon Odds %</span>
              <span className="font-num text-[#065f46]">Total Luck: +{totalLuck}</span>
            </div>
            <div className="space-y-1">
              {(['mythic', 'legendary', 'epic', 'rare', 'common'] as const).map((r) => {
                const rc = RARITY_COLOR[r];
                const diff = Number((odds[r] - baseOdds[r]).toFixed(1));
                return (
                  <div key={r} className="flex items-center gap-2 text-[11px] font-bold">
                    <span className="w-16 uppercase text-[10px] font-black" style={{ color: rc.border }}>{rc.label}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-slate-200 border border-[#1b162a] overflow-hidden">
                      <div className="h-full" style={{ width: `${Math.min(100, odds[r] * 1.8)}%`, backgroundColor: rc.border }} />
                    </div>
                    <span className="w-20 text-right font-num text-[#1b162a]">
                      {odds[r].toFixed(1)}%
                      {diff > 0 && <span className="text-[#16a34a]"> (+{diff})</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summon Banners */}
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={handleSummonHero}
              className="p-3 rounded-2xl bg-gradient-to-r from-[#581c87] to-[#9333ea] arcade-btn flex items-center justify-between text-white cursor-pointer"
            >
              <div className="text-left">
                <div className="font-display font-black text-base flex items-center gap-1">
                  <Sparkles className="w-4 h-4 text-[#fef08a]" /> Hero Summon
                </div>
                <div className="text-[10px] text-purple-100">Duplicates convert to +1 Luck & Shards!</div>
              </div>
              <span className="px-3 py-1 rounded-xl bg-[#fef08a] text-[#1b162a] font-num font-black text-xs border-2 border-[#1b162a]">
                5 Orbs
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSummonGear('coins')}
                className="p-3 rounded-2xl bg-gradient-to-b from-[#fef08a] to-[#f59e0b] arcade-btn text-[#1b162a] cursor-pointer"
              >
                <div className="font-display font-black text-sm">Gear Forge</div>
                <div className="text-[10px] font-num font-bold mt-0.5">1,500 Gold Coins</div>
              </button>
              <button
                type="button"
                onClick={() => handleSummonGear('orbs')}
                className="p-3 rounded-2xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] arcade-btn text-white cursor-pointer"
              >
                <div className="font-display font-black text-sm">Mythic Pull</div>
                <div className="text-[10px] font-num font-bold mt-0.5">3 Orbs (+6 Luck!)</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Summon Reveal Modal */}
      {summonResult && (
        <button
          type="button"
          onClick={() => setSummonResult(null)}
          className="absolute inset-0 z-40 bg-black/80 flex flex-col items-center justify-center p-5 cursor-pointer"
        >
          <div className="w-full max-w-[290px] p-5 rounded-3xl bg-[#fffbeb] border-4 border-[#fbbf24] shadow-2xl text-center">
            <div className="text-xs font-black uppercase tracking-widest text-amber-700">{summonResult.rarity}</div>
            <div className="my-3 flex justify-center">
              <SpriteSlice sheet={summonResult.iconSheet} index={summonResult.iconIndex} size={110} alt={summonResult.label} />
            </div>
            <div className="font-display font-black text-xl text-[#1b162a]">{summonResult.label}</div>
            <div className="text-xs font-bold text-slate-600 mt-1">{summonResult.sub}</div>
            <div className="mt-4 text-[11px] font-black text-amber-800">Tap anywhere to close</div>
          </div>
        </button>
      )}

      {toast && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-xl bg-[#1b162a] text-[#fef08a] text-xs font-black border-2 border-[#fef08a] whitespace-nowrap shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
};
