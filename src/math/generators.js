// Mathematics competition question generators.
// Every template returns { q, a, d, ex, ok }:
//   q  – question text, a – correct answer, d – candidate distractors,
//   ex – explanation, ok(v) – an INDEPENDENT check of whether option v is correct.
// buildQuestion() rejects any question unless ok(a) holds and exactly one of the
// four options passes ok(). New categories are added by registering templates.

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const int = (R, a, b) => a + Math.floor(R() * (b - a + 1));
const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
const by = (L, ranges) => ranges[Math.min(L, ranges.length) - 1];
export const fmt = v => (typeof v === 'number' ? (Math.abs(v) >= 10000 ? v.toLocaleString('en-US') : String(v)) : v);
const isSq = v => Number.isInteger(v) && v >= 0 && Math.round(Math.sqrt(v)) ** 2 === v;
const isCube = v => Number.isInteger(v) && v >= 0 && Math.round(Math.cbrt(v)) ** 3 === v;
const loopSum = (a, b, f) => { let s = 0; for (let i = a; i <= b; i++) s += f(i); return s; };
const S2 = n => (n * (n + 1) * (2 * n + 1)) / 6;

// ---------- calendar helpers ----------
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const mlen = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
// Sakamoto's algorithm (generator side)
const sak = (y, m, d) => { const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4]; if (m < 3) y -= 1; return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[m - 1] + d) % 7; };
// JS Date (verifier side, proleptic Gregorian, safe for years < 100 too)
const jd = (y, m, d) => { const x = new Date(Date.UTC(2000, 0, 1)); x.setUTCFullYear(y, m - 1, d); return x; };
const jdow = (y, m, d) => jd(y, m, d).getUTCDay();
const jleap = y => jd(y, 2, 29).getUTCMonth() === 1;
const dstr = (y, m, d) => `${d} ${MONTHS[m - 1]} ${y}`;
const jstr = x => dstr(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate());
function addDays(y, m, d, k) { // generator side: step by months
  let dir = Math.sign(k), n = Math.abs(k);
  while (n > 0) {
    if (dir > 0) { const room = mlen(y, m) - d; if (n <= room) { d += n; n = 0; } else { n -= room + 1; d = 1; m++; if (m > 12) { m = 1; y++; } } }
    else { if (n < d) { d -= n; n = 0; } else { n -= d; m--; if (m < 1) { m = 12; y--; } d = mlen(y, m); } }
  }
  return [y, m, d];
}
const doy = (y, m, d) => loopSum(1, m - 1, i => mlen(y, i)) + d;
const randDate = (R, y0, y1) => { const y = int(R, y0, y1), m = int(R, 1, 12); return [y, m, int(R, 1, mlen(y, m))]; };
const dayOpts = (ans, R) => DAYS.filter(x => x !== ans).sort(() => R() - 0.5);

// ---------- templates ----------
const T = [];
const add = (cat, id, topic, lv, make) => T.push({ cat, id, topic, lv, make });

// A. Calendar
add('calendar', 'leap', 'Leap years', [1, 3], (R, L) => {
  const y = L === 1 ? 4 * int(R, 500, 507) : pick(R, [1600, 2000, 2400, 4 * int(R, 400, 510)].filter(leap));
  const pool = [y + 1, y + 2, y - 1, y + 3, ...(L > 1 ? [1700, 1800, 1900, 2100, 2200, 2300] : [])].filter(v => !leap(v));
  return { q: 'Which of these years is a leap year?', a: y, d: pool.sort(() => R() - 0.5), ok: v => jleap(v),
    ex: `${y} is divisible by ${y % 100 === 0 ? 400 : 4}${y % 100 === 0 ? '' : ' and not by 100'}, so it is a leap year. Century years (like 1900) are leap years only when divisible by 400.` };
});
add('calendar', 'shift', 'Day of the week', [1, 2], (R) => {
  const m = int(R, 1, 12), d = int(R, 1, 10), k = int(R, 3, mlen(2001, m) - d), w = int(R, 0, 6), e = d + k;
  const a = DAYS[(w + k) % 7], yr = Array.from({ length: 28 }, (_, i) => 2001 + i).find(y => jdow(y, m, d) === w);
  return { q: `If ${d} ${MONTHS[m - 1]} is a ${DAYS[w]}, what day of the week is ${e} ${MONTHS[m - 1]} of the same year?`, a, d: dayOpts(a, R),
    ok: v => v === DAYS[jdow(yr, m, e)], ex: `${e} − ${d} = ${k} days later. ${k} = 7 × ${Math.floor(k / 7)} + ${k % 7}, so move ${k % 7} day(s) forward from ${DAYS[w]}: ${a}.` };
});
add('calendar', 'dow', 'Day of the week', [3, 5], (R, L) => {
  const [y, m, d] = randDate(R, ...by(L, [[0, 0], [0, 0], [1990, 2030], [1800, 2100], [1600, 2400]])), a = DAYS[sak(y, m, d)];
  return { q: `What day of the week was (or will be) ${dstr(y, m, d)}?`, a, d: dayOpts(a, R), ok: v => v === DAYS[jdow(y, m, d)],
    ex: `Count odd days: completed years up to ${y - 1}, then the months before ${MONTHS[m - 1]}, then ${d} days. The total leaves remainder ${sak(y, m, d)} when divided by 7 (0 = Sunday), so it is a ${a}.` };
});
add('calendar', 'after', 'Adding and subtracting days', [2, 5], (R, L) => {
  const [y, m, d] = randDate(R, 2000, 2030), k = int(R, ...by(L, [[0, 0], [10, 40], [30, 120], [100, 300], [200, 700]])) * (L >= 3 && R() < 0.4 ? -1 : 1);
  const [Y, M, D] = addDays(y, m, d, k), a = dstr(Y, M, D), real = jd(y, m, d); real.setUTCDate(real.getUTCDate() + k);
  const alt = j => { const [a1, b1, c1] = addDays(Y, M, D, j); return dstr(a1, b1, c1); };
  return { q: `What date is ${Math.abs(k)} days ${k > 0 ? 'after' : 'before'} ${dstr(y, m, d)}?`, a, d: [alt(1), alt(-1), alt(2), alt(-2)].sort(() => R() - 0.5),
    ok: v => v === jstr(real), ex: `Move month by month, using each month's length (February has ${leap(Y) ? 29 : 28} days in ${Y}). ${Math.abs(k)} days ${k > 0 ? 'after' : 'before'} ${dstr(y, m, d)} is ${a}.` };
});
add('calendar', 'between', 'Days between dates', [2, 5], (R, L) => {
  const y = int(R, 2000, 2030), m1 = int(R, 1, 10), d1 = int(R, 1, 28), y2 = L <= 2 ? y : y + int(R, 0, L - 2);
  let m2 = int(R, 1, 12), d2 = int(R, 1, 28); if (y2 === y && (m2 < m1 || (m2 === m1 && d2 <= d1))) { m2 = Math.min(12, m1 + int(R, 1, 2)); }
  let a = loopSum(y, y2 - 1, Y => (leap(Y) ? 366 : 365)) + doy(y2, m2, d2) - doy(y, m1, d1);
  return { q: `How many days after ${dstr(y, m1, d1)} is ${dstr(y2, m2, d2)}?`, a, d: [a + 1, a - 1, a + 2, a + 30, a - 30], ok: v => v === Math.round((jd(y2, m2, d2) - jd(y, m1, d1)) / 864e5),
    ex: `Count the remaining days of each month (and full years) between the dates, remembering leap years. The difference is ${a} days.` };
});
add('calendar', 'count', 'Calendar patterns', [2, 3], (R) => {
  const y = int(R, 2000, 2030), m = int(R, 1, 12), w = int(R, 0, 6), a = Array.from({ length: mlen(y, m) }, (_, i) => sak(y, m, i + 1)).filter(x => x === w).length;
  return { q: `How many ${DAYS[w]}s are there in ${MONTHS[m - 1]} ${y}?`, a, d: [3, 4, 5, 6], ok: v => v === Array.from({ length: 31 }, (_, i) => jd(y, m, i + 1)).filter(x => x.getUTCMonth() === m - 1 && x.getUTCDay() === w).length,
    ex: `${MONTHS[m - 1]} ${y} has ${mlen(y, m)} days = 4 weeks + ${mlen(y, m) - 28} days. It starts on a ${DAYS[sak(y, m, 1)]}, so ${DAYS[w]} occurs ${a} times.` };
});
add('calendar', 'odd', 'Odd days', [3, 5], (R, L) => {
  const N = pick(R, L === 3 ? [100, 200, 300, 400] : [100, 200, 300, 400, 500, 600, 700, 800, 1000, 1200]);
  const a = ({ 100: 5, 200: 3, 300: 1, 0: 0 })[N % 400], lp = N / 4 - N / 100 + Math.floor(N / 400);
  return { q: `How many odd days are there in ${N} years?`, a, d: [0, 1, 2, 3, 4, 5, 6], ok: v => v === Math.round((jd(N + 1, 1, 1) - jd(1, 1, 1)) / 864e5) % 7,
    ex: `${N} years have ${lp} leap years and ${N - lp} ordinary years. Odd days = ${N - lp} × 1 + ${lp} × 2 = ${N + lp}; ${N + lp} mod 7 = ${a}. (100 years → 5, 200 → 3, 300 → 1, 400 → 0.)` };
});
add('calendar', 'repeat', 'Calendar patterns', [4, 5], (R) => {
  const y = int(R, 1990, 2040); let a = y + 1; while (!(sak(a, 1, 1) === sak(y, 1, 1) && leap(a) === leap(y))) a++;
  return { q: `The calendar for the year ${y} will next be repeated exactly in which year?`, a, d: [y + 6, y + 11, y + 28, y + 5, y + 12, y + 7], ok: v => { let z = y + 1; while (!(jdow(z, 1, 1) === jdow(y, 1, 1) && jleap(z) === jleap(y))) z++; return v === z; },
    ex: `A calendar repeats when 1 January falls on the same weekday AND the leap-year status matches. Add odd days year by year (1 for ordinary, 2 for leap) until the total is a multiple of 7 with matching leap status: ${a}.` };
});
add('calendar', 'clue', 'Calendar reasoning', [4, 5], (R) => {
  const lp = R() < 0.5, w = int(R, 0, 6), m = int(R, 2, 12), off = loopSum(1, m - 1, i => [31, lp ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i - 1]);
  const a = DAYS[(w + off) % 7], yr = Array.from({ length: 28 }, (_, i) => 2001 + i).find(y => jleap(y) === lp && jdow(y, 1, 1) === w);
  return { q: `In a ${lp ? 'leap' : 'non-leap'} year, 1 January is a ${DAYS[w]}. What day of the week is 1 ${MONTHS[m - 1]} of that year?`, a, d: dayOpts(a, R), ok: v => v === DAYS[jdow(yr, m, 1)],
    ex: `Days before 1 ${MONTHS[m - 1]} = ${off}. ${off} mod 7 = ${off % 7}, so move ${off % 7} day(s) forward from ${DAYS[w]}: ${a}.` };
});

// B. Squares
add('squares', 'compute', 'Calculating squares', [1, 5], (R, L) => {
  const n = int(R, ...by(L, [[2, 20], [11, 40], [25, 99], [41, 150], [101, 999]])), a = n * n;
  return { q: `What is ${n}²?`, a, d: [(n + 1) ** 2, (n - 1) ** 2, a + 10, a - 10, n * 2, a + 2 * n], ok: v => v === loopSum(1, n, i => 2 * i - 1), ex: `${n}² = ${n} × ${n} = ${fmt(a)}.` };
});
add('squares', 'identify', 'Perfect squares', [1, 3], (R, L) => {
  const k = int(R, ...by(L, [[4, 15], [12, 40], [30, 99]])), a = k * k;
  return { q: 'Which of these numbers is a perfect square?', a, d: [a + 1, a - 1, a + k, a - k, a + 2, a + 10].filter(v => !isSq(v)), ok: isSq,
    ex: `${fmt(a)} = ${k} × ${k}. The others lie between consecutive squares, so they are not perfect squares.` };
});
add('squares', 'missing', 'Square patterns', [1, 3], (R, L) => {
  const k = int(R, 1, by(L, [8, 20, 40])), i = int(R, 1, 3), seq = [0, 1, 2, 3, 4].map(j => (k + j) ** 2), a = seq[i];
  return { q: `Find the missing number: ${seq.map((v, j) => (j === i ? '__' : fmt(v))).join(', ')}`, a, d: [a + 1, a - 1, (seq[i - 1] + seq[i + 1]) / 2 === a ? a + 2 : (seq[i - 1] + seq[i + 1]) / 2, a + 2 * (k + i) + 1, a - 2],
    ok: v => v === (Math.sqrt(seq[i - 1]) + 1) ** 2, ex: `These are consecutive squares: ${k}², ${k + 1}², … The missing term is ${k + i}² = ${fmt(a)}.` };
});
add('squares', 'consec', 'Square patterns', [2, 4], (R, L) => {
  const n = int(R, ...by(L, [[0, 0], [10, 50], [40, 200], [100, 999]])), a = 2 * n + 1;
  return { q: `By how much is ${n + 1}² greater than ${n}²?`, a, d: [a - 1, a + 1, 2 * n, n + 1, 4 * n], ok: v => v === (n + 1) * (n + 1) - n * n,
    ex: `(n + 1)² − n² = 2n + 1. With n = ${n}: 2 × ${n} + 1 = ${a}.` };
});
add('squares', 'five', 'Square shortcuts', [2, 3], (R, L) => {
  const t = int(R, ...by(L, [[0, 0], [1, 9], [10, 19]])), n = 10 * t + 5, a = n * n;
  return { q: `Using the shortcut for numbers ending in 5, find ${n}².`, a, d: [t * t * 100 + 25, t * (t + 1) * 100 + 5, (t + 1) * (t + 2) * 100 + 25, a + 100], ok: v => v === n * n,
    ex: `For a number ending in 5: multiply ${t} × ${t + 1} = ${t * (t + 1)}, then write 25 after it: ${fmt(a)}.` };
});
add('squares', 'root', 'Square roots', [3, 5], (R, L) => {
  const k = int(R, ...by(L, [[0, 0], [0, 0], [11, 99], [100, 300], [300, 999]])), N = k * k;
  return { q: `What is the square root of ${fmt(N)}?`, a: k, d: [k + 1, k - 1, k + 10, k - 10, k + 2], ok: v => v * v === N, ex: `${k} × ${k} = ${fmt(N)}, so √${fmt(N)} = ${k}.` };
});
add('squares', 'sub', 'Nearest perfect square', [3, 5], (R, L) => {
  const k = int(R, ...by(L, [[0, 0], [0, 0], [10, 40], [30, 99], [99, 300]])), r = int(R, 1, 2 * k), N = k * k + r;
  return { q: `What is the least number that must be subtracted from ${fmt(N)} to make it a perfect square?`, a: r, d: [r + 1, r - 1, 2 * k + 1 - r, (k + 1) ** 2 - N, r + 2].filter(v => v > 0),
    ok: v => { let s = 0; while ((s + 1) * (s + 1) <= N) s++; return v === N - s * s; }, ex: `${k}² = ${fmt(k * k)} ≤ ${fmt(N)} < ${k + 1}² = ${fmt((k + 1) ** 2)}. Subtract ${fmt(N)} − ${fmt(k * k)} = ${r}.` };
});
add('squares', 'addto', 'Nearest perfect square', [3, 5], (R, L) => {
  const k = int(R, ...by(L, [[0, 0], [0, 0], [10, 40], [30, 99], [99, 300]])), r = int(R, 1, 2 * k - 2), N = k * k - r;
  return { q: `What is the least number that must be added to ${fmt(N)} to make it a perfect square?`, a: r, d: [r + 1, r - 1, N - (k - 1) ** 2, r + 2, r + 10].filter(v => v > 0),
    ok: v => { let s = 0; while (s * s < N) s++; return v === s * s - N; }, ex: `${k - 1}² = ${fmt((k - 1) ** 2)} < ${fmt(N)} < ${k}² = ${fmt(k * k)}. Add ${fmt(k * k)} − ${fmt(N)} = ${r}.` };
});
add('squares', 'diff', 'Square shortcuts', [3, 5], (R, L) => {
  const x = int(R, ...by(L, [[0, 0], [0, 0], [20, 99], [50, 300], [200, 999]])), y = x - int(R, 1, Math.min(20, x - 1)), a = (x + y) * (x - y);
  return { q: `Find the value of ${x}² − ${y}².`, a, d: [a + x - y, a - (x - y), (x - y) ** 2, a + 10, (x + y) * (x - y + 1)], ok: v => v === x * x - y * y,
    ex: `a² − b² = (a + b)(a − b) = ${x + y} × ${x - y} = ${fmt(a)}.` };
});
add('squares', 'countsq', 'Perfect squares', [4, 5], (R, L) => {
  const A = int(R, 10, L === 4 ? 200 : 2000), B = A + int(R, 50, L === 4 ? 500 : 5000), lo = Math.floor(Math.sqrt(A)) + 1, hi = Math.ceil(Math.sqrt(B)) - 1, a = hi - lo + 1;
  return { q: `How many perfect squares lie strictly between ${fmt(A)} and ${fmt(B)}?`, a, d: [a + 1, a - 1, a + 2, a - 2].filter(v => v >= 0).concat([a + 3]),
    ok: v => { let c = 0; for (let i = 1; i * i < B; i++) if (i * i > A) c++; return v === c; }, ex: `The squares between them run from ${lo}² to ${hi}², which is ${hi} − ${lo} + 1 = ${a} numbers.` };
});
add('squares', 'mult', 'Perfect squares', [5, 5], (R) => {
  const ps = [2, 3, 5, 7].filter(() => R() < 0.5); if (!ps.length) ps.push(3); const m0 = ps.reduce((x, y) => x * y, 1), s = int(R, 2, 12), N = s * s * m0;
  return { q: `What is the smallest whole number by which ${fmt(N)} must be multiplied to make it a perfect square?`, a: m0, d: [m0 * 2, m0 * 3, s, m0 * 4, N].filter(v => v !== m0),
    ok: v => { let m = 1; while (!isSq(N * m)) m++; return v === m; }, ex: `${fmt(N)} = ${s}² × ${ps.join(' × ')}. The primes ${ps.join(', ')} appear an odd number of times, so multiply by ${m0}.` };
});
add('squares', 'garden', 'Square word problems', [4, 5], (R, L) => {
  const k = int(R, L === 4 ? 12 : 40, L === 4 ? 60 : 250), N = k * k, a = 4 * k;
  return { q: `A square garden has an area of ${fmt(N)} m². What is its perimeter in metres?`, a, d: [2 * k, k, 4 * k + 4, 4 * k - 4, 8 * k], ok: v => v === 4 * Math.sqrt(N),
    ex: `Side = √${fmt(N)} = ${k} m. Perimeter = 4 × ${k} = ${a} m.` };
});

// C. Sum of squares
add('sumsq', 'basic', 'Sum of first n squares', [1, 3], (R, L) => {
  const n = int(R, ...by(L, [[3, 6], [7, 12], [13, 25]])), a = S2(n);
  return { q: `Find 1² + 2² + 3² + … + ${n}².`, a, d: [S2(n - 1), S2(n + 1), (n * (n + 1)) / 2, a + n, n * n * n], ok: v => v === loopSum(1, n, i => i * i),
    ex: `Use n(n + 1)(2n + 1) ÷ 6 with n = ${n}: ${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${fmt(a)}.` };
});
add('sumsq', 'missing', 'Square-sum patterns', [1, 2], (R) => {
  const n = int(R, 4, 7), i = int(R, 2, n - 1), terms = Array.from({ length: n }, (_, j) => (j + 1) ** 2), a = i * i;
  return { q: `What number is missing? ${terms.map((v, j) => (j + 1 === i ? '__' : v)).join(' + ')} = ${S2(n)}`, a, d: [a + 1, a - 1, 2 * i, (i + 1) ** 2, (i - 1) ** 2],
    ok: v => v === S2(n) - terms.reduce((s, t, j) => (j + 1 === i ? s : s + t), 0), ex: `The terms are the squares 1², 2², 3², … so the missing one is ${i}² = ${a}.` };
});
add('sumsq', 'formula', 'Sum of first n squares', [2, 4], (R, L) => {
  const n = int(R, ...by(L, [[0, 0], [10, 20], [20, 40], [40, 100]])), a = S2(n);
  return { q: `Using the formula n(n + 1)(2n + 1) ÷ 6, find the sum of the squares of the first ${n} natural numbers.`, a, d: [S2(n - 1), S2(n + 1), (n * (n + 1) * (2 * n + 1)) / 3, a + n * n], ok: v => v === loopSum(1, n, i => i * i),
    ex: `${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${fmt(n * (n + 1) * (2 * n + 1))} ÷ 6 = ${fmt(a)}.` };
});
add('sumsq', 'range', 'Sum of squares in a range', [3, 5], (R, L) => {
  const x = int(R, 2, by(L, [0, 0, 10, 20, 40])), y = x + int(R, 4, by(L, [0, 0, 10, 25, 50])), a = S2(y) - S2(x - 1);
  return { q: `Find ${x}² + ${x + 1}² + … + ${y}².`, a, d: [S2(y) - S2(x), S2(y), a + x * x, S2(y + 1) - S2(x - 1)], ok: v => v === loopSum(x, y, i => i * i),
    ex: `(1² + … + ${y}²) − (1² + … + ${x - 1}²) = ${fmt(S2(y))} − ${fmt(S2(x - 1))} = ${fmt(a)}.` };
});
add('sumsq', 'grid', 'Square-sum word problems', [3, 5], (R, L) => {
  const n = int(R, ...by(L, [[0, 0], [0, 0], [3, 6], [6, 10], [10, 20]])), a = S2(n);
  return { q: `How many squares of all sizes are there in a ${n} × ${n} grid of small squares?`, a, d: [n * n, S2(n - 1), a + n, (n * (n + 1)) / 2, 2 * n * n], ok: v => v === loopSum(1, n, k => (n - k + 1) ** 2),
    ex: `There are ${n}² squares of size 1, ${n - 1}² of size 2, …, 1² of size ${n}. Total = 1² + … + ${n}² = ${fmt(a)}.` };
});
add('sumsq', 'pyramid', 'Square-sum word problems', [3, 4], (R) => {
  const n = int(R, 4, 12), a = S2(n);
  return { q: `Oranges are stacked in a square pyramid: 1 on top, then a 2 × 2 layer, a 3 × 3 layer, and so on, with ${n} layers. How many oranges are there?`, a, d: [n * n, S2(n - 1), S2(n + 1), (n * (n + 1)) / 2], ok: v => v === loopSum(1, n, i => i * i),
    ex: `Total = 1² + 2² + … + ${n}² = ${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${fmt(a)}.` };
});
add('sumsq', 'inverse', 'Sum of first n squares', [4, 5], (R, L) => {
  const n = int(R, L === 4 ? 6 : 15, L === 4 ? 15 : 40), s = S2(n);
  return { q: `1² + 2² + 3² + … + n² = ${fmt(s)}. What is n?`, a: n, d: [n + 1, n - 1, n + 2, n - 2], ok: v => { let t = 0, k = 0; while (t < s) { k++; t += k * k; } return v === k; },
    ex: `Check n(n + 1)(2n + 1) ÷ 6: with n = ${n}, ${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${fmt(s)}.` };
});
add('sumsq', 'even', 'Square-sum patterns', [4, 5], (R) => {
  const n = int(R, 5, 25), a = 4 * S2(n);
  return { q: `Find 2² + 4² + 6² + … + ${2 * n}².`, a, d: [2 * S2(n), S2(2 * n), a + 4, 4 * S2(n - 1)], ok: v => v === loopSum(1, n, i => 4 * i * i),
    ex: `Each term is (2k)² = 4k², so the sum is 4 × (1² + … + ${n}²) = 4 × ${fmt(S2(n))} = ${fmt(a)}.` };
});
add('sumsq', 'odd', 'Square-sum patterns', [5, 5], (R) => {
  const n = int(R, 5, 25), a = (n * (2 * n - 1) * (2 * n + 1)) / 3;
  return { q: `Find 1² + 3² + 5² + … + ${2 * n - 1}².`, a, d: [S2(2 * n - 1), 4 * S2(n), a + 2 * n - 1, S2(2 * n) - S2(n)].filter(v => v !== a), ok: v => v === loopSum(1, n, i => (2 * i - 1) ** 2),
    ex: `Sum of all squares to ${2 * n}² minus the even squares: ${fmt(S2(2 * n))} − 4 × ${fmt(S2(n))} = ${fmt(a)}. Formula: n(2n − 1)(2n + 1) ÷ 3 with n = ${n}.` };
});
add('sumsq', 'gap', 'Square-sum patterns', [5, 5], (R) => {
  const n = int(R, 5, 20), t = (n * (n + 1)) / 2, a = t * t - S2(n);
  return { q: `Find (1 + 2 + … + ${n})² − (1² + 2² + … + ${n}²).`, a, d: [t * t, S2(n), a + n, a - n].filter(v => v !== a), ok: v => v === loopSum(1, n, i => i) ** 2 - loopSum(1, n, i => i * i),
    ex: `1 + … + ${n} = ${t}, so its square is ${fmt(t * t)}. Subtract ${fmt(S2(n))}: ${fmt(a)}.` };
});

// D. Cubes
add('cubes', 'compute', 'Calculating cubes', [1, 5], (R, L) => {
  const n = int(R, ...by(L, [[2, 10], [8, 20], [15, 40], [30, 99], [100, 200]])), a = n ** 3;
  return { q: `What is ${n}³?`, a, d: [(n + 1) ** 3, (n - 1) ** 3, n * n * 3, a + n, n * n], ok: v => v === n * n * n, ex: `${n}³ = ${n} × ${n} × ${n} = ${fmt(a)}.` };
});
add('cubes', 'identify', 'Perfect cubes', [1, 3], (R, L) => {
  const k = int(R, ...by(L, [[2, 9], [6, 20], [15, 40]])), a = k ** 3;
  return { q: 'Which of these numbers is a perfect cube?', a, d: [a + 1, a - 1, k * k * (k + 1), a + k, a - k, k * k].filter(v => !isCube(v)), ok: isCube,
    ex: `${fmt(a)} = ${k} × ${k} × ${k}. The other numbers are not cubes of whole numbers.` };
});
add('cubes', 'missing', 'Cube patterns', [1, 3], (R, L) => {
  const k = int(R, 1, by(L, [5, 12, 25])), i = int(R, 1, 3), seq = [0, 1, 2, 3, 4].map(j => (k + j) ** 3), a = seq[i];
  return { q: `Find the missing number: ${seq.map((v, j) => (j === i ? '__' : fmt(v))).join(', ')}`, a, d: [a + 1, a - 1, (k + i) ** 2, Math.round((seq[i - 1] + seq[i + 1]) / 2), a + 10].filter(v => v !== a),
    ok: v => v === (Math.round(Math.cbrt(seq[i - 1])) + 1) ** 3, ex: `These are consecutive cubes: ${k}³, ${k + 1}³, … The missing term is ${k + i}³ = ${fmt(a)}.` };
});
add('cubes', 'root', 'Cube roots', [2, 5], (R, L) => {
  const k = int(R, ...by(L, [[0, 0], [2, 12], [10, 30], [20, 99], [99, 200]])), N = k ** 3;
  return { q: `What is the cube root of ${fmt(N)}?`, a: k, d: [k + 1, k - 1, k + 2, k * 3, k + 10].filter(v => v > 0), ok: v => v * v * v === N, ex: `${k} × ${k} × ${k} = ${fmt(N)}, so ∛${fmt(N)} = ${k}.` };
});
add('cubes', 'consec', 'Cube patterns', [3, 4], (R, L) => {
  const n = int(R, L === 3 ? 5 : 20, L === 3 ? 20 : 99), a = 3 * n * n + 3 * n + 1;
  return { q: `By how much is ${n + 1}³ greater than ${n}³?`, a, d: [3 * n * n, a - 1, 3 * n * n + 1, 2 * n + 1, a + 3 * n], ok: v => v === (n + 1) ** 3 - n ** 3,
    ex: `(n + 1)³ − n³ = 3n² + 3n + 1 = 3 × ${n * n} + 3 × ${n} + 1 = ${fmt(a)}.` };
});
add('cubes', 'unit', 'Cube patterns', [3, 4], (R, L) => {
  const n = int(R, L === 3 ? 21 : 101, L === 3 ? 99 : 9999), a = (n % 10) ** 3 % 10;
  return { q: `What is the units digit of ${fmt(n)}³?`, a, d: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => R() - 0.5), ok: v => v === Number(String(BigInt(n) ** 3n).slice(-1)),
    ex: `Only the units digit matters: ${n % 10}³ = ${(n % 10) ** 3}, whose units digit is ${a}.` };
});
add('cubes', 'volume', 'Cube word problems', [3, 4], (R) => {
  const k = int(R, 3, 30), V = k ** 3, a = 6 * k * k;
  return { q: `A cube has a volume of ${fmt(V)} cm³. What is its total surface area in cm²?`, a, d: [4 * k * k, k * k, 6 * k, 12 * k], ok: v => v === 6 * Math.round(Math.cbrt(V)) ** 2,
    ex: `Side = ∛${fmt(V)} = ${k} cm. Surface area = 6 × ${k}² = ${fmt(a)} cm².` };
});
add('cubes', 'mult', 'Perfect cubes', [4, 5], (R, L) => {
  const fs = [2, 3, 5].map(p => [p, R() < 0.5 ? 0 : int(R, 1, 2)]).filter(([, e]) => e); if (!fs.length) fs.push([3, 1]);
  const m0 = fs.reduce((x, [p, e]) => x * p ** e, 1), s = int(R, 1, L === 4 ? 4 : 8), N = s ** 3 * m0, a = fs.reduce((x, [p, e]) => x * p ** (3 - e), 1);
  return { q: `What is the smallest whole number by which ${fmt(N)} must be multiplied to make it a perfect cube?`, a, d: [m0, a * 2, a * 3, a + 1, m0 * m0].filter(v => v !== a),
    ok: v => { let m = 1; while (!isCube(N * m)) m++; return v === m; }, ex: `${fmt(N)} = ${s > 1 ? `${s}³ × ` : ''}${fs.map(([p, e]) => `${p}${e > 1 ? '²' : ''}`).join(' × ')}. Each prime needs a power that is a multiple of 3, so multiply by ${fs.map(([p, e]) => `${p}${3 - e > 1 ? '²' : ''}`).join(' × ')} = ${a}.` };
});
add('cubes', 'div', 'Perfect cubes', [5, 5], (R) => {
  const fs = [2, 3, 5, 7].map(p => [p, R() < 0.5 ? 0 : int(R, 1, 2)]).filter(([, e]) => e); if (!fs.length) fs.push([5, 2]);
  const m0 = fs.reduce((x, [p, e]) => x * p ** e, 1), s = int(R, 2, 9), N = s ** 3 * m0;
  return { q: `What is the smallest whole number by which ${fmt(N)} must be divided so that the quotient is a perfect cube?`, a: m0, d: [s, m0 * 2, s * s, m0 + 1, N / s].filter(v => v !== m0),
    ok: v => { for (let d = 1; d <= N; d++) if (N % d === 0 && isCube(N / d)) return v === d; return false; }, ex: `${fmt(N)} = ${s}³ × ${m0}, and ${m0} has no cube factor. Dividing by ${m0} leaves ${s}³ = ${s ** 3}.` };
});
add('cubes', 'sum', 'Sum of cubes', [4, 5], (R, L) => {
  const n = int(R, L === 4 ? 4 : 10, L === 4 ? 12 : 30), t = (n * (n + 1)) / 2, a = t * t;
  return { q: `Find 1³ + 2³ + 3³ + … + ${n}³.`, a, d: [S2(n), a - n ** 3, a + (n + 1) ** 3, t * t * 2, t * 3].filter(v => v !== a), ok: v => v === loopSum(1, n, i => i ** 3),
    ex: `1³ + … + n³ = (n(n + 1) ÷ 2)² = ${t}² = ${fmt(a)}.` };
});

// E. Olympiad extras (number patterns, reasoning)
add('mixed', 'pattern', 'Number patterns', [1, 5], (R, L) => {
  const rules = [
    [n => 3 * n + 2, 'Each term increases by 3.'], [n => n * (n + 1), 'Terms are n × (n + 1).'],
    [n => n * n + 1, 'Terms are one more than the squares.'], [n => n ** 3 - 1, 'Terms are one less than the cubes.'], [n => n ** 3 + n * n, 'Terms are n³ + n².']];
  const [f, why] = rules[Math.min(L, 5) - 1], s = int(R, 1, 4), seq = [0, 1, 2, 3, 4].map(i => f(s + i)), a = f(s + 5);
  return { q: `What comes next? ${seq.map(fmt).join(', ')}, __`, a, d: [a + 1, a - 1, 2 * seq[4] - seq[3], a + 2, seq[4] + (seq[4] - seq[3]) + 1].filter(v => v !== a),
    ok: v => v === f(s + 5), ex: `${why} The next term is ${fmt(a)}.` };
});
add('mixed', 'reason', 'Logical reasoning', [2, 5], (R, L) => {
  const n = int(R, L * 3, L * 12), a = n, sq = n * n + n;
  return { q: `A positive whole number is squared, and the number itself is added to the result. The answer is ${fmt(sq)}. What is the number?`, a, d: [a + 1, a - 1, a + 2, a - 2].filter(v => v > 0),
    ok: v => { let k = 1; while (k * k + k < sq) k++; return v === k; }, ex: `n² + n = n(n + 1) = ${fmt(sq)}. Two consecutive numbers multiply to ${fmt(sq)}: ${n} × ${n + 1}. So n = ${n}.` };
});

// ---------- catalog ----------
export const CATEGORIES = [
  { id: 'calendar', name: 'Calendar Mathematics', short: 'Calendar', icon: '📅', blurb: 'Weekdays, leap years, odd days and date arithmetic.' },
  { id: 'squares', name: 'Squares & Square Numbers', short: 'Squares', icon: '▢', blurb: 'Squares, roots, shortcuts and nearest perfect squares.' },
  { id: 'sumsq', name: 'Sum of Squares', short: 'Sum of squares', icon: 'Σ', blurb: '1² + 2² + … + n², ranges, grids and patterns.' },
  { id: 'cubes', name: 'Cubes & Cube Numbers', short: 'Cubes', icon: '◰', blurb: 'Cubes, cube roots and perfect-cube reasoning.' },
  { id: 'mixed', name: 'Mixed Mathematics Olympiad', short: 'Olympiad', icon: '★', blurb: 'Every topic plus number patterns and logic.' }];
export const LEVELS = [
  { id: 1, name: 'Beginner', count: 10, mins: 15, marks: 1, neg: 0, classes: 'Class 3 and above' },
  { id: 2, name: 'Intermediate', count: 15, mins: 25, marks: 2, neg: 0, classes: 'Class 4 and above' },
  { id: 3, name: 'Advanced', count: 20, mins: 35, marks: 2, neg: 0.5, classes: 'Class 5 and above' },
  { id: 4, name: 'Expert', count: 25, mins: 50, marks: 3, neg: 1, classes: 'Class 6 and above' },
  { id: 5, name: 'Master', count: 30, mins: 60, marks: 4, neg: 1, classes: 'Class 7 and above' }];
export const templatesFor = (cat, L) => T.filter(t => (cat === 'mixed' || t.cat === cat) && L >= t.lv[0] && L <= t.lv[1]);
export const allTemplates = () => T;

export function buildQuestion(t, R, L) {
  const g = t.make(R, L), seen = new Set([fmt(g.a)]), opts = [g.a];
  for (const v of g.d) { if (opts.length === 4) break; if (v === undefined || Number.isNaN(v) || (typeof v === 'number' && v < 0)) continue; const k = fmt(v); if (!seen.has(k) && !g.ok(v)) { seen.add(k); opts.push(v); } }
  if (opts.length < 4) return null;
  for (let i = 3; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  if (!g.ok(g.a) || opts.filter(v => g.ok(v)).length !== 1) return null; // verification gate
  return { id: `${t.cat}.${t.id}`, cat: t.cat, topic: t.topic, level: L, q: g.q, options: opts.map(fmt), answer: opts.indexOf(g.a), ex: g.ex };
}

export function generateSet(cat, level, count, seed = Date.now()) {
  const R = rng(seed), out = [], texts = new Set();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const L = level > 1 && R() < 0.3 ? level - 1 : level, pool = templatesFor(cat, L);
    // spread templates evenly before repeating any
    const used = out.reduce((m, q) => m.set(q.id, (m.get(q.id) || 0) + 1), new Map()), min = Math.min(...pool.map(t => used.get(`${t.cat}.${t.id}`) || 0));
    const fresh = tries % 3 ? pool : pool.filter(t => (used.get(`${t.cat}.${t.id}`) || 0) === min), q = buildQuestion(pick(R, fresh), R, L);
    const key = q && q.q + '|' + [...q.options].sort().join(',');
    if (q && !texts.has(key)) { texts.add(key); out.push(q); }
  }
  return out;
}

export function score(qs, answers, marks, neg) {
  const rows = qs.map((q, i) => ({ ...q, chosen: answers[i] ?? null, state: answers[i] == null ? 'skip' : answers[i] === q.answer ? 'right' : 'wrong' }));
  const c = rows.filter(r => r.state === 'right').length, w = rows.filter(r => r.state === 'wrong').length, raw = c * marks - w * neg;
  const group = key => Object.values(rows.reduce((m, r) => { const k = r[key]; m[k] ??= { key: k, n: 0, right: 0 }; m[k].n++; if (r.state === 'right') m[k].right++; return m; }, {}));
  return { rows, correct: c, wrong: w, skipped: rows.length - c - w, total: Math.max(0, raw), max: qs.length * marks, accuracy: c + w ? Math.round((c / (c + w)) * 100) : 0, byTopic: group('topic'), byLevel: group('level') };
}
