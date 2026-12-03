import { useId } from 'react';

export const blank = n => Array.from({ length: n }, () => ({ h: 0, e: 0 }));
export const value = rods => rods.reduce((s, r, i) => s + (r.h * 5 + r.e) * 10 ** (rods.length - 1 - i), 0);
const PLACES = ['Ones', 'Tens', 'Hundreds', 'Thousands', '10 Th', '100 Th', 'Millions'];

// Geometry (SVG units)
const GAP = 66, F = 18, BW = 27, BH = 11;             // rod gap, frame width, bead half-width / half-height
const TOP = 50, IN_T = TOP + F, BEAM = IN_T + 2 * BH + 2 * BH + 10, BEAM_H = 14;
const EARTH0 = BEAM + BEAM_H + BH + 1, STEP = 2 * BH + 1, DROP = 2 * BH + 12;
const IN_B = EARTH0 + 3 * STEP + DROP + BH + 2, H = IN_B + F + 26;
const bead = (x, y) => `M${x - BW},${y} Q${x - BW + 2},${y - 3} ${x - 11},${y - BH} L${x + 11},${y - BH} Q${x + BW - 2},${y - 3} ${x + BW},${y} Q${x + BW - 2},${y + 3} ${x + 11},${y + BH} L${x - 11},${y + BH} Q${x - BW + 2},${y + 3} ${x - BW},${y}Z`;

export default function Abacus({ rods, onChange, labels = true }) {
  const id = useId().replace(/:/g, ''), n = rods.length, W = n * GAP + 2 * F + 14;
  const set = (i, p) => onChange(rods.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const key = f => e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
  const g = s => `url(#${id}${s})`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="abacus" role="group" aria-label={`Soroban abacus showing ${value(rods)}`}>
      <defs>
        <linearGradient id={`${id}wood`} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0" stopColor="#8d5a34" /><stop offset=".18" stopColor="#a86c3f" /><stop offset=".33" stopColor="#87522d" />
          <stop offset=".52" stopColor="#a36a3d" /><stop offset=".7" stopColor="#7c4a28" /><stop offset=".86" stopColor="#9e6439" /><stop offset="1" stopColor="#7a4726" />
        </linearGradient>
        <linearGradient id={`${id}back`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1a10" /><stop offset="1" stopColor="#3a2416" /></linearGradient>
        <linearGradient id={`${id}rod`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8b8f93" /><stop offset=".45" stopColor="#f1f3f4" /><stop offset="1" stopColor="#6d7175" /></linearGradient>
        <linearGradient id={`${id}bead`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9935e" /><stop offset=".42" stopColor="#c2562a" /><stop offset=".55" stopColor="#9c3d18" /><stop offset="1" stopColor="#5e2009" />
        </linearGradient>
        <radialGradient id={`${id}shine`} cx=".38" cy=".25" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}beam`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b47b4c" /><stop offset=".5" stopColor="#8a542e" /><stop offset="1" stopColor="#5f3519" /></linearGradient>
        <filter id={`${id}sh`} x="-20%" y="-40%" width="140%" height="190%"><feDropShadow dx="0" dy="2.5" stdDeviation="1.6" floodColor="#000" floodOpacity=".45" /></filter>
      </defs>

      {/* frame */}
      <rect x="1" y={TOP - F + 2} width={W - 2} height={IN_B - TOP + 2 * F - 2} rx="10" fill="#000" opacity=".18" transform="translate(0 5)" />
      <rect x="0" y={TOP - F + 2} width={W} height={IN_B - TOP + 2 * F - 2} rx="10" fill={g('wood')} />
      <rect x={F} y={IN_T} width={W - 2 * F} height={IN_B - IN_T} rx="3" fill={g('back')} />
      <rect x={F} y={IN_T} width={W - 2 * F} height={IN_B - IN_T} rx="3" fill="none" stroke="#1a0f08" strokeOpacity=".6" strokeWidth="3" />
      <rect x="1.5" y={TOP - F + 3.5} width={W - 3} height={IN_B - TOP + 2 * F - 5} rx="9" fill="none" stroke="#fff" strokeOpacity=".14" />

      {rods.map((r, i) => {
        const x = F + 7 + GAP / 2 + i * GAP, place = n - 1 - i, digit = r.h * 5 + r.e;
        const toggleH = () => set(i, { h: r.h ? 0 : 1 });
        return (
          <g key={i}>
            <rect x={x - 2.5} y={IN_T} width="5" height={IN_B - IN_T} fill={g('rod')} />
            <g className="bead-move" style={{ transform: `translateY(${r.h ? BEAM - IN_T - 2 * BH - 2 : 0}px)` }}>
              <path d={bead(x, IN_T + BH + 1)} fill={g('bead')} filter={g('sh')} className="bead" tabIndex="0" role="button" aria-pressed={!!r.h}
                aria-label={`${PLACES[place] || `Rod ${i + 1}`} rod, five bead, ${r.h ? 'counted' : 'not counted'}`} onClick={toggleH} onKeyDown={key(toggleH)} />
              <ellipse cx={x - 6} cy={IN_T + BH - 3} rx="14" ry="4" fill={g('shine')} pointerEvents="none" />
            </g>
            {[0, 1, 2, 3].map(k => {
              const on = k < r.e, f = () => set(i, { e: on ? k : k + 1 }), y = EARTH0 + k * STEP;
              return (
                <g key={k} className="bead-move" style={{ transform: `translateY(${on ? 0 : DROP}px)` }}>
                  <path d={bead(x, y)} fill={g('bead')} filter={g('sh')} className="bead" tabIndex="0" role="button" aria-pressed={on}
                    aria-label={`${PLACES[place] || `Rod ${i + 1}`} rod, one bead ${k + 1}, ${on ? 'counted' : 'not counted'}`} onClick={f} onKeyDown={key(f)} />
                  <ellipse cx={x - 6} cy={y - 4} rx="14" ry="4" fill={g('shine')} pointerEvents="none" />
                </g>);
            })}
            {labels && <>
              <text x={x} y={TOP - F - 6} className="ab-digit" textAnchor="middle">{digit}</text>
              <text x={x} y={IN_B + F + 18} className="ab-place" textAnchor="middle">{PLACES[place] || ''}</text>
            </>}
          </g>);
      })}

      {/* reckoning bar with unit dots every third rod */}
      <rect x={F - 4} y={BEAM} width={W - 2 * F + 8} height={BEAM_H} rx="3" fill={g('beam')} filter={g('sh')} />
      <rect x={F - 4} y={BEAM + 1} width={W - 2 * F + 8} height="2" fill="#fff" opacity=".2" />
      {rods.map((_, i) => (n - 1 - i) % 3 === 0 &&
        <circle key={i} cx={F + 7 + GAP / 2 + i * GAP} cy={BEAM + BEAM_H / 2} r="2.6" fill="#f3d9a4" stroke="#6b4423" strokeWidth=".8" />)}
    </svg>);
}
