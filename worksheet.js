// Daily printable worksheets. A daily sheet is never stored: it is rebuilt from
// (date, level) with a seeded generator, so 50 days of history cost nothing.
// Only results (score + the child's answers) are saved, capped at KEEP entries.
import { rng } from './math/generators.js';

export const KEEP = 50;
export const WS_LEVELS = [
  { id: 1, name: 'Level 1', desc: '1-digit, 4 rows' },
  { id: 2, name: 'Level 2', desc: '2-digit, 4 rows' },
  { id: 3, name: 'Level 3', desc: '2-digit, 5 rows' },
  { id: 4, name: 'Level 4', desc: '3-digit rows + 2-digit × 1-digit' },
  { id: 5, name: 'Level 5', desc: '3-digit rows, × and ÷' }];
export const COUNT = 20;

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const recentDays = (n = KEEP, from = new Date()) => Array.from({ length: n }, (_, i) => { const d = new Date(from); d.setDate(d.getDate() - i); return dayKey(d); });
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// A question is either a vertical column sum { rows:[+n or −n…], a } or a line { text, a }.
function column(R, digits, rows) {
  const lo = digits === 1 ? 1 : 10 ** (digits - 1), hi = 10 ** digits - 1, num = () => lo + Math.floor(R() * (hi - lo + 1));
  const out = [num()]; let t = out[0];
  for (let i = 1; i < rows; i++) { const v = num(); if (R() < 0.45 && v <= t) { out.push(-v); t -= v; } else { out.push(v); t += v; } }
  return { rows: out, a: t };
}
export function dailySheet(date, level) {
  const R = rng(hash(`${date}#${level}`)), qs = [], seen = new Set();
  while (qs.length < COUNT) {
    let q;
    if (level === 1) q = column(R, 1, 4);
    else if (level === 2) q = column(R, 2, 4);
    else if (level === 3) q = column(R, 2, 5);
    else if (level === 4) q = qs.length < 14 ? column(R, 3, 4) : (() => { const x = 12 + Math.floor(R() * 88), y = 2 + Math.floor(R() * 8); return { text: `${x} × ${y}`, a: x * y }; })();
    else q = qs.length < 10 ? column(R, 3, 5) : qs.length < 15 ? (() => { const x = 12 + Math.floor(R() * 88), y = 11 + Math.floor(R() * 89); return { text: `${x} × ${y}`, a: x * y }; })()
      : (() => { const y = 2 + Math.floor(R() * 18), z = 3 + Math.floor(R() * 60); return { text: `${y * z} ÷ ${y}`, a: z }; })();
    if (level >= 2 && qs.length >= COUNT - 4) { // last 4: squares and cubes, scaled to level
      const n = 2 + Math.floor(R() * (level * 6)), kind = Math.floor(R() * (level >= 3 ? 4 : 2));
      q = kind === 0 ? { text: `${n}²`, a: n * n } : kind === 1 ? { text: `√${n * n}`, a: n } : kind === 2 ? { text: `${Math.min(n, 20)}³`, a: Math.min(n, 20) ** 3 } : { text: `∛${Math.min(n, 20) ** 3}`, a: Math.min(n, 20) };
    }
    const k = q.text || q.rows.join(',');
    if (!seen.has(k)) { seen.add(k); qs.push(q); }
  }
  return { id: `d:${date}:${level}`, title: `Daily worksheet · Level ${level}`, date, level, qs };
}

// Safe arithmetic evaluator (used to double-check every line question): numbers, + − × ÷ and brackets only. No eval().
export function evaluate(expr) {
  const s = expr.replace(/[×xX*]/g, '*').replace(/[÷/:]/g, '/').replace(/[−–—]/g, '-').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/\s+/g, '');
  if (!/^[\d.+\-*/()]+$/.test(s)) return null;
  let i = 0;
  const num = () => { if (s[i] === '(') { i++; const v = sum(); if (s[i++] !== ')') throw 0; return v; } if (s[i] === '-') { i++; return -num(); } const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return Number(m[0]); };
  const prod = () => { let v = num(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], r = num(); if (o === '/' && r === 0) throw 0; v = o === '*' ? v * r : v / r; } return v; };
  const sum = () => { let v = prod(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], r = prod(); v = o === '+' ? v + r : v - r; } return v; };
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : null; } catch { return null; }
}
export const isRight = (q, v) => v !== '' && v != null && Math.abs(Number(v) - q.a) < 1e-6;
export function mark(qs, answers) {
  const right = qs.filter((q, i) => isRight(q, answers[i])).length, blank = qs.filter((_, i) => answers[i] === '' || answers[i] == null).length;
  return { right, wrong: qs.length - right - blank, blank, n: qs.length, pct: Math.round((right / qs.length) * 100) };
}

// Automatic level: move up after two sheets in a row at 90%+, down after two below 50%.
export function autoLevel(results, current = 1) {
  const recent = Object.entries(results).filter(([k]) => k.startsWith('d:')).sort((a, b) => b[1].at - a[1].at).slice(0, 2).map(([, r]) => r);
  if (recent.length < 2) return current;
  if (recent.every(r => r.pct >= 90)) return Math.min(5, current + 1);
  if (recent.every(r => r.pct < 50)) return Math.max(1, current - 1);
  return current;
}
