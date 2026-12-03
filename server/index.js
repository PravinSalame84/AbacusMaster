import {WebSocketServer} from 'ws';
import {LEVELS,make} from '../src/engine.js';
const N=10,rooms=new Map(),port=process.env.PORT||3001,wss=new WebSocketServer({port});
const newCode=()=>{let c;do c=String(Math.floor(1000+Math.random()*9000));while(rooms.has(c));return c};
const send=(ws,m)=>ws.readyState===1&&ws.send(JSON.stringify(m));
const all=r=>[...r.players.values()].every(p=>p.progress===N);
function push(r){const players=[...r.players.values()].map(({id,name,score,progress,time})=>({id,name,score,progress,time}));
 for(const p of r.players.values())send(p.ws,{t:'state',code:r.code,you:p.id,host:r.host,status:r.status,level:r.level,players,qs:r.status==='lobby'?[]:r.qs.map(q=>q.q)})}
wss.on('connection',ws=>{let room,me;
 const join=(r,name)=>{me={id:Math.random().toString(36).slice(2,8),name:String(name||'Player').slice(0,16),score:0,progress:0,time:null,ws};
  r.players.set(me.id,me);room=r;if(!r.host)r.host=me.id;push(r)};
 ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch{return}
  if(m.t==='create'&&!room){const r={code:newCode(),players:new Map(),host:null,status:'lobby',level:Number(m.level)||1,qs:[],start:0};rooms.set(r.code,r);join(r,m.name)}
  else if(m.t==='join'&&!room){const r=rooms.get(String(m.code).trim());
   if(!r)return send(ws,{t:'error',msg:'Room not found. Check the 4-digit code.'});
   if(r.status!=='lobby')return send(ws,{t:'error',msg:'That game has already started.'});
   if(r.players.size>=20)return send(ws,{t:'error',msg:'That room is full.'});join(r,m.name)}
  else if(m.t==='start'&&room&&room.host===me.id&&room.status==='lobby'){
   const lv=LEVELS.find(l=>l.id===room.level)||LEVELS[0];room.qs=Array.from({length:N},()=>make(lv));room.status='playing';room.start=Date.now();push(room)}
  else if(m.t==='answer'&&room&&room.status==='playing'&&me.progress<N){
   if(String(m.v)!==''&&Number(m.v)===room.qs[me.progress].a)me.score++;
   me.progress++;if(me.progress===N)me.time=Date.now()-room.start;
   if(all(room))room.status='over';push(room)}});
 ws.on('close',()=>{if(!room)return;room.players.delete(me.id);
  if(!room.players.size){rooms.delete(room.code);return}
  if(room.host===me.id)room.host=[...room.players.keys()][0];
  if(room.status==='playing'&&all(room))room.status='over';push(room)});
});
console.log(`Abacus Master game server running on port ${port}`);
