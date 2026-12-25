import test from 'node:test';
import assert from 'node:assert/strict';
import { POWER_UP_CARDS } from '../data/powerUpCards';
import { TIMELINES } from '../engine/frame72Animator';
import {
  aggregatePowerUpMods,
  calculateHitDamage,
  computeSummonOdds,
  getElementMultiplier,
} from './rules';

test('elemental counter matrix matches Fire > Wind > Water > Fire and Light <-> Dark', () => {
  assert.equal(getElementMultiplier('fire', 'wind'), 1.4);
  assert.equal(getElementMultiplier('wind', 'water'), 1.4);
  assert.equal(getElementMultiplier('water', 'fire'), 1.4);
  assert.equal(getElementMultiplier('light', 'dark'), 1.4);
  assert.equal(getElementMultiplier('dark', 'light'), 1.4);
  assert.equal(getElementMultiplier('fire', 'water'), 0.7);
  assert.equal(getElementMultiplier('fire', 'fire'), 1.0);
});

test('all 65+ power-up draft cards are unique and wired to live modifiers', () => {
  assert.ok(POWER_UP_CARDS.length >= 65, `Expected >= 65 cards, got ${POWER_UP_CARDS.length}`);
  const ids = new Set(POWER_UP_CARDS.map((c) => c.id));
  assert.equal(ids.size, POWER_UP_CARDS.length, 'Duplicate power-up card IDs found');
  for (const card of POWER_UP_CARDS) {
    assert.ok(Object.keys(card.mods).length > 0, `Card ${card.id} has no wired mods`);
  }
  const agg = aggregatePowerUpMods(['off_1', 'off_5', 'cmb_4', 'eco_4']);
  assert.equal(agg.atkPct, 0.12);
  assert.equal(agg.weakPointBonus, 0.3);
  assert.equal(agg.sawbladeBonusCount, 1);
  assert.equal(agg.freeRerollBonus, 1);
});

test('+10 Luck visibly shifts Mythic and Legendary RNG odds upward', () => {
  const baseOdds = computeSummonOdds(1);
  const boostedOdds = computeSummonOdds(11);
  assert.ok(boostedOdds.mythic > baseOdds.mythic);
  assert.ok(boostedOdds.legendary > baseOdds.legendary);
  assert.ok(boostedOdds.common < baseOdds.common);
  const sum = baseOdds.common + baseOdds.rare + baseOdds.epic + baseOdds.legendary + baseOdds.mythic;
  assert.ok(Math.abs(sum - 100) < 0.25, `Odds sum ${sum} should be ~100`);
});

test('weak-point bullseye applies 2.5x MEGA CRIT scaling properly', () => {
  const mods = aggregatePowerUpMods([]);
  const normal = calculateHitDamage({
    baseAtk: 1000, attackerEl: 'fire', defenderEl: 'fire',
    isWeakPoint: false, isCrit: false, isBoss: true, isFirstHit: false,
    comboCount: 0, wallBounces: 0, mods, isStrikeShot: false,
  });
  const weak = calculateHitDamage({
    baseAtk: 1000, attackerEl: 'fire', defenderEl: 'fire',
    isWeakPoint: true, isCrit: false, isBoss: true, isFirstHit: false,
    comboCount: 0, wallBounces: 0, mods, isStrikeShot: false,
  });
  assert.equal(normal, 1000);
  assert.equal(weak, 2500);
});

test('every animation timeline strictly runs >= 72 frames', () => {
  const list = Object.values(TIMELINES);
  assert.ok(list.length >= 17);
  for (const t of list) {
    assert.ok(t.totalFrames >= 72, `Timeline ${t.id} has only ${t.totalFrames} frames!`);
  }
});
