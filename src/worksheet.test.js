import { describe, it, expect } from 'vitest';
import { dailySheet, evaluate, mark, recentDays, autoLevel, WS_LEVELS, COUNT } from './worksheet.js';

describe('daily worksheets', () => {
  it('are identical for the same day and level (no storage needed)', () => {
    expect(dailySheet('2026-12-04', 3)).toEqual(dailySheet('2026-12-04', 3));
    expect(dailySheet('2026-12-04', 3)).not.toEqual(dailySheet('2026-12-03', 3));
  });
  it('have correct answers and never go below zero mid-sum', () => {
    for (const d of recentDays(50, new Date(2026, 11, 4))) for (const l of WS_LEVELS) {
      const s = dailySheet(d, l.id);
      expect(s.qs).toHaveLength(COUNT);
      for (const q of s.qs) {
        if (q.rows) { let t = 0; for (const v of q.rows) { t += v; expect(t).toBeGreaterThanOrEqual(0); } expect(t).toBe(q.a); }
        else if (/[²³√∛]/.test(q.text)) { const n = Number(q.text.replace(/\D/g, '')); expect(q.a).toBe(q.text.endsWith('²') ? n * n : q.text.endsWith('³') ? n ** 3 : q.text[0] === '√' ? Math.round(Math.sqrt(n)) : Math.round(Math.cbrt(n))); if (q.text[0] === '√') expect(q.a * q.a).toBe(n); if (q.text[0] === '∛') expect(q.a ** 3).toBe(n); }
        else expect(evaluate(q.text)).toBe(q.a);
      }
    }
  });
});

describe('checking and automatic level', () => {
  it('evaluates safely with precedence and rejects anything else', () => {
    expect(evaluate('2 + 3 × 4')).toBe(14);
    expect(evaluate('(2+3)x4')).toBe(20);
    expect(evaluate('84 ÷ 7')).toBe(12);
    expect(evaluate('45 − 13')).toBe(32);
    expect(evaluate('1,250 + 50')).toBe(1300);
    expect(evaluate('alert(1)')).toBeNull();
    expect(evaluate('5 ÷ 0')).toBeNull();
  });
  it('adjusts level automatically', () => {
    const r = (pct, at) => ({ pct, at });
    expect(autoLevel({ 'd:a:1': r(95, 2), 'd:b:1': r(90, 1) }, 1)).toBe(2);
    expect(autoLevel({ 'd:a:3': r(40, 2), 'd:b:3': r(30, 1) }, 3)).toBe(2);
    expect(autoLevel({ 'd:a:3': r(95, 2), 'd:b:3': r(40, 1) }, 3)).toBe(3);
    expect(autoLevel({ 'd:a:5': r(100, 2), 'd:b:5': r(100, 1) }, 5)).toBe(5);
  });
  it('marks answers', () => {
    expect(mark([{ a: 5 }, { a: 7 }, { a: 9 }], ['5', '6', ''])).toMatchObject({ right: 1, wrong: 1, blank: 1, pct: 33 });
  });
});
