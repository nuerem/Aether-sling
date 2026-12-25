import React, { useEffect } from 'react';
import { musicManager } from '../audio/musicManager';
import { assetUrl } from '../assets/manifest';

interface TitleScreenProps {
  onStart: () => void;
}

const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 94}%`,
  bottom: `${(i * 13) % 45}%`,
  delay: `${(i * 0.37) % 3}s`,
  size: i % 3 === 0 ? 7 : 4,
  color: i % 2 === 0 ? '#fef08a' : '#fb923c',
}));

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        musicManager.unlock();
        musicManager.sfx('cutin', 1.0);
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  const handlePlay = () => {
    musicManager.unlock();
    musicManager.sfx('cutin', 1.0);
    onStart();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0f172a]">
      {/* Real generated Key-Art Backdrop */}
      <img
        src={assetUrl('bg_title_keyart.png')}
        alt="Aether Sling dragon boss and chibi heroes key art"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center"
      />

      {/* Radiant animated sunburst pulse */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25"
      >
        <div
          className="w-[620px] h-[620px]"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(254,240,138,0.6) 0deg 10deg, transparent 10deg 26deg)',
            animation: 'spinSlow 28s linear infinite',
          }}
        />
      </div>

      {/* Floating embers / stars */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {EMBERS.map((em) => (
          <div
            key={em.id}
            className="absolute rounded-full"
            style={{
              left: em.left,
              bottom: em.bottom,
              width: em.size,
              height: em.size,
              backgroundColor: em.color,
              boxShadow: `0 0 8px ${em.color}`,
              animation: `emberFloat ${2.8 + (em.id % 3) * 0.7}s ease-out ${em.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Bottom measured contrast scrim for crisp lockup */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#0b1120]/90 via-[#0b1120]/45 to-transparent"
      />

      {/* Bespoke Inline SVG Anime Title Lockup + Primary CTA */}
      <div className="absolute inset-x-0 bottom-10 flex flex-col items-center px-5 z-10">
        <svg
          viewBox="0 0 360 118"
          className="w-[330px] h-auto drop-shadow-[0_6px_0_#1b162a]"
          aria-label="Aether Sling: Rift Sanctuary"
        >
          <defs>
            <linearGradient id="titleGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
            <linearGradient id="titleCyan" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          {/* Explosive comic star backing */}
          <polygon
            points="180,4 198,28 232,12 224,38 262,40 232,58 258,82 220,76 208,108 180,84 152,108 140,76 102,82 128,58 98,40 136,38 128,12 162,28"
            fill="#fbbf24"
            stroke="#1b162a"
            strokeWidth="5"
            opacity="0.92"
          />
          <text
            x="180"
            y="58"
            textAnchor="middle"
            fontFamily="Outfit, sans-serif"
            fontWeight="900"
            fontSize="44"
            letterSpacing="1"
            fill="url(#titleGold)"
            stroke="#1b162a"
            strokeWidth="9"
            paintOrder="stroke fill"
          >
            AETHER SLING
          </text>
          <text
            x="180"
            y="90"
            textAnchor="middle"
            fontFamily="Outfit, sans-serif"
            fontWeight="900"
            fontSize="22"
            letterSpacing="2.5"
            fill="url(#titleCyan)"
            stroke="#1b162a"
            strokeWidth="7"
            paintOrder="stroke fill"
          >
            RIFT SANCTUARY
          </text>
        </svg>

        <button
          type="button"
          data-start="true"
          onClick={handlePlay}
          className="mt-4 px-10 py-3.5 rounded-2xl bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#ea580c] text-[#1b162a] font-display font-black text-xl tracking-wide arcade-btn cursor-pointer whitespace-nowrap"
          style={{ animation: 'pulsePlay 1.6s ease-in-out infinite' }}
        >
          TAP TO PLAY
        </button>

        <p className="mt-3 text-[11px] font-semibold text-sky-100/90 tracking-wide">
          Drag to Sling · Bump Allies · Slay Dragons
        </p>
      </div>
    </div>
  );
};
