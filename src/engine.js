export const LEVELS=[
{id:1,title:'Bead basics',desc:'Add and subtract single digits',kind:'as',d:1,n:4},
{id:2,title:'Two-digit sums',desc:'Add and subtract 2-digit numbers',kind:'as',d:2,n:4},
{id:3,title:'Three-digit sums',desc:'Longer chains with 3-digit numbers',kind:'as',d:3,n:5},
{id:4,title:'Multiplication',desc:'2-digit × 1-digit, then 2-digit × 2-digit',kind:'m'},
{id:5,title:'Division and mix',desc:'Division plus mixed challenges',kind:'d'}];
const r=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
const num=d=>r(d===1?1:10**(d-1),10**d-1);
export function make(lv){
 if(lv.kind==='as'){let t=num(lv.d),s=String(t);
  for(let i=1;i<lv.n;i++){const v=num(lv.d);if(Math.random()<.5&&v<=t){t-=v;s+=` − ${v}`}else{t+=v;s+=` + ${v}`}}
  return{q:s,a:t}}
 if(lv.kind==='m'){const a=r(12,99),b=Math.random()<.5?r(2,9):r(11,25);return{q:`${a} × ${b}`,a:a*b}}
 if(Math.random()<.6){const b=r(2,12),c=r(3,60);return{q:`${b*c} ÷ ${b}`,a:c}}
 return make(LEVELS[r(0,3)]);
}
export const grade=p=>p>=90?'Master':p>=75?'Expert':p>=50?'Rising star':'Keep practising';
const K='abacus-master-history';
export const loadHistory=()=>{try{return JSON.parse(localStorage.getItem(K))||[]}catch{return[]}};
export const saveHistory=h=>{try{localStorage.setItem(K,JSON.stringify(h))}catch{}};
