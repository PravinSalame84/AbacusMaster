import { useState, useEffect, useRef, useMemo } from 'react';
import { WS_LEVELS, KEEP, dailySheet, recentDays, dayKey, mark, isRight, autoLevel } from './worksheet.js';

const RES = 'ws-results', LV = 'ws-level';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or blocked */ } };
// keep only the KEEP most recent results
const prune = m => Object.fromEntries(Object.entries(m).sort((a, b) => b[1].at - a[1].at).slice(0, KEEP));
const niceDate = k => new Date(`${k}T12:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Problem({ q, i, value, onChange, checked, showAnswer }) {
  const ok = checked && isRight(q, value);
  return (<div className={'prob' + (checked ? (ok ? ' right' : ' wrong') : '')}>
    <span className="pnum">{i + 1}</span>
    {q.rows ? <div className="col">{q.rows.map((v, k) => <span key={k}>{k ? (v < 0 ? '−' : '+') : ''}{Math.abs(v)}</span>)}</div>
      : <div className="line">{q.text} =</div>}
    {onChange ? <input inputMode="numeric" aria-label={`Answer ${i + 1}`} value={value ?? ''} disabled={checked} onChange={e => onChange(e.target.value.replace(/[^\d.-]/g, ''))} />
      : <div className="blank">{showAnswer ? q.a : ''}</div>}
    {checked && !ok && <small className="fix">{q.a}</small>}
  </div>);
}

function Sheet({ sheet, saved, onSave, back }) {
  const [ans, setAns] = useState(() => (saved?.a ? saved.a.split('|') : Array(sheet.qs.length).fill(''))), [checked, setChecked] = useState(!!saved);
  const [secs, setSecs] = useState(saved?.t || 0), t0 = useRef(Date.now() - (saved?.t || 0) * 1000), top = useRef(null);
  useEffect(() => { if (checked) return; const t = setInterval(() => setSecs(Math.round((Date.now() - t0.current) / 1000)), 1000); return () => clearInterval(t); }, [checked]);
  const res = checked ? mark(sheet.qs, ans) : null, filled = ans.filter(Boolean).length;
  const check = () => { const r = mark(sheet.qs, ans); setChecked(true); onSave({ ...r, t: secs, at: Date.now(), a: ans.join('|') }); top.current?.scrollIntoView({ behavior: 'smooth' }); };
  return (<section ref={top}>
    <button className="ghost small" onClick={back}>← Worksheets</button>
    <div className="row between"><div><p className="eyebrow">{sheet.date ? niceDate(sheet.date) : 'Imported'}</p><h2>{sheet.title}</h2></div>
      <span className="timer">⏱ {mmss(secs)}</span></div>
    {res && <div className="ws-result" role="status">
      <div className="ring" style={{ '--p': res.pct }}><span>{res.pct}%</span></div>
      <div className="facts"><div><b className="good">{res.right}</b><small>correct</small></div><div><b className="bad">{res.wrong}</b><small>wrong</small></div>
        <div><b>{res.blank}</b><small>blank</small></div><div><b>{mmss(secs)}</b><small>time</small></div></div>
    </div>}
    <div className="ws-grid">{sheet.qs.map((q, i) => <Problem key={i} q={q} i={i} value={ans[i]} checked={checked} onChange={v => setAns(a => a.map((x, j) => (j === i ? v : x)))} />)}</div>
    {!checked ? <div className="row"><button className="primary big-btn" onClick={check}>Check answers ({filled}/{sheet.qs.length} filled)</button></div>
      : <div className="row"><button className="ghost" onClick={() => { setAns(Array(sheet.qs.length).fill('')); setChecked(false); t0.current = Date.now(); setSecs(0); }}>Try again</button><button className="primary" onClick={back}>Done</button></div>}
  </section>);
}

function PrintSheet({ sheet, withKey }) {
  return (<div className="ws-print" aria-hidden="true">
    <div className="ws-head"><div><b>Abacus Master</b> · {sheet.title}</div><div>{sheet.date ? niceDate(sheet.date) : ''}</div></div>
    <div className="ws-fields"><span>Name: ______________________</span><span>Time: ________</span><span>Score: ____ / {sheet.qs.length}</span></div>
    <div className="ws-grid print">{sheet.qs.map((q, i) => <Problem key={i} q={q} i={i} showAnswer={withKey} />)}</div>
    {withKey && <p className="ws-foot">Answer key</p>}
  </div>);
}

export default function Worksheets() {
  const [level, setLevelRaw] = useState(() => load(LV, 1)), [results, setResults] = useState(() => load(RES, {}));
  const [open, setOpen] = useState(null), [printing, setPrinting] = useState(null), [today, setToday] = useState(dayKey);
  const setLevel = l => { setLevelRaw(l); store(LV, l); };
  // new sheet appears automatically at midnight, even if the app stays open
  useEffect(() => { const t = setInterval(() => setToday(dayKey()), 60000); return () => clearInterval(t); }, []);
  const sheetToday = useMemo(() => dailySheet(today, level), [today, level]);
  const days = useMemo(() => recentDays(KEEP), [today]);
  useEffect(() => { if (!printing) return; const done = () => setPrinting(null); window.addEventListener('afterprint', done); const t = setTimeout(() => window.print(), 50); return () => { clearTimeout(t); window.removeEventListener('afterprint', done); }; }, [printing]);
  const save = (id, r) => { const m = prune({ ...results, [id]: r }); setResults(m); store(RES, m); if (id === sheetToday.id) { const nl = autoLevel(m, level); if (nl !== level) setLevel(nl); } };
  const streak = (() => { let n = 0; for (const d of days) { if (Object.keys(results).some(k => k.startsWith(`d:${d}:`))) n++; else if (d !== today) break; } return n; })();

  if (open) return <Sheet key={open.id} sheet={open} saved={results[open.id]} onSave={r => save(open.id, r)} back={() => setOpen(null)} />;
  const r0 = results[sheetToday.id], done = Object.values(results), avg = done.length ? Math.round(done.reduce((s, r) => s + r.pct, 0) / done.length) : null;
  return (<section>
    <div className="no-print">
      <div className="hero">
        <div><p className="eyebrow">Daily worksheet · {niceDate(today)}</p><h2>Today’s practice sheet</h2>
          <p className="lead">A new sheet arrives automatically every day. Do it on screen for instant marks, or print it on A4.</p></div>
        <dl className="stats"><div><dt>Streak</dt><dd>{streak}<small> day{streak === 1 ? '' : 's'}</small></dd></div><div><dt>Sheets done</dt><dd>{done.length}</dd></div><div><dt>Average</dt><dd>{avg ?? '–'}{avg !== null && <small>%</small>}</dd></div></dl>
      </div>
      <div className="tabs" role="tablist" aria-label="Worksheet level">{WS_LEVELS.map(l => <button key={l.id} role="tab" aria-selected={l.id === level} className={l.id === level ? 'on' : ''} title={l.desc} onClick={() => setLevel(l.id)}>{l.name}</button>)}</div>
      <p className="muted small-t">{WS_LEVELS[level - 1].desc}. The level adjusts itself: two sheets at 90%+ move up, two below 50% move down.</p>
      <div className="row">
        <button className="primary big-btn" onClick={() => setOpen(sheetToday)}>{r0 ? `Review today’s sheet · ${r0.pct}%` : 'Start today’s sheet'}</button>
        <button className="ghost" onClick={() => setPrinting({ sheet: sheetToday, key: false })}>🖨 Print A4</button>
        <button className="ghost" onClick={() => setPrinting({ sheet: sheetToday, key: true })}>Print answer key</button>
      </div>

      <h3>Last {KEEP} days</h3>
      <ul className="ws-days">{days.map(d => { const s = dailySheet(d, level), r = results[s.id]; return (<li key={d}>
        <button className={'ws-day' + (r ? ' done' : '')} onClick={() => setOpen(s)}><span>{d === today ? 'Today' : niceDate(d)}</span><b>{r ? `${r.pct}%` : 'Open'}</b></button></li>); })}</ul>

    </div>
    {printing && <PrintSheet sheet={printing.sheet} withKey={printing.key} />}
  </section>);
}
