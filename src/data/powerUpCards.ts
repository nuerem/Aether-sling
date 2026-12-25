import type { PowerUpCard, PowerUpMods, Rarity } from './types';

export const EMPTY_MODS: PowerUpMods = {
  atkPct: 0,
  hpPct: 0,
  spdPct: 0,
  critChance: 0,
  weakPointBonus: 0,
  bumpDamagePct: 0,
  laserWidthPct: 0,
  sawbladeBonusCount: 0,
  homingExtraBolts: 0,
  novaRadiusPct: 0,
  bouncePowerPct: 0,
  pierceArmorBreak: 0,
  heavyKnockbackPct: 0,
  lifestealPct: 0,
  damageReducePct: 0,
  turnHealFlat: 0,
  startShieldPct: 0,
  strikeCdReduce: 0,
  strikeDmgPct: 0,
  fireDmgPct: 0,
  windDmgPct: 0,
  waterDmgPct: 0,
  lightDmgPct: 0,
  darkDmgPct: 0,
  bossSlayerPct: 0,
  minionSlayerPct: 0,
  coinBonusPct: 0,
  orbBonusFlat: 0,
  chainLightningDmg: 0,
  iceTrapResist: 0,
  poisonResist: 0,
  freeRerollBonus: 0,
  firstHitBonusPct: 0,
  comboEscalationPct: 0,
  reflectWallDmgBonus: 0,
  speedClearRewardPct: 0,
};

function make(
  id: string,
  name: string,
  rarity: Rarity,
  category: PowerUpCard['category'],
  statText: string,
  description: string,
  mods: Partial<PowerUpMods>
): PowerUpCard {
  return { id, name, rarity, category, statText, description, mods };
}

/** 68 Unique, Fully Wired Power-Up Draft Cards modifying live combat math! */
export const POWER_UP_CARDS: PowerUpCard[] = [
  // OFFENSE (14)
  make('off_1', 'Sharpened Edge', 'common', 'offense', '+12% ATK', 'All heroes deal extra slingshot impact damage.', { atkPct: 0.12 }),
  make('off_2', 'Solar Whetstone', 'rare', 'offense', '+22% ATK', 'Heated blade oils supercharge hero collisions.', { atkPct: 0.22 }),
  make('off_3', 'Crown-Breaker Might', 'epic', 'offense', '+35% ATK', 'Shattering aura empowers your entire squad.', { atkPct: 0.35 }),
  make('off_4', 'Godslayer Sigil', 'mythic', 'offense', '+55% ATK · +10% Crit', 'Forged in the rift heart for colossal launches.', { atkPct: 0.55, critChance: 0.1 }),
  make('off_5', 'Bullseye Instinct', 'common', 'offense', '+30% Weak-Point DMG', 'Weak-point hits explode even harder.', { weakPointBonus: 0.3 }),
  make('off_6', 'Sniper Reticle', 'rare', 'offense', '+55% Weak-Point DMG', 'Pinpoint aim turns bullseyes into meltdowns.', { weakPointBonus: 0.55 }),
  make('off_7', 'Diamond Scope', 'legendary', 'offense', '+95% Weak-Point DMG', 'Every bullseye flashes like a supernova.', { weakPointBonus: 0.95 }),
  make('off_8', 'Lucky Spark', 'common', 'offense', '+10% Crit Chance', 'Raises critical hit odds on all attacks.', { critChance: 0.1 }),
  make('off_9', 'Starlight Gamble', 'rare', 'offense', '+18% Crit Chance', 'Crits crackle with golden star bursts.', { critChance: 0.18 }),
  make('off_10', 'Fate’s Edge', 'epic', 'offense', '+28% Crit · +15% ATK', 'Odds bend sharply in your squad’s favor.', { critChance: 0.28, atkPct: 0.15 }),
  make('off_11', 'Opening Blitz', 'common', 'offense', '+40% First Hit', 'First impact per launch hits violently harder.', { firstHitBonusPct: 0.4 }),
  make('off_12', 'Meteor Opener', 'epic', 'offense', '+85% First Hit', 'Your initial slam shakes the entire cliff wall.', { firstHitBonusPct: 0.85 }),
  make('off_13', 'Dragon Hunter', 'rare', 'offense', '+28% Boss DMG', 'Bonus damage strictly against giant bosses.', { bossSlayerPct: 0.28 }),
  make('off_14', 'Wyrmbane Oath', 'legendary', 'offense', '+52% Boss DMG', 'Carve through Enraged phases in record turns.', { bossSlayerPct: 0.52 }),

  // COMBO & BUMP VFX (14)
  make('cmb_1', 'Prism Amplifier', 'common', 'combo', '+20% Bump DMG', 'Cross-lasers, saws, and novas hit harder.', { bumpDamagePct: 0.2 }),
  make('cmb_2', 'Twin-Beam Lens', 'rare', 'combo', '+35% Bump · +25% Width', 'Widens wall-to-wall laser beams dramatically.', { bumpDamagePct: 0.35, laserWidthPct: 0.25 }),
  make('cmb_3', 'Hyper Laser Array', 'legendary', 'combo', '+60% Bump · +50% Width', 'Turns every ally tap into an arena-wide blaze.', { bumpDamagePct: 0.6, laserWidthPct: 0.5 }),
  make('cmb_4', 'Emerald Buzzsaw', 'common', 'combo', '+1 Sawblade', 'Adds an extra spinning neon-green sawblade.', { sawbladeBonusCount: 1 }),
  make('cmb_5', 'Sawmill Storm', 'epic', 'combo', '+2 Sawblades · +25% DMG', 'Triple neon rings shred crowded minions.', { sawbladeBonusCount: 2, bumpDamagePct: 0.25 }),
  make('cmb_6', 'Aether Homing Pack', 'common', 'combo', '+2 Homing Bolts', 'Extra arcane missiles seek the lowest enemy.', { homingExtraBolts: 2 }),
  make('cmb_7', 'Starfall Volley', 'rare', 'combo', '+4 Homing Bolts', 'Sky-filling barrage on every bump combo.', { homingExtraBolts: 4 }),
  make('cmb_8', 'Shockwave Core', 'common', 'combo', '+28% Nova Radius', 'Blast Nova rings stretch farther across the floor.', { novaRadiusPct: 0.28 }),
  make('cmb_9', 'Supernova Coil', 'epic', 'combo', '+55% Nova · +30% DMG', 'Detonations engulf distant weak-points.', { novaRadiusPct: 0.55, bumpDamagePct: 0.3 }),
  make('cmb_10', 'Ricochet Rush', 'common', 'combo', '+18% Bounce Power', 'Every wall bounce adds extra hit velocity.', { bouncePowerPct: 0.18 }),
  make('cmb_11', 'Pinball Dynamo', 'rare', 'combo', '+32% Wall Bonus DMG', 'Bouncing off cliffs charges extra strike power.', { reflectWallDmgBonus: 0.32 }),
  make('cmb_12', 'Combo Fever', 'epic', 'combo', '+12% DMG / Combo Hit', 'Scaling frenzy every hit inside one launch.', { comboEscalationPct: 0.12 }),
  make('cmb_13', 'Arc Chain Spark', 'rare', 'combo', 'Chain Zap 180', 'Bumps zap a random nearby enemy with lightning.', { chainLightningDmg: 180 }),
  make('cmb_14', 'Thunder Orchestra', 'mythic', 'combo', 'Chain Zap 480 · +30% Bump', 'Cascading bolts electrify the whole arena.', { chainLightningDmg: 480, bumpDamagePct: 0.3 }),

  // PHYSICS & SPEED (8)
  make('spd_1', 'Zephyr Polish', 'common', 'offense', '+15% SPD', 'Faster launches mean more bumps per turn.', { spdPct: 0.15 }),
  make('spd_2', 'Comet Wax', 'rare', 'offense', '+28% SPD', 'Slip across icy cliffs like a golden meteor.', { spdPct: 0.28 }),
  make('spd_3', 'Supersonic Trail', 'epic', 'offense', '+42% SPD · +20% Bounce', 'Unlocks blistering pinball chains.', { spdPct: 0.42, bouncePowerPct: 0.2 }),
  make('spd_4', 'Armor Piercer', 'common', 'offense', '+25% Pierce Break', 'Pierce heroes crack enemy shields faster.', { pierceArmorBreak: 0.25 }),
  make('spd_5', 'Shatter Lance', 'rare', 'offense', '+50% Pierce Break', 'Slices straight through Crown armor.', { pierceArmorBreak: 0.5 }),
  make('spd_6', 'Titan Slam', 'common', 'offense', '+30% Knockback', 'Heavy heroes send minions flying across cliffs.', { heavyKnockbackPct: 0.3 }),
  make('spd_7', 'Minion Sweeper', 'common', 'offense', '+30% Minion DMG', 'Clears slimes, imps, and totems swiftly.', { minionSlayerPct: 0.3 }),
  make('spd_8', 'Crowd Crusher', 'rare', 'offense', '+60% Minion DMG', 'Two hits wipe whole waves cleanly.', { minionSlayerPct: 0.6 }),

  // DEFENSE & SURVIVAL (10)
  make('def_1', 'Marble Vitality', 'common', 'defense', '+18% Max HP', 'Boosts team HP bar immediately.', { hpPct: 0.18 }),
  make('def_2', 'Sanctuary Blessing', 'rare', 'defense', '+32% Max HP', 'Deep lime vitality cushion for boss lasers.', { hpPct: 0.32 }),
  make('def_3', 'Immortal Cedar', 'legendary', 'defense', '+55% Max HP', 'Survive even Nightmare Enrage blasts.', { hpPct: 0.55 }),
  make('def_4', 'Iron Shell', 'common', 'defense', '-12% DMG Taken', 'Softens enemy countdown attacks.', { damageReducePct: 0.12 }),
  make('def_5', 'Astral Ward', 'epic', 'defense', '-26% DMG Taken', 'Shimmering rune plates block brutal hits.', { damageReducePct: 0.26 }),
  make('def_6', 'Vampiric Spark', 'rare', 'defense', '6% Lifesteal', 'Heal team HP from every enemy collision.', { lifestealPct: 0.06 }),
  make('def_7', 'Crimson Feast', 'legendary', 'defense', '13% Lifesteal', 'Massive combos top off your lime HP bar.', { lifestealPct: 0.13 }),
  make('def_8', 'Campfire Stew', 'common', 'defense', '+900 HP / Turn', 'Restores team vitality after every shot.', { turnHealFlat: 900 }),
  make('def_9', 'Bubble Barrier', 'rare', 'defense', '+25% Start Shield', 'Begins battle with an absorbing rune shield.', { startShieldPct: 0.25 }),
  make('def_10', 'Thaw Charm', 'common', 'defense', '50% Ice & Poison Resist', 'Shrugs off Glaciel traps and canopy mist.', { iceTrapResist: 0.5, poisonResist: 0.5 }),

  // STRIKE SHOTS (7)
  make('str_1', 'Quickened Rhythm', 'common', 'strike', '-1 Strike CD', 'Hero ultimates charge one turn faster.', { strikeCdReduce: 1 }),
  make('str_2', 'Instant Pulse', 'epic', 'strike', '-2 Strike CD', 'Unleash cut-in banners back-to-back!', { strikeCdReduce: 2 }),
  make('str_3', 'Overdrive Mantra', 'rare', 'strike', '+35% Strike DMG', 'Supercharged launches obliterate HP bars.', { strikeDmgPct: 0.35 }),
  make('str_4', 'Anime Finale', 'mythic', 'strike', '+75% Strike · -1 CD', 'Your cut-in becomes a boss-deleting event.', { strikeDmgPct: 0.75, strikeCdReduce: 1 }),
  make('str_5', 'Shrine Focus', 'common', 'strike', '+20% Strike DMG', 'Sharper ultimate impact and laser echo.', { strikeDmgPct: 0.2 }),
  make('str_6', 'Encore Surge', 'legendary', 'strike', '+55% Strike · +15% SPD', 'Ultimate launches fly farther and harder.', { strikeDmgPct: 0.55, spdPct: 0.15 }),
  make('str_7', 'Rift Resonance', 'epic', 'strike', '+25% Strike · +20% Crit', 'Ultimates flash gold with soaring crit rates.', { strikeDmgPct: 0.25, critChance: 0.2 }),

  // ELEMENTAL (10)
  make('elm_1', 'Ember Crest', 'common', 'element', '+25% Fire DMG', 'Stoke Pyra and Haruto’s blazing attacks.', { fireDmgPct: 0.25 }),
  make('elm_2', 'Volcano Heart', 'epic', 'element', '+50% Fire DMG', 'Lava-hot hits melt ice shields.', { fireDmgPct: 0.5 }),
  make('elm_3', 'Gale Crest', 'common', 'element', '+25% Wind DMG', 'Boosts Ren and Lirael’s emerald storms.', { windDmgPct: 0.25 }),
  make('elm_4', 'Tempest Crown', 'epic', 'element', '+50% Wind DMG', 'Razor tailwinds supercharge saws & beams.', { windDmgPct: 0.5 }),
  make('elm_5', 'Tide Crest', 'common', 'element', '+25% Water DMG', 'Empowers Nereia and Yukimaru’s splash.', { waterDmgPct: 0.25 }),
  make('elm_6', 'Tsunami Core', 'epic', 'element', '+50% Water DMG', 'Oceanic fury drowns magma wyrms.', { waterDmgPct: 0.5 }),
  make('elm_7', 'Sun Crest', 'common', 'element', '+25% Light DMG', 'Aurelia’s radiant lasers gleam brighter.', { lightDmgPct: 0.25 }),
  make('elm_8', 'Seraph Prism', 'epic', 'element', '+50% Light DMG', 'Blinding daylight punishes dark bosses.', { lightDmgPct: 0.5 }),
  make('elm_9', 'Shadow Crest', 'common', 'element', '+25% Dark DMG', 'Kurogane’s void katana slices deeper.', { darkDmgPct: 0.25 }),
  make('elm_10', 'Eclipse Sovereign', 'epic', 'element', '+50% Dark DMG', 'Consuming nova engulfs Light guardians.', { darkDmgPct: 0.5 }),

  // ECONOMY & TACTICS (5)
  make('eco_1', 'Gold Magnet', 'common', 'economy', '+30% Gold Coins', 'Fountains pour richer coin piles on clear.', { coinBonusPct: 0.3 }),
  make('eco_2', 'Treasure Rain', 'rare', 'economy', '+60% Gold Coins', 'Boss chests burst with gilded treasure.', { coinBonusPct: 0.6 }),
  make('eco_3', 'Prism Shimmer', 'epic', 'economy', '+3 Rainbow Orbs', 'Extra Rainbow Orbs drop on stage clear.', { orbBonusFlat: 3 }),
  make('eco_4', 'Tactician Dice', 'rare', 'economy', '+1 Free Reroll', 'Adds an extra free reroll to this run.', { freeRerollBonus: 1 }),
  make('eco_5', 'Speedrunner’s Bell', 'legendary', 'economy', '+45% Speed Bonus', 'Fast clears multiply your Coin & Orb payout.', { speedClearRewardPct: 0.45 }),
];
