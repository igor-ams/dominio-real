/* Domínio Real: interface, regras do tabuleiro, animações e controle do computador. */
{
const ICON={
 rei:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 1h2v2.2h2v2h-2V7h-2V5.2H9v-2h2z"/><path d="M3 9l4.5 3.8L12 7.5l4.5 5.3L21 9l-2 9H5z"/><rect x="5" y="19.2" width="14" height="2.4" rx="1"/></svg>',
 rainha:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.5 9.5l3.8 4.5 2-6 2.7 5.5L14.7 8l2 6 3.8-4.5L18.8 18H5.2z"/><circle cx="3.5" cy="8" r="1.7"/><circle cx="9.3" cy="6.3" r="1.6"/><circle cx="14.7" cy="6.3" r="1.6"/><circle cx="20.5" cy="8" r="1.7"/><rect x="5" y="19.2" width="14" height="2.4" rx="1"/></svg>',
 cavalo:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 21.5h11.5c.3-5.5-.6-10.5-3.6-13.8l.6-4.7-3 2.4C8.8 5.6 5.8 8.4 4.6 12.6c-.3 1 .5 1.9 1.5 1.6l3.3-1c.8 2.8-1.2 5.3-2.4 8.3z"/><circle cx="10.8" cy="9.6" r="1.1" fill="var(--cut)"/></svg>',
 mago:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.5 1.5L5.5 17.5h13L15 8.5l3-1.5z"/><rect x="2.5" y="18" width="19" height="3" rx="1.5"/><path d="M11.3 10.2l.6 1.4 1.5.1-1.2 1 .4 1.5-1.3-.8-1.3.8.4-1.5-1.2-1 1.5-.1z" fill="var(--cut)"/></svg>',
 arqueiro:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M7 2.5c7.5 3.5 7.5 15.5 0 19" stroke-width="2.6"/><path d="M7 2.5v19" stroke-width="1.2"/><path d="M3 12h16" stroke-width="2"/><path d="M16.5 8.8L21 12l-4.5 3.2" fill="currentColor" stroke-width="1.5"/></svg>',
 barreira:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.5 4h9v4.6h-9zM12.5 4h9v4.6h-9zM2.5 9.7h4.3v4.6H2.5zM7.8 9.7h8.4v4.6H7.8zM17.2 9.7h4.3v4.6h-4.3zM2.5 15.4h9V20h-9zM12.5 15.4h9V20h-9z"/></svg>',
 empurrador:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 6l6.5 6L2 18zM9 6l6.5 6L9 18z"/><rect x="17" y="3.5" width="4" height="17" rx="1.2"/></svg>',
 invasor:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 2l1.5 1.5-.3 3.2-9.6 9.6-4.4-4.4 9.6-9.6z"/><path d="M5.2 11.8l7 7-1.6 1.6-1.6-1.6-3.4 3.4-2.4-2.4 3.4-3.4-1.6-1.6z"/></svg>'
};
const T={
 invasor:{n:'Invasor',mv:['free',1],act:'push',d:1,desc:'Anda 1 casa em qualquer direção. Empurra 1 casa uma peça inimiga adjacente.'},
 empurrador:{n:'Empurrador',mv:['free',1],act:'push',d:99,desc:'Anda 1 casa. Empurra a peça inimiga adjacente até esbarrar em outra peça ou cair para fora do tabuleiro.'},
 barreira:{n:'Barreira',mv:['free',2],act:null,desc:'Anda até 2 casas (pode virar no caminho). Não empurra; não pode ser empurrada, expulsa nem controlada.'},
 cavalo:{n:'Cavalo',mv:['line',3],act:'push',d:1,desc:'Anda até 3 casas em linha reta. Empurra 1 casa uma peça inimiga adjacente.'},
 mago:{n:'Mago',mv:['free',1],act:'mago',cd:1,desc:'Anda 1 casa. Controla uma peça adjacente e a move até 3 casas em passos livres (pode virar no caminho, como a Barreira), podendo jogá-la no buraco ou para fora. Uma vez a cada 2 turnos.'},
 rainha:{n:'Rainha',mv:['line',99],act:'push',d:1,desc:'Anda quantas casas quiser em linha reta. Empurra 1 casa uma peça inimiga adjacente.'},
 arqueiro:{n:'Arqueiro',mv:['free',2],act:'archer',cd:1,desc:'Anda até 2 casas (pode virar no caminho). Empurra 1 casa uma peça inimiga a exatamente 2 casas em linha reta, atirando por cima. Uma vez a cada 2 turnos.'},
 rei:{n:'Rei',mv:['free',1],act:'push',d:2,desc:'Anda 1 casa. Empurra a peça inimiga adjacente 2 casas (ou até esbarrar). Não morre: volta perto da casa inicial. Leve-o à última fileira inimiga para vencer.'}
};
const DIRS=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const NAME={L:'Claras',D:'Escuras'};
const BACK=['cavalo','mago','arqueiro','rainha','rei','arqueiro','mago','cavalo'];
const FRONT=['barreira','empurrador','invasor','invasor','invasor','invasor','empurrador','barreira'];
const $=id=>document.getElementById(id);
const OPT={ally:false,dist:false,prev:true,names:true,mode:'pvp',botCol:'D',level:'medio'};
try{Object.assign(OPT,JSON.parse(localStorage.getItem('dr-opts')||'{}'))}catch(e){}
const saveOpt=()=>{try{localStorage.setItem('dr-opts',JSON.stringify(OPT))}catch(e){}};

let SLOW=false,S,hist=[],ghost={},CELL=64,F=32,SIM=false,botBusy=false,botTok=0;
const inB=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const hole=(r,c)=>(r===3||r===4)&&(c===3||c===4);
const at=(r,c)=>S.p.find(p=>p.alive&&p.r===r&&p.c===c);
const free=(r,c)=>inB(r,c)&&!hole(r,c)&&!at(r,c);
const homeRow=col=>col==='L'?7:0, goalRow=col=>col==='L'?0:7;
const sqName=(r,c)=>inB(r,c)?'abcdefgh'[c]+(8-r):(hole(r,c)?'buraco':'fora');
const other=c=>c==='L'?'D':'L';

function newGame(){
 const p=[];let id=0;
 const mk=(col,t,r,c)=>p.push({id:id++,t,col,r,c,hr:r,hc:c,alive:true,last:-99});
 for(let c=0;c<8;c++){mk('D',BACK[c],0,c);mk('D',FRONT[c],1,c);mk('L',FRONT[c],6,c);mk('L',BACK[c],7,c);}
 S={p,turn:'L',ply:0,sel:null,moved:false,ctrl:null,win:null,log:[],last:[],dirty:false};
 hist=[JSON.stringify(S)];ghost={};botTok++;botBusy=false;stopWorker();$('pieces')&&($('pieces').innerHTML='');render();maybeBot();
}
function movesFor(p){
 const [k,n]=T[p.t].mv,out=[];
 if(k==='line'){for(const [dr,dc] of DIRS){let r=p.r,c=p.c;for(let i=1;i<=n;i++){r+=dr;c+=dc;if(!free(r,c))break;out.push([r,c]);}}}
 else{const seen=new Set([p.r*8+p.c]);let fr=[[p.r,p.c]];
  for(let d=1;d<=n;d++){const nx=[];for(const [r0,c0] of fr)for(const [dr,dc] of DIRS){const r=r0+dr,c=c0+dc;if(!free(r,c)||seen.has(r*8+c))continue;seen.add(r*8+c);nx.push([r,c]);out.push([r,c]);}fr=nx;}}
 return out;
}
const ready=p=>!T[p.t].cd||S.ply-p.last>=4;
function simPush(q,d,max){
 let r=q.r,c=q.c,s=0;
 while(s<max){const nr=r+d[0],nc=c+d[1];
  if(!inB(nr,nc))return{f:'off',at:[nr,nc]};
  if(hole(nr,nc))return{f:'hole',at:[nr,nc]};
  const b=at(nr,nc);
  if(b){if(b.t!=='barreira'&&b.r===homeRow(b.col)&&(s===0||OPT.dist))return{f:'disp',at:[nr,nc],rm:b};return s===0?{f:'blocked'}:{f:'moved',at:[r,c]};}
  r=nr;c=nc;s++;}
 return{f:'moved',at:[r,c]};
}
function magoDests(q){
 const out=[],seen=new Set([(q.r+1)*10+q.c+1]);let fr=[[q.r,q.c]];
 for(let d=1;d<=3;d++){const nx=[];
  for(const [r0,c0] of fr)for(const [dr,dc] of DIRS){const r=r0+dr,c=c0+dc,k=(r+1)*10+c+1;if(seen.has(k))continue;
   if(!inB(r,c)){seen.add(k);out.push({r,c,f:'off'});continue;}
   if(hole(r,c)){seen.add(k);out.push({r,c,f:'hole'});continue;}
   if(at(r,c))continue;
   seen.add(k);out.push({r,c,f:'moved'});nx.push([r,c]);}
  fr=nx;}
 return out;
}
function actsFor(p){
 const t=T[p.t],out=[];
 if(!t.act||!ready(p))return out;
 if(t.act==='mago'){for(const d of DIRS){const q=at(p.r+d[0],p.c+d[1]);if(!q||q.t==='barreira')continue;if(q.col===p.col&&!OPT.ally)continue;const ds=magoDests(q);if(ds.length)out.push({q,mago:1,ds});}return out;}
 const reach=t.act==='archer'?2:1,dist=t.act==='archer'?1:t.d;
 for(const d of DIRS){const q=at(p.r+d[0]*reach,p.c+d[1]*reach);if(!q||q.col===p.col||q.t==='barreira')continue;const sim=simPush(q,d,dist);if(sim.f!=='blocked')out.push({q,d,dist,sim});}
 return out;
}
function kill(p,where,notes){
 if(p.t==='rei'){if(!SIM)ghost[p.id]=where;p.r=-9;p.c=-9;p.respawn=1;}
 else{p.alive=false;p.dr=where[0];p.dc=where[1];{const fem=p.t==='rainha'||p.t==='barreira';notes.push(T[p.t].n+' '+(p.col==='L'?'clar':'escur')+(fem?'a':'o')+' eliminad'+(fem?'a':'o'));}}
}
function respawnAll(notes){
 for(const k of S.p.filter(p=>p.respawn)){
  let best=null,bs=1e9;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){if(!free(r,c))continue;
   const s=Math.max(Math.abs(r-k.hr),Math.abs(c-k.hc))*1000+(Math.abs(r-k.hr)+Math.abs(c-k.hc))*10+Math.abs(r-homeRow(k.col));
   if(s<bs){bs=s;best=[r,c];}}
  k.r=best[0];k.c=best[1];delete k.respawn;
  notes.push('Rei '+(k.col==='L'?'claro':'escuro')+' volta para '+sqName(k.r,k.c));
 }
}
function checkWin(){
 const w=['L','D'].filter(col=>{const k=S.p.find(p=>p.t==='rei'&&p.col===col);return k.r===goalRow(col);});
 if(w.length)S.win=w.includes(S.turn)?S.turn:w[0];
}
function addLog(txt){S.log.unshift({n:Math.floor(S.ply/2)+1,col:S.turn,txt});}
function endTurn(){
 S.sel=null;S.ctrl=null;
 if(S.win){render();return;}
 S.ply++;S.turn=other(S.turn);S.moved=false;S.dirty=false;botBusy=false;
 hist.push(JSON.stringify(S));render();maybeBot();
}
function finishAction(p,txt,notes){
 if(T[p.t].cd)p.last=S.ply;
 respawnAll(notes);
 const cur=S.log[0];
 const line=txt+(notes.length?' · '+notes.join(' · '):'');
 if(S.moved&&cur&&cur.ply===S.ply)cur.txt+=' · '+line;else{addLog(line);S.log[0].ply=S.ply;}
 S.dirty=true;checkWin();
 if(Object.keys(ghost).length){render();setTimeout(()=>{ghost={};endTurn();},SLOW?1000:650);}else endTurn();
}
function doPush(p,a){
 const q=a.q,sim=a.sim,notes=[],from=sqName(q.r,q.c);
 S.last=[[p.r,p.c],[q.r,q.c]];
 if(sim.f==='off'||sim.f==='hole'){kill(q,sim.at,notes);}
 else if(sim.f==='disp'){const b=sim.rm;kill(b,[b.r,b.c],notes);q.r=sim.at[0];q.c=sim.at[1];notes.unshift('anti-defensiva: '+T[b.t].n+' expulso de '+sqName(sim.at[0],sim.at[1]));}
 else{q.r=sim.at[0];q.c=sim.at[1];}
 const dest=sim.f==='off'?'fora':sim.f==='hole'?'buraco':sqName(sim.at[0],sim.at[1]);
 finishAction(p,T[p.t].n+' empurrou '+T[q.t].n+' '+from+'→'+dest,notes);
}
function doMago(p,q,d){
 const notes=[],from=sqName(q.r,q.c);
 S.last=[[p.r,p.c],[q.r,q.c]];
 if(d.f==='moved'){q.r=d.r;q.c=d.c;}else kill(q,[d.r,d.c],notes);
 finishAction(p,'Mago controlou '+T[q.t].n+' '+from+'→'+(d.f==='off'?'fora':d.f==='hole'?'buraco':sqName(d.r,d.c)),notes);
}
function click(r,c){
 SLOW=botTurn();
 if(S.win)return;
 const p=S.sel!=null?S.p[S.sel]:null;
 if(S.ctrl){const d=S.ctrl.ds.find(x=>x.r===r&&x.c===c);if(d){doMago(p,S.ctrl.q,d);return;}S.ctrl=null;render();return;}
 if(!inB(r,c))return;
 const q=at(r,c);
 if(p){
  const a=actsFor(p).find(x=>x.q===q);
  if(a){if(a.mago){S.ctrl={q,ds:a.ds};render();}else doPush(p,a);return;}
  if(!S.moved&&movesFor(p).some(([mr,mc])=>mr===r&&mc===c)){
   S.last=[[p.r,p.c],[r,c]];addLog(T[p.t].n+' '+sqName(p.r,p.c)+'→'+sqName(r,c));S.log[0].ply=S.ply;
   p.r=r;p.c=c;S.moved=true;S.dirty=true;checkWin();
   if(S.win||!actsFor(p).length)endTurn();else render();return;}
 }
 if(S.moved)return;
 if(q&&q.col===S.turn)S.sel=(S.sel===q.id?null:q.id);else S.sel=null;
 render();
}
function undo(){
 botTok++;botBusy=false;stopWorker();
 if(S.dirty||S.win)S=JSON.parse(hist[hist.length-1]);
 else if(hist.length>1){hist.pop();S=JSON.parse(hist[hist.length-1]);}
 else return;
 if(OPT.mode==='bot')while(S.turn===OPT.botCol&&hist.length>1){hist.pop();S=JSON.parse(hist[hist.length-1]);}
 ghost={};render();maybeBot();
}
/* ---------- computador ---------- */
const LEVELS={facil:{time:300,maxDepth:1,noise:140},medio:{time:800,maxDepth:3,noise:35},dificil:{time:2000}};
const botTurn=()=>OPT.mode==='bot'&&S.turn===OPT.botCol&&!S.win;
let worker=null,wid=0;const pend=new Map();
function makeWorker(){
 try{
  /* a busca roda num Web Worker; aberto direto do disco (file://) alguns navegadores bloqueiam
     workers, e aí a busca roda na própria página (ENGINE, carregado por js/engine.js) */
  worker=new Worker('js/engine.js');
  worker.onmessage=e=>{const f=pend.get(e.data.id);if(f){pend.delete(e.data.id);f(e.data);}};
  worker.onerror=()=>{worker=null;for(const [id,f] of pend){pend.delete(id);f(null);}};
 }catch(e){worker=null;}
}
function stopWorker(){if(worker&&pend.size){worker.terminate();pend.clear();makeWorker();}}
function askEngine(inp){
 return new Promise(res=>{
  const sync=()=>setTimeout(()=>res(ENGINE.search(inp)),30);
  if(!worker)return sync();
  const id=++wid;pend.set(id,r=>r?res(r):sync());
  try{worker.postMessage({id,inp});}catch(e){pend.delete(id);sync();}
 });
}
function botStat(r){
 if(!r||!r.move){$('botStat').textContent='';return;}
 const turnos=r.depth===1?'1 turno':r.depth+' turnos';
 const pos=r.nodes>=1000?Math.round(r.nodes/1000).toLocaleString('pt-BR')+' mil':String(r.nodes);
 $('botStat').textContent=`Última jogada do computador: olhou ${turnos} à frente, ${pos} posições em ${(r.ms/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})} s.`;
}
function maybeBot(){
 if(!botTurn()||botBusy)return;
 botBusy=true;const tok=++botTok;render();
 const inp={pieces:S.p.map(p=>[ENGINE.TYPES.indexOf(p.t),p.col==='L'?0:1,p.alive?p.r*8+p.c:-1,p.hr*8+p.hc,p.last]),
  ply:S.ply,turn:S.turn==='L'?0:1,ally:OPT.ally,dist:OPT.dist,...(LEVELS[OPT.level]||LEVELS.medio)};
 const t0=performance.now();
 askEngine(inp).then(r=>{
  if(tok!==botTok)return;
  setTimeout(()=>{if(tok!==botTok)return;botStat(r);runBot(r&&r.move,tok);},Math.max(0,450-(performance.now()-t0)));
 });
}
function runBot(t,tok){
 if(!t){addLog('sem jogadas possíveis, passou a vez');S.log[0].ply=S.ply;botBusy=false;endTurn();return;}
 const col=S.turn,p=S.p[t.id],steps=[()=>click(p.r,p.c)];
 if(t.mv)steps.push(()=>click(t.mv[0],t.mv[1]));
 if(t.qid!=null){steps.push(()=>{const q=S.p[t.qid];click(q.r,q.c);});if(t.md)steps.push(()=>click(t.md[0],t.md[1]));}
 else steps.push(()=>{if(S.turn===col&&S.moved&&!S.win)endTurn();});
 const wait=[550,850,800];let i=0;
 const run=()=>{if(tok!==botTok)return;if(i===steps.length-1)botBusy=false;steps[i++]();if(i<steps.length)setTimeout(run,wait[i-1]||700);};
 setTimeout(run,150);
}
/* ---------- desenho ---------- */
function pos(r,c){const x=c<0?0:c>7?F+8*CELL:F+c*CELL,y=r<0?0:r>7?F+8*CELL:F+r*CELL;return{x,y,w:(c<0||c>7)?F:CELL,h:(r<0||r>7)?F:CELL};}
function box(el,r,c){const b=pos(r,c);el.style.cssText+=`left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;return el;}
function layout(){
 const avail=Math.min(window.innerWidth-28,720);
 CELL=Math.max(36,Math.min(70,Math.floor(avail/9)));F=Math.round(CELL/2);
 const B=$('board');B.style.width=B.style.height=(8*CELL+2*F)+'px';
 B.querySelectorAll('.sq,.coord,#pieces,#ov').forEach(e=>e.remove());
 let h='';
 for(let r=0;r<8;r++)for(let c=0;c<8;c++)h+=`<div class="sq ${hole(r,c)?'hole':''}" data-r="${r}" data-c="${c}" style="left:${F+c*CELL}px;top:${F+r*CELL}px;width:${CELL}px;height:${CELL}px;background:${hole(r,c)?'':(r+c)%2?'var(--sq-d)':'var(--sq-l)'}"></div>`;
 for(let i=0;i<8;i++){h+=`<div class="coord" style="left:${F+i*CELL}px;top:${F+8*CELL}px;width:${CELL}px;height:${F}px">${'abcdefgh'[i]}</div><div class="coord" style="left:0;top:${F+i*CELL}px;width:${F}px;height:${CELL}px">${8-i}</div>`;}
 B.insertAdjacentHTML('beforeend',h+'<div id="ov"></div><div id="pieces"></div>');
 B.style.setProperty('font-size',Math.max(8,CELL*0.15)+'px');
 render();
}
function render(){
 const B=$('board'),ov=$('ov'),pl=$('pieces');if(!ov)return;
 B.classList.toggle('hide-names',!OPT.names||CELL<52);
 B.querySelectorAll('.sq.last').forEach(e=>e.classList.remove('last'));
 for(const [r,c] of S.last){const e=B.querySelector(`.sq[data-r="${r}"][data-c="${c}"]`);e&&e.classList.add('last');}
 ov.innerHTML='';
 const p=S.sel!=null?S.p[S.sel]:null;
 const mk=(cls,r,c,tip)=>{const e=box(document.createElement('div'),r,c);e.className='mk '+cls;e.dataset.r=r;e.dataset.c=c;if(tip)e.title=tip;ov.appendChild(e);return e;};
 if(p&&!S.win){
  mk('selc',p.r,p.c);
  if(S.ctrl){for(const d of S.ctrl.ds)mk(d.f==='moved'?'mg':'mgk',d.r,d.c,d.f==='moved'?'Levar para '+sqName(d.r,d.c):'Eliminar ('+(d.f==='off'?'fora':'buraco')+')');}
  else{
   if(!S.moved)for(const [r,c] of movesFor(p))mk('mv',r,c);
   for(const a of actsFor(p)){const e=mk('at',a.q.r,a.q.c,a.mago?'Controlar '+T[a.q.t].n:'Empurrar '+T[a.q.t].n);
    if(!a.mago){e.onmouseenter=()=>preview(a);e.onmouseleave=()=>ov.querySelectorAll('.pv').forEach(x=>x.remove());}}
  }
 }
 for(const q of S.p){
  let el=pl.querySelector(`[data-id="${q.id}"]`);
  if(!el){el=document.createElement('div');el.dataset.id=q.id;el.className='pc '+q.col;el.innerHTML=`<div class="tk" style="--cut:${q.col==='L'?'#f6eed9':'#2b3743'}">${ICON[q.t]}</div><div class="nm">${T[q.t].n}</div>`;pl.appendChild(el);}
  const g=ghost[q.id];
  const [r,c]=g?g:q.alive?[q.r,q.c]:[q.dr,q.dc];
  const b=pos(r,c);
  const nx=b.x+(b.w-CELL)/2,ny=b.y+(b.h-CELL)/2,dead=!q.alive||!!g;
  animPiece(el,nx,ny,dead);
  el.style.width=el.style.height=CELL+'px';
  el.classList.toggle('dead',dead);el.classList.toggle('sel',S.sel===q.id);
  el.title=T[q.t].n+' ('+NAME[q.col]+')';
  let cd=el.querySelector('.cd');const own=q.col===S.turn?S.ply:S.ply+1;const cool=T[q.t].cd&&own-q.last<4&&q.alive;
  if(cool&&!cd){cd=document.createElement('div');cd.className='cd';cd.textContent='⧗';cd.title='Em recarga';el.querySelector('.tk').appendChild(cd);}
  if(!cool&&cd)cd.remove();
 }
 /* painel */
 $('tchip').className='chip '+S.turn;$('tname').textContent='Vez das '+NAME[S.turn]+(OPT.mode==='bot'&&S.turn===OPT.botCol?' (computador)':'');
 if(botTurn()){$('hint').innerHTML='<span class="thinking"></span>O computador está pensando…';}else $('hint').textContent=S.win?'Fim de jogo.':S.ctrl?'Escolha para onde levar a peça controlada (✕ = eliminar). Esc ou clique fora para cancelar.':
  !p?'Selecione uma peça das '+NAME[S.turn]+'.':S.moved?'Agora pode agir: clique num alvo com anel vermelho, ou encerre o turno.':
  'Ponto verde: mover. Anel vermelho: agir daqui, sem mover.';
 $('bend').disabled=!S.moved||!!S.win||botTurn();$('bcancel').disabled=!S.ctrl;$('bundo').disabled=!S.dirty&&hist.length<2&&!S.win;
 if(p){const t=T[p.t],cool=t.cd&&!ready(p);
  $('info').innerHTML=`<h3>${t.n} · ${NAME[p.col]}</h3><p>${t.desc}</p>${cool?'<p class="cdtxt">Ação em recarga: disponível no próximo turno.</p>':''}`;}
 else $('info').innerHTML='<h3>Nenhuma peça selecionada</h3><p class="hint" style="margin:0">Clique numa peça sua para ver o que ela faz.</p>';
 for(const col of ['L','D'])$('tray'+col).innerHTML=S.p.filter(q=>q.col===col&&!q.alive).map(q=>`<span class="${col}">${T[q.t].n}</span>`).join('')||`<span style="border:0;color:var(--muted)">${NAME[col]}: nenhuma</span>`;
 $('log').innerHTML=S.log.map(l=>`<li><b>${l.n}. ${NAME[l.col]}</b> — ${l.txt.replace(/[<>&]/g,'')}</li>`).join('')||'<li style="color:var(--muted)">Nenhuma jogada ainda.</li>';
 $('win').classList.toggle('on',!!S.win);
 if(S.win){$('wint').textContent='Vitória das '+NAME[S.win]+'!';$('winp').textContent='O Rei das '+NAME[S.win]+' chegou à última fileira adversária.';}
}
function animPiece(el,nx,ny,dead){
 const px=el._x,py=el._y,wasDead=el._dead;
 el._x=nx;el._y=ny;el._dead=dead;
 el.style.left=nx+'px';el.style.top=ny+'px';
 if(px==null||!el.animate)return;
 const moved=px!==nx||py!==ny;
 if(wasDead&&dead)return;
 if(wasDead&&!dead){el.animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1)'}],{duration:280,easing:'ease-out'});return;}
 if(!moved){if(dead&&!wasDead)el.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.3) rotate(25deg)'}],{duration:380,delay:SLOW?380:220,fill:'backwards',easing:'ease-in'});return;}
 const cells=Math.hypot(nx-px,ny-py)/CELL;
 const slide=Math.min(SLOW?900:600,(SLOW?380:190)+cells*(SLOW?70:45));
 const lift='drop-shadow(0 10px 10px rgba(0,0,0,.35))';
 let kf,dur=slide;
 if(dead&&!wasDead){dur=slide+380;const o=slide/dur;
  kf=[{offset:0,transform:`translate(${px-nx}px,${py-ny}px) scale(1.08)`,opacity:1,filter:lift},{offset:o,transform:'translate(0,0) scale(1)',opacity:1,filter:'none'},{offset:1,transform:'translate(0,0) scale(.3) rotate(25deg)',opacity:0,filter:'none'}];}
 else kf=[{transform:`translate(${px-nx}px,${py-ny}px) scale(1.08)`,filter:lift},{transform:'translate(0,0) scale(1)',filter:'none'}];
 el.classList.add('moving');
 const a=el.animate(kf,{duration:dur,easing:'cubic-bezier(.3,.7,.25,1)'});
 a.onfinish=a.oncancel=()=>el.classList.remove('moving');
}
function preview(a){
 if(!OPT.prev)return;const ov=$('ov'),s=a.sim;
 const add=(r,c,kill)=>{const e=box(document.createElement('div'),r,c);e.className='pv'+(kill?' kill':'');ov.appendChild(e);};
 if(s.f==='off'||s.f==='hole')add(s.at[0],s.at[1],1);
 else if(s.f==='disp')add(s.at[0],s.at[1],1);
 else add(s.at[0],s.at[1],0);
}
/* eventos */
$('board').addEventListener('click',e=>{
 if(botTurn())return;
 const t=e.target.closest('[data-r]');if(!t)return;click(+t.dataset.r,+t.dataset.c);
});
$('bend').onclick=()=>{if(S.moved&&!S.win&&!botTurn())endTurn();};
$('bcancel').onclick=()=>{S.ctrl=null;render();};
$('bundo').onclick=undo;$('wundo').onclick=undo;
$('bnew').onclick=newGame;$('wnew').onclick=newGame;
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!botTurn()){if(S.ctrl)S.ctrl=null;else if(!S.moved)S.sel=null;render();}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo();}
});
const bindOpt=(id,k)=>{$(id).checked=OPT[k];$(id).onchange=e=>{OPT[k]=e.target.checked;saveOpt();if(k==='ally')S.ctrl=null;render();};};
bindOpt('oAlly','ally');
const bindSel=(id,k)=>{$(id).value=OPT[k];$(id).onchange=e=>{OPT[k]=e.target.value;saveOpt();$('botOpts').hidden=OPT.mode!=='bot';
 if(k==='mode'||k==='botCol'){botTok++;botBusy=false;stopWorker();if(!S.moved&&!S.ctrl)S.sel=null;}render();maybeBot();};};
bindSel('sMode','mode');bindSel('sBotCol','botCol');bindSel('sLevel','level');$('botOpts').hidden=OPT.mode!=='bot';bindOpt('oDist','dist');bindOpt('oPrev','prev');bindOpt('oNames','names');
let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(layout,80);});
makeWorker();
newGame();layout();
}
