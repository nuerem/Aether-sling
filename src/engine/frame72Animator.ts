/**
 * STRICT 72–96 FRAME ANIMATION ENGINE (ZERO animations below 70 frames!)
 * Drives crisp 4x2 / 4x1 keyframe PNG sheets with smooth anticipation, launch,
 * impact, hit-stop, overshoot, follow-through, and settle interpolation at 60 FPS.
 */

export type TimelineId =
  | 'idle_72f'
  | 'aim_stretch_72f'
  | 'launch_spin_72f'
  | 'bump_burst_72f'
  | 'strike_cutin_90f'
  | 'victory_cheer_72f'
  | 'boss_hover_72f'
  | 'boss_charge_72f'
  | 'boss_enrage_84f'
  | 'boss_defeat_96f'
  | 'cross_laser_72f'
  | 'sawblade_orbit_72f'
  | 'summon_mythic_90f'
  | 'fishing_cast_72f'
  | 'fishing_bite_72f'
  | 'fishing_reel_72f'
  | 'fishing_catch_72f';

export interface TimelineSpec {
  id: TimelineId;
  totalFrames: number; // Strictly >= 72!
  loop: boolean;
}

export const TIMELINES: Record<TimelineId, TimelineSpec> = {
  idle_72f: { id: 'idle_72f', totalFrames: 72, loop: true },
  aim_stretch_72f: { id: 'aim_stretch_72f', totalFrames: 72, loop: true },
  launch_spin_72f: { id: 'launch_spin_72f', totalFrames: 72, loop: true },
  bump_burst_72f: { id: 'bump_burst_72f', totalFrames: 72, loop: false },
  strike_cutin_90f: { id: 'strike_cutin_90f', totalFrames: 90, loop: false },
  victory_cheer_72f: { id: 'victory_cheer_72f', totalFrames: 72, loop: true },
  boss_hover_72f: { id: 'boss_hover_72f', totalFrames: 72, loop: true },
  boss_charge_72f: { id: 'boss_charge_72f', totalFrames: 72, loop: true },
  boss_enrage_84f: { id: 'boss_enrage_84f', totalFrames: 84, loop: false },
  boss_defeat_96f: { id: 'boss_defeat_96f', totalFrames: 96, loop: false },
  cross_laser_72f: { id: 'cross_laser_72f', totalFrames: 72, loop: false },
  sawblade_orbit_72f: { id: 'sawblade_orbit_72f', totalFrames: 72, loop: false },
  summon_mythic_90f: { id: 'summon_mythic_90f', totalFrames: 90, loop: false },
  fishing_cast_72f: { id: 'fishing_cast_72f', totalFrames: 72, loop: false },
  fishing_bite_72f: { id: 'fishing_bite_72f', totalFrames: 72, loop: true },
  fishing_reel_72f: { id: 'fishing_reel_72f', totalFrames: 72, loop: true },
  fishing_catch_72f: { id: 'fishing_catch_72f', totalFrames: 72, loop: false },
};

export interface FramePose {
  frame: number;
  totalFrames: number;
  progress: number; // 0..1
  scaleX: number;
  scaleY: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  glowAlpha: number;
  opacity: number;
  phase: 'anticipation' | 'launch' | 'impact' | 'overshoot' | 'settle';
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function sampleTimeline(id: TimelineId, rawFrame: number): FramePose {
  const spec = TIMELINES[id];
  const totalFrames = spec.totalFrames;
  const frame = spec.loop
    ? ((Math.floor(rawFrame) % totalFrames) + totalFrames) % totalFrames
    : Math.min(totalFrames - 1, Math.max(0, Math.floor(rawFrame)));
  const p = frame / Math.max(1, totalFrames - 1);
  const tau = p * Math.PI * 2;

  let scaleX = 1;
  let scaleY = 1;
  let offsetX = 0;
  let offsetY = 0;
  let rotation = 0;
  let glowAlpha = 0.25;
  let opacity = 1;
  let phase: FramePose['phase'] =
    p < 0.16 ? 'anticipation' : p < 0.34 ? 'launch' : p < 0.56 ? 'impact' : p < 0.78 ? 'overshoot' : 'settle';

  switch (id) {
    case 'idle_72f':
      scaleX = 1 + Math.sin(tau) * 0.032;
      scaleY = 1 - Math.sin(tau) * 0.036;
      offsetY = -Math.abs(Math.sin(tau * 0.5)) * 4;
      rotation = Math.sin(tau) * 0.03;
      glowAlpha = 0.2 + Math.sin(tau) * 0.12;
      break;
    case 'aim_stretch_72f':
      scaleX = 1.14 + Math.sin(tau * 2) * 0.04;
      scaleY = 0.86 - Math.sin(tau * 2) * 0.04;
      rotation = Math.sin(tau * 3) * 0.06;
      glowAlpha = 0.65 + Math.sin(tau * 2) * 0.25;
      break;
    case 'launch_spin_72f':
      scaleX = 1.2 + Math.sin(tau * 3) * 0.06;
      scaleY = 0.82 - Math.sin(tau * 3) * 0.04;
      rotation = tau * 2;
      glowAlpha = 0.85;
      break;
    case 'bump_burst_72f': {
      const pop = p < 0.18 ? p / 0.18 : 1 - (p - 0.18) / 0.82;
      scaleX = 0.4 + easeOutBack(Math.min(1, p * 3.2)) * 0.85;
      scaleY = scaleX;
      glowAlpha = Math.max(0, pop);
      opacity = p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3);
      break;
    }
    case 'strike_cutin_90f': {
      if (p < 0.18) {
        offsetX = (1 - easeOutBack(p / 0.18)) * 420;
      } else if (p > 0.82) {
        offsetX = -((p - 0.82) / 0.18) * 440;
      }
      glowAlpha = p > 0.15 && p < 0.8 ? 0.95 : 0.4;
      scaleX = p > 0.16 && p < 0.32 ? 1.06 : 1;
      scaleY = p > 0.16 && p < 0.32 ? 0.96 : 1;
      break;
    }
    case 'victory_cheer_72f':
      offsetY = -Math.abs(Math.sin(tau * 2)) * 14;
      scaleX = 1 + Math.cos(tau * 2) * 0.06;
      scaleY = 1 - Math.cos(tau * 2) * 0.06;
      rotation = Math.sin(tau * 2) * 0.08;
      glowAlpha = 0.55 + Math.sin(tau * 2) * 0.3;
      break;
    case 'boss_hover_72f':
      offsetY = Math.sin(tau) * 8;
      scaleX = 1 + Math.sin(tau) * 0.028;
      scaleY = 1 - Math.sin(tau) * 0.025;
      glowAlpha = 0.35 + Math.sin(tau) * 0.2;
      break;
    case 'boss_charge_72f':
      offsetX = Math.sin(tau * 6) * 3.5;
      scaleX = 0.92 + Math.sin(tau * 2) * 0.08;
      scaleY = 1.08 - Math.sin(tau * 2) * 0.08;
      glowAlpha = 0.75 + Math.sin(tau * 4) * 0.25;
      break;
    case 'boss_enrage_84f': {
      const surge = Math.sin(Math.min(1, p * 2) * Math.PI);
      scaleX = 1 + surge * 0.32;
      scaleY = 1 + surge * 0.32;
      offsetX = Math.sin(tau * 10) * 6 * (1 - p);
      glowAlpha = Math.max(0.3, surge);
      break;
    }
    case 'boss_defeat_96f':
      offsetX = Math.sin(tau * 12) * 8 * (1 - p);
      offsetY = p * 28;
      scaleX = Math.max(0.2, 1 - p * 0.65);
      scaleY = Math.max(0.2, 1 - p * 0.65);
      rotation = p * 0.55 * Math.sin(tau * 3);
      opacity = Math.max(0, 1 - Math.pow(p, 1.5));
      glowAlpha = 1 - p * 0.4;
      break;
    case 'cross_laser_72f': {
      const width = p < 0.14 ? p / 0.14 : p < 0.65 ? 1 + Math.sin(tau * 6) * 0.12 : (1 - p) / 0.35;
      scaleX = 1;
      scaleY = Math.max(0.05, width);
      glowAlpha = Math.max(0, p < 0.7 ? 1 : (1 - p) / 0.3);
      opacity = Math.max(0, p < 0.75 ? 1 : (1 - p) / 0.25);
      break;
    }
    case 'sawblade_orbit_72f':
      rotation = tau * 4;
      scaleX = p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1;
      scaleY = scaleX;
      glowAlpha = 0.85;
      opacity = p > 0.82 ? Math.max(0, (1 - p) / 0.18) : 1;
      break;
    case 'summon_mythic_90f':
      rotation = tau * 1.5;
      scaleX = easeOutBack(Math.min(1, p * 2.2));
      scaleY = scaleX;
      glowAlpha = p < 0.5 ? 0.5 + p : 1 - (p - 0.5) * 0.8;
      break;
    case 'fishing_cast_72f':
      rotation = p < 0.25 ? -0.45 * (p / 0.25) : -0.45 + 1.15 * Math.sin(((p - 0.25) / 0.75) * Math.PI * 0.5);
      offsetY = p < 0.3 ? -12 * (p / 0.3) : 6 * Math.sin((p - 0.3) * Math.PI);
      break;
    case 'fishing_bite_72f':
      offsetY = Math.sin(tau * 4) * 7;
      rotation = Math.sin(tau * 5) * 0.12;
      glowAlpha = 0.9;
      break;
    case 'fishing_reel_72f':
      offsetX = Math.sin(tau * 6) * 3;
      rotation = Math.sin(tau * 3) * 0.18;
      scaleX = 1 + Math.sin(tau * 4) * 0.05;
      scaleY = 1 - Math.sin(tau * 4) * 0.05;
      break;
    case 'fishing_catch_72f':
      offsetY = -Math.sin(Math.min(1, p * 1.5) * Math.PI) * 38;
      scaleX = easeOutBack(Math.min(1, p * 2.4));
      scaleY = scaleX;
      glowAlpha = 0.95 * (1 - p * 0.3);
      break;
  }

  return { frame, totalFrames, progress: p, scaleX, scaleY, offsetX, offsetY, rotation, glowAlpha, opacity, phase };
}

/** Shared global clock tracker for Settings' live "Anim Frame Counter" HUD badge */
let activeTelemetry = { timeline: 'idle_72f' as TimelineId, frame: 0, totalFrames: 72 };
export function reportActiveAnimFrame(timeline: TimelineId, frame: number): void {
  const spec = TIMELINES[timeline];
  activeTelemetry = {
    timeline,
    frame: ((Math.floor(frame) % spec.totalFrames) + spec.totalFrames) % spec.totalFrames,
    totalFrames: spec.totalFrames,
  };
}
export function getActiveAnimTelemetry(): { timeline: TimelineId; frame: number; totalFrames: number } {
  return activeTelemetry;
}
