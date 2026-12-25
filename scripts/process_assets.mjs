import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public/assets');
const TMP = path.resolve('.tmp_assets');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

function convert(args) {
  execFileSync('convert', args, { stdio: 'inherit' });
}

function writeSvgFile(name, svg, w, h) {
  fs.writeFileSync(path.join(TMP, `${name}.svg`), svg, 'utf8');
  return { name, w, h };
}

// Color-graded base arenas from arena_ice.png (skipping already-generated ones? Always quick to regenerate!)
const arenaIcePath = path.join(OUT, 'arena_ice.png');
function buildArenaBase(name, modulate, tint, tintAmt) {
  console.log(`Building arena base: ${name}_base.png...`);
  convert([
    arenaIcePath,
    '-modulate', modulate,
    '-fill', tint,
    '-colorize', tintAmt,
    '-sigmoidal-contrast', '3x50%',
    path.join(TMP, `${name}_base.png`),
  ]);
}

buildArenaBase('arena_void', '76,138,148', '#4b1d7a', '30%');
buildArenaBase('arena_fire', '82,155,48', '#7c1f10', '28%');
buildArenaBase('arena_wind', '100,130,176', '#1f7a53', '20%');
buildArenaBase('arena_astral', '86,125,126', '#1e3a8a', '28%');

const manifest = [];

manifest.push(writeSvgFile('arena_void_ov', `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1376" viewBox="0 0 768 1376">
  <defs>
    <radialGradient id="vg" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#c084fc" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#1e1038" stop-opacity="0.48"/>
    </radialGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="768" height="1376" fill="url(#vg)"/>
  <g opacity="0.34" stroke="#e879f9" fill="none" stroke-width="4" filter="url(#glow)">
    <ellipse cx="384" cy="690" rx="200" ry="260"/>
    <ellipse cx="384" cy="690" rx="145" ry="190" stroke-dasharray="18 12"/>
    <polygon points="384,495 505,785 263,785" stroke-width="3"/>
    <polygon points="384,885 505,595 263,595" stroke-width="3"/>
  </g>
  <g fill="#d946ef" stroke="#1b102e" stroke-width="4" opacity="0.9">
    <polygon points="108,350 142,295 162,368 124,395"/>
    <polygon points="658,410 622,348 606,426 644,450"/>
    <polygon points="102,880 140,828 158,906 122,930"/>
    <polygon points="664,890 628,832 612,916 648,938"/>
  </g>
  <g fill="#f5d0fe" opacity="0.82">
    <circle cx="215" cy="410" r="5"/><circle cx="570" cy="520" r="4"/><circle cx="195" cy="790" r="4"/><circle cx="585" cy="840" r="6"/>
    <circle cx="384" cy="340" r="5"/><circle cx="330" cy="960" r="4"/><circle cx="490" cy="670" r="3"/>
  </g>
</svg>`, 768, 1376));

manifest.push(writeSvgFile('arena_fire_ov', `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1376" viewBox="0 0 768 1376">
  <defs>
    <radialGradient id="fg" cx="50%" cy="55%" r="58%">
      <stop offset="0%" stop-color="#fb923c" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#431407" stop-opacity="0.45"/>
    </radialGradient>
    <filter id="fglow"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="768" height="1376" fill="url(#fg)"/>
  <g fill="none" stroke="#f97316" stroke-width="6" stroke-linecap="round" opacity="0.7" filter="url(#fglow)">
    <path d="M115,470 Q210,515 265,485 T340,565"/>
    <path d="M655,610 Q560,640 520,605 T465,695"/>
    <path d="M135,890 Q245,845 315,910 T420,865"/>
  </g>
  <g fill="none" stroke="#fde047" stroke-width="2.5" stroke-linecap="round" opacity="0.88">
    <path d="M115,470 Q210,515 265,485 T340,565"/>
    <path d="M655,610 Q560,640 520,605 T465,695"/>
    <path d="M135,890 Q245,845 315,910 T420,865"/>
  </g>
  <g fill="#fb923c" stroke="#2c0b05" stroke-width="4" opacity="0.92">
    <polygon points="108,520 144,458 164,538 124,565"/>
    <polygon points="658,760 622,702 606,782 644,804"/>
  </g>
  <g fill="#fef08a" opacity="0.86">
    <circle cx="235" cy="360" r="5"/><circle cx="520" cy="430" r="4"/><circle cx="320" cy="770" r="4"/><circle cx="545" cy="915" r="5"/>
  </g>
</svg>`, 768, 1376));

manifest.push(writeSvgFile('arena_wind_ov', `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1376" viewBox="0 0 768 1376">
  <defs>
    <radialGradient id="wg" cx="50%" cy="40%" r="58%">
      <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#064e3b" stop-opacity="0.24"/>
    </radialGradient>
  </defs>
  <rect width="768" height="1376" fill="url(#wg)"/>
  <g fill="none" stroke="#ecfdf5" stroke-width="5" stroke-linecap="round" opacity="0.48">
    <path d="M160,420 Q340,360 560,430"/>
    <path d="M200,760 Q400,700 600,780"/>
    <path d="M150,920 Q310,875 495,935"/>
  </g>
  <g fill="#a7f3d0" stroke="#065f46" stroke-width="2" opacity="0.9">
    <ellipse cx="220" cy="460" rx="10" ry="5" transform="rotate(-24 220 460)"/>
    <ellipse cx="555" cy="545" rx="11" ry="5" transform="rotate(28 555 545)"/>
    <ellipse cx="265" cy="835" rx="9" ry="4" transform="rotate(15 265 835)"/>
    <ellipse cx="520" cy="910" rx="10" ry="5" transform="rotate(-32 520 910)"/>
  </g>
</svg>`, 768, 1376));

manifest.push(writeSvgFile('arena_astral_ov', `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1376" viewBox="0 0 768 1376">
  <defs>
    <radialGradient id="ag" cx="50%" cy="48%" r="55%">
      <stop offset="0%" stop-color="#fde68a" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0.40"/>
    </radialGradient>
    <filter id="aglow"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="768" height="1376" fill="url(#ag)"/>
  <g opacity="0.48" stroke="#fde047" fill="none" stroke-width="4" filter="url(#aglow)">
    <ellipse cx="384" cy="690" rx="215" ry="280"/>
    <ellipse cx="384" cy="690" rx="165" ry="215" stroke-dasharray="10 10"/>
    <line x1="169" y1="690" x2="599" y2="690" stroke-width="2" opacity="0.65"/>
    <line x1="384" y1="410" x2="384" y2="970" stroke-width="2" opacity="0.65"/>
  </g>
  <g fill="#fef08a" stroke="#713f12" stroke-width="2">
    <polygon points="210,360 218,382 242,382 222,396 230,418 210,404 190,418 198,396 178,382 202,382"/>
    <polygon points="565,450 571,466 588,466 574,476 580,492 565,482 550,492 556,476 542,466 559,466"/>
    <polygon points="540,860 546,876 562,876 549,886 554,902 540,892 526,902 531,886 518,876 534,876"/>
  </g>
</svg>`, 768, 1376));

manifest.push(writeSvgFile('vfx_sheet', `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 1024 512">
  <defs>
    <linearGradient id="goldBeam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f59e0b" stop-opacity="0"/>
      <stop offset="22%" stop-color="#fbbf24" stop-opacity="0.96"/>
      <stop offset="42%" stop-color="#fef08a"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="58%" stop-color="#fef08a"/>
      <stop offset="78%" stop-color="#fbbf24" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="emBeam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0"/>
      <stop offset="20%" stop-color="#22c55e" stop-opacity="0.96"/>
      <stop offset="42%" stop-color="#bbf7d0"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="58%" stop-color="#bbf7d0"/>
      <stop offset="80%" stop-color="#22c55e" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="fireCloud" cx="50%" cy="48%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="30%" stop-color="#fef08a"/>
      <stop offset="62%" stop-color="#f97316"/>
      <stop offset="92%" stop-color="#dc2626"/>
      <stop offset="100%" stop-color="#7f1d1d" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="starBurst" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#fef08a"/>
      <stop offset="85%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#ea580c"/>
    </radialGradient>
    <radialGradient id="summonRing" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#fbbf24" stop-opacity="0.5"/>
      <stop offset="80%" stop-color="#fde047" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#d97706" stop-opacity="0"/>
    </radialGradient>
    <filter id="softGlow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g transform="translate(0,0)">
    <rect x="16" y="72" width="224" height="112" rx="56" fill="url(#goldBeam)" filter="url(#softGlow)"/>
    <rect x="20" y="106" width="216" height="44" rx="22" fill="#fef9c3"/>
    <rect x="22" y="118" width="212" height="20" rx="10" fill="#ffffff"/>
    <g fill="#ffffff" opacity="0.95">
      <polygon points="56,92 64,108 82,110 66,118 70,136 56,124 42,136 46,118 30,110 48,108" transform="scale(0.6) translate(40,65)"/>
      <polygon points="184,126 192,142 210,144 194,152 198,170 184,158 170,170 174,152 158,144 176,142" transform="scale(0.6) translate(120,105)"/>
    </g>
  </g>
  <g transform="translate(256,0)">
    <rect x="16" y="72" width="224" height="112" rx="56" fill="url(#emBeam)" filter="url(#softGlow)"/>
    <rect x="20" y="104" width="216" height="48" rx="24" fill="#86efac"/>
    <rect x="22" y="116" width="212" height="24" rx="12" fill="#ffffff"/>
    <path d="M24,100 Q80,84 128,106 T232,102" fill="none" stroke="#4ade80" stroke-width="5" opacity="0.88"/>
    <path d="M24,156 Q80,172 128,150 T232,156" fill="none" stroke="#4ade80" stroke-width="5" opacity="0.88"/>
  </g>
  <g transform="translate(512,0)">
    <circle cx="128" cy="128" r="96" fill="none" stroke="#22c55e" stroke-width="18" opacity="0.45" filter="url(#softGlow)"/>
    <g transform="translate(128,128)">
      ${Array.from({ length: 14 }, (_, i) => {
        const a = (i * 360) / 14;
        return `<polygon points="0,-96 22,-72 -6,-62" fill="#4ade80" stroke="#064e3b" stroke-width="4" transform="rotate(${a})"/>`;
      }).join('')}
      <circle r="68" fill="#86efac" stroke="#064e3b" stroke-width="5"/>
      <circle r="52" fill="#ecfdf5" stroke="#16a34a" stroke-width="5"/>
      <circle r="34" fill="none" stroke="#15803d" stroke-width="5" stroke-dasharray="14 8"/>
      <circle r="18" fill="#22c55e" stroke="#064e3b" stroke-width="4"/>
    </g>
  </g>
  <g transform="translate(768,0)">
    <g transform="translate(128,128)">
      <polygon points="0,-104 22,-36 92,-64 42,-8 102,26 30,30 48,98 -4,44 -56,96 -34,26 -102,16 -38,-18 -78,-78 -16,-36" fill="#f97316" stroke="#1b162a" stroke-width="6" stroke-linejoin="round"/>
      <polygon points="0,-78 16,-24 68,-44 30,-4 76,20 20,24 34,72 -2,32 -40,70 -24,20 -76,12 -26,-12 -56,-56 -12,-24" fill="url(#starBurst)" stroke="#7c2d12" stroke-width="3" stroke-linejoin="round"/>
      <circle r="22" fill="#ffffff"/>
    </g>
  </g>
  <g transform="translate(0,256)">
    <g transform="translate(128,128)">
      <path d="M-78,24 C-102,-8 -74,-58 -36,-50 C-26,-92 38,-96 52,-54 C96,-58 112,-2 78,24 C96,68 42,96 6,72 C-28,98 -88,74 -78,24 Z" fill="url(#fireCloud)" stroke="#450a0a" stroke-width="6" stroke-linejoin="round"/>
      <circle cx="-18" cy="-12" r="34" fill="#fef08a"/>
      <circle cx="24" cy="6" r="26" fill="#fff7ed"/>
      <circle cx="-8" cy="20" r="18" fill="#ffffff"/>
    </g>
  </g>
  <g transform="translate(256,256)">
    <g transform="translate(128,128)">
      <polygon points="0,-96 26,-28 84,-68 38,-6 98,18 32,36 58,92 0,48 -56,92 -34,30 -96,12 -36,-14 -82,-64 -24,-26" fill="#38bdf8" stroke="#0c4a6e" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="-4,-66 18,-14 54,-40 24,2 62,18 18,28 32,64 -2,32 -36,64 -20,18 -64,6 -22,-10 -52,-42 -14,-16" fill="#bae6fd" stroke="#ffffff" stroke-width="3"/>
      <polygon points="-16,-40 16,-40 28,0 0,32 -28,0" fill="#e0f2fe" opacity="0.95"/>
    </g>
  </g>
  <g transform="translate(512,256)">
    <g transform="translate(128,128) rotate(-32)">
      <path d="M-110,16 Q0,-64 110,-12 Q24,-8 -110,16 Z" fill="#ef4444" stroke="#450a0a" stroke-width="5"/>
      <path d="M-104,10 Q0,-46 106,-10 Q18,-12 -104,10 Z" fill="#fca5a5"/>
      <path d="M-92,4 Q0,-30 94,-8 Q10,-12 -92,4 Z" fill="#ffffff"/>
      <line x1="-88" y1="36" x2="88" y2="28" stroke="#fecaca" stroke-width="6" stroke-linecap="round"/>
      <line x1="-68" y1="-48" x2="72" y2="-40" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/>
    </g>
  </g>
  <g transform="translate(768,256)">
    <g transform="translate(128,128)">
      <circle r="96" fill="url(#summonRing)"/>
      <circle r="86" fill="none" stroke="#fef08a" stroke-width="8" stroke-dasharray="18 8"/>
      <circle r="72" fill="none" stroke="#b45309" stroke-width="4"/>
      <polygon points="0,-70 60,35 -60,35" fill="none" stroke="#ffffff" stroke-width="4"/>
      <polygon points="0,70 60,-35 -60,-35" fill="none" stroke="#fef08a" stroke-width="4"/>
      <circle r="40" fill="none" stroke="#ffffff" stroke-width="4"/>
      <polygon points="0,-24 7,-7 24,0 7,7 0,24 -7,7 -24,0 -7,-7" fill="#ffffff" stroke="#b45309" stroke-width="2"/>
    </g>
  </g>
</svg>`, 1024, 512));

manifest.push(writeSvgFile('mythic_gear_sheet', `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 1024 512">
  <defs>
    <linearGradient id="bladeG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
    <linearGradient id="goldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient>
    <linearGradient id="rubyG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fecaca"/><stop offset="45%" stop-color="#ef4444"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient>
    <linearGradient id="orbG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f472b6"/><stop offset="30%" stop-color="#fde047"/><stop offset="62%" stop-color="#4ade80"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>
    <linearGradient id="armG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c4b5fd"/><stop offset="50%" stop-color="#6d28d9"/><stop offset="100%" stop-color="#2e1065"/></linearGradient>
  </defs>
  <g transform="translate(128,128) rotate(38)">
    <polygon points="0,-102 22,-58 18,34 -18,34 -22,-58" fill="url(#bladeG)" stroke="#1b162a" stroke-width="7" stroke-linejoin="round"/>
    <line x1="0" y1="-90" x2="0" y2="28" stroke="#e0f2fe" stroke-width="5"/>
    <path d="M-46,34 L46,34 L38,54 L-38,54 Z" fill="url(#goldG)" stroke="#1b162a" stroke-width="7" stroke-linejoin="round"/>
    <circle cx="0" cy="44" r="10" fill="#ef4444" stroke="#1b162a" stroke-width="4"/>
    <rect x="-12" y="54" width="24" height="36" rx="6" fill="#7c2d12" stroke="#1b162a" stroke-width="7"/>
    <circle cx="0" cy="96" r="14" fill="url(#goldG)" stroke="#1b162a" stroke-width="6"/>
  </g>
  <g transform="translate(384,128)">
    <path d="M-74,-52 L-38,-82 L0,-56 L38,-82 L74,-52 L64,12 L48,76 L0,96 L-48,76 L-64,12 Z" fill="url(#armG)" stroke="#1b162a" stroke-width="7" stroke-linejoin="round"/>
    <path d="M-78,-50 Q-94,-16 -62,6 L-42,-14 L-44,-54 Z" fill="url(#goldG)" stroke="#1b162a" stroke-width="6"/>
    <path d="M78,-50 Q94,-16 62,6 L42,-14 L44,-54 Z" fill="url(#goldG)" stroke="#1b162a" stroke-width="6"/>
    <polygon points="0,-24 22,0 0,34 -22,0" fill="#38bdf8" stroke="#1b162a" stroke-width="6"/>
    <path d="M-36,42 L0,62 L36,42" fill="none" stroke="#fde047" stroke-width="7" stroke-linecap="round"/>
  </g>
  <g transform="translate(640,128)">
    <path d="M-74,48 L-66,-36 L-28,-8 L0,-68 L28,-8 L66,-36 L74,48 Z" fill="url(#goldG)" stroke="#1b162a" stroke-width="7" stroke-linejoin="round"/>
    <rect x="-78" y="36" width="156" height="32" rx="10" fill="#b45309" stroke="#1b162a" stroke-width="7"/>
    <circle cx="0" cy="-10" r="16" fill="url(#rubyG)" stroke="#1b162a" stroke-width="5"/>
    <circle cx="-40" cy="52" r="9" fill="#38bdf8" stroke="#1b162a" stroke-width="4"/>
    <circle cx="0" cy="52" r="10" fill="#4ade80" stroke="#1b162a" stroke-width="4"/>
    <circle cx="40" cy="52" r="9" fill="#f472b6" stroke="#1b162a" stroke-width="4"/>
    <circle cx="-6" cy="-16" r="5" fill="#ffffff"/>
  </g>
  <g transform="translate(896,128)">
    <ellipse cx="0" cy="0" rx="88" ry="30" fill="none" stroke="url(#goldG)" stroke-width="10" transform="rotate(-24)"/>
    <circle r="58" fill="#38bdf8" stroke="#1b162a" stroke-width="7"/>
    <circle cx="-16" cy="-18" r="24" fill="#bae6fd"/>
    <circle cx="-22" cy="-24" r="9" fill="#ffffff"/>
    <ellipse cx="0" cy="0" rx="88" ry="30" fill="none" stroke="#fef08a" stroke-width="6" transform="rotate(28)"/>
    <polygon points="0,-84 10,-68 0,-52 -10,-68" fill="#fde047" stroke="#1b162a" stroke-width="4"/>
  </g>
  <g transform="translate(128,384)">
    <path d="M-38,-78 L26,-78 L34,14 L84,40 Q94,68 72,82 L-62,82 Q-76,66 -62,42 L-42,16 Z" fill="#10b981" stroke="#1b162a" stroke-width="7" stroke-linejoin="round"/>
    <path d="M-46,-78 L34,-78 L36,-48 L-48,-48 Z" fill="url(#goldG)" stroke="#1b162a" stroke-width="7"/>
    <path d="M-56,74 L74,74 L72,86 L-58,86 Z" fill="#3f2e21" stroke="#1b162a" stroke-width="5"/>
    <path d="M-34,-26 L-82,-54 L-52,-14 L-84,-16 L-44,8 Z" fill="#fef9c3" stroke="#1b162a" stroke-width="5" stroke-linejoin="round"/>
  </g>
  <g transform="translate(384,384)">
    <ellipse cx="0" cy="24" rx="64" ry="52" fill="none" stroke="url(#goldG)" stroke-width="26"/>
    <ellipse cx="0" cy="24" rx="64" ry="52" fill="none" stroke="#1b162a" stroke-width="6"/>
    <ellipse cx="0" cy="24" rx="38" ry="26" fill="none" stroke="#1b162a" stroke-width="6"/>
    <polygon points="0,-82 36,-40 0,-10 -36,-40" fill="url(#rubyG)" stroke="#1b162a" stroke-width="7" stroke-linejoin="round"/>
    <polygon points="0,-68 18,-40 0,-26 -18,-40" fill="#fca5a5"/>
    <circle cx="-10" cy="-50" r="6" fill="#ffffff"/>
  </g>
  <g transform="translate(640,384)">
    <circle r="76" fill="url(#orbG)" stroke="#1b162a" stroke-width="8"/>
    <circle cx="-22" cy="-24" r="24" fill="#ffffff" opacity="0.65"/>
    <circle cx="-28" cy="-30" r="10" fill="#ffffff"/>
    <polygon points="28,16 34,30 48,34 34,40 28,54 22,40 8,34 22,30" fill="#ffffff" opacity="0.9"/>
  </g>
  <g transform="translate(896,384)">
    <path d="M-78,-12 Q0,-86 78,-12 Z" fill="#991b1b" stroke="#1b162a" stroke-width="7"/>
    <rect x="-80" y="-16" width="160" height="86" rx="14" fill="#b91c1c" stroke="#1b162a" stroke-width="7"/>
    <rect x="-84" y="-22" width="168" height="24" rx="6" fill="url(#goldG)" stroke="#1b162a" stroke-width="6"/>
    <rect x="-66" y="-50" width="22" height="122" rx="4" fill="url(#goldG)" stroke="#1b162a" stroke-width="5"/>
    <rect x="44" y="-50" width="22" height="122" rx="4" fill="url(#goldG)" stroke="#1b162a" stroke-width="5"/>
    <rect x="-20" y="-28" width="40" height="44" rx="8" fill="#fef08a" stroke="#1b162a" stroke-width="6"/>
    <circle cx="0" cy="-6" r="8" fill="#1b162a"/>
  </g>
</svg>`, 1024, 512));

manifest.push(writeSvgFile('fish_sheet', `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="256" viewBox="0 0 1024 256">
  <defs>
    <linearGradient id="greenF" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#86efac"/><stop offset="55%" stop-color="#22c55e"/><stop offset="100%" stop-color="#dcfce7"/></linearGradient>
    <linearGradient id="koiF" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb7185"/><stop offset="50%" stop-color="#fff7ed"/><stop offset="100%" stop-color="#f97316"/></linearGradient>
    <linearGradient id="marlinF" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1d4ed8"/><stop offset="55%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#e0f2fe"/></linearGradient>
    <linearGradient id="levF" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
  </defs>
  <g transform="translate(128,128)">
    <polygon points="58,0 102,-38 92,0 102,38" fill="#16a34a" stroke="#1b162a" stroke-width="6" stroke-linejoin="round"/>
    <path d="M-28,-38 Q12,-66 44,-26" fill="#4ade80" stroke="#1b162a" stroke-width="6"/>
    <ellipse cx="-6" cy="0" rx="74" ry="42" fill="url(#greenF)" stroke="#1b162a" stroke-width="7"/>
    <path d="M-12,18 Q18,28 36,12" fill="none" stroke="#166534" stroke-width="5" stroke-linecap="round"/>
    <circle cx="-42" cy="-8" r="11" fill="#ffffff" stroke="#1b162a" stroke-width="4"/>
    <circle cx="-46" cy="-8" r="6" fill="#1b162a"/><circle cx="-48" cy="-10" r="2.5" fill="#ffffff"/>
    <path d="M-76,8 Q-64,18 -54,10" fill="none" stroke="#1b162a" stroke-width="4" stroke-linecap="round"/>
  </g>
  <g transform="translate(384,128)">
    <path d="M54,-8 Q106,-54 102,0 Q106,54 54,8 Z" fill="#f97316" stroke="#1b162a" stroke-width="6" stroke-linejoin="round"/>
    <path d="M-26,-40 Q20,-74 52,-22" fill="#fb7185" stroke="#1b162a" stroke-width="6"/>
    <ellipse cx="-6" cy="0" rx="78" ry="46" fill="url(#koiF)" stroke="#1b162a" stroke-width="7"/>
    <ellipse cx="-2" cy="-16" rx="22" ry="14" fill="#ef4444" opacity="0.85"/>
    <ellipse cx="30" cy="14" rx="18" ry="12" fill="#f97316" opacity="0.9"/>
    <circle cx="-48" cy="-6" r="11" fill="#ffffff" stroke="#1b162a" stroke-width="4"/>
    <circle cx="-52" cy="-6" r="6" fill="#1b162a"/>
    <path d="M-74,10 Q-98,28 -88,36" fill="none" stroke="#fb923c" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g transform="translate(640,128)">
    <polygon points="62,0 112,-46 88,0 112,46" fill="#0284c7" stroke="#1b162a" stroke-width="6"/>
    <polygon points="-22,-26 12,-82 48,-16" fill="#6366f1" stroke="#1b162a" stroke-width="6" stroke-linejoin="round"/>
    <polygon points="-112,-2 -58,-12 -58,8" fill="#fef08a" stroke="#1b162a" stroke-width="5"/>
    <ellipse cx="0" cy="4" rx="70" ry="30" fill="url(#marlinF)" stroke="#1b162a" stroke-width="7"/>
    <path d="M-20,2 L44,2" stroke="#e0f2fe" stroke-width="4" stroke-dasharray="10 6"/>
    <circle cx="-40" cy="-2" r="9" fill="#fef08a" stroke="#1b162a" stroke-width="4"/><circle cx="-42" cy="-2" r="4.5" fill="#1b162a"/>
  </g>
  <g transform="translate(896,128)">
    <path d="M46,-6 Q96,-62 110,-20 Q88,0 110,22 Q96,62 46,8 Z" fill="#fef08a" stroke="#1b162a" stroke-width="6"/>
    <polygon points="-40,-34 -18,-76 6,-36 28,-74 44,-26" fill="#fbbf24" stroke="#1b162a" stroke-width="6" stroke-linejoin="round"/>
    <ellipse cx="-8" cy="4" rx="76" ry="44" fill="url(#levF)" stroke="#1b162a" stroke-width="7"/>
    <polygon points="-32,-38 -20,-64 -8,-38" fill="#38bdf8" stroke="#1b162a" stroke-width="4"/>
    <circle cx="-46" cy="-4" r="12" fill="#38bdf8" stroke="#1b162a" stroke-width="4"/><circle cx="-48" cy="-4" r="6" fill="#ffffff"/>
    <path d="M-12,18 Q20,28 42,10" fill="none" stroke="#78350f" stroke-width="5" stroke-linecap="round"/>
    <polygon points="-86,-40 -80,-26 -66,-24 -80,-18 -86,-4 -92,-18 -106,-24 -92,-26" fill="#fef08a" stroke="#92400e" stroke-width="2"/>
  </g>
</svg>`, 1024, 256));

manifest.push(writeSvgFile('bg_town_plaza', `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1376" viewBox="0 0 768 1376">
  <defs>
    <linearGradient id="skyT" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="52%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#fef9c3"/></linearGradient>
    <linearGradient id="spireG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#7c3aed"/><stop offset="45%" stop-color="#c4b5fd"/><stop offset="100%" stop-color="#5b21b6"/></linearGradient>
    <linearGradient id="cobbleG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde68a"/><stop offset="45%" stop-color="#fed7aa"/><stop offset="100%" stop-color="#e7c697"/></linearGradient>
  </defs>
  <rect width="768" height="1376" fill="url(#skyT)"/>
  <circle cx="620" cy="180" r="78" fill="#fef08a" opacity="0.9"/><circle cx="620" cy="180" r="110" fill="#fef9c3" opacity="0.35"/>
  <g fill="#ffffff" stroke="#0284c7" stroke-width="3">
    <path d="M50,240 Q90,190 150,210 Q190,165 250,205 Q300,210 290,250 Z"/>
    <path d="M460,310 Q510,260 570,285 Q620,240 690,275 Q740,285 730,325 Z"/>
  </g>
  <polygon points="-20,760 150,420 340,760" fill="#7dd3fc" stroke="#1e3a8a" stroke-width="5"/>
  <polygon points="150,420 205,525 145,515 100,535" fill="#f0f9ff"/>
  <polygon points="430,760 610,410 790,760" fill="#93c5fd" stroke="#1e3a8a" stroke-width="5"/>
  <polygon points="610,410 662,512 606,502 562,520" fill="#f0f9ff"/>
  <g transform="translate(384,0)">
    <ellipse cx="0" cy="230" rx="145" ry="26" fill="none" stroke="#fde047" stroke-width="10"/>
    <ellipse cx="0" cy="230" rx="145" ry="26" fill="none" stroke="#1b162a" stroke-width="3"/>
    <polygon points="-118,740 -86,330 86,330 118,740" fill="url(#spireG)" stroke="#1b162a" stroke-width="7"/>
    <rect x="-106" y="540" width="212" height="26" rx="6" fill="#fbbf24" stroke="#1b162a" stroke-width="6"/>
    <rect x="-98" y="420" width="196" height="22" rx="6" fill="#fbbf24" stroke="#1b162a" stroke-width="6"/>
    <polygon points="-122,340 0,92 122,340" fill="#4c1d95" stroke="#1b162a" stroke-width="7" stroke-linejoin="round"/>
    <polygon points="0,92 64,340 0,340" fill="#6d28d9" opacity="0.55"/>
    <circle cx="0" cy="86" r="24" fill="#fde047" stroke="#1b162a" stroke-width="6"/>
    <path d="M-24,495 Q0,455 24,495 L24,540 L-24,540 Z" fill="#fef08a" stroke="#1b162a" stroke-width="5"/>
    <path d="M-32,645 Q0,595 32,645 L32,740 L-32,740 Z" fill="#38bdf8" stroke="#1b162a" stroke-width="6"/>
  </g>
  <g stroke="#1b162a" stroke-width="6" stroke-linejoin="round">
    <rect x="20" y="610" width="190" height="170" fill="#fef3c7"/>
    <polygon points="-5,620 115,500 235,620" fill="#ef4444"/>
    <rect x="82" y="695" width="58" height="85" rx="22" fill="#92400e"/>
    <rect x="42" y="646" width="42" height="38" fill="#7dd3fc"/>
    <rect x="558" y="620" width="190" height="160" fill="#ffedd5"/>
    <polygon points="535,630 653,505 772,630" fill="#0ea5e9"/>
    <rect x="626" y="700" width="58" height="80" rx="22" fill="#78350f"/>
    <rect x="688" y="654" width="38" height="36" fill="#fef08a"/>
  </g>
  <rect x="0" y="745" width="768" height="631" fill="url(#cobbleG)" stroke="#1b162a" stroke-width="6"/>
  <ellipse cx="384" cy="960" rx="260" ry="120" fill="#fef3c7" stroke="#92400e" stroke-width="6"/>
  <ellipse cx="384" cy="960" rx="185" ry="82" fill="#f5deb3" stroke="#92400e" stroke-width="4" stroke-dasharray="22 14"/>
  <ellipse cx="384" cy="945" rx="88" ry="42" fill="#38bdf8" stroke="#1b162a" stroke-width="6"/>
  <ellipse cx="384" cy="935" rx="68" ry="26" fill="#bae6fd"/>
  <g fill="#f5cfa0" stroke="#92400e" stroke-width="3" opacity="0.72">
    <rect x="48" y="810" width="84" height="34" rx="12"/><rect x="160" y="820" width="72" height="30" rx="12"/>
    <rect x="550" y="818" width="90" height="34" rx="12"/><rect x="652" y="838" width="76" height="32" rx="12"/>
    <rect x="64" y="1110" width="98" height="40" rx="14"/><rect x="200" y="1150" width="110" height="42" rx="14"/>
    <rect x="455" y="1142" width="108" height="40" rx="14"/><rect x="600" y="1112" width="98" height="42" rx="14"/>
    <rect x="135" y="1235" width="120" height="44" rx="16"/><rect x="330" y="1250" width="130" height="46" rx="16"/>
    <rect x="520" y="1240" width="120" height="44" rx="16"/>
  </g>
  <path d="M0,455 Q384,560 768,455" fill="none" stroke="#1b162a" stroke-width="4"/>
  <polygon points="85,480 120,488 100,532" fill="#ef4444" stroke="#1b162a" stroke-width="4"/>
  <polygon points="180,498 215,503 196,546" fill="#fde047" stroke="#1b162a" stroke-width="4"/>
  <polygon points="565,503 600,498 584,546" fill="#22c55e" stroke="#1b162a" stroke-width="4"/>
  <polygon points="650,488 684,480 672,530" fill="#ec4899" stroke="#1b162a" stroke-width="4"/>
  <g stroke="#1b162a" stroke-width="5">
    <rect x="30" y="810" width="18" height="150" fill="#5b3a29"/><circle cx="39" cy="805" r="24" fill="#fef08a"/>
    <rect x="720" y="810" width="18" height="150" fill="#5b3a29"/><circle cx="729" cy="805" r="24" fill="#fef08a"/>
  </g>
</svg>`, 768, 1376));

manifest.push(writeSvgFile('bg_sanctuary_pier', `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1376" viewBox="0 0 768 1376">
  <defs>
    <linearGradient id="skyP" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="60%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#fef9c3"/></linearGradient>
    <linearGradient id="seaP" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#06b6d4"/><stop offset="35%" stop-color="#14b8a6"/><stop offset="100%" stop-color="#0d9488"/></linearGradient>
    <linearGradient id="woodP" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d97706"/><stop offset="50%" stop-color="#b45309"/><stop offset="100%" stop-color="#78350f"/></linearGradient>
  </defs>
  <rect width="768" height="470" fill="url(#skyP)"/>
  <circle cx="590" cy="145" r="68" fill="#fef08a"/><circle cx="590" cy="145" r="96" fill="#fef9c3" opacity="0.32"/>
  <g fill="#ffffff" stroke="#0284c7" stroke-width="3">
    <path d="M40,210 Q95,155 170,180 Q220,145 275,185 Q325,195 310,235 Z"/>
    <path d="M480,260 Q535,215 600,238 Q655,205 725,245 Q755,255 745,285 Z"/>
  </g>
  <path d="M-10,468 Q110,335 255,468 Z" fill="#22c55e" stroke="#1b162a" stroke-width="5"/>
  <path d="M510,468 Q640,320 778,468 Z" fill="#10b981" stroke="#1b162a" stroke-width="5"/>
  <g transform="translate(530,455)" stroke="#1b162a" stroke-width="5" stroke-linejoin="round">
    <polygon points="0,-10 0,-118 76,-20" fill="#fff7ed"/>
    <polygon points="-8,-10 -8,-88 -54,-20" fill="#fca5a5"/>
    <path d="M-64,-12 L88,-12 L62,22 L-42,22 Z" fill="#b45309"/>
  </g>
  <rect x="0" y="468" width="768" height="908" fill="url(#seaP)" stroke="#1b162a" stroke-width="5"/>
  <g fill="#99f6e4" opacity="0.65">
    <ellipse cx="590" cy="510" rx="108" ry="12"/><ellipse cx="570" cy="560" rx="84" ry="10"/><ellipse cx="555" cy="615" rx="64" ry="9"/>
  </g>
  <g fill="none" stroke="#ccfbf1" stroke-width="6" stroke-linecap="round" opacity="0.72">
    <path d="M60,545 Q130,530 200,545"/><path d="M270,635 Q350,620 430,635"/>
    <path d="M90,745 Q165,728 240,745"/><path d="M520,765 Q605,748 690,765"/>
    <path d="M135,890 Q230,872 325,890"/><path d="M465,930 Q560,910 655,930"/>
  </g>
  <g fill="#0f766e" opacity="0.4">
    <ellipse cx="215" cy="670" rx="28" ry="12"/><polygon points="242,670 264,656 264,684"/>
    <ellipse cx="565" cy="835" rx="34" ry="14"/><polygon points="598,835 624,818 624,852"/>
  </g>
  <g stroke="#1b162a" stroke-width="6" stroke-linejoin="round">
    <rect x="200" y="965" width="38" height="175" rx="8" fill="#5c2d0c"/>
    <rect x="530" y="965" width="38" height="175" rx="8" fill="#5c2d0c"/>
    <polygon points="150,1380 230,930 538,930 618,1380" fill="url(#woodP)"/>
    <line x1="218" y1="985" x2="550" y2="985" stroke="#451a03" stroke-width="5"/>
    <line x1="205" y1="1048" x2="563" y2="1048" stroke="#451a03" stroke-width="5"/>
    <line x1="191" y1="1120" x2="577" y2="1120" stroke="#451a03" stroke-width="5"/>
    <line x1="176" y1="1200" x2="592" y2="1200" stroke="#451a03" stroke-width="5"/>
    <line x1="160" y1="1288" x2="608" y2="1288" stroke="#451a03" stroke-width="5"/>
    <rect x="216" y="838" width="26" height="106" rx="6" fill="#92400e"/>
    <rect x="526" y="838" width="26" height="106" rx="6" fill="#92400e"/>
    <circle cx="229" cy="832" r="24" fill="#fef08a"/><circle cx="539" cy="832" r="24" fill="#fef08a"/>
  </g>
  <g fill="#fef08a" opacity="0.28">
    <circle cx="229" cy="832" r="56"/><circle cx="539" cy="832" r="56"/>
  </g>
  <path d="M229,895 Q160,945 120,1040" fill="none" stroke="#fde68a" stroke-width="8" stroke-linecap="round"/>
  <path d="M539,895 Q608,945 648,1040" fill="none" stroke="#fde68a" stroke-width="8" stroke-linecap="round"/>
  <path d="M0,1260 Q140,1220 220,1376 L0,1376 Z" fill="#fde68a" stroke="#92400e" stroke-width="5"/>
  <path d="M768,1260 Q628,1220 548,1376 L768,1376 Z" fill="#fde68a" stroke="#92400e" stroke-width="5"/>
</svg>`, 768, 1376));

fs.writeFileSync(path.join(TMP, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('SVGs written and arena bases built!');
