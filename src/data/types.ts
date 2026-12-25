export type ElementType = 'fire' | 'wind' | 'water' | 'light' | 'dark';
export type HeroArchetype = 'reflect' | 'pierce' | 'heavy';
export type BumpComboType = 'cross_laser_gold' | 'cross_laser_emerald' | 'sawblade_ring' | 'homing_bolts' | 'blast_nova';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type GearSlot = 'weapon' | 'armor' | 'helm' | 'relic' | 'boots' | 'ring';
export type Difficulty = 'normal' | 'hard' | 'nightmare';
export type ScreenId =
  | 'title'
  | 'hub'
  | 'quests'
  | 'battle'
  | 'forge'
  | 'plaza'
  | 'sanctuary'
  | 'missions';

export interface HeroTemplate {
  id: string;
  sheetIndex: number; // 0..7 matching heroes_portraits_sheet & heroes_battle_tokens_sheet
  name: string;
  title: string;
  element: ElementType;
  archetype: HeroArchetype;
  bumpType: BumpComboType;
  rarity: Rarity;
  stars: number; // 3..6
  baseHp: number;
  baseAtk: number;
  baseSpd: number;
  strikeTurns: number;
  strikeName: string;
  strikeLine: string;
  personality: string;
  synergyWith: string;
  synergyBonusLabel: string;
  accentHex: string;
}

export interface OwnedHero {
  uid: string;
  templateId: string;
  level: number;
  stars: number;
  luck: number;
  ascension: number;
  shards: number;
  equippedSlots: Partial<Record<GearSlot, string>>; // slot -> GearItem.uid
}

export interface GearItem {
  uid: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  iconIndex: number; // 0..5 in mythic_gear_sheet
  level: number;
  hpBonus: number;
  atkBonus: number;
  spdBonus: number;
  luckBonus: number;
  critPct: number;
  equippedByHeroUid: string | null;
}

export interface FishSpecies {
  id: string;
  sheetIndex: number; // 0..3 in fish_sheet
  name: string;
  rarity: Rarity;
  minCm: number;
  maxCm: number;
  coinValue: number;
  orbChance: number;
  lore: string;
}

export interface CaughtFish {
  uid: string;
  speciesId: string;
  lengthCm: number;
  isRecord: boolean;
  caughtAt: number;
}

export interface SanctuaryPropDef {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  effectType: 'coins_per_tick' | 'max_stamina' | 'luck' | 'fish_rarity' | 'atk_pct';
  effectPerLevel: number;
  accentHex: string;
}

export interface GamepassDef {
  id: 'double_coins' | 'luck_charm' | 'master_tactician' | 'turbo_mode' | 'vip_sanctuary';
  name: string;
  costOrbs: number;
  description: string;
  badgeText: string;
}

export interface MissionDef {
  id: string;
  title: string;
  target: number;
  metric: 'combos' | 'weak_crits' | 'fish_caught' | 'spire_floor' | 'battles_won' | 'summons';
  rewardCoins: number;
  rewardOrbs: number;
  rewardStamina: number;
  rewardShards: number;
}

export interface PowerUpCard {
  id: string;
  name: string;
  rarity: Rarity;
  category: 'offense' | 'combo' | 'defense' | 'economy' | 'strike' | 'element';
  description: string;
  statText: string;
  mods: Partial<PowerUpMods>;
}

export interface PowerUpMods {
  atkPct: number;
  hpPct: number;
  spdPct: number;
  critChance: number;
  weakPointBonus: number;
  bumpDamagePct: number;
  laserWidthPct: number;
  sawbladeBonusCount: number;
  homingExtraBolts: number;
  novaRadiusPct: number;
  bouncePowerPct: number;
  pierceArmorBreak: number;
  heavyKnockbackPct: number;
  lifestealPct: number;
  damageReducePct: number;
  turnHealFlat: number;
  startShieldPct: number;
  strikeCdReduce: number;
  strikeDmgPct: number;
  fireDmgPct: number;
  windDmgPct: number;
  waterDmgPct: number;
  lightDmgPct: number;
  darkDmgPct: number;
  bossSlayerPct: number;
  minionSlayerPct: number;
  coinBonusPct: number;
  orbBonusFlat: number;
  chainLightningDmg: number;
  iceTrapResist: number;
  poisonResist: number;
  freeRerollBonus: number;
  firstHitBonusPct: number;
  comboEscalationPct: number;
  reflectWallDmgBonus: number;
  speedClearRewardPct: number;
}

export interface ChapterDef {
  id: string;
  number: number;
  name: string;
  element: ElementType;
  arenaAsset: 'arena_ice' | 'arena_void' | 'arena_fire' | 'arena_wind' | 'arena_astral';
  bossSheetIndex: number; // 4..7 in enemies_bosses_sheet
  bossName: string;
  bossTitle: string;
  bossGimmick: 'ice_trap' | 'void_laser' | 'magma_nova' | 'poison_mist' | 'armor_crown';
  minionIndices: number[]; // 0..3
  recommendedAtk: number;
  staminaCost: number;
  baseCoins: number;
  baseOrbs: number;
  lore: string;
}

export interface ChatMessage {
  id: string;
  sender: string;
  channel: 'global' | 'squad';
  text: string;
  heroIconIndex: number;
  timestamp: number;
  isPlayer?: boolean;
}

export interface SaveData {
  schemaVersion: number;
  coins: number;
  orbs: number;
  stamina: number;
  maxStamina: number;
  rank: number;
  exp: number;
  shards: number;
  luckBoostRuns: number;
  luckBoostActive: boolean;
  highestChapter: number;
  spireBestFloor: number;
  totalFishCaught: number;
  totalBattlesWon: number;
  totalCombos: number;
  totalWeakCrits: number;
  totalSummons: number;
  secretAchievements: string[];
  activeTeamUids: string[]; // up to 4 OwnedHero.uid
  leaderUid: string;
  heroes: OwnedHero[];
  gear: GearItem[];
  fishBag: CaughtFish[];
  fishRecords: Record<string, number>;
  sanctuaryLevels: Record<string, number>;
  ownedGamepasses: string[];
  missionProgress: Record<string, number>;
  missionClaimed: Record<string, boolean>;
  selectedDifficulty: Difficulty;
  coopAllyTemplateId: string | null;
  chatMessages: ChatMessage[];
  lastPassiveClaimAt: number;
  settings: {
    musicVolume: number;
    sfxVolume: number;
    showAnimFrameCounter: boolean;
    turboMode: boolean;
    muted: boolean;
  };
  nextUid: number;
}

export interface BattleRunContext {
  mode: 'campaign' | 'spire';
  chapterId: string;
  spireFloor: number;
  difficulty: Difficulty;
  pickedCardIds: string[];
  freeRerollsLeft: number;
  totalRerollsMax: number;
  wave: number;
  maxWaves: number;
  bossName: string;
  bossTitle: string;
  bossSheetIndex: number;
  arenaAsset: ChapterDef['arenaAsset'];
  element: ElementType;
  gimmick: ChapterDef['bossGimmick'];
}
