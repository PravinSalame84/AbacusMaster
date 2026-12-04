import {useState,useEffect,useRef} from 'react';
import Multiplayer from './Multiplayer.jsx';
import {lazy,Suspense} from 'react';
const Competitions=lazy(()=>import('./Competition.jsx'));
const Worksheets=lazy(()=>import('./Worksheets.jsx'));
const THEME='abacus-theme';
function useTheme(){const [t,setT]=useState(()=>{try{return localStorage.getItem(THEME)||'system'}catch{return 'system'}});
 useEffect(()=>{if(t==='system')document.documentElement.removeAttribute('data-theme');else document.documentElement.dataset.theme=t;try{localStorage.setItem(THEME,t)}catch{}},[t]);
 return [t,()=>setT(t==='system'?'dark':t==='dark'?'light':'system')]}
import Abacus,{blank,value} from './Abacus.jsx';
import {LEVELS,make,grade,loadHistory,saveHistory} from './engine.js';

const LESSONS=[
{t:'Reading the beads',rods:1,target:null,b:'Each rod is one place: ones on the right, then tens, then hundreds. A bead counts only when pushed to the middle bar. Each top bead is worth 5. Each bottom bead is worth 1. Try pushing beads up and down.'},
{t:'Numbers 1 to 4',rods:1,target:4,b:'Push bottom beads up to the bar to count 1, 2, 3, 4. Set the abacus to 4.'},
{t:'The five bead',rods:1,target:5,b:'Four ones are the most a rod can hold. For 5, pull the top bead down to the bar and clear the bottom beads. Set 5.'},
{t:'Numbers 6 to 9',rods:1,target:8,b:'Add the top bead (5) and bottom beads together. 8 = 5 + 3. Set 8.'},
{t:'The tens rod',rods:2,target:47,b:'The left rod counts tens. 47 = 4 tens + 7 ones. Set 47.'},
{t:'Adding',rods:2,target:35,b:'Set 23, then add 12: push one bead on the tens rod and two on the ones rod. The answer is 35. Set 35 to finish.'},
{t:'Small friends (5)',rods:1,target:7,b:'To add 4 to 3 you run out of bottom beads. Add 5 with the top bead, then remove 1: 3 + 4 = 3 + 5 − 1 = 7. Set 3, do +5 −1, and you reach 7.'},
{t:'Big friends (10)',rods:2,target:12,b:'To add 5 to 7 you need a carry. Add 10 on the tens rod and remove 5 on the ones rod: 7 + 5 = 7 + 10 − 5 = 12. Set 12.'},
{t:'Subtracting',rods:2,target:25,b:'Set 48, then subtract 23: remove 2 tens and 3 ones. You are left with 25. Set 25.'},
{t:'Multiply and divide',rods:2,target:42,b:'Split the sum into parts. 14 × 3 = 10 × 3 + 4 × 3 = 30 + 12 = 42. For division, work backwards: 42 ÷ 3 asks what times 3 makes 42. Set 42.'}];

const DONE_KEY='abacus-lessons-done';
function Learn(){
 const [i,setI]=useState(0),L=LESSONS[i],[rods,setRods]=useState(blank(L.rods));
 const [done,setDone]=useState(()=>{try{return JSON.parse(localStorage.getItem(DONE_KEY))||[]}catch{return[]}});
 const go=j=>{setI(j);setRods(blank(LESSONS[j].rods))};
 const v=value(rods),ok=L.target!==null&&v===L.target;
 useEffect(()=>{if((ok||(L.target===null&&v>0))&&!done.includes(i)){const d=[...done,i];setDone(d);try{localStorage.setItem(DONE_KEY,JSON.stringify(d))}catch{}}},[ok,v,i]);
 return(<section className="learn">
  <aside className="lesson-nav" aria-label="Lessons">
   <p className="eyebrow">Course · {done.length}/{LESSONS.length} complete</p>
   <div className="meter" aria-hidden="true"><i style={{transform:`scaleX(${done.length/LESSONS.length})`}}/></div>
   <ol>{LESSONS.map((x,j)=><li key={j}><button className={(j===i?'cur ':'')+(done.includes(j)?'done':'')} aria-current={j===i?'step':undefined} onClick={()=>go(j)}>
    <span className="step-dot" aria-hidden="true">{done.includes(j)?'✓':j+1}</span><span>{x.t}</span></button></li>)}</ol>
  </aside>
  <div className="lesson-main">
   <p className="eyebrow">Lesson {i+1} of {LESSONS.length}</p><h2>{L.t}</h2><p className="lead">{L.b}</p>
   <div className="desk">
    <div className="desk-top"><div className="readout-big" aria-live="polite"><small>The abacus shows</small><b>{v}</b></div>
     {L.target!==null&&<div className={'goal'+(ok?' met':'')}>{ok?'✓ Goal reached':<>Goal <b>{L.target}</b></>}</div>}</div>
    <Abacus rods={rods} onChange={setRods}/>
    <p className="muted small-t center">Tap a bead to slide it to the bar. Beads touching the bar count: top bead = 5, each bottom bead = 1.</p>
   </div>
   {ok&&<p className="success" role="status">Nicely done! {i<LESSONS.length-1?'Move on to the next lesson when ready.':'You finished the course.'}</p>}
   <div className="row between"><button className="ghost" disabled={!i} onClick={()=>go(i-1)}>← Previous</button>
    <button className="ghost" onClick={()=>setRods(blank(L.rods))} disabled={!v}>Clear beads</button>
    <button className="primary" onClick={()=>go(i+1)} disabled={i===LESSONS.length-1}>Next lesson →</button></div>
  </div></section>);
}

function Picker({level,setLevel}){
 return(<div className="levels">{LEVELS.map(l=>(<button key={l.id} className={'lv'+(l.id===level.id?' on':'')} onClick={()=>setLevel(l)}>
  <b>Level {l.id}: {l.title}</b><small>{l.desc}</small></button>))}</div>);
}

function Practice({level,setLevel}){
 const [q,setQ]=useState(()=>make(level)),[v,setV]=useState(''),[fb,setFb]=useState(null),[st,setSt]=useState({ok:0,n:0,streak:0});
 const [help,setHelp]=useState(false),[rods,setRods]=useState(blank(5));
 useEffect(()=>{setQ(make(level));setFb(null);setV('')},[level]);
 const check=e=>{e.preventDefault();if(fb||v==='')return;const ok=Number(v)===q.a;setFb(ok);
  setSt(s=>({ok:s.ok+ok,n:s.n+1,streak:ok?s.streak+1:0}))};
 const next=()=>{setQ(make(level));setFb(null);setV('');setRods(blank(5))};
 return(<section><h2>Practice</h2><Picker level={level} setLevel={setLevel}/>
  <div className="card"><div className="q">{q.q} = ?</div>
  <form onSubmit={check} className="row"><input autoFocus inputMode="numeric" value={v} onChange={e=>setV(e.target.value.replace(/[^0-9]/g,''))} aria-label="Your answer"/>
   {fb===null?<button>Check answer</button>:<button type="button" onClick={next}>Next question</button>}</form>
  {fb!==null&&<p className={fb?'good':'bad'}>{fb?'Correct!':`Not quite. The answer is ${q.a}.`}</p>}
  <p className="muted">Score {st.ok}/{st.n}. Streak {st.streak}.</p>
  <label className="muted"><input type="checkbox" checked={help} onChange={e=>setHelp(e.target.checked)}/> Show a practice abacus</label>
  {help&&<><Abacus rods={rods} onChange={setRods}/><p className="readout">Reads <b>{value(rods)}</b></p></>}</div></section>);
}

const N=10,SECS=600;
function Exam({level,setLevel,onDone}){
 const [run,setRun]=useState(false);
 if(!run)return(<section><h2>Practice exam</h2><Picker level={level} setLevel={setLevel}/>
  <p className="lead">{N} questions, {SECS/60} minutes. No hints and no feedback until the end.</p>
  <button onClick={()=>setRun(true)}>Start exam: Level {level.id}</button></section>);
 return <Running level={level} onDone={onDone}/>;
}
function Running({level,onDone}){
 const [qs]=useState(()=>Array.from({length:N},()=>make(level)));
 const [i,setI]=useState(0),[v,setV]=useState(''),[left,setLeft]=useState(SECS);
 const ans=useRef([]),done=useRef(false),cur=useRef('');cur.current=v;
 const finish=()=>{if(done.current)return;done.current=true;if(cur.current!==''&&ans.current[i]===undefined)ans.current[i]=cur.current;
  const items=qs.map((q,k)=>({q:q.q,a:q.a,y:ans.current[k]??'',ok:Number(ans.current[k])===q.a&&ans.current[k]!==undefined}));
  onDone({level:level.id,score:items.filter(x=>x.ok).length,total:N,secs:SECS-left,items,date:new Date().toISOString()})};
 useEffect(()=>{const t=setInterval(()=>setLeft(l=>l-1),1000);return()=>clearInterval(t)},[]);
 useEffect(()=>{if(left<=0)finish()},[left]);
 const next=e=>{e.preventDefault();ans.current[i]=v;setV('');if(i+1===N)finish();else setI(i+1)};
 return(<section><div className="row between"><h2>Question {i+1} of {N}</h2>
  <b className={left<60?'bad':''}>{Math.floor(Math.max(left,0)/60)}:{String(Math.max(left,0)%60).padStart(2,'0')}</b></div>
  <div className="card"><div className="q">{qs[i].q} = ?</div>
  <form onSubmit={next} className="row"><input autoFocus inputMode="numeric" value={v} onChange={e=>setV(e.target.value.replace(/[^0-9]/g,''))} aria-label="Your answer"/>
   <button>{i+1===N?'Finish exam':'Next question'}</button></form></div></section>);
}

function Result({r,again}){
 const p=Math.round(r.score/r.total*100);
 return(<section><h2>Your result</h2>
  <div className="card center"><div className="big">{r.score}/{r.total}</div><p className="lead">{p}%. {grade(p)}. Level {r.level}, finished in {Math.floor(r.secs/60)}m {r.secs%60}s.</p></div>
  <h3>Review</h3><table><thead><tr><th>Question</th><th>Your answer</th><th>Correct</th></tr></thead><tbody>
  {r.items.map((x,k)=><tr key={k} className={x.ok?'good':'bad'}><td>{x.q}</td><td>{x.y===''?'—':x.y}</td><td>{x.a}</td></tr>)}</tbody></table>
  <button onClick={again}>Take another exam</button></section>);
}

function Progress({hist,clear}){
 const best=LEVELS.map(l=>{const h=hist.filter(x=>x.level===l.id);return{l,n:h.length,b:h.length?Math.max(...h.map(x=>Math.round(x.score/x.total*100))):null}});
 return(<section><h2>Your progress</h2><div className="levels">{best.map(({l,n,b})=>(<div className="lv" key={l.id}>
  <b>Level {l.id}: {l.title}</b><small>{n?`Best ${b}%. ${n} exam${n>1?'s':''}. ${b>=80?'Level cleared.':'Score 80% to clear it.'}`:'No exams yet.'}</small></div>))}</div>
  <h3>Recent exams</h3>{hist.length?<table><tbody>{[...hist].reverse().slice(0,10).map((x,k)=><tr key={k}>
   <td>{new Date(x.date).toLocaleDateString()}</td><td>Level {x.level}</td><td>{x.score}/{x.total}</td></tr>)}</tbody></table>:<p className="muted">Take a practice exam to see results here.</p>}
  {hist.length>0&&<button className="ghost" onClick={clear}>Clear history</button>}</section>);
}

export default function App(){
 const [tab,setTab]=useState('contest'),[theme,cycle]=useTheme(),[level,setLevel]=useState(LEVELS[0]),[hist,setHist]=useState(loadHistory),[res,setRes]=useState(null);
 const done=r=>{const h=[...hist,r];setHist(h);saveHistory(h);setRes(r);setTab('result')};
 const tabs=[['contest','Competitions'],['sheets','Worksheets'],['learn','Learn'],['practice','Practice'],['exam','Abacus exam'],['compete','Live race'],['progress','Progress']];
 return(<><header><h1><span className="logo" aria-hidden="true">◉</span> Abacus Master</h1><button className="theme" onClick={cycle} aria-label={`Theme: ${theme}. Change theme`} title={`Theme: ${theme}`}>{theme==='dark'?'☾':theme==='light'?'☀':'◐'}</button><nav aria-label="Main">{tabs.map(([k,n])=>(<button key={k} className={tab===k?'on':''} aria-current={tab===k?'page':undefined} onClick={()=>{setTab(k);setRes(null)}}>{n}</button>))}</nav></header>
  <main>{tab==='sheets'&&<Suspense fallback={<p className="muted">Loading…</p>}><Worksheets/></Suspense>}{tab==='contest'&&<Suspense fallback={<p className="muted">Loading…</p>}><Competitions/></Suspense>}{tab==='learn'&&<Learn/>}{tab==='practice'&&<Practice level={level} setLevel={setLevel}/>}
  {tab==='exam'&&<Exam key={hist.length} level={level} setLevel={setLevel} onDone={done}/>}
  {tab==='compete'&&<Multiplayer level={level} setLevel={setLevel}/>}
  {tab==='result'&&res&&<Result r={res} again={()=>setTab('exam')}/>}
  {tab==='progress'&&<Progress hist={hist} clear={()=>{setHist([]);saveHistory([])}}/>}</main></>);
}
