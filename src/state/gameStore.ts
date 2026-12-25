import {
  FISH_SPECIES,
  GAMEPASSES,
  GEAR_NAMES,
  GEAR_SLOT_META,
  HERO_TEMPLATES,
  MISSIONS,
  SANCTUARY_PROPS,
} from '../data/catalog';
import type {
  CaughtFish,
  ChatMessage,
  Difficulty,
  GearItem,
  GearSlot,
  OwnedHero,
  Rarity,
  SaveData,
} from '../data/types';
import { computeGearStats, findBestGearForSlot, getTotalTeamLuck, rollRarity } from '../game/rules';

const STORAGE_KEY = 'aether_sling_rift_sanctuary_v1';
const SCHEMA_VERSION = 1;

function nextId(save: SaveData, prefix: string): string {
  const id = `${prefix}_${save.nextUid}`;
  save.nextUid += 1;
  return id;
}

export function createStarterGear(save: SaveData, slot: GearSlot, rarity: Rarity, level = 1): GearItem {
  const mult = rarity === 'mythic' ? 2.8 : rarity === 'legendary' ? 2.1 : rarity === 'epic' ? 1.6 : rarity === 'rare' ? 1.25 : 1.0;
  const names = GEAR_NAMES[slot];
  const nameIdx = Math.min(
    names.length - 1,
    rarity === 'mythic' ? 4 : rarity === 'legendary' ? 3 : rarity === 'epic' ? 2 : rarity === 'rare' ? 1 : 0
  );
  const baseHp = slot === 'armor' ? 2400 : slot === 'helm' ? 1300 : slot === 'boots' ? 900 : 400;
  const baseAtk = slot === 'weapon' ? 420 : slot === 'ring' ? 240 : slot === 'relic' ? 210 : 75;
  const baseSpd = slot === 'boots' ? 18 : slot === 'relic' ? 7 : 3;
  const baseLuck = slot === 'ring' || slot === 'relic' ? 2 : rarity === 'mythic' ? 3 : 0;
  const critPct = slot === 'weapon' ? 6 : slot === 'ring' ? 5 : rarity === 'mythic' ? 7 : 2;

  return {
    uid: nextId(save, 'gear'),
    name: names[nameIdx],
    slot,
    rarity,
    iconIndex: GEAR_SLOT_META[slot].iconIndex,
    level,
    hpBonus: Math.round(baseHp * mult),
    atkBonus: Math.round(baseAtk * mult),
    spdBonus: Math.round(baseSpd * (0.85 + mult * 0.2)),
    luckBonus: Math.max(0, Math.round(baseLuck * (rarity === 'mythic' ? 1.5 : 1))),
    critPct: Number((critPct * (0.8 + mult * 0.25)).toFixed(1)),
    equippedByHeroUid: null,
  };
}

export function createInitialSave(): SaveData {
  const save: SaveData = {
    schemaVersion: SCHEMA_VERSION,
    coins: 24500,
    orbs: 45,
    stamina: 45,
    maxStamina: 45,
    rank: 27,
    exp: 3866,
    shards: 30,
    luckBoostRuns: 0,
    luckBoostActive: false,
    highestChapter: 5,
    spireBestFloor: 0,
    totalFishCaught: 0,
    totalBattlesWon: 0,
    totalCombos: 0,
    totalWeakCrits: 0,
    totalSummons: 0,
    secretAchievements: [],
    activeTeamUids: [],
    leaderUid: '',
    heroes: [],
    gear: [],
    fishBag: [],
    fishRecords: {},
    sanctuaryLevels: {
      windmill_bakery: 1,
      tea_pavilion: 1,
      clover_shrine: 1,
      golden_lure_rack: 1,
      aether_anvil: 1,
    },
    ownedGamepasses: [],
    missionProgress: {},
    missionClaimed: {},
    selectedDifficulty: 'normal',
    coopAllyTemplateId: null,
    chatMessages: [
      {
        id: 'seed_1',
        sender: 'MintRune',
        channel: 'global',
        text: 'Bounce straight through Lirael for giant emerald cross-lasers!',
        heroIconIndex: 5,
        timestamp: Date.now() - 180000,
      },
      {
        id: 'seed_2',
        sender: 'SoraStar',
        channel: 'squad',
        text: 'Ready to climb Soulbound Spire! Tap Co-Op Invite anytime.',
        heroIconIndex: 3,
        timestamp: Date.now() - 90000,
      },
      {
        id: 'seed_3',
        sender: 'KaiNoon',
        channel: 'global',
        text: 'Just hooked a 268 cm Golden Leviathan off the Sanctuary pier!',
        heroIconIndex: 6,
        timestamp: Date.now() - 45000,
      },
    ],
    lastPassiveClaimAt: Date.now() - 1000 * 60 * 10,
    settings: {
      musicVolume: 0.45,
      sfxVolume: 0.72,
      showAnimFrameCounter: false,
      turboMode: false,
      muted: false,
    },
    nextUid: 100,
  };

  // Starter 4-hero squad (Pyra, Ren, Nereia, Lirael) + bonus hero (Haruto)
  const starterIds = ['ignis_valkyrie', 'kaze_monk', 'tide_oracle', 'sylva_witch', 'crimson_gunner'];
  for (const tid of starterIds) {
    const tpl = HERO_TEMPLATES.find((t) => t.id === tid)!;
    const h: OwnedHero = {
      uid: nextId(save, 'hero'),
      templateId: tpl.id,
      level: tid === 'ignis_valkyrie' ? 77 : tid === 'kaze_monk' ? 68 : tid === 'sylva_witch' ? 72 : 60,
      stars: tpl.stars,
      luck: tid === 'ignis_valkyrie' ? 3 : 1,
      ascension: tid === 'ignis_valkyrie' ? 1 : 0,
      shards: 0,
      equippedSlots: {},
    };
    save.heroes.push(h);
  }

  save.leaderUid = save.heroes[0].uid;
  save.activeTeamUids = save.heroes.slice(0, 4).map((h) => h.uid);

  // Starter gear pool (one full set on Leader + spares for Forge testing!)
  const w1 = createStarterGear(save, 'weapon', 'legendary', 4);
  const a1 = createStarterGear(save, 'armor', 'epic', 3);
  const h1 = createStarterGear(save, 'helm', 'rare', 2);
  const r1 = createStarterGear(save, 'relic', 'epic', 2);
  const b1 = createStarterGear(save, 'boots', 'rare', 2);
  const g1 = createStarterGear(save, 'ring', 'legendary', 3);
  const extraW = createStarterGear(save, 'weapon', 'mythic', 1);
  const extraA = createStarterGear(save, 'armor', 'rare', 1);
  save.gear.push(w1, a1, h1, r1, b1, g1, extraW, extraA);

  const leader = save.heroes[0];
  for (const item of [w1, a1, h1, r1, b1, g1]) {
    leader.equippedSlots[item.slot] = item.uid;
    item.equippedByHeroUid = leader.uid;
  }

  return save;
}

/** Schema auto-repair so every hero/gear cross-reference stays strictly valid */
export function repairSaveData(raw: unknown): SaveData {
  const fresh = createInitialSave();
  if (!raw || typeof raw !== 'object') return fresh;
  const src = raw as Partial<SaveData>;

  const save: SaveData = {
    ...fresh,
    ...src,
    schemaVersion: SCHEMA_VERSION,
    sanctuaryLevels: { ...fresh.sanctuaryLevels, ...(src.sanctuaryLevels ?? {}) },
    fishRecords: { ...(src.fishRecords ?? {}) },
    missionProgress: { ...(src.missionProgress ?? {}) },
    missionClaimed: { ...(src.missionClaimed ?? {}) },
    ownedGamepasses: Array.isArray(src.ownedGamepasses) ? src.ownedGamepasses : [],
    secretAchievements: Array.isArray(src.secretAchievements) ? src.secretAchievements : [],
    heroes: Array.isArray(src.heroes) && src.heroes.length > 0 ? src.heroes : fresh.heroes,
    gear: Array.isArray(src.gear) ? src.gear : fresh.gear,
    fishBag: Array.isArray(src.fishBag) ? src.fishBag : [],
    chatMessages: Array.isArray(src.chatMessages) && src.chatMessages.length > 0 ? src.chatMessages.slice(-60) : fresh.chatMessages,
    settings: { ...fresh.settings, ...(src.settings ?? {}) },
    nextUid: Math.max(fresh.nextUid, typeof src.nextUid === 'number' ? src.nextUid : 500),
  };

  // Validate gear ownership single-source-of-truth
  const gearMap = new Map(save.gear.map((g) => [g.uid, g]));
  for (const g of save.gear) g.equippedByHeroUid = null;
  for (const h of save.heroes) {
    h.equippedSlots = h.equippedSlots ?? {};
    for (const [slot, gUid] of Object.entries(h.equippedSlots) as [GearSlot, string][]) {
      const g = gearMap.get(gUid);
      if (!g || g.slot !== slot || g.equippedByHeroUid !== null) {
        delete h.equippedSlots[slot];
      } else {
        g.equippedByHeroUid = h.uid;
      }
    }
  }

  // Validate active team & leader
  const heroSet = new Set(save.heroes.map((h) => h.uid));
  save.activeTeamUids = (save.activeTeamUids ?? []).filter((uid) => heroSet.has(uid)).slice(0, 4);
  if (save.activeTeamUids.length === 0) {
    save.activeTeamUids = save.heroes.slice(0, 4).map((h) => h.uid);
  }
  if (!heroSet.has(save.leaderUid)) {
    save.leaderUid = save.activeTeamUids[0];
  }

  // Sync max stamina from Sanctuary Tea Pavilion
  const teaLv = save.sanctuaryLevels.tea_pavilion ?? 1;
  save.maxStamina = 40 + teaLv * 5;
  save.stamina = Math.min(save.maxStamina, Math.max(0, save.stamina));

  return save;
}

type Listener = (save: SaveData) => void;

class GameStore {
  private data: SaveData;
  private listeners = new Set<Listener>();

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialSave();
      return repairSaveData(JSON.parse(raw));
    } catch {
      return createInitialSave();
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore storage quota errors
    }
    this.listeners.forEach((fn) => fn(this.data));
  }

  get(): SaveData {
    return this.data;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  update(mutator: (draft: SaveData) => void): void {
    mutator(this.data);
    this.persist();
  }

  resetSave(): void {
    this.data = createInitialSave();
    this.persist();
  }

  setDifficulty(diff: Difficulty): void {
    this.update((d) => {
      d.selectedDifficulty = diff;
    });
  }

  setLeader(heroUid: string): void {
    this.update((d) => {
      if (!d.heroes.some((h) => h.uid === heroUid)) return;
      d.leaderUid = heroUid;
      if (!d.activeTeamUids.includes(heroUid)) {
        d.activeTeamUids = [heroUid, ...d.activeTeamUids.slice(0, 3)];
      }
    });
  }

  toggleTeamMember(heroUid: string): void {
    this.update((d) => {
      if (d.activeTeamUids.includes(heroUid)) {
        if (d.activeTeamUids.length <= 1) return;
        d.activeTeamUids = d.activeTeamUids.filter((u) => u !== heroUid);
        if (d.leaderUid === heroUid) d.leaderUid = d.activeTeamUids[0];
      } else if (d.activeTeamUids.length < 4) {
        d.activeTeamUids.push(heroUid);
      } else {
        d.activeTeamUids[3] = heroUid;
      }
    });
  }

  equipGear(heroUid: string, gearUid: string): boolean {
    let ok = false;
    this.update((d) => {
      const hero = d.heroes.find((h) => h.uid === heroUid);
      const item = d.gear.find((g) => g.uid === gearUid);
      if (!hero || !item) return;

      // Unequip from previous owner cleanly
      if (item.equippedByHeroUid && item.equippedByHeroUid !== heroUid) {
        const prev = d.heroes.find((h) => h.uid === item.equippedByHeroUid);
        if (prev && prev.equippedSlots[item.slot] === item.uid) {
          delete prev.equippedSlots[item.slot];
        }
      }

      // Unequip previous item in this hero's slot
      const prevUid = hero.equippedSlots[item.slot];
      if (prevUid && prevUid !== gearUid) {
        const prevGear = d.gear.find((g) => g.uid === prevUid);
        if (prevGear) prevGear.equippedByHeroUid = null;
      }

      hero.equippedSlots[item.slot] = item.uid;
      item.equippedByHeroUid = hero.uid;
      ok = true;
    });
    return ok;
  }

  unequipGear(heroUid: string, slot: GearSlot): void {
    this.update((d) => {
      const hero = d.heroes.find((h) => h.uid === heroUid);
      if (!hero) return;
      const gUid = hero.equippedSlots[slot];
      if (!gUid) return;
      const g = d.gear.find((x) => x.uid === gUid);
      if (g) g.equippedByHeroUid = null;
      delete hero.equippedSlots[slot];
    });
  }

  autoEquipBest(heroUid: string): number {
    let equippedCount = 0;
    this.update((d) => {
      const hero = d.heroes.find((h) => h.uid === heroUid);
      if (!hero) return;
      const slots: GearSlot[] = ['weapon', 'armor', 'helm', 'relic', 'boots', 'ring'];
      for (const slot of slots) {
        const best = findBestGearForSlot(d.gear, slot, heroUid);
        if (!best) continue;
        if (hero.equippedSlots[slot] === best.uid) continue;
        const prevUid = hero.equippedSlots[slot];
        if (prevUid) {
          const prevG = d.gear.find((g) => g.uid === prevUid);
          if (prevG) prevG.equippedByHeroUid = null;
        }
        hero.equippedSlots[slot] = best.uid;
        best.equippedByHeroUid = hero.uid;
        equippedCount += 1;
      }
    });
    return equippedCount;
  }

  enhanceGear(gearUid: string): boolean {
    let ok = false;
    this.update((d) => {
      const item = d.gear.find((g) => g.uid === gearUid);
      if (!item || item.level >= 25) return;
      const cost = 450 * item.level;
      if (d.coins < cost) return;
      d.coins -= cost;
      item.level += 1;
      ok = true;
    });
    return ok;
  }

  salvageGear(gearUid: string): number {
    let gainedShards = 0;
    this.update((d) => {
      const idx = d.gear.findIndex((g) => g.uid === gearUid);
      if (idx === -1) return;
      const item = d.gear[idx];
      if (item.equippedByHeroUid) return;
      gainedShards = item.rarity === 'mythic' ? 25 : item.rarity === 'legendary' ? 14 : item.rarity === 'epic' ? 8 : item.rarity === 'rare' ? 4 : 2;
      d.shards += gainedShards;
      d.coins += 250 * item.level;
      d.gear.splice(idx, 1);
    });
    return gainedShards;
  }

  toggleLuckBoost(): { active: boolean; message: string } {
    let res = { active: false, message: '' };
    this.update((d) => {
      if (d.luckBoostActive) {
        d.luckBoostActive = false;
        res = { active: false, message: 'Luck Boost paused.' };
        return;
      }
      if (d.orbs < 5) {
        res = { active: false, message: 'Need 5 Rainbow Orbs!' };
        return;
      }
      d.orbs -= 5;
      d.luckBoostActive = true;
      res = { active: true, message: '+10 Luck Boost ACTIVE!' };
    });
    return res;
  }

  summonGear(currency: 'coins' | 'orbs'): GearItem | null {
    let result: GearItem | null = null;
    this.update((d) => {
      if (currency === 'coins') {
        if (d.coins < 1500) return;
        d.coins -= 1500;
      } else {
        if (d.orbs < 3) return;
        d.orbs -= 3;
      }
      const luck = getTotalTeamLuck(d) + (currency === 'orbs' ? 6 : 0);
      const rarity = rollRarity(luck);
      const slots: GearSlot[] = ['weapon', 'armor', 'helm', 'relic', 'boots', 'ring'];
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const item = createStarterGear(d, slot, rarity, 1);
      d.gear.unshift(item);
      d.totalSummons += 1;
      d.missionProgress.summons = (d.missionProgress.summons ?? 0) + 1;
      result = item;
    });
    return result;
  }

  summonHero(): { hero: OwnedHero; isDuplicate: boolean; shardsGained: number } | null {
    let outcome: { hero: OwnedHero; isDuplicate: boolean; shardsGained: number } | null = null;
    this.update((d) => {
      if (d.orbs < 5) return;
      d.orbs -= 5;
      const luck = getTotalTeamLuck(d);
      const rarity = rollRarity(luck);
      const matches = HERO_TEMPLATES.filter((t) => t.rarity === rarity);
      const pool = matches.length ? matches : HERO_TEMPLATES;
      const tpl = pool[Math.floor(Math.random() * pool.length)];

      d.totalSummons += 1;
      d.missionProgress.summons = (d.missionProgress.summons ?? 0) + 1;

      const existing = d.heroes.find((h) => h.templateId === tpl.id);
      if (existing) {
        const shardsGained = rarity === 'mythic' ? 30 : rarity === 'legendary' ? 20 : 12;
        existing.luck += 1;
        existing.shards += shardsGained;
        d.shards += shardsGained;
        outcome = { hero: existing, isDuplicate: true, shardsGained };
      } else {
        const h: OwnedHero = {
          uid: nextId(d, 'hero'),
          templateId: tpl.id,
          level: 1,
          stars: tpl.stars,
          luck: rarity === 'mythic' ? 3 : 1,
          ascension: 0,
          shards: 0,
          equippedSlots: {},
        };
        d.heroes.push(h);
        outcome = { hero: h, isDuplicate: false, shardsGained: 0 };
      }
    });
    return outcome;
  }

  levelUpHero(heroUid: string): boolean {
    let ok = false;
    this.update((d) => {
      const h = d.heroes.find((x) => x.uid === heroUid);
      if (!h || h.level >= 100) return;
      const cost = 350 + h.level * 55;
      if (d.coins < cost) return;
      d.coins -= cost;
      h.level += 1;
      ok = true;
    });
    return ok;
  }

  ascendHero(heroUid: string): boolean {
    let ok = false;
    this.update((d) => {
      const h = d.heroes.find((x) => x.uid === heroUid);
      if (!h || h.ascension >= 5) return;
      const shardCost = 15 + h.ascension * 15;
      if (d.shards < shardCost) return;
      d.shards -= shardCost;
      h.ascension += 1;
      h.luck += 1;
      if (h.stars < 6) h.stars += 1;
      ok = true;
    });
    return ok;
  }

  upgradeSanctuaryProp(propId: string): boolean {
    let ok = false;
    this.update((d) => {
      const def = SANCTUARY_PROPS.find((p) => p.id === propId);
      if (!def) return;
      const cur = d.sanctuaryLevels[propId] ?? 0;
      if (cur >= def.maxLevel) return;
      const cost = Math.round(def.baseCost * (1 + cur * 0.65));
      if (d.coins < cost) return;
      d.coins -= cost;
      d.sanctuaryLevels[propId] = cur + 1;
      if (def.effectType === 'max_stamina') {
        d.maxStamina = 40 + d.sanctuaryLevels[propId] * 5;
        d.stamina = Math.min(d.maxStamina, d.stamina + 5);
      }
      ok = true;
    });
    return ok;
  }

  getPendingBakeryCoins(): number {
    const d = this.data;
    const lv = d.sanctuaryLevels.windmill_bakery ?? 1;
    const vipMult = d.ownedGamepasses.includes('vip_sanctuary') ? 1.5 : 1;
    const elapsedMin = Math.min(180, Math.max(0, (Date.now() - d.lastPassiveClaimAt) / 60000));
    return Math.round(lv * 120 * Math.max(1, elapsedMin * 0.35) * vipMult);
  }

  claimBakeryCoins(): number {
    const pending = this.getPendingBakeryCoins();
    if (pending <= 0) return 0;
    this.update((d) => {
      d.coins += pending;
      d.lastPassiveClaimAt = Date.now();
    });
    return pending;
  }

  buyGamepass(passId: string): boolean {
    let ok = false;
    this.update((d) => {
      if (d.ownedGamepasses.includes(passId)) return;
      const def = GAMEPASSES.find((g) => g.id === passId);
      if (!def || d.orbs < def.costOrbs) return;
      d.orbs -= def.costOrbs;
      d.ownedGamepasses.push(passId);
      if (passId === 'vip_sanctuary') {
        d.orbs += 5;
      }
      ok = true;
    });
    return ok;
  }

  claimMission(missionId: string): boolean {
    let ok = false;
    this.update((d) => {
      const def = MISSIONS.find((m) => m.id === missionId);
      if (!def || d.missionClaimed[missionId]) return;
      const prog = d.missionProgress[def.metric] ?? 0;
      if (prog < def.target) return;
      d.missionClaimed[missionId] = true;
      d.coins += def.rewardCoins;
      d.orbs += def.rewardOrbs;
      d.stamina = Math.min(d.maxStamina, d.stamina + def.rewardStamina);
      d.shards += def.rewardShards;
      ok = true;
    });
    return ok;
  }

  recordFishCatch(speciesId: string, lengthCm: number): { fish: CaughtFish; coins: number; orbGained: number } {
    const sp = FISH_SPECIES.find((f) => f.id === speciesId) ?? FISH_SPECIES[0];
    let out = { fish: null as unknown as CaughtFish, coins: 0, orbGained: 0 };
    this.update((d) => {
      const prevRec = d.fishRecords[sp.id] ?? 0;
      const isRecord = lengthCm > prevRec;
      if (isRecord) d.fishRecords[sp.id] = lengthCm;
      const fish: CaughtFish = {
        uid: nextId(d, 'fish'),
        speciesId: sp.id,
        lengthCm,
        isRecord,
        caughtAt: Date.now(),
      };
      d.fishBag.unshift(fish);
      if (d.fishBag.length > 40) d.fishBag.pop();
      d.totalFishCaught += 1;
      d.missionProgress.fish_caught = (d.missionProgress.fish_caught ?? 0) + 1;
      const coinMult = d.ownedGamepasses.includes('double_coins') ? 2 : 1;
      const coins = Math.round(sp.coinValue * (0.85 + lengthCm / sp.maxCm * 0.45) * coinMult);
      d.coins += coins;
      const orbGained = Math.random() < sp.orbChance ? (sp.rarity === 'mythic' ? 3 : 1) : 0;
      d.orbs += orbGained;
      if (sp.id === 'golden_leviathan' && !d.secretAchievements.includes('leviathan_angler')) {
        d.secretAchievements.push('leviathan_angler');
      }
      out = { fish, coins, orbGained };
    });
    return out;
  }

  addChatMessage(sender: string, channel: 'global' | 'squad', text: string, heroIconIndex: number, isPlayer = false): void {
    this.update((d) => {
      const msg: ChatMessage = {
        id: nextId(d, 'msg'),
        sender,
        channel,
        text: text.trim().slice(0, 140),
        heroIconIndex,
        timestamp: Date.now(),
        isPlayer,
      };
      d.chatMessages.push(msg);
      if (d.chatMessages.length > 60) d.chatMessages.shift();
    });
  }

  setCoopAlly(templateId: string | null): void {
    this.update((d) => {
      d.coopAllyTemplateId = templateId;
    });
  }

  consumeStamina(amount: number): boolean {
    let ok = false;
    this.update((d) => {
      if (d.stamina < amount) return;
      d.stamina -= amount;
      ok = true;
    });
    return ok;
  }

  recordBattleRewards(params: {
    coins: number;
    orbs: number;
    exp: number;
    combos: number;
    weakCrits: number;
    won: boolean;
    chapterNum?: number;
    spireFloor?: number;
    dropGear?: boolean;
  }): GearItem | null {
    let dropped: GearItem | null = null;
    this.update((d) => {
      const coinMult = d.ownedGamepasses.includes('double_coins') ? 2 : 1;
      d.coins += Math.round(params.coins * coinMult);
      d.orbs += params.orbs;
      d.exp += params.exp;
      while (d.exp >= d.rank * 350) {
        d.exp -= d.rank * 350;
        d.rank += 1;
        d.stamina = d.maxStamina;
        d.orbs += 2;
      }
      d.totalCombos += params.combos;
      d.missionProgress.combos = (d.missionProgress.combos ?? 0) + params.combos;
      d.totalWeakCrits += params.weakCrits;
      d.missionProgress.weak_crits = (d.missionProgress.weak_crits ?? 0) + params.weakCrits;

      if (params.won) {
        d.totalBattlesWon += 1;
        d.missionProgress.battles_won = (d.missionProgress.battles_won ?? 0) + 1;
        if (params.chapterNum && params.chapterNum >= d.highestChapter && d.highestChapter < 5) {
          d.highestChapter = params.chapterNum + 1;
        }
        if (params.spireFloor && params.spireFloor > d.spireBestFloor) {
          d.spireBestFloor = params.spireFloor;
          d.missionProgress.spire_floor = Math.max(d.missionProgress.spire_floor ?? 0, params.spireFloor);
        }
        if (params.dropGear) {
          const luck = getTotalTeamLuck(d) + 8;
          const rarity = rollRarity(luck);
          const slots: GearSlot[] = ['weapon', 'armor', 'helm', 'relic', 'boots', 'ring'];
          const slot = slots[Math.floor(Math.random() * slots.length)];
          dropped = createStarterGear(d, slot, rarity, 1);
          d.gear.unshift(dropped);
        }
      }
    });
    return dropped;
  }

  getGearDisplay(item: GearItem) {
    return computeGearStats(item);
  }
}

export const gameStore = new GameStore();
