import {useState,useRef,useEffect} from 'react';
import {LEVELS} from './engine.js';
const N=10;
const URL=import.meta.env.VITE_WS_URL||`${location.protocol==='https:'?'wss':'ws'}://${location.hostname}:3001`;
function Board({g,over}){
 const rank=[...g.players].sort((a,b)=>b.score-a.score||(a.time??1e12)-(b.time??1e12));
 return(<ol className="board">{rank.map((p,k)=>(<li key={p.id} className={p.id===g.you?'me':''}>
  <span className="pos">{k+1}</span><span className="nm">{p.name}{p.id===g.you?' (you)':''}</span>
  <span className="sc">{p.score} correct{over&&p.time?`, ${(p.time/1000).toFixed(1)}s`:''}</span>
  <progress value={p.progress} max={N} aria-label={`${p.name} progress`}/></li>))}</ol>);
}
export default function Multiplayer({level,setLevel}){
 const [g,setG]=useState(null),[err,setErr]=useState(''),[name,setName]=useState(''),[code,setCode]=useState(''),[v,setV]=useState('');
 const ws=useRef(null);
 useEffect(()=>()=>ws.current&&ws.current.close(),[]);
 const open=msg=>{setErr('');const s=new WebSocket(URL);ws.current=s;
  s.onopen=()=>s.send(JSON.stringify(msg));
  s.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='error'){setErr(m.msg);s.close()}else setG(m)};
  s.onerror=()=>setErr('Cannot reach the game server. Start it with "npm run server" and check the address.');
  s.onclose=()=>setG(null)};
 const send=m=>ws.current.send(JSON.stringify(m));
 const leave=()=>{ws.current&&ws.current.close();setG(null)};
 if(!g)return(<section><h2>Compete online</h2>
  <p className="lead">Race friends on the same questions. Create a room and share the 4-digit code, or join one.</p>
  <label className="field">Your name<input value={name} maxLength={16} onChange={e=>setName(e.target.value)}/></label>
  <h3>Create a room</h3><div className="levels">{LEVELS.map(l=>(<button key={l.id} className={'lv'+(l.id===level.id?' on':'')} onClick={()=>setLevel(l)}><b>Level {l.id}</b><small>{l.title}</small></button>))}</div>
  <button disabled={!name.trim()} onClick={()=>open({t:'create',name,level:level.id})}>Create room</button>
  <h3>Join a room</h3><div className="row"><input inputMode="numeric" placeholder="Room code" value={code} maxLength={4} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} aria-label="Room code"/>
  <button disabled={!name.trim()||code.length<4} onClick={()=>open({t:'join',name,code})}>Join room</button></div>
  {err&&<p className="bad" role="alert">{err}</p>}</section>);
 const me=g.players.find(p=>p.id===g.you),i=me?me.progress:0;
 if(g.status==='lobby')return(<section><h2>Room {g.code}</h2><p className="lead">Level {g.level}: {LEVELS[g.level-1].title}. Share this code. {g.players.length} player{g.players.length>1?'s':''} joined.</p>
  <Board g={g}/><div className="row">{g.host===g.you?<button onClick={()=>send({t:'start'})}>Start game</button>:<span className="muted">Waiting for the host to start.</span>}
  <button className="ghost" onClick={leave}>Leave room</button></div></section>);
 if(g.status==='over')return(<section><h2>Final results</h2><Board g={g} over/><button onClick={leave}>Back to lobby</button></section>);
 const submit=e=>{e.preventDefault();if(v==='')return;send({t:'answer',v});setV('')};
 return(<section><h2>{i<N?`Question ${i+1} of ${N}`:'Finished! Waiting for others'}</h2>
  {i<N&&<div className="card"><div className="q">{g.qs[i]} = ?</div><form onSubmit={submit} className="row">
   <input autoFocus inputMode="numeric" value={v} onChange={e=>setV(e.target.value.replace(/\D/g,''))} aria-label="Your answer"/><button>Submit answer</button></form></div>}
  <h3>Live scores</h3><Board g={g}/></section>);
}
