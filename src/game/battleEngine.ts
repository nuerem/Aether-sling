import {
  drawSheetCell,
  getLoadedImage,
  ASSET_MANIFEST,
  drawMissingAssetBadge,
} from '../assets/manifest';
import { musicManager } from '../audio/musicManager';
import { CHAPTERS, ELEMENT_META, HERO_TEMPLATES } from '../data/catalog';
import type {
  BattleRunContext,
  BumpComboType,
  ElementType,
  HeroArchetype,
  OwnedHero,
  PowerUpMods,
  SaveData,
} from '../data/types';
import {
  reportActiveAnimFrame,
  sampleTimeline,
  type TimelineId,
} from '../engine/frame72Animator';
import {
  aggregatePowerUpMods,
  calculateHitDamage,
  computeHeroStats,
  getDifficultyMultipliers,
  getElementMultiplier,
} from './rules';

export const ARENA_W = 390;
export const ARENA_H = 560;
export const WALL_PAD_X = 36;
export const WALL_PAD_TOP = 54;
export const WALL_PAD_BOT = 44;

export interface BattleHeroActor {
  uid: string;
  templateId: string;
  sheetIndex: number;
  name: string;
  element: ElementType;
  archetype: HeroArchetype;
  bumpType: BumpComboType;
  strikeName: string;
  strikeLine: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  atk: number;
  maxHp: number;
  spd: number;
  critPct: number;
  strikeCd: number;
  strikeMaxCd: number;
  strikeArmed: boolean;
  frozenTapsLeft: number; // >0 means frozen in ice trap! Tap 3x to thaw!
  bumpedThisTurn: boolean;
  flashTimer: number;
  animFrame: number;
  trail: { x: number; y: number; alpha: number }[];
}

export interface BattleEnemyActor {
  id: string;
  isBoss: boolean;
  isTotem?: boolean;
  name: string;
  sheetIndex: number;
  element: ElementType;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  atk: number;
  shield: number;
  countdown: number;
  maxCountdown: number;
  weakAngle: number; // rotating weak-point bullseye angle on bosses
  enraged: boolean;
  enrageTriggered: boolean;
  flashTimer: number;
  koTimer: number; // >0 = dissolving KO animation (0.35s)
  animFrame: number;
  telegraphTimer: number;
  telegraphType: 'laser' | 'ice' | 'nova' | 'poison' | null;
}

interface VfxEntity {
  id: number;
  kind: 'cross_laser_gold' | 'cross_laser_emerald' | 'sawblade_ring' | 'star_burst' | 'fire_cloud' | 'ice_shatter' | 'slash' | 'summon_ring';
  x: number;
  y: number;
  angle: number;
  scale: number;
  frame: number;
  timeline: TimelineId;
  hitEnemies: Set<string>;
  damage: number;
  element: ElementType;
}

interface HomingBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetId: string;
  damage: number;
  element: ElementType;
  life: number;
}

interface DamagePop {
  x: number;
  y: number;
  vy: number;
  text: string;
  sub?: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface LootDrop {
  kind: 'coin' | 'orb' | 'chest';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  magnetized: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface BattleSnapshot {
  phase: 'cutscene_entrance' | 'aiming' | 'launching' | 'enemy_turn' | 'cutscene_enrage' | 'cutscene_defeat' | 'wave_clear' | 'victory' | 'defeat';
  cutsceneTitle: string;
  cutsceneSubtitle: string;
  cutsceneBossIdx: number;
  cutInHero: { name: string; line: string; sheetIndex: number; element: ElementType; progress: number } | null;
  teamHp: number;
  teamMaxHp: number;
  teamShield: number;
  bossHp: number;
  bossMaxHp: number;
  bossName: string;
  bossElement: ElementType;
  activeHeroIdx: number;
  turnCount: number;
  speedClearTarget: number;
  comboCount: number;
  maxCombo: number;
  weakCrits: number;
  totalBumpCombos: number;
  wave: number;
  maxWaves: number;
  heroes: {
    uid: string;
    sheetIndex: number;
    name: string;
    element: ElementType;
    strikeCd: number;
    strikeMaxCd: number;
    strikeArmed: boolean;
    frozenTapsLeft: number;
  }[];
  turboActive: boolean;
  canSkipCutscene: boolean;
}

export class BattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private run: BattleRunContext;
  private save: SaveData;
  private mods: PowerUpMods;
  private onSnapshot: (snap: BattleSnapshot) => void;
  private onWaveClear: () => void;
  private onFinish: (result: { won: boolean; combos: number; weakCrits: number; turns: number; coins: number; orbs: number }) => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private running = false;
  private paused = false;

  public phase: BattleSnapshot['phase'] = 'cutscene_entrance';
  private phaseTimer = 0;
  private hitstopTimer = 0;
  private trauma = 0;

  private heroes: BattleHeroActor[] = [];
  private enemies: BattleEnemyActor[] = [];
  private vfxs: VfxEntity[] = [];
  private bolts: HomingBolt[] = [];
  private pops: DamagePop[] = [];
  private loots: LootDrop[] = [];
  private particles: Particle[] = Array.from({ length: 140 }, () => ({
    active: false, x: 0, y: 0, vx: 0, vy: 0, size: 3, color: '#fff', life: 0, maxLife: 1,
  }));

  private activeHeroIdx = 0;
  private teamHp = 1;
  private teamMaxHp = 1;
  private teamShield = 0;
  private turnCount = 1;
  private speedClearTarget = 15;
  private comboCount = 0;
  private maxCombo = 0;
  private totalBumpCombos = 0;
  private weakCrits = 0;
  private wallBouncesThisTurn = 0;
  private firstHitPending = true;
  private launchElapsed = 0;
  private nextVfxId = 1;

  // Aiming drag state
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragCurX = 0;
  private dragCurY = 0;

  // Anime Strike Shot cut-in (90 frames!)
  private cutInHero: BattleHeroActor | null = null;
  private cutInFrame = 0;

  // Snapshot throttle
  private snapDirty = true;
  private lastSnapTs = 0;
  private globalFrame = 0;
  private enrageTriggeredThisWave = false;
  private poisonActive = false;

  constructor(params: {
    canvas: HTMLCanvasElement;
    run: BattleRunContext;
    save: SaveData;
    onSnapshot: (snap: BattleSnapshot) => void;
    onWaveClear: () => void;
    onFinish: (result: { won: boolean; combos: number; weakCrits: number; turns: number; coins: number; orbs: number }) => void;
  }) {
    this.canvas = params.canvas;
    const context = params.canvas.getContext('2d');
    if (!context) throw new Error('2D context unavailable');
    this.ctx = context;
    this.run = params.run;
    this.save = params.save;
    this.mods = aggregatePowerUpMods(params.run.pickedCardIds);
    this.onSnapshot = params.onSnapshot;
    this.onWaveClear = params.onWaveClear;
    this.onFinish = params.onFinish;

    this.initSquad();
    this.spawnWave(this.run.wave);
  }

  public refreshRunMods(run: BattleRunContext): void {
    this.run = run;
    this.mods = aggregatePowerUpMods(run.pickedCardIds);
    const oldMax = this.teamMaxHp;
    let totalHp = 0;
    for (const h of this.heroes) {
      const owned = this.save.heroes.find((o) => o.uid === h.uid);
      if (!owned) continue;
      const st = computeHeroStats(owned, this.save.gear, this.save);
      h.atk = st.atk;
      h.spd = st.spd;
      h.critPct = st.critPct;
      h.maxHp = Math.round(st.hp * (1 + this.mods.hpPct));
      h.strikeMaxCd = Math.max(4, (HERO_TEMPLATES.find((t) => t.id === h.templateId)?.strikeTurns ?? 10) - this.mods.strikeCdReduce);
      h.strikeCd = Math.min(h.strikeCd, h.strikeMaxCd);
      totalHp += h.maxHp;
    }
    this.teamMaxHp = Math.max(1000, totalHp);
    if (this.teamMaxHp > oldMax) this.teamHp += this.teamMaxHp - oldMax;
    this.teamHp = Math.min(this.teamMaxHp, this.teamHp);
    this.snapDirty = true;
  }

  public startNextWave(waveNum: number): void {
    this.run.wave = waveNum;
    this.spawnWave(waveNum);
    this.phase = waveNum === this.run.maxWaves ? 'cutscene_entrance' : 'aiming';
    this.phaseTimer = this.phase === 'cutscene_entrance' ? 1.85 : 0;
    this.snapDirty = true;
    this.emitSnapshot(true);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public skipCutscene(): void {
    if (this.phase === 'cutscene_entrance') {
      this.phase = 'aiming';
      this.phaseTimer = 0;
      this.snapDirty = true;
      this.emitSnapshot(true);
    } else if (this.phase === 'cutscene_enrage') {
      this.phase = 'aiming';
      this.phaseTimer = 0;
      this.snapDirty = true;
      this.emitSnapshot(true);
    } else if (this.phase === 'cutscene_defeat') {
      this.finishWaveOrRun();
    }
  }

  public triggerStrikeShot(heroIdx: number): void {
    if (this.phase !== 'aiming') return;
    if (heroIdx !== this.activeHeroIdx) return;
    const hero = this.heroes[heroIdx];
    if (!hero || hero.strikeCd > 0 || hero.strikeArmed || hero.frozenTapsLeft > 0) return;
    hero.strikeArmed = true;
    this.cutInHero = hero;
    this.cutInFrame = 0;
    musicManager.sfx('cutin', 1.0);
    this.snapDirty = true;
    this.emitSnapshot(true);
  }

  private initSquad(): void {
    const squadUids = this.save.activeTeamUids.slice(0, 4);
    const startXs = [100, 165, 230, 290];
    const startYs = [455, 425, 455, 425];
    let totalHp = 0;

    this.heroes = squadUids.map((uid, i) => {
      const owned: OwnedHero = this.save.heroes.find((h) => h.uid === uid) ?? this.save.heroes[0];
      const tpl = HERO_TEMPLATES.find((t) => t.id === owned.templateId) ?? HERO_TEMPLATES[0];
      const st = computeHeroStats(owned, this.save.gear, this.save);
      const hp = Math.round(st.hp * (1 + this.mods.hpPct));
      totalHp += hp;
      const maxCd = Math.max(4, tpl.strikeTurns - this.mods.strikeCdReduce);
      return {
        uid: owned.uid,
        templateId: tpl.id,
        sheetIndex: tpl.sheetIndex,
        name: tpl.name.split(' ')[0],
        element: tpl.element,
        archetype: tpl.archetype,
        bumpType: tpl.bumpType,
        strikeName: tpl.strikeName,
        strikeLine: tpl.strikeLine,
        x: startXs[i % startXs.length],
        y: startYs[i % startYs.length],
        vx: 0,
        vy: 0,
        radius: 22,
        atk: st.atk,
        maxHp: hp,
        spd: st.spd,
        critPct: st.critPct,
        strikeCd: Math.max(0, i === 0 ? 0 : Math.min(maxCd, i + 2)), // Hero 1 starts READY for juicy Cut-In!
        strikeMaxCd: maxCd,
        strikeArmed: false,
        frozenTapsLeft: 0,
        bumpedThisTurn: false,
        flashTimer: 0,
        animFrame: i * 17,
        trail: [],
      };
    });

    this.teamMaxHp = Math.max(12000, totalHp);
    this.teamHp = this.teamMaxHp;
    this.teamShield = Math.round(this.teamMaxHp * this.mods.startShieldPct);
  }

  private spawnWave(waveNum: number): void {
    this.enemies = [];
    this.vfxs = [];
    this.bolts = [];
    this.enrageTriggeredThisWave = false;
    this.poisonActive = false;

    const ch = CHAPTERS.find((c) => c.id === this.run.chapterId) ?? CHAPTERS[0];
    const diffMult = getDifficultyMultipliers(this.run.difficulty);
    const spireScale = this.run.mode === 'spire' ? 1 + (this.run.spireFloor - 1) * 0.28 : 1;
    const waveScale = waveNum === this.run.maxWaves ? 1.0 : 0.65;
    const isBossWave = waveNum === this.run.maxWaves || this.run.mode === 'spire';

    // Spawn 2-3 minions
    const spots = [
      { x: 102, y: 170 },
      { x: 288, y: 170 },
      { x: 195, y: 318 },
    ];
    const minionCount = isBossWave ? 3 : 3;
    for (let i = 0; i < minionCount; i++) {
      const mIdx = ch.minionIndices[i % ch.minionIndices.length];
      const baseMhp = Math.round(13500 * diffMult.enemyHp * spireScale * waveScale);
      const isTotem = ch.bossGimmick === 'poison_mist' && i === 2;
      this.enemies.push({
        id: `m_${waveNum}_${i}`,
        isBoss: false,
        isTotem,
        name: isTotem ? 'Spore Totem' : ['Ice Slime', 'Void Imp', 'Ember Sprite', 'Moss Goblin'][mIdx] ?? 'Minion',
        sheetIndex: mIdx,
        element: ch.element,
        x: spots[i].x,
        y: spots[i].y,
        radius: 26,
        hp: baseMhp,
        maxHp: baseMhp,
        atk: Math.round(1450 * diffMult.enemyAtk * spireScale),
        shield: ch.bossGimmick === 'armor_crown' && i === 0 ? Math.round(baseMhp * 0.25) : 0,
        countdown: 2 + (i % 3),
        maxCountdown: 3,
        weakAngle: 0,
        enraged: false,
        enrageTriggered: false,
        flashTimer: 0,
        koTimer: 0,
        animFrame: i * 19,
        telegraphTimer: 0,
        telegraphType: null,
      });
    }

    if (isBossWave) {
      const bHp = Math.round((this.run.mode === 'spire' ? 68000 : 78000 + ch.number * 18000) * diffMult.enemyHp * spireScale);
      this.enemies.push({
        id: `boss_${waveNum}`,
        isBoss: true,
        name: this.run.bossName,
        sheetIndex: this.run.bossSheetIndex,
        element: ch.element,
        x: 195,
        y: 195,
        radius: 54,
        hp: bHp,
        maxHp: bHp,
        atk: Math.round((2900 + ch.number * 400) * diffMult.enemyAtk * spireScale),
        shield: ch.bossGimmick === 'armor_crown' ? Math.round(bHp * 0.14) : 0,
        countdown: 3,
        maxCountdown: 4,
        weakAngle: 0.7,
        enraged: false,
        enrageTriggered: false,
        flashTimer: 0,
        koTimer: 0,
        animFrame: 0,
        telegraphTimer: 0,
        telegraphType: null,
      });
      this.phase = 'cutscene_entrance';
      this.phaseTimer = 1.95;
      musicManager.playTrack('boss');
    } else {
      this.phase = 'aiming';
      musicManager.playTrack('battle');
    }
    this.speedClearTarget = this.run.mode === 'spire' ? 12 : 15;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    this.bindInput();
    this.emitSnapshot(true);
    const loop = (ts: number) => {
      if (!this.running) return;
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      const speedMult = this.save.settings.turboMode && this.save.ownedGamepasses.includes('turbo_mode') ? 2.0 : 1.0;
      if (!this.paused) {
        this.update(rawDt * speedMult, rawDt);
      }
      this.render();
      if (this.snapDirty && ts - this.lastSnapTs > 60) {
        this.emitSnapshot(false);
        this.lastSnapTs = ts;
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy(): void {
    this.running = false;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.unbindInput();
  }

  private screenToArena(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = ARENA_W / Math.max(1, rect.width);
    const scaleY = ARENA_H / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  private onPointerDown = (e: PointerEvent) => {
    musicManager.unlock();
    if (this.phase === 'cutscene_entrance' || this.phase === 'cutscene_enrage' || this.phase === 'cutscene_defeat') {
      this.skipCutscene();
      return;
    }
    if (this.phase !== 'aiming') return;
    const p = this.screenToArena(e.clientX, e.clientY);

    // Check if tapping a frozen hero to thaw (3 taps!)
    for (const h of this.heroes) {
      if (h.frozenTapsLeft > 0) {
        const dist = Math.hypot(p.x - h.x, p.y - h.y);
        if (dist <= h.radius + 18) {
          h.frozenTapsLeft -= 1;
          this.spawnVfx('ice_shatter', h.x, h.y, 0, 0.55, 0, h.element);
          this.spawnParticles(h.x, h.y, '#7dd3fc', 10);
          musicManager.sfx('bounce', 1.45);
          this.addPop(h.x, h.y - 26, h.frozenTapsLeft > 0 ? `TAP ${h.frozenTapsLeft}×` : 'THAWED!', '#38bdf8', 0.9);
          this.snapDirty = true;
          return;
        }
      }
    }

    const active = this.heroes[this.activeHeroIdx];
    if (!active || active.frozenTapsLeft > 0) return;
    this.dragging = true;
    this.dragStartX = p.x;
    this.dragStartY = p.y;
    this.dragCurX = p.x;
    this.dragCurY = p.y;
    musicManager.sfx('stretch', 1.0);
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const p = this.screenToArena(e.clientX, e.clientY);
    this.dragCurX = p.x;
    this.dragCurY = p.y;
  };

  private onPointerUp = () => {
    if (!this.dragging) return;
    this.dragging = false;
    const dx = this.dragStartX - this.dragCurX;
    const dy = this.dragStartY - this.dragCurY;
    const mag = Math.hypot(dx, dy);
    if (mag < 16) return;
    this.launchHero(dx / mag, dy / mag, Math.min(1, mag / 110));
  };

  private bindInput(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('blur', this.onPointerUp);
  }

  private unbindInput(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('blur', this.onPointerUp);
  }

  /** Programmatic quick-launch helper for accessibility & keyboard controls */
  public launchTowards(tx: number, ty: number): void {
    if (this.phase !== 'aiming') return;
    const h = this.heroes[this.activeHeroIdx];
    if (!h) return;
    const dx = tx - h.x;
    const dy = ty - h.y;
    const mag = Math.hypot(dx, dy) || 1;
    this.launchHero(dx / mag, dy / mag, 1);
  }

  private launchHero(dirX: number, dirY: number, powerRatio: number): void {
    const hero = this.heroes[this.activeHeroIdx];
    if (!hero) return;
    const speedBase = (490 + hero.spd * 1.45) * (1 + this.mods.spdPct) * (hero.strikeArmed ? 1.2 : 1.0);
    const spd = speedBase * (0.65 + 0.35 * powerRatio);
    hero.vx = dirX * spd;
    hero.vy = dirY * spd;
    hero.trail = [];
    this.heroes.forEach((h) => (h.bumpedThisTurn = false));
    this.comboCount = 0;
    this.wallBouncesThisTurn = 0;
    this.firstHitPending = true;
    this.launchElapsed = 0;
    this.phase = 'launching';
    musicManager.sfx('launch', hero.strikeArmed ? 1.15 : 1.0);
    this.spawnParticles(hero.x, hero.y, ELEMENT_META[hero.element].color, 14);
    this.snapDirty = true;
  }

  private addPop(x: number, y: number, text: string, color: string, scale = 1, sub?: string): void {
    this.pops.push({ x, y, vy: -52, text, sub, color, scale, life: 0.9, maxLife: 0.9 });
  }

  private spawnParticles(x: number, y: number, color: string, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 190;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.size = 2.5 + Math.random() * 4.5;
      p.color = color;
      p.life = 0.28 + Math.random() * 0.35;
      p.maxLife = p.life;
      spawned += 1;
    }
  }

  private spawnVfx(
    kind: VfxEntity['kind'],
    x: number,
    y: number,
    angle: number,
    scale: number,
    damage: number,
    element: ElementType
  ): void {
    const timeline: TimelineId =
      kind === 'cross_laser_gold' || kind === 'cross_laser_emerald'
        ? 'cross_laser_72f'
        : kind === 'sawblade_ring'
        ? 'sawblade_orbit_72f'
        : 'bump_burst_72f';
    this.vfxs.push({
      id: this.nextVfxId++,
      kind,
      x,
      y,
      angle,
      scale,
      frame: 0,
      timeline,
      hitEnemies: new Set(),
      damage,
      element,
    });
  }

  private spawnLootFountain(x: number, y: number, coins: number, orbs: number, chest: boolean): void {
    for (let i = 0; i < coins; i++) {
      const a = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.9;
      const sp = 120 + Math.random() * 160;
      this.loots.push({ kind: 'coin', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0, magnetized: false });
    }
    for (let i = 0; i < orbs; i++) {
      const a = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
      const sp = 100 + Math.random() * 140;
      this.loots.push({ kind: 'orb', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 0, magnetized: false });
    }
    if (chest) {
      this.loots.push({ kind: 'chest', x, y, vx: 0, vy: -180, life: 0, magnetized: false });
    }
  }

  private triggerBumpCombo(ally: BattleHeroActor, launcher: BattleHeroActor): void {
    ally.bumpedThisTurn = true;
    this.totalBumpCombos += 1;
    this.comboCount += 1;
    this.maxCombo = Math.max(this.maxCombo, this.comboCount);
    musicManager.sfx('bump', 1 + Math.min(0.6, this.comboCount * 0.06));
    const dmgBase = Math.round(ally.atk * (1.2 + this.mods.bumpDamagePct) * (launcher.strikeArmed ? 1.45 : 1));

    if (ally.bumpType === 'cross_laser_gold' || ally.bumpType === 'cross_laser_emerald') {
      musicManager.sfx('laser', 1.0);
      this.spawnVfx(ally.bumpType, ally.x, ally.y, 0, 1 + this.mods.laserWidthPct, dmgBase, ally.element);
      this.spawnVfx(ally.bumpType, ally.x, ally.y, Math.PI * 0.5, 1 + this.mods.laserWidthPct, dmgBase, ally.element);
      this.trauma = Math.min(1, this.trauma + 0.35);
    } else if (ally.bumpType === 'sawblade_ring') {
      musicManager.sfx('saw', 1.0);
      const count = 1 + this.mods.sawbladeBonusCount;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        this.spawnVfx('sawblade_ring', ally.x + Math.cos(a) * (i === 0 ? 0 : 48), ally.y + Math.sin(a) * (i === 0 ? 0 : 48), 0, 1.0, Math.round(dmgBase * 0.85), ally.element);
      }
      this.trauma = Math.min(1, this.trauma + 0.25);
    } else if (ally.bumpType === 'homing_bolts') {
      const boltsCount = 4 + this.mods.homingExtraBolts;
      const alive = this.enemies.filter((e) => e.hp > 0);
      for (let i = 0; i < boltsCount && alive.length > 0; i++) {
        const t = alive[i % alive.length];
        const a = (i / boltsCount) * Math.PI * 2;
        this.bolts.push({
          x: ally.x,
          y: ally.y,
          vx: Math.cos(a) * 180,
          vy: Math.sin(a) * 180,
          targetId: t.id,
          damage: Math.round(dmgBase * 0.52),
          element: ally.element,
          life: 1.6,
        });
      }
    } else {
      // blast_nova
      const rScale = 1 + this.mods.novaRadiusPct;
      this.spawnVfx('fire_cloud', ally.x, ally.y, 0, rScale * 1.15, dmgBase * 1.2, ally.element);
      this.spawnVfx('star_burst', ally.x, ally.y, 0, rScale * 0.9, 0, ally.element);
      this.trauma = Math.min(1, this.trauma + 0.3);
    }

    // Chain Lightning card bonus
    if (this.mods.chainLightningDmg > 0) {
      const alive = this.enemies.filter((e) => e.hp > 0);
      if (alive.length > 0) {
        const target = alive[Math.floor(Math.random() * alive.length)];
        this.applyDamage(target, this.mods.chainLightningDmg, ally.element, false, false, false, 'ZAP');
      }
    }

    this.spawnParticles(ally.x, ally.y, '#fef08a', 14);
    this.snapDirty = true;
  }

  private applyDamage(
    enemy: BattleEnemyActor,
    rawDmg: number,
    attackerEl: ElementType,
    isWeakPoint: boolean,
    isCrit: boolean,
    showBurst: boolean,
    customSub?: string
  ): void {
    if (enemy.hp <= 0) return;
    let dmg = Math.max(1, Math.round(rawDmg));
    if (enemy.shield > 0) {
      const shieldBreak = Math.min(enemy.shield, Math.round(dmg * (1 + this.mods.pierceArmorBreak)));
      enemy.shield -= shieldBreak;
      dmg = Math.round(dmg * 0.55);
    }
    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.flashTimer = 0.065; // crisp 65ms white silhouette hit-flash!

    // Lifesteal
    if (this.mods.lifestealPct > 0) {
      this.teamHp = Math.min(this.teamMaxHp, this.teamHp + Math.round(dmg * this.mods.lifestealPct));
    }

    const mult = getElementMultiplier(attackerEl, enemy.element);
    const color = isWeakPoint ? '#fef08a' : mult > 1 ? '#fb923c' : isCrit ? '#facc15' : '#ffffff';
    const sub = customSub ?? (isWeakPoint ? 'MEGA CRIT!' : mult > 1 ? 'WEAK!' : mult < 1 ? 'RESIST' : undefined);
    this.addPop(
      enemy.x + (Math.random() - 0.5) * 28,
      enemy.y - enemy.radius * 0.65,
      dmg.toLocaleString(),
      color,
      isWeakPoint ? 1.45 : isCrit ? 1.2 : 1,
      sub
    );

    if (showBurst) {
      this.spawnVfx('star_burst', enemy.x, enemy.y, 0, isWeakPoint ? 0.95 : 0.58, 0, attackerEl);
    }

    if (isWeakPoint) {
      this.weakCrits += 1;
      this.hitstopTimer = 0.05; // crisp 3-frame hit-stop!
      this.trauma = Math.min(1, this.trauma + 0.45);
      musicManager.sfx('crit', 1.12);
      this.spawnParticles(enemy.x, enemy.y, '#fef08a', 22);
    } else {
      this.trauma = Math.min(1, this.trauma + 0.12);
    }

    // Check Phase 2 Enrage at 50% Boss HP!
    if (enemy.isBoss && !enemy.enrageTriggered && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
      enemy.enrageTriggered = true;
      enemy.enraged = true;
      this.enrageTriggeredThisWave = true;
      this.phase = 'cutscene_enrage';
      this.phaseTimer = 1.65;
      enemy.animFrame = 0;
      this.spawnLootFountain(enemy.x, enemy.y, 8, 2, false);
      musicManager.sfx('cutin', 0.85);
      this.trauma = 0.8;
      this.snapDirty = true;
    }

    // Check KO
    if (enemy.hp <= 0) {
      enemy.koTimer = 0.38;
      this.spawnVfx('fire_cloud', enemy.x, enemy.y, 0, enemy.isBoss ? 1.4 : 0.85, 0, attackerEl);
      this.spawnParticles(enemy.x, enemy.y, '#fb923c', enemy.isBoss ? 36 : 16);
      this.spawnLootFountain(enemy.x, enemy.y, enemy.isBoss ? 18 : 5, enemy.isBoss ? 4 : 0, enemy.isBoss);
      musicManager.sfx('crit', enemy.isBoss ? 0.72 : 1.0);
      if (enemy.isBoss) {
        this.phase = 'cutscene_defeat';
        this.phaseTimer = 2.05;
        this.hitstopTimer = 0.08;
        this.trauma = 1.0;
        musicManager.sfx('fanfare', 1.0);
      }
      this.snapDirty = true;
    }
  }

  private update(simDt: number, realDt: number): void {
    this.globalFrame += 1;

    // Decay shake & hit flashes in realDt
    this.trauma = Math.max(0, this.trauma - realDt * 2.4);
    for (const e of this.enemies) {
      if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - realDt);
      if (e.koTimer > 0) e.koTimer = Math.max(0, e.koTimer - realDt);
      if (e.telegraphTimer > 0) e.telegraphTimer = Math.max(0, e.telegraphTimer - realDt);
      if (e.isBoss && e.hp > 0) {
        e.weakAngle += realDt * (e.enraged ? 1.6 : 0.9);
      }
      e.animFrame += 1;
    }

    for (const h of this.heroes) {
      h.animFrame += 1;
      if (h.flashTimer > 0) h.flashTimer = Math.max(0, h.flashTimer - realDt);
    }

    // Update active anime Strike Shot cut-in banner (90 frames!)
    if (this.cutInHero) {
      this.cutInFrame += 1;
      reportActiveAnimFrame('strike_cutin_90f', this.cutInFrame);
      if (this.cutInFrame >= 90) {
        this.cutInHero = null;
        this.snapDirty = true;
      }
    }

    // Update particles & floating damage pops & loot drops even during hitstop/cutscenes
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= realDt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * realDt;
      p.y += p.vy * realDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const pop = this.pops[i];
      pop.life -= realDt;
      pop.y += pop.vy * realDt;
      pop.vy *= 0.92;
      if (pop.life <= 0) this.pops.splice(i, 1);
    }
    for (let i = this.loots.length - 1; i >= 0; i--) {
      const l = this.loots[i];
      l.life += realDt;
      if (l.life > 0.72) l.magnetized = true;
      if (l.magnetized) {
        const tx = l.kind === 'orb' ? 320 : 195;
        const ty = -10;
        const dx = tx - l.x;
        const dy = ty - l.y;
        const d = Math.hypot(dx, dy) || 1;
        l.x += (dx / d) * 620 * realDt;
        l.y += (dy / d) * 620 * realDt;
        if (l.y < 14) {
          musicManager.sfx('loot', 1 + Math.random() * 0.25);
          this.loots.splice(i, 1);
        }
      } else {
        l.vy += 420 * realDt;
        l.x += l.vx * realDt;
        l.y += l.vy * realDt;
        if (l.y > ARENA_H - WALL_PAD_BOT - 8) {
          l.y = ARENA_H - WALL_PAD_BOT - 8;
          l.vy *= -0.5;
          l.vx *= 0.75;
        }
      }
    }

    // Sim hit-stop pause
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
      return;
    }

    // Cutscene timers
    if (this.phase === 'cutscene_entrance' || this.phase === 'cutscene_enrage') {
      this.phaseTimer -= realDt;
      if (this.phase === 'cutscene_enrage') reportActiveAnimFrame('boss_enrage_84f', this.globalFrame);
      if (this.phaseTimer <= 0) {
        this.phase = 'aiming';
        this.snapDirty = true;
      }
      return;
    }
    if (this.phase === 'cutscene_defeat') {
      this.phaseTimer -= realDt;
      reportActiveAnimFrame('boss_defeat_96f', this.globalFrame);
      if (Math.random() < 0.22) {
        const bx = 195 + (Math.random() - 0.5) * 110;
        const by = 195 + (Math.random() - 0.5) * 80;
        this.spawnVfx('fire_cloud', bx, by, 0, 0.75, 0, 'fire');
        this.spawnParticles(bx, by, '#fef08a', 8);
      }
      if (this.phaseTimer <= 0) {
        this.finishWaveOrRun();
      }
      return;
    }

    // Update active VFX (cross lasers, sawblades, clouds!)
    for (let i = this.vfxs.length - 1; i >= 0; i--) {
      const v = this.vfxs[i];
      v.frame += 1;
      const pose = sampleTimeline(v.timeline, v.frame);
      if (v.kind === 'cross_laser_gold' || v.kind === 'cross_laser_emerald') {
        reportActiveAnimFrame('cross_laser_72f', v.frame);
      } else if (v.kind === 'sawblade_ring') {
        reportActiveAnimFrame('sawblade_orbit_72f', v.frame);
      }
      // Damage ticks during active frames
      if (v.damage > 0 && v.frame >= 4 && v.frame <= 36 && v.frame % 10 === 4) {
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          let hit = false;
          if (v.kind === 'cross_laser_gold' || v.kind === 'cross_laser_emerald') {
            const halfW = 24 * v.scale;
            if (Math.abs(v.angle) < 0.2) hit = Math.abs(e.y - v.y) <= e.radius + halfW;
            else hit = Math.abs(e.x - v.x) <= e.radius + halfW;
          } else if (v.kind === 'sawblade_ring' || v.kind === 'fire_cloud') {
            const r = (v.kind === 'sawblade_ring' ? 56 : 78) * v.scale;
            hit = Math.hypot(e.x - v.x, e.y - v.y) <= e.radius + r;
          }
          if (hit) {
            this.applyDamage(e, v.damage * 0.45, v.element, false, false, false);
          }
        }
      }
      if (v.frame >= pose.totalFrames) this.vfxs.splice(i, 1);
    }

    // Update homing bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= simDt;
      const target = this.enemies.find((e) => e.id === b.targetId && e.hp > 0) ?? this.enemies.find((e) => e.hp > 0);
      if (!target || b.life <= 0) {
        this.bolts.splice(i, 1);
        continue;
      }
      const dx = target.x - b.x;
      const dy = target.y - b.y;
      const d = Math.hypot(dx, dy) || 1;
      b.vx += ((dx / d) * 620 - b.vx) * Math.min(1, simDt * 10);
      b.vy += ((dy / d) * 620 - b.vy) * Math.min(1, simDt * 10);
      b.x += b.vx * simDt;
      b.y += b.vy * simDt;
      if (d <= target.radius + 10) {
        this.applyDamage(target, b.damage, b.element, false, false, true);
        this.bolts.splice(i, 1);
      }
    }

    // Telemetry during idle/aiming
    if (this.phase === 'aiming') {
      reportActiveAnimFrame(this.dragging ? 'aim_stretch_72f' : 'idle_72f', this.globalFrame);
      return;
    }

    // Active slingshot physics
    if (this.phase === 'launching') {
      this.launchElapsed += simDt;
      const hero = this.heroes[this.activeHeroIdx];
      reportActiveAnimFrame('launch_spin_72f', this.globalFrame);

      // Sub-step physics for crisp non-tunneling bounces
      const subSteps = 3;
      const dt = simDt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        hero.x += hero.vx * dt;
        hero.y += hero.vy * dt;

        // Cliff wall bounces
        const minX = WALL_PAD_X + hero.radius;
        const maxX = ARENA_W - WALL_PAD_X - hero.radius;
        const minY = WALL_PAD_TOP + hero.radius;
        const maxY = ARENA_H - WALL_PAD_BOT - hero.radius;
        let bounced = false;
        if (hero.x < minX) { hero.x = minX; hero.vx = Math.abs(hero.vx) * 0.94; bounced = true; }
        if (hero.x > maxX) { hero.x = maxX; hero.vx = -Math.abs(hero.vx) * 0.94; bounced = true; }
        if (hero.y < minY) { hero.y = minY; hero.vy = Math.abs(hero.vy) * 0.94; bounced = true; }
        if (hero.y > maxY) { hero.y = maxY; hero.vy = -Math.abs(hero.vy) * 0.94; bounced = true; }
        if (bounced) {
          this.wallBouncesThisTurn += 1;
          const speedBoost = 1 + this.mods.bouncePowerPct * 0.08;
          hero.vx *= speedBoost;
          hero.vy *= speedBoost;
          musicManager.sfx('bounce', 0.95 + Math.min(0.65, this.wallBouncesThisTurn * 0.08));
          this.spawnParticles(hero.x, hero.y, '#ffffff', 5);
        }

        // Ally Bump Combos!
        for (const ally of this.heroes) {
          if (ally.uid === hero.uid || ally.bumpedThisTurn) continue;
          const dist = Math.hypot(hero.x - ally.x, hero.y - ally.y);
          if (dist <= hero.radius + ally.radius + 4) {
            this.triggerBumpCombo(ally, hero);
          }
        }

        // Enemy collisions
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const dx = hero.x - e.x;
          const dy = hero.y - e.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= hero.radius + e.radius) {
            const nx = dx / (dist || 1);
            const ny = dy / (dist || 1);

            // Detect weak-point bullseye hit on Boss!
            let isWeakPoint = false;
            if (e.isBoss) {
              const wx = e.x + Math.cos(e.weakAngle) * (e.radius - 6);
              const wy = e.y + Math.sin(e.weakAngle) * (e.radius - 6);
              isWeakPoint = Math.hypot(hero.x - wx, hero.y - wy) <= 30;
            }
            const isCrit = Math.random() * 100 < hero.critPct + this.mods.critChance * 100;
            const dmg = calculateHitDamage({
              baseAtk: hero.atk,
              attackerEl: hero.element,
              defenderEl: e.element,
              isWeakPoint,
              isCrit,
              isBoss: e.isBoss,
              isFirstHit: this.firstHitPending,
              comboCount: this.comboCount,
              wallBounces: this.wallBouncesThisTurn,
              mods: this.mods,
              isStrikeShot: hero.strikeArmed,
            });
            this.firstHitPending = false;
            this.comboCount += 1;
            this.maxCombo = Math.max(this.maxCombo, this.comboCount);
            this.applyDamage(e, dmg, hero.element, isWeakPoint, isCrit, true);

            // Heavy knockback on minions
            if (!e.isBoss && hero.archetype === 'heavy') {
              const kb = 12 * (1 + this.mods.heavyKnockbackPct);
              e.x = Math.max(WALL_PAD_X + e.radius, Math.min(ARENA_W - WALL_PAD_X - e.radius, e.x - nx * kb));
              e.y = Math.max(WALL_PAD_TOP + e.radius, Math.min(ARENA_H - WALL_PAD_BOT - e.radius, e.y - ny * kb));
            }

            if (hero.archetype === 'pierce') {
              // Slice straight through! Slight speed drag only
              hero.vx *= 0.88;
              hero.vy *= 0.88;
              hero.x = e.x + nx * (e.radius + hero.radius + 1) * -0.15 + hero.vx * 0.016;
              hero.y = e.y + ny * (e.radius + hero.radius + 1) * -0.15 + hero.vy * 0.016;
            } else {
              // Crisp Reflect bounce
              const dot = hero.vx * nx + hero.vy * ny;
              if (dot < 0) {
                hero.vx = (hero.vx - 2 * dot * nx) * 0.96;
                hero.vy = (hero.vy - 2 * dot * ny) * 0.96;
              }
              hero.x = e.x + nx * (e.radius + hero.radius + 2);
              hero.y = e.y + ny * (e.radius + hero.radius + 2);
            }
            this.snapDirty = true;
          }
        }
      }

      // Afterimage ribbon trail (10 fading clones!)
      hero.trail.unshift({ x: hero.x, y: hero.y, alpha: 0.72 });
      if (hero.trail.length > 10) hero.trail.pop();
      for (const tr of hero.trail) tr.alpha *= 0.84;

      // Friction damping
      const drag = hero.archetype === 'pierce' ? 0.976 : 0.985;
      hero.vx *= Math.pow(drag, simDt * 60);
      hero.vy *= Math.pow(drag, simDt * 60);

      // End turn once slowed down or timeout
      if (Math.hypot(hero.vx, hero.vy) < 42 || this.launchElapsed > 3.6) {
        hero.vx = 0;
        hero.vy = 0;
        hero.trail = [];
        if (hero.strikeArmed) {
          hero.strikeArmed = false;
          hero.strikeCd = hero.strikeMaxCd;
        }
        this.checkWaveOrEnemyTurn();
      }
    }

    if (this.phase === 'enemy_turn') {
      this.phaseTimer -= realDt;
      if (this.phaseTimer <= 0) {
        this.advanceToNextHeroTurn();
      }
    }
  }

  private checkWaveOrEnemyTurn(): void {
    const alive = this.enemies.filter((e) => e.hp > 0);
    if (alive.length === 0) {
      if (this.phase !== 'cutscene_defeat') {
        this.finishWaveOrRun();
      }
      return;
    }

    // Check enemy countdown attacks!
    this.phase = 'enemy_turn';
    this.phaseTimer = 0.52;
    let totalEnemyDmg = 0;

    for (const e of alive) {
      e.countdown -= 1;
      if (e.countdown <= 0) {
        e.countdown = e.maxCountdown;
        e.telegraphTimer = 0.45;
        let hit = e.atk * (1 - this.mods.damageReducePct);
        if (e.isTotem) {
          // Healing totem restores nearby allies!
          const boss = alive.find((x) => x.isBoss);
          if (boss) boss.hp = Math.min(boss.maxHp, boss.hp + Math.round(boss.maxHp * 0.08));
          this.addPop(e.x, e.y - 24, '+HEAL', '#4ade80', 0.95);
          hit = 0;
        } else if (e.isBoss && this.run.gimmick === 'ice_trap') {
          const target = this.heroes[Math.floor(Math.random() * this.heroes.length)];
          if (Math.random() > this.mods.iceTrapResist) {
            target.frozenTapsLeft = 3;
            this.addPop(target.x, target.y - 24, 'FROZEN!', '#38bdf8', 1.0);
          }
          e.telegraphType = 'ice';
        } else if (e.isBoss && this.run.gimmick === 'void_laser') {
          e.telegraphType = 'laser';
          this.spawnVfx('cross_laser_emerald', e.x, e.y, 0, 0.9, 0, e.element);
          hit *= 1.25;
        } else if (e.isBoss && this.run.gimmick === 'poison_mist') {
          this.poisonActive = Math.random() > this.mods.poisonResist;
          e.telegraphType = 'poison';
        } else {
          e.telegraphType = 'nova';
          this.spawnVfx('fire_cloud', e.x, e.y, 0, 0.8, 0, e.element);
        }
        totalEnemyDmg += Math.round(hit);
      }
    }

    if (this.poisonActive) {
      totalEnemyDmg += Math.round(this.teamMaxHp * 0.045 * (1 - this.mods.poisonResist));
    }

    if (totalEnemyDmg > 0) {
      let rem = totalEnemyDmg;
      if (this.teamShield > 0) {
        const absorb = Math.min(this.teamShield, rem);
        this.teamShield -= absorb;
        rem -= absorb;
      }
      this.teamHp = Math.max(0, this.teamHp - rem);
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.addPop(195, 480, `-${totalEnemyDmg.toLocaleString()}`, '#f87171', 1.15);
      musicManager.sfx('crit', 0.65);
    }

    if (this.teamHp <= 0) {
      this.phase = 'defeat';
      this.snapDirty = true;
      this.onFinish({
        won: false,
        combos: this.totalBumpCombos,
        weakCrits: this.weakCrits,
        turns: this.turnCount,
        coins: 450,
        orbs: 0,
      });
      return;
    }

    if (this.mods.turnHealFlat > 0) {
      this.teamHp = Math.min(this.teamMaxHp, this.teamHp + this.mods.turnHealFlat);
    }
    this.snapDirty = true;
  }

  private advanceToNextHeroTurn(): void {
    this.turnCount += 1;
    // Lower Strike Shot cooldowns on all heroes
    for (const h of this.heroes) {
      if (h.strikeCd > 0) h.strikeCd -= 1;
    }
    this.activeHeroIdx = (this.activeHeroIdx + 1) % this.heroes.length;
    // Auto-skip if all frozen? No, let user tap frozen hero 3x to thaw!
    this.phase = 'aiming';
    this.snapDirty = true;
    this.emitSnapshot(true);
  }

  private finishWaveOrRun(): void {
    const alive = this.enemies.filter((e) => e.hp > 0);
    if (alive.length > 0 && this.phase !== 'cutscene_defeat') return;

    if (this.run.wave < this.run.maxWaves) {
      this.phase = 'wave_clear';
      this.snapDirty = true;
      this.emitSnapshot(true);
      this.onWaveClear();
      return;
    }

    const ch = CHAPTERS.find((c) => c.id === this.run.chapterId) ?? CHAPTERS[0];
    const diffMult = getDifficultyMultipliers(this.run.difficulty);
    const speedBonus = this.turnCount <= this.speedClearTarget ? 1.25 + this.mods.speedClearRewardPct : 1.0;
    const coins = Math.round(ch.baseCoins * diffMult.coins * (1 + this.mods.coinBonusPct) * speedBonus * (this.run.mode === 'spire' ? 1 + this.run.spireFloor * 0.25 : 1));
    const orbs = Math.round(ch.baseOrbs * diffMult.orbs) + this.mods.orbBonusFlat + (this.enrageTriggeredThisWave ? 2 : 0);

    this.phase = 'victory';
    this.snapDirty = true;
    this.emitSnapshot(true);
    this.onFinish({
      won: true,
      combos: this.totalBumpCombos,
      weakCrits: this.weakCrits,
      turns: this.turnCount,
      coins,
      orbs,
    });
  }

  private emitSnapshot(force: boolean): void {
    if (!force && !this.snapDirty) return;
    this.snapDirty = false;
    const boss = this.enemies.find((e) => e.isBoss);
    const cutInPose = this.cutInHero ? sampleTimeline('strike_cutin_90f', this.cutInFrame) : null;
    this.onSnapshot({
      phase: this.phase,
      cutsceneTitle: this.phase === 'cutscene_enrage' ? 'PHASE 2: ENRAGE!' : this.phase === 'cutscene_defeat' ? 'BOSS SHATTERED!' : this.run.bossName,
      cutsceneSubtitle: this.phase === 'cutscene_enrage' ? 'Bonus Loot Unlocked!' : this.phase === 'cutscene_defeat' ? 'Collecting Mythic Treasure...' : this.run.bossTitle,
      cutsceneBossIdx: this.run.bossSheetIndex,
      cutInHero: this.cutInHero && cutInPose
        ? {
            name: this.cutInHero.name,
            line: this.cutInHero.strikeLine,
            sheetIndex: this.cutInHero.sheetIndex,
            element: this.cutInHero.element,
            progress: cutInPose.progress,
          }
        : null,
      teamHp: Math.round(this.teamHp),
      teamMaxHp: Math.round(this.teamMaxHp),
      teamShield: Math.round(this.teamShield),
      bossHp: boss ? Math.round(boss.hp) : 0,
      bossMaxHp: boss ? Math.round(boss.maxHp) : 0,
      bossName: boss ? boss.name : this.run.bossName,
      bossElement: this.run.element,
      activeHeroIdx: this.activeHeroIdx,
      turnCount: this.turnCount,
      speedClearTarget: this.speedClearTarget,
      comboCount: this.comboCount,
      maxCombo: this.maxCombo,
      weakCrits: this.weakCrits,
      totalBumpCombos: this.totalBumpCombos,
      wave: this.run.wave,
      maxWaves: this.run.maxWaves,
      heroes: this.heroes.map((h) => ({
        uid: h.uid,
        sheetIndex: h.sheetIndex,
        name: h.name,
        element: h.element,
        strikeCd: h.strikeCd,
        strikeMaxCd: h.strikeMaxCd,
        strikeArmed: h.strikeArmed,
        frozenTapsLeft: h.frozenTapsLeft,
      })),
      turboActive: this.save.settings.turboMode && this.save.ownedGamepasses.includes('turbo_mode'),
      canSkipCutscene: this.phase.startsWith('cutscene_'),
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Directional screen shake from trauma^2
    if (this.trauma > 0.01) {
      const shake = this.trauma * this.trauma * 12;
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // 1. Arena Painted PNG Backdrop
    const bgImg = getLoadedImage(this.run.arenaAsset);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, ARENA_W, ARENA_H);
    } else {
      drawMissingAssetBadge(ctx, ASSET_MANIFEST[this.run.arenaAsset].src, 0, 0, ARENA_W, ARENA_H);
    }

    // Soft poison mist tint if active
    if (this.poisonActive) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    // 2. Tapered Red/Orange Slingshot Aim Arrow + 1 Wall-Bounce Preview Ray!
    if (this.phase === 'aiming' && this.dragging) {
      const hero = this.heroes[this.activeHeroIdx];
      const dx = this.dragStartX - this.dragCurX;
      const dy = this.dragStartY - this.dragCurY;
      const mag = Math.hypot(dx, dy);
      if (hero && mag > 14) {
        this.drawAimArrowAndBounce(ctx, hero.x, hero.y, dx / mag, dy / mag, Math.min(1, mag / 110));
      }
    }

    // 3. Draw Enemies & Bosses (with rotating weak-point bullseye!)
    for (const e of this.enemies) {
      if (e.hp <= 0 && e.koTimer <= 0) continue;
      this.drawEnemy(ctx, e);
    }

    // 4. Draw Hero Afterimage Ribbons & Chibi Battle Tokens
    for (let i = 0; i < this.heroes.length; i++) {
      this.drawHero(ctx, this.heroes[i], i === this.activeHeroIdx && this.phase === 'aiming');
    }

    // 5. Draw Additive VFX Sheet Layers (Cross-Lasers, Sawblades, Explosions, Star Bursts)
    this.drawVfxs(ctx);

    // 6. Draw Homing Bolts
    for (const b of this.bolts) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = ELEMENT_META[b.element].color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Pooled Particles
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 8. Loot Fountain Drops (using mythic_gear_sheet cells for Orbs & Chests!)
    for (const l of this.loots) {
      if (l.kind === 'coin') {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#1b162a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(l.x, l.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(l.x - 2, l.y - 2, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (l.kind === 'orb') {
        drawSheetCell(ctx, 'mythic_gear_sheet', 6, l.x - 12, l.y - 12, 24, 24);
      } else {
        drawSheetCell(ctx, 'mythic_gear_sheet', 7, l.x - 20, l.y - 20, 40, 40);
      }
    }

    // 9. Bold Outlined Damage Numbers & Tilted HIT! Combo Counter
    for (const pop of this.pops) {
      const a = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(pop.x, pop.y);
      ctx.scale(pop.scale, pop.scale);
      ctx.textAlign = 'center';
      ctx.font = '900 21px Outfit, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1b162a';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      if (pop.sub) {
        ctx.font = '900 10px Outfit, sans-serif';
        ctx.lineWidth = 3.5;
        ctx.strokeText(pop.sub, 0, -17);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(pop.sub, 0, -17);
      }
      ctx.restore();
    }

    if (this.comboCount >= 2 && (this.phase === 'launching' || this.phase === 'enemy_turn')) {
      ctx.save();
      ctx.translate(ARENA_W - 62, 124);
      ctx.rotate(-0.14);
      ctx.textAlign = 'center';
      ctx.font = '900 32px Outfit, sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#1b162a';
      ctx.strokeText(`${this.comboCount}`, 0, 0);
      ctx.fillStyle = '#fde047';
      ctx.fillText(`${this.comboCount}`, 0, 0);
      ctx.font = '900 13px Outfit, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeText('HIT!', 0, 16);
      ctx.fillStyle = '#fb923c';
      ctx.fillText('HIT!', 0, 16);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawAimArrowAndBounce(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    dx: number,
    dy: number,
    power: number
  ): void {
    const minX = WALL_PAD_X + 20;
    const maxX = ARENA_W - WALL_PAD_X - 20;
    const minY = WALL_PAD_TOP + 20;
    const maxY = ARENA_H - WALL_PAD_BOT - 20;

    // Ray-cast 1 wall bounce
    let tx = Infinity;
    let ty = Infinity;
    if (dx > 0.001) tx = (maxX - ox) / dx;
    else if (dx < -0.001) tx = (minX - ox) / dx;
    if (dy > 0.001) ty = (maxY - oy) / dy;
    else if (dy < -0.001) ty = (minY - oy) / dy;

    const hitT = Math.min(tx, ty);
    const arrowLen = Math.min(hitT, 95 + power * 185);
    const ex = ox + dx * arrowLen;
    const ey = oy + dy * arrowLen;
    const ang = Math.atan2(dy, dx);

    ctx.save();
    // Dashed 1-wall bounce preview
    if (hitT < 500) {
      const bx = ox + dx * hitT;
      const by = oy + dy * hitT;
      const rx = tx < ty ? -dx : dx;
      const ry = tx < ty ? dy : -dy;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + rx * 140, by + ry * 140);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Tapered vibrant red/orange arcade aim arrow
    ctx.translate(ox, oy);
    ctx.rotate(ang);
    const grad = ctx.createLinearGradient(0, 0, arrowLen, 0);
    grad.addColorStop(0, 'rgba(251, 146, 60, 0.88)');
    grad.addColorStop(0.65, '#f97316');
    grad.addColorStop(1, '#ef4444');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(14, -10);
    ctx.lineTo(arrowLen - 26, -15);
    ctx.lineTo(arrowLen - 28, -26);
    ctx.lineTo(arrowLen + 4, 0);
    ctx.lineTo(arrowLen - 28, 26);
    ctx.lineTo(arrowLen - 26, 15);
    ctx.lineTo(14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    void ex;
    void ey;
  }

  private drawHero(ctx: CanvasRenderingContext2D, h: BattleHeroActor, isActiveTurn: boolean): void {
    // Fading afterimage ribbons
    for (const tr of h.trail) {
      ctx.save();
      ctx.globalAlpha = tr.alpha * 0.45;
      drawSheetCell(ctx, 'heroes_battle_tokens_sheet', h.sheetIndex, tr.x - h.radius * 1.1, tr.y - h.radius * 1.1, h.radius * 2.2, h.radius * 2.2);
      ctx.restore();
    }

    const timeline: TimelineId =
      this.phase === 'launching' && isActiveTurn
        ? 'launch_spin_72f'
        : isActiveTurn && this.dragging
        ? 'aim_stretch_72f'
        : 'idle_72f';
    const pose = sampleTimeline(timeline, h.animFrame);

    ctx.save();
    ctx.translate(h.x + pose.offsetX, h.y + pose.offsetY);

    // Active turn glowing rune ring
    if (isActiveTurn) {
      ctx.strokeStyle = h.strikeArmed ? '#fde047' : '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 12, h.radius + 7, h.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground contact shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, h.radius * 0.72, h.radius * 0.9, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(pose.scaleX, pose.scaleY);
    if (this.phase === 'launching' && h.vx !== 0) ctx.rotate(pose.rotation * 0.25);

    const drawSize = h.radius * 2.8;
    drawSheetCell(ctx, 'heroes_battle_tokens_sheet', h.sheetIndex, -drawSize / 2, -drawSize / 2 - 5, drawSize, drawSize, h.flashTimer > 0);
    ctx.restore();

    // Ice trap crystal overlay (tap 3x to thaw!)
    if (h.frozenTapsLeft > 0) {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.globalAlpha = 0.72;
      drawSheetCell(ctx, 'vfx_sheet', 5, -34, -34, 68, 68);
      ctx.globalAlpha = 1;
      ctx.font = '900 12px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0c4a6e';
      ctx.strokeText(`TAP ${h.frozenTapsLeft}×`, 0, -24);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText(`TAP ${h.frozenTapsLeft}×`, 0, -24);
      ctx.restore();
    }

    // Crisp element badge with archetype arrow ring
    ctx.save();
    ctx.fillStyle = ELEMENT_META[h.element].color;
    ctx.strokeStyle = '#1b162a';
    ctx.lineWidth = 2.2;
    const bx = h.x + h.radius - 1;
    const by = h.y + h.radius - 3;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 9px Outfit, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = h.archetype === 'pierce' ? '⇄' : h.archetype === 'heavy' ? '★' : '↻';
    ctx.fillText(glyph, bx, by + 0.5);
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: BattleEnemyActor): void {
    const timeline: TimelineId =
      e.hp <= 0
        ? 'boss_defeat_96f'
        : e.enraged
        ? 'boss_charge_72f'
        : e.isBoss
        ? 'boss_hover_72f'
        : 'idle_72f';
    const pose = sampleTimeline(timeline, e.animFrame);

    ctx.save();
    ctx.translate(e.x + pose.offsetX, e.y + pose.offsetY);
    if (e.hp <= 0) ctx.globalAlpha = Math.max(0, e.koTimer / 0.38);

    // Enraged aura halo
    if (e.isBoss && e.enraged) {
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 10 + Math.sin(this.globalFrame * 0.25) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.scale(pose.scaleX, pose.scaleY);
    const sz = e.isBoss ? e.radius * 2.4 : e.radius * 2.25;
    drawSheetCell(ctx, 'enemies_bosses_sheet', e.sheetIndex, -sz / 2, -sz / 2, sz, sz, e.flashTimer > 0);
    ctx.restore();

    if (e.hp <= 0) return;

    // Rotating Weak-Point Bullseye on Bosses!
    if (e.isBoss) {
      const wx = e.x + Math.cos(e.weakAngle) * (e.radius - 6);
      const wy = e.y + Math.sin(e.weakAngle) * (e.radius - 6);
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(this.globalFrame * 0.08);
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Mini HP Bar + Element dot + Countdown timer (crisp arcade readability!)
    if (!e.isBoss) {
      const bw = 44;
      const bx = e.x - bw / 2;
      const by = e.y + e.radius + 4;
      ctx.fillStyle = '#1b162a';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      const ratio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = e.shield > 0 ? '#38bdf8' : ratio > 0.4 ? '#facc15' : '#ef4444';
      ctx.fillRect(bx, by, bw * ratio, 5);
    }

    // Bold turn countdown number next to enemy
    ctx.save();
    ctx.font = '900 18px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#1b162a';
    ctx.strokeText(`${e.countdown}`, e.x + e.radius - 2, e.y + e.radius - 2);
    ctx.fillStyle = e.countdown <= 1 ? '#f87171' : '#fef08a';
    ctx.fillText(`${e.countdown}`, e.x + e.radius - 2, e.y + e.radius - 2);
    ctx.restore();
  }

  private drawVfxs(ctx: CanvasRenderingContext2D): void {
    for (const v of this.vfxs) {
      const pose = sampleTimeline(v.timeline, v.frame);
      ctx.save();
      ctx.globalAlpha = pose.opacity;
      if (v.kind === 'cross_laser_gold' || v.kind === 'cross_laser_emerald') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(v.x, v.y);
        ctx.rotate(v.angle);
        const h = 58 * v.scale * pose.scaleY;
        const cellIdx = v.kind === 'cross_laser_gold' ? 0 : 1;
        drawSheetCell(ctx, 'vfx_sheet', cellIdx, -ARENA_W, -h / 2, ARENA_W * 2, h);
      } else if (v.kind === 'sawblade_ring') {
        ctx.translate(v.x, v.y);
        ctx.rotate(pose.rotation);
        const sz = 112 * v.scale * pose.scaleX;
        drawSheetCell(ctx, 'vfx_sheet', 2, -sz / 2, -sz / 2, sz, sz);
      } else {
        const cellIdx = v.kind === 'star_burst' ? 3 : v.kind === 'fire_cloud' ? 4 : v.kind === 'ice_shatter' ? 5 : v.kind === 'slash' ? 6 : 7;
        ctx.translate(v.x, v.y);
        ctx.rotate(v.angle);
        const sz = 128 * v.scale * pose.scaleX;
        drawSheetCell(ctx, 'vfx_sheet', cellIdx, -sz / 2, -sz / 2, sz, sz);
      }
      ctx.restore();
    }
  }
}
