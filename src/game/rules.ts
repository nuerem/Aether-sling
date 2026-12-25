import { HERO_TEMPLATES } from '../data/catalog';
import { EMPTY_MODS, POWER_UP_CARDS } from '../data/powerUpCards';
import type {
  Difficulty,
  ElementType,
  GearItem,
  GearSlot,
  OwnedHero,
  PowerUpCard,
  PowerUpMods,
  Rarity,
  SaveData,
} from '../data/types';

/** Elemental advantage: Fire > Wind > Water > Fire, Light <-> Dark */
export function getElementMultiplier(attacker: ElementType, defender: ElementType): number {
  if (attacker === 'fire' && defender === 'wind') return 1.4;
  if (attacker === 'wind' && defender === 'water') return 1.4;
  if (attacker === 'water' && defender === 'fire') return 1.4;
  if (attacker === 'light' && defender === 'dark') return 1.4;
  if (attacker === 'dark' && defender === 'light') return 1.4;

  if (attacker === 'fire' && defender === 'water') return 0.7;
  if (attacker === 'water' && defender === 'wind') return 0.7;
  if (attacker === 'wind' && defender === 'fire') return 0.7;
  return 1.0;
}

export function getDifficultyMultipliers(diff: Difficulty): {
  enemyHp: number;
  enemyAtk: number;
  coins: number;
  orbs: number;
} {
  if (diff === 'hard') return { enemyHp: 1.55, enemyAtk: 1.35, coins: 1.75, orbs: 1.4 };
  if (diff === 'nightmare') return { enemyHp: 2.35, enemyAtk: 1.8, coins: 3.0, orbs: 2.0 };
  return { enemyHp: 1.0, enemyAtk: 1.0, coins: 1.0, orbs: 1.0 };
}

/** Aggregate all picked Power-Up Draft Cards into live combat math modifiers */
export function aggregatePowerUpMods(cardIds: string[]): PowerUpMods {
  const mods: PowerUpMods = { ...EMPTY_MODS };
  const map = new Map(POWER_UP_CARDS.map((c) => [c.id, c]));
  for (const id of cardIds) {
    const card = map.get(id);
    if (!card) continue;
    for (const [k, v] of Object.entries(card.mods) as [keyof PowerUpMods, number][]) {
      mods[k] = (mods[k] ?? 0) + v;
    }
  }
  mods.damageReducePct = Math.min(0.65, mods.damageReducePct);
  mods.lifestealPct = Math.min(0.35, mods.lifestealPct);
  mods.iceTrapResist = Math.min(0.95, mods.iceTrapResist);
  mods.poisonResist = Math.min(0.95, mods.poisonResist);
  return mods;
}

export interface ComputedHeroStats {
  hp: number;
  atk: number;
  spd: number;
  luck: number;
  critPct: number;
  powerScore: number;
}

export function computeGearStats(item: GearItem): { hp: number; atk: number; spd: number; luck: number; critPct: number } {
  const scale = 1 + (item.level - 1) * 0.16;
  return {
    hp: Math.round(item.hpBonus * scale),
    atk: Math.round(item.atkBonus * scale),
    spd: Math.round(item.spdBonus * (1 + (item.level - 1) * 0.05)),
    luck: item.luckBonus + Math.floor((item.level - 1) / 3),
    critPct: Number((item.critPct + (item.level - 1) * 0.5).toFixed(1)),
  };
}

export function computeHeroStats(hero: OwnedHero, allGear: GearItem[], save?: Pick<SaveData, 'sanctuaryLevels' | 'ownedGamepasses' | 'luckBoostActive'>): ComputedHeroStats {
  const tpl = HERO_TEMPLATES.find((t) => t.id === hero.templateId) ?? HERO_TEMPLATES[0];
  const lvScale = 1 + (hero.level - 1) * 0.08 + hero.ascension * 0.18 + Math.max(0, hero.stars - tpl.stars) * 0.12;
  let hp = Math.round(tpl.baseHp * lvScale);
  let atk = Math.round(tpl.baseAtk * lvScale);
  let spd = Math.round(tpl.baseSpd + (hero.level - 1) * 0.45 + hero.ascension * 4);
  let luck = hero.luck;
  let critPct = 8;

  for (const gearUid of Object.values(hero.equippedSlots)) {
    if (!gearUid) continue;
    const item = allGear.find((g) => g.uid === gearUid);
    if (!item) continue;
    const gs = computeGearStats(item);
    hp += gs.hp;
    atk += gs.atk;
    spd += gs.spd;
    luck += gs.luck;
    critPct += gs.critPct;
  }

  if (save) {
    const anvilLv = save.sanctuaryLevels?.aether_anvil ?? 0;
    atk = Math.round(atk * (1 + anvilLv * 0.04));
    const shrineLv = save.sanctuaryLevels?.clover_shrine ?? 0;
    luck += shrineLv * 2;
    if (save.ownedGamepasses?.includes('luck_charm')) luck += 10;
    if (save.luckBoostActive) luck += 10;
  }

  return {
    hp,
    atk,
    spd,
    luck,
    critPct: Math.min(85, Number(critPct.toFixed(1))),
    powerScore: Math.round(hp * 0.15 + atk * 1.6 + spd * 8 + luck * 35),
  };
}

export function getTotalTeamLuck(save: SaveData): number {
  const shrine = (save.sanctuaryLevels.clover_shrine ?? 0) * 2;
  const pass = save.ownedGamepasses.includes('luck_charm') ? 10 : 0;
  const boost = save.luckBoostActive ? 10 : 0;
  const leader = save.heroes.find((h) => h.uid === save.leaderUid);
  const leaderLuck = leader ? computeHeroStats(leader, save.gear).luck : 1;
  return leaderLuck + shrine + pass + boost;
}

/**
 * Live Summon / Forge Odds Table (%) — visibly shifts upward when +10 Luck Boost or Luck Charm is active!
 */
export function computeSummonOdds(totalLuck: number): Record<Rarity, number> {
  const luckBonus = Math.min(32, Math.max(0, totalLuck - 1));
  const mythic = Number((3 + luckBonus * 0.35).toFixed(1));
  const legendary = Number((9 + luckBonus * 0.45).toFixed(1));
  const epic = Number((20 + luckBonus * 0.25).toFixed(1));
  const rare = Number((34 - luckBonus * 0.2).toFixed(1));
  const common = Number(Math.max(5, 100 - mythic - legendary - epic - rare).toFixed(1));
  return { common, rare, epic, legendary, mythic };
}

export function rollRarity(totalLuck: number, rng = Math.random): Rarity {
  const odds = computeSummonOdds(totalLuck);
  const r = rng() * 100;
  if (r < odds.mythic) return 'mythic';
  if (r < odds.mythic + odds.legendary) return 'legendary';
  if (r < odds.mythic + odds.legendary + odds.epic) return 'epic';
  if (r < odds.mythic + odds.legendary + odds.epic + odds.rare) return 'rare';
  return 'common';
}

export function rollPowerUpDraft(pickedIds: string[], totalLuck: number, count = 3, rng = Math.random): PowerUpCard[] {
  const pickedSet = new Set(pickedIds);
  const pool = POWER_UP_CARDS.filter((c) => !pickedSet.has(c.id));
  const chosen: PowerUpCard[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < count && pool.length > 0; i++) {
    const targetRarity = rollRarity(totalLuck + 5, rng);
    const sameRarity = pool.filter((c) => c.rarity === targetRarity && !usedIds.has(c.id));
    const fallback = pool.filter((c) => !usedIds.has(c.id));
    const source = sameRarity.length > 0 ? sameRarity : fallback;
    if (!source.length) break;
    const pick = source[Math.floor(rng() * source.length)];
    chosen.push(pick);
    usedIds.add(pick.id);
  }
  return chosen;
}

export function calculateHitDamage(params: {
  baseAtk: number;
  attackerEl: ElementType;
  defenderEl: ElementType;
  isWeakPoint: boolean;
  isCrit: boolean;
  isBoss: boolean;
  isFirstHit: boolean;
  comboCount: number;
  wallBounces: number;
  mods: PowerUpMods;
  isStrikeShot: boolean;
}): number {
  const {
    baseAtk,
    attackerEl,
    defenderEl,
    isWeakPoint,
    isCrit,
    isBoss,
    isFirstHit,
    comboCount,
    wallBounces,
    mods,
    isStrikeShot,
  } = params;

  const elKey = `${attackerEl}DmgPct` as keyof PowerUpMods;
  const elBonus = (mods[elKey] as number) ?? 0;

  let dmg = baseAtk * (1 + mods.atkPct + elBonus);
  dmg *= getElementMultiplier(attackerEl, defenderEl);

  if (isBoss) dmg *= 1 + mods.bossSlayerPct;
  else dmg *= 1 + mods.minionSlayerPct;

  if (isFirstHit) dmg *= 1 + mods.firstHitBonusPct;
  if (comboCount > 0) dmg *= 1 + Math.min(2.0, comboCount * mods.comboEscalationPct);
  if (wallBounces > 0) dmg *= 1 + Math.min(1.5, wallBounces * (0.08 + mods.reflectWallDmgBonus));
  if (isStrikeShot) dmg *= 1.65 + mods.strikeDmgPct;

  if (isWeakPoint) {
    // 2.5x MEGA CRIT weak-point bullseye!
    dmg *= 2.5 + mods.weakPointBonus;
  } else if (isCrit) {
    dmg *= 1.5;
  }

  return Math.max(1, Math.round(dmg));
}

export function scoreGearItem(item: GearItem): number {
  const gs = computeGearStats(item);
  return gs.atk * 2.2 + gs.hp * 0.2 + gs.spd * 12 + gs.luck * 45 + gs.critPct * 25;
}

export function findBestGearForSlot(gear: GearItem[], slot: GearSlot, heroUid: string): GearItem | null {
  const candidates = gear.filter(
    (g) => g.slot === slot && (g.equippedByHeroUid === null || g.equippedByHeroUid === heroUid)
  );
  if (!candidates.length) return null;
  candidates.sort((a, b) => scoreGearItem(b) - scoreGearItem(a));
  return candidates[0];
}

export function getActiveSynergies(teamTemplateIds: string[]): { heroName: string; partnerName: string; label: string }[] {
  const set = new Set(teamTemplateIds);
  const found: { heroName: string; partnerName: string; label: string }[] = [];
  const seenPairs = new Set<string>();
  for (const tpl of HERO_TEMPLATES) {
    if (!set.has(tpl.id) || !set.has(tpl.synergyWith)) continue;
    const key = [tpl.id, tpl.synergyWith].sort().join(':');
    if (seenPairs.has(key)) continue;
    seenPairs.add(key);
    const partner = HERO_TEMPLATES.find((p) => p.id === tpl.synergyWith);
    if (partner) {
      found.push({ heroName: tpl.name.split(' ')[0], partnerName: partner.name.split(' ')[0], label: tpl.synergyBonusLabel });
    }
  }
  return found;
}
