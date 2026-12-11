import { useState } from 'react';

/**
 * The picture on a ticket. Uses the event's photo when it has one; otherwise
 * draws animated artwork for its category. The event code seeds small
 * variations (beam angles, node layout, colours) so no two tickets look alike.
 */
export default function EventArt({ event, className = '', anchor = 'center' }) {
  const [photoFailed, setPhotoFailed] = useState(false);

  if (event.imageUrl && !photoFailed) {
    return (
      <img
        src={event.imageUrl}
        alt={event.name}
        loading="lazy"
        onError={() => setPhotoFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const Art = ART[event.category] ?? ConferenceArt;
  return (
    <svg
      role="img"
      aria-label={`${event.name} artwork`}
      data-art={ART[event.category] ? event.category : 'conference'}
      viewBox="0 0 200 200"
      preserveAspectRatio={anchor === 'bottom' ? 'xMidYMax slice' : 'xMidYMid slice'}
      className={`h-full w-full ${className}`}
    >
      <Art seed={hash(event.code ?? event.name)} id={`art-${slug(event.code ?? event.name)}`} />
    </svg>
  );
}

/** Small deterministic hash so the same event always gets the same variation. */
function hash(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function slug(text) {
  return String(text).replace(/[^a-z0-9]/gi, '');
}

/** Pseudo-random numbers from a seed (mulberry32). */
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ConcertArt({ seed, id }) {
  const rnd = random(seed);
  const hues = [['#ff4fb0', '#7c3aed'], ['#22d3ee', '#7c3aed'], ['#f97316', '#db2777']][seed % 3];
  const bars = Array.from({ length: 16 }, (_, i) => ({ x: 6 + i * 12, h: 30 + rnd() * 60, d: rnd() * 1.2 }));
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#12061f" />
          <stop offset="1" stopColor="#2a0b3d" />
        </linearGradient>
        <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hues[0]} stopOpacity="0.85" />
          <stop offset="1" stopColor={hues[0]} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-bar`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={hues[1]} />
          <stop offset="1" stopColor={hues[0]} />
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#${id}-bg)`} />
      {[40, 100, 160].map((x, i) => (
        <polygon
          key={x}
          className="art-beam"
          style={{ animationDelay: `${i * -1.3}s`, transformOrigin: `${x}px 0px` }}
          points={`${x - 4},0 ${x + 4},0 ${x + 45},200 ${x - 45},200`}
          fill={`url(#${id}-beam)`}
          opacity="0.55"
        />
      ))}
      {Array.from({ length: 18 }, (_, i) => (
        <circle key={i} cx={rnd() * 200} cy={rnd() * 120} r={rnd() * 1.4 + 0.3} fill="#fff" opacity={rnd() * 0.7 + 0.2} className="art-twinkle" style={{ animationDelay: `${rnd() * 3}s` }} />
      ))}
      {bars.map((b) => (
        <rect key={b.x} className="art-eq" style={{ animationDelay: `${-b.d}s` }} x={b.x} y={200 - b.h} width="8" height={b.h} rx="2" fill={`url(#${id}-bar)`} />
      ))}
      <path d="M0 200 Q 25 178 50 196 T 100 192 T 150 194 T 200 186 V200 Z" fill="#0a0312" />
    </>
  );
}

function SportsArt({ seed, id }) {
  const rnd = random(seed);
  const towers = [18, 182];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#061a14" />
          <stop offset="1" stopColor="#0f3b2c" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#fff8d6" />
          <stop offset="0.35" stopColor="#ffd23f" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ffd23f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#${id}-sky)`} />
      {/* Stands: rows of tiny lights for the crowd */}
      {Array.from({ length: 70 }, (_, i) => (
        <circle key={i} cx={rnd() * 200} cy={70 + rnd() * 40} r="0.9" fill={rnd() > 0.5 ? '#ffd23f' : '#eafbe9'} opacity={rnd() * 0.5 + 0.15} className="art-twinkle" style={{ animationDelay: `${rnd() * 4}s` }} />
      ))}
      {/* Pitch in perspective with mown stripes */}
      <polygon points="20,200 180,200 140,112 60,112" fill="#1f7a4d" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <polygon key={i} points={`${20 + i * 26.7},200 ${46.7 + i * 26.7},200 ${73.3 + i * 13.3},112 ${60 + i * 13.3},112`} fill={i % 2 ? '#22875a' : '#1c7048'} />
      ))}
      <g stroke="#eafbe9" strokeOpacity="0.7" strokeWidth="1" fill="none">
        <polygon points="20,200 180,200 140,112 60,112" />
        <line x1="40" y1="156" x2="160" y2="156" />
        <ellipse cx="100" cy="156" rx="22" ry="7" />
      </g>
      {towers.map((x, i) => (
        <g key={x}>
          <line x1={x} y1="40" x2={x} y2="112" stroke="#0a241b" strokeWidth="3" />
          <circle className="art-flood" style={{ animationDelay: `${i * -1.1}s` }} cx={x} cy="38" r="34" fill={`url(#${id}-glow)`} />
          <rect x={x - 9} y="32" width="18" height="10" rx="1.5" fill="#fff8d6" />
        </g>
      ))}
      <circle className="art-ball" cx="100" cy="150" r="4" fill="#fff" stroke="#0f3b2c" strokeWidth="0.8" />
    </>
  );
}

function TheatreArt({ seed, id }) {
  const folds = 6;
  const sway = (seed % 3) * 0.4;
  const curtain = (side) => {
    const dir = side === 'left' ? 1 : -1;
    const x0 = side === 'left' ? 0 : 200;
    const paths = [];
    for (let i = 0; i < folds; i += 1) {
      const a = x0 + dir * i * 13;
      const b = x0 + dir * (i + 1) * 13;
      paths.push(
        <path
          key={i}
          d={`M${a} 22 L${b} 22 Q ${(a + b) / 2 + dir * (8 + i * 2)} 120 ${b + dir * (10 + i * 3)} 200 L ${a + dir * (8 + i * 3)} 200 Q ${(a + b) / 2 + dir * (4 + i * 2)} 120 ${a} 22 Z`}
          fill={i % 2 ? '#7a1426' : '#5a0f1c'}
        />,
      );
    }
    return (
      <g className={`art-curtain-${side}`} style={{ animationDelay: `${-sway}s` }}>
        {paths}
      </g>
    );
  };
  return (
    <>
      <defs>
        <radialGradient id={`${id}-spot`} cx="0.5" cy="0.8" r="0.5">
          <stop offset="0" stopColor="#fff1c9" stopOpacity="0.9" />
          <stop offset="0.6" stopColor="#e9b949" stopOpacity="0.25" />
          <stop offset="1" stopColor="#e9b949" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill="#1a0509" />
      <polygon points="88,0 112,0 150,200 50,200" fill="#fff1c9" opacity="0.07" />
      <ellipse className="art-spot" cx="100" cy="176" rx="62" ry="20" fill={`url(#${id}-spot)`} />
      <rect y="186" width="200" height="14" fill="#2b0a10" />
      {curtain('left')}
      {curtain('right')}
      {/* Gold valance with scallops */}
      <rect width="200" height="18" fill="#5a0f1c" />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${i * 20} 18 Q ${i * 20 + 10} 32 ${i * 20 + 20} 18 Z`} fill="#7a1426" stroke="#e9b949" strokeWidth="1.2" />
      ))}
      <line x1="0" y1="18" x2="200" y2="18" stroke="#e9b949" strokeWidth="2" />
    </>
  );
}

function ConferenceArt({ seed, id }) {
  const rnd = random(seed);
  const nodes = Array.from({ length: 11 }, () => ({ x: 15 + rnd() * 170, y: 15 + rnd() * 170 }));
  const links = [];
  nodes.forEach((a, i) => {
    nodes.forEach((b, j) => {
      if (j > i && Math.hypot(a.x - b.x, a.y - b.y) < 75) links.push([a, b]);
    });
  });
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14213d" />
          <stop offset="1" stopColor="#1d3a8a" />
        </linearGradient>
        <pattern id={`${id}-grid`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M12 0 H0 V12" fill="none" stroke="#ffffff" strokeOpacity="0.07" />
        </pattern>
      </defs>
      <rect width="200" height="200" fill={`url(#${id}-bg)`} />
      <rect width="200" height="200" fill={`url(#${id}-grid)`} />
      {links.map(([a, b], i) => (
        <line key={i} className="art-link" style={{ animationDelay: `${-i * 0.37}s` }} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7aa2ff" strokeOpacity="0.55" strokeWidth="0.8" strokeDasharray="3 5" />
      ))}
      {nodes.map((n, i) => (
        <g key={i}>
          <circle className="art-pulse" style={{ animationDelay: `${-i * 0.45}s` }} cx={n.x} cy={n.y} r="7" fill="#7aa2ff" opacity="0.25" />
          <circle cx={n.x} cy={n.y} r={i % 4 === 0 ? 3.2 : 2} fill={i % 4 === 0 ? '#ffffff' : '#a9c1ff'} />
        </g>
      ))}
    </>
  );
}

const ART = { concert: ConcertArt, sports: SportsArt, theatre: TheatreArt, conference: ConferenceArt };
