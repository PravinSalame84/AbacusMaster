import { describe, it, expect } from 'vitest';
import { allTemplates, buildQuestion, generateSet, rng, score, CATEGORIES, LEVELS, DAYS } from './generators.js';

describe('every template produces verified single-answer MCQs', () => {
  for (const t of allTemplates()) {
    it(`${t.cat}.${t.id}`, () => {
      let built = 0;
      for (let L = t.lv[0]; L <= t.lv[1]; L++) for (let s = 1; s <= 300; s++) {
        const q = buildQuestion(t, rng(s * 7919 + L), L);
        if (!q) continue;
        built++;
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.ex.length).toBeGreaterThan(10);
        expect(q.q).not.toMatch(/NaN|undefined/);
      }
      // a template that is rejected too often by the verification gate is broken
      expect(built).toBeGreaterThan((t.lv[1] - t.lv[0] + 1) * 300 * 0.9);
    });
  }
});

describe('competition sets', () => {
  for (const c of CATEGORIES) for (const L of LEVELS) it(`${c.id} level ${L.id} gives ${L.count} unique questions`, () => {
    const qs = generateSet(c.id, L.id, L.count, 42 + L.id);
    expect(qs).toHaveLength(L.count);
    expect(new Set(qs.map(q => q.q + q.options.join())).size).toBe(L.count);
  });
});

describe('known answers', () => {
  const find = (cat, id) => allTemplates().find(t => t.cat === cat && t.id === id);
  it('calendar day-of-week agrees with real dates', () => {
    for (let s = 1; s < 200; s++) {
      const q = buildQuestion(find('calendar', 'dow'), rng(s), 4);
      const m = q.q.match(/was \(or will be\) (\d+) (\w+) (\d+)/);
      const d = new Date(`${m[2]} ${m[1]}, ${m[3]} 00:00:00 UTC`);
      if (+m[3] >= 1900) expect(q.options[q.answer]).toBe(DAYS[d.getUTCDay()]);
    }
  });
  it('scoring applies marks, negative marking and a zero floor', () => {
    const qs = [{ answer: 0, topic: 'a', level: 1 }, { answer: 1, topic: 'a', level: 1 }, { answer: 2, topic: 'b', level: 2 }];
    const r = score(qs, [0, 0, null], 4, 1);
    expect([r.correct, r.wrong, r.skipped, r.total, r.max, r.accuracy]).toEqual([1, 1, 1, 3, 12, 50]);
    expect(score(qs, [1, 0, 0], 1, 1).total).toBe(0);
  });
});
