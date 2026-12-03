import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { CATEGORIES, LEVELS, generateSet, score } from './math/generators.js';

const ACTIVE = 'amc-active', RESULTS = 'amc-results', NAME = 'amc-name';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
const catOf = id => CATEGORIES.find(c => c.id === id), lvOf = id => LEVELS.find(l => l.id === id);
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const dayKey = t => new Date(t).toLocaleDateString('en-CA');
const CERT_PCT = 60;

function stats(results) {
  const days = [...new Set(results.map(r => dayKey(r.at)))].sort().reverse();
  let streak = 0, d = new Date();
  if (days[0] !== dayKey(d)) d.setDate(d.getDate() - 1); // streak survives until the end of today
  for (const k of days) { if (k === dayKey(d)) { streak++; d.setDate(d.getDate() - 1); } else break; }
  const xp = results.reduce((s, r) => s + r.correct * 10 + (r.pct >= 80 ? 20 : 0), 0);
  const badges = [
    ['First steps', 'Finish your first competition', results.length > 0],
    ['Perfect paper', 'Score 100% in any competition', results.some(r => r.pct === 100)],
    ['On a roll', 'Compete 3 days in a row', streak >= 3],
    ['All-rounder', 'Finish a competition in every category', CATEGORIES.every(c => results.some(r => r.cat === c.id))],
    ['Expert mind', 'Score 70%+ at Level 4 or 5', results.some(r => r.level >= 4 && r.pct >= 70)],
    ['Master', 'Score 80%+ in a Level 5 Master paper', results.some(r => r.level === 5 && r.pct >= 80)]];
  return { streak, xp, badges };
}
const best = (results, cat, lv) => results.filter(r => r.cat === cat && r.level === lv).reduce((b, r) => Math.max(b, r.pct), -1);

export default function Competitions() {
  const [results, setResults] = useState(() => read(RESULTS, []));
  const [view, setView] = useState(() => (read(ACTIVE, null) ? { v: 'run' } : { v: 'catalog', cat: 'calendar' }));
  const finish = rec => { const r = [...results, rec].slice(-60); setResults(r); write(RESULTS, r); setView({ v: 'result', rec }); };
  if (view.v === 'run') return <Runner onDone={finish} />;
  if (view.v === 'intro') return <Intro cat={view.cat} level={view.level} back={() => setView({ v: 'catalog', cat: view.cat })} start={() => setView({ v: 'run' })} />;
  if (view.v === 'result') return <Result rec={view.rec} results={results} back={() => setView({ v: 'catalog', cat: view.rec.cat })} />;
  return <Catalog results={results} cat={view.cat} setCat={cat => setView({ v: 'catalog', cat })} open={(cat, level) => setView({ v: 'intro', cat, level })} review={rec => setView({ v: 'result', rec })} />;
}

function Catalog({ results, cat, setCat, open, review }) {
  const { streak, xp, badges } = useMemo(() => stats(results), [results]);
  const c = catOf(cat), recent = [...results].reverse().slice(0, 6);
  return (<section>
    <div className="hero">
      <div><p className="eyebrow">Mathematics competitions</p><h2>Train, compete, master.</h2>
        <p className="lead">Five challenge tracks, five levels each. Every question is checked by computer before you see it.</p></div>
      <dl className="stats">
        <div><dt>Streak</dt><dd>{streak}<small> day{streak === 1 ? '' : 's'}</small></dd></div>
        <div><dt>XP</dt><dd>{xp}</dd></div>
        <div><dt>Papers</dt><dd>{results.length}</dd></div>
      </dl>
    </div>
    <div className="tabs" role="tablist" aria-label="Competition category">
      {CATEGORIES.map(k => <button key={k.id} role="tab" aria-selected={k.id === cat} className={k.id === cat ? 'on' : ''} onClick={() => setCat(k.id)}><span aria-hidden="true">{k.icon}</span> {k.short}</button>)}
    </div>
    <h3>{c.name}</h3><p className="muted">{c.blurb}</p>
    <ol className="ladder">
      {LEVELS.map(l => { const b = best(results, cat, l.id); return (
        <li key={l.id}><button className="rung" onClick={() => open(cat, l.id)}>
          <span className="lvnum">L{l.id}</span>
          <span className="rung-body"><b>{l.name}</b><small>{l.count} questions · {l.mins} min · {l.classes}</small></span>
          <span className={'chip' + (b >= 80 ? ' ok' : '')}>{b < 0 ? 'Start' : `Best ${b}%`}</span>
        </button></li>); })}
    </ol>
    <h3>Achievements</h3>
    <ul className="badges">{badges.map(([n, d, got]) => <li key={n} className={got ? 'got' : ''}><b>{got ? '🏅' : '🔒'} {n}</b><small>{d}</small></li>)}</ul>
    <h3>Recent papers</h3>
    {recent.length ? <ul className="list">{recent.map(r => <li key={r.at}><button className="linkrow" onClick={() => review(r)}>
      <span>{catOf(r.cat).short} · L{r.level}</span><span className="muted">{new Date(r.at).toLocaleDateString()}</span><b>{r.pct}%</b></button></li>)}</ul>
      : <div className="empty">No papers yet. Pick a level above. Level 1 takes about 15 minutes.</div>}
  </section>);
}

function Intro({ cat, level, back, start }) {
  const c = catOf(cat), l = lvOf(level), [agree, setAgree] = useState(false), [name, setName] = useState(() => read(NAME, ''));
  const begin = () => {
    write(NAME, name.trim());
    const qs = generateSet(cat, level, l.count);
    write(ACTIVE, { cat, level, name: name.trim(), qs, answers: Array(qs.length).fill(null), flags: Array(qs.length).fill(false), i: 0, startedAt: Date.now(), deadline: Date.now() + l.mins * 60000 });
    start();
  };
  const rules = [
    ['Questions', `${l.count} multiple-choice questions, four options each, exactly one correct.`],
    ['Marks', `${l.count * l.marks} total. +${l.marks} per correct answer.`],
    ['Negative marking', l.neg ? `−${l.neg} for each wrong answer. Unanswered questions score 0. Your total cannot go below 0.` : 'None. Unanswered questions score 0.'],
    ['Duration', `${l.mins} minutes. The timer keeps running if you leave or refresh, and the paper submits itself at 0:00.`],
    ['Navigation', 'Move freely between questions, change answers, and flag any question to review later.'],
    ['Submission', 'Submit once, after a confirmation step. Answers and explanations appear only after you submit.'],
    ['Calculator', 'Not allowed. Rough paper is fine.'],
    ['Fair play', 'Work alone and without looking answers up. These results are for your own learning.'],
    ['Certificate', `Merit certificate at ${CERT_PCT}% or above; participation certificate otherwise.`]];
  return (<section className="narrow">
    <button className="ghost small" onClick={back}>← All levels</button>
    <p className="eyebrow">{c.name}</p><h2>Level {l.id} · {l.name}</h2>
    <div className="facts"><div><b>{l.count}</b><small>questions</small></div><div><b>{l.count * l.marks}</b><small>marks</small></div><div><b>{l.mins}</b><small>minutes</small></div><div><b>{l.classes.replace(' and above', '+')}</b><small>eligible</small></div></div>
    <dl className="rules">{rules.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <label className="field">Name on certificate (optional)<input value={name} maxLength={40} onChange={e => setName(e.target.value)} /></label>
    <label className="check"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /> I have read the rules and will compete fairly.</label>
    <button className="primary big-btn" disabled={!agree} onClick={begin}>Start competition</button>
  </section>);
}

function Runner({ onDone }) {
  const [a, setA] = useState(() => read(ACTIVE, null)), [now, setNow] = useState(Date.now()), [confirm, setConfirm] = useState(false);
  const done = useRef(false), dlg = useRef(null);
  const save = useCallback(p => setA(x => { const n = { ...x, ...p }; write(ACTIVE, n); return n; }), []);
  const submit = useCallback(auto => {
    if (done.current || !a) return; done.current = true; // guard against double submission
    const l = lvOf(a.level), s = score(a.qs, a.answers, l.marks, l.neg);
    write(ACTIVE, null);
    onDone({ at: Date.now(), cat: a.cat, level: a.level, name: a.name, auto, secs: Math.min(Math.round((Date.now() - a.startedAt) / 1000), l.mins * 60), ...s, pct: Math.round((s.total / s.max) * 100), flags: a.flags });
  }, [a, onDone]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const left = a ? Math.max(0, Math.ceil((a.deadline - now) / 1000)) : 0;
  useEffect(() => { if (a && left === 0) submit(true); }, [left, a, submit]);
  useEffect(() => { confirm ? dlg.current?.showModal?.() : dlg.current?.close?.(); }, [confirm]);
  useEffect(() => {
    const k = e => { if (!a || confirm || e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; const n = 'abcd'.indexOf(e.key.toLowerCase());
      if (n >= 0) choose(n); else if (e.key === 'ArrowRight') go(a.i + 1); else if (e.key === 'ArrowLeft') go(a.i - 1); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  if (!a) return <section className="empty">No competition in progress.</section>;
  const q = a.qs[a.i], n = a.qs.length, answered = a.answers.filter(x => x !== null).length, flagged = a.flags.filter(Boolean).length;
  const go = i => i >= 0 && i < n && save({ i });
  const choose = k => save({ answers: a.answers.map((v, j) => (j === a.i ? (v === k ? null : k) : v)) });
  return (<section className="exam">
    <div className="exam-bar">
      <span className="muted">{catOf(a.cat).short} · Level {a.level}</span>
      <span className={'timer' + (left < 60 ? ' warn' : '')} role="timer" aria-label={`${mmss(left)} remaining`}>⏱ {mmss(left)}</span>
      <span className="saved" aria-live="polite">✓ Saved on this device</span>
    </div>
    <div className="meter" aria-hidden="true"><i style={{ transform: `scaleX(${answered / n})` }} /></div>
    <div className="exam-grid">
      <div className="qcard">
        <p className="eyebrow">Question {a.i + 1} of {n} · {q.topic}</p>
        <p className="qtext">{q.q}</p>
        <div className="opts" role="radiogroup" aria-label="Answer options">
          {q.options.map((o, k) => <button key={k} role="radio" aria-checked={a.answers[a.i] === k} className={'opt' + (a.answers[a.i] === k ? ' on' : '')} onClick={() => choose(k)}>
            <span className="letter">{'ABCD'[k]}</span><span>{o}</span></button>)}
        </div>
        <div className="row between">
          <button className="ghost" disabled={!a.i} onClick={() => go(a.i - 1)}>← Previous</button>
          <button className={'ghost' + (a.flags[a.i] ? ' flagged' : '')} aria-pressed={a.flags[a.i]} onClick={() => save({ flags: a.flags.map((f, j) => (j === a.i ? !f : f)) })}>⚑ {a.flags[a.i] ? 'Flagged' : 'Flag for review'}</button>
          {a.i < n - 1 ? <button className="primary" onClick={() => go(a.i + 1)}>Next →</button> : <button className="primary" onClick={() => setConfirm(true)}>Finish</button>}
        </div>
      </div>
      <aside className="palette-wrap">
        <p className="muted small-t">{answered} answered · {n - answered} left · {flagged} flagged</p>
        <div className="palette">{a.qs.map((_, j) => <button key={j} aria-label={`Question ${j + 1}${a.answers[j] !== null ? ', answered' : ''}${a.flags[j] ? ', flagged' : ''}`}
          className={[j === a.i && 'cur', a.answers[j] !== null && 'ans', a.flags[j] && 'flag'].filter(Boolean).join(' ')} onClick={() => go(j)}>{j + 1}</button>)}</div>
        <p className="legend"><i className="ans" /> answered <i className="flag" /> flagged <i /> not answered</p>
        <button className="primary wide" onClick={() => setConfirm(true)}>Submit paper</button>
      </aside>
    </div>
    <dialog ref={dlg} onClose={() => setConfirm(false)} aria-labelledby="sub-t">
      <h3 id="sub-t">Submit your paper?</h3>
      <p>You answered <b>{answered}</b> of {n}.{n - answered ? ` ${n - answered} unanswered will score 0.` : ''}{flagged ? ` ${flagged} still flagged.` : ''}</p>
      <p className="muted">You cannot change answers after submitting.</p>
      <div className="row"><button className="ghost" onClick={() => setConfirm(false)}>Keep working</button><button className="primary" onClick={() => submit(false)}>Submit</button></div>
    </dialog>
  </section>);
}

function Bars({ title, rows, label }) {
  return (<div className="card"><h4>{title}</h4>{rows.map(r => { const p = Math.round((r.right / r.n) * 100); return (
    <div key={r.key} className="bar-row"><span>{label(r.key)}</span><span className="track"><i style={{ width: `${p}%` }} className={p < 60 ? 'low' : ''} /></span><b>{r.right}/{r.n}</b></div>); })}</div>);
}

function Result({ rec, results, back }) {
  const [filter, setFilter] = useState('all'), c = catOf(rec.cat), l = lvOf(rec.level);
  const prev = results.filter(r => r.cat === rec.cat && r.level === rec.level && r.at < rec.at);
  const pb = prev.length ? Math.max(...prev.map(r => r.pct)) : null, weak = rec.byTopic.filter(t => t.right / t.n < 0.6).map(t => t.key);
  const rows = rec.rows.map((r, i) => ({ ...r, i, flag: rec.flags?.[i] })).filter(r => filter === 'all' || (filter === 'flag' ? r.flag : r.state === filter));
  return (<section>
    <div className="no-print">
      <button className="ghost small" onClick={back}>← Competitions</button>
      <div className="score-hero">
        <div className="ring" style={{ '--p': rec.pct }}><span>{rec.pct}%</span></div>
        <div><p className="eyebrow">{c.name} · Level {l.id} {l.name}</p><h2>{rec.total} / {rec.max} marks</h2>
          <p className="muted">{rec.auto ? 'Submitted automatically when time ran out. ' : ''}{pb === null ? 'Your first attempt at this level.' : rec.pct > pb ? `New personal best (previous ${pb}%).` : `Personal best: ${pb}%.`}</p></div>
      </div>
      <div className="facts">
        <div><b className="good">{rec.correct}</b><small>correct</small></div><div><b className="bad">{rec.wrong}</b><small>incorrect</small></div>
        <div><b>{rec.skipped}</b><small>unanswered</small></div><div><b>{rec.accuracy}%</b><small>accuracy</small></div><div><b>{mmss(rec.secs)}</b><small>time</small></div>
      </div>
      <p className="muted small-t">Rank and percentile need other students' results, and this version keeps results only on this device, so neither is shown.</p>
      <div className="two">
        <Bars title="By topic" rows={rec.byTopic} label={k => k} />
        <Bars title="By difficulty" rows={rec.byLevel} label={k => `Level ${k} · ${lvOf(Number(k)).name}`} />
      </div>
      {weak.length > 0 && <div className="card tip"><h4>Focus next on</h4><p>{weak.join(', ')}. Read the explanations below, then try a Level {Math.max(1, rec.level - 1)} paper in this category.</p></div>}
      <div className="row"><button className="primary" onClick={() => window.print()}>🎓 Print {rec.pct >= CERT_PCT ? 'merit' : 'participation'} certificate</button></div>
      <h3>Answer review</h3>
      <div className="tabs small">{[['all', 'All'], ['wrong', 'Incorrect'], ['skip', 'Unanswered'], ['right', 'Correct'], ['flag', 'Flagged']].map(([k, t]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{t}</button>)}</div>
      {rows.length ? <ol className="review">{rows.map(r => <li key={r.i} className={r.state}>
        <p className="eyebrow">Q{r.i + 1} · {r.topic} · {r.state === 'right' ? 'Correct' : r.state === 'wrong' ? 'Incorrect' : 'Unanswered'}</p>
        <p className="qtext sm">{r.q}</p>
        <p>Your answer: <b>{r.chosen === null ? '—' : r.options[r.chosen]}</b>{r.state !== 'right' && <> · Correct: <b className="good">{r.options[r.answer]}</b></>}</p>
        <p className="explain">{r.ex}</p></li>)}</ol> : <div className="empty">Nothing in this filter.</div>}
    </div>
    <div className="cert" aria-hidden="true">
      <p className="eyebrow">Abacus Master · Mathematics Competitions</p>
      <h1>Certificate of {rec.pct >= CERT_PCT ? 'Merit' : 'Participation'}</h1>
      <p>This certifies that</p><h2>{rec.name || '____________________'}</h2>
      <p>{rec.pct >= CERT_PCT ? 'achieved' : 'took part in'} the <b>{c.name}</b>, Level {l.id} ({l.name}){rec.pct >= CERT_PCT ? <>, scoring <b>{rec.total}/{rec.max}</b> ({rec.pct}%)</> : null}.</p>
      <p className="muted">{new Date(rec.at).toLocaleDateString(undefined, { dateStyle: 'long' })} · Certificate no. {rec.at.toString(36).toUpperCase()}</p>
    </div>
  </section>);
}
