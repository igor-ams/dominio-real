/* Motor do Domínio Real: geração de jogadas, aplicação e busca Alpha-Beta com aprofundamento iterativo.
   Roda tanto na página (window.ENGINE) quanto num Web Worker. */
const ENGINE=(function(){
'use strict';
const INV=0,EMP=1,BAR=2,CAV=3,MAG=4,RAI=5,ARQ=6,REI=7;
const TYPES=['invasor','empurrador','barreira','cavalo','mago','rainha','arqueiro','rei'];
const LINE=[0,0,0,1,0,1,0,0], STEPS=[1,1,2,3,1,99,2,1], PUSHD=[1,99,0,1,0,1,1,2];
/* valor funcional de cada peça neste jogo: força de empurrão (capacidade de eliminar ou resetar o Rei)
   + utilidade como bloqueio. Empurrador e Mago matam a distância; Barreira é bloqueio imune. */
const VAL=[22,58,44,40,62,72,42,0];
const DR=[-1,-1,-1,0,0,1,1,1], DC=[-1,0,1,-1,1,-1,0,1];   // mesma ordem do jogo
const HOLE=new Uint8Array(64); HOLE[27]=HOLE[28]=HOLE[35]=HOLE[36]=1;
const NB=new Int8Array(512);
for(let c=0;c<64;c++)for(let d=0;d<8;d++){const r=(c>>3)+DR[d],k=(c&7)+DC[d];NB[c*8+d]=(r>=0&&r<8&&k>=0&&k<8)?r*8+k:-1;}
const HROW=[7,0], GROW=[0,7];          // cor 0 = Claras, 1 = Escuras
const PO=64, LO=96, PLY=128, TURN=129, WIN=130, SZ=131;
const WINV=30000, INF=32000;
let N=32, TYPE=new Int8Array(32), COL=new Int8Array(32), HOME=new Int8Array(32), KING=[0,0];
let ALLY=false, DIST=false;

/* ---------- regras ---------- */
let SF=0,SE=0,SB=0;
function pushSim(s,cell,d,dist){
 let cur=cell,st=0;
 while(st<dist){
  const nx=NB[cur*8+d];
  if(nx<0||HOLE[nx]){SF=2;SE=nx;return;}
  const b=s[nx];
  if(b>=0){
   if(TYPE[b]!==BAR&&(nx>>3)===HROW[COL[b]]&&(st===0||DIST)){SF=3;SE=nx;SB=b;return;}
   if(st===0){SF=0;return;}
   SF=1;SE=cur;return;
  }
  cur=nx;st++;
 }
 SF=1;SE=cur;
}
function kill(s,x){const c=s[PO+x];if(c>=0)s[c]=-1;s[PO+x]=TYPE[x]===REI?-2:-1;}
function respawn(s){
 for(let x=0;x<N;x++){if(s[PO+x]!==-2)continue;
  const hr=HOME[x]>>3,hc=HOME[x]&7,row=HROW[COL[x]];let best=-1,bs=1e9;
  for(let c=0;c<64;c++){if(HOLE[c]||s[c]>=0)continue;const r=c>>3,k=c&7,dr=Math.abs(r-hr),dc=Math.abs(k-hc);
   const v=Math.max(dr,dc)*1000+(dr+dc)*10+Math.abs(r-row);if(v<bs){bs=v;best=c;}}
  s[best]=x;s[PO+x]=best;}
}
function checkWin(s){
 const a=s[PO+KING[0]],b=s[PO+KING[1]];
 const wl=a>=0&&(a>>3)===0, wd=b>=0&&(b>>3)===7;
 if(wl&&wd)s[WIN]=s[TURN];else if(wl)s[WIN]=0;else if(wd)s[WIN]=1;
}
/* jogada codificada: peça(5) | destino+1(7) | tipo de ação(2) | alvo(5) | parâmetro(7) */
const enc=(p,to,k,q,prm)=>p|((to+1)<<5)|(k<<12)|(q<<14)|(prm<<19);
function apply(s,m){
 const p=m&31,to=((m>>5)&127)-1,k=(m>>12)&3,q=(m>>14)&31,prm=(m>>19)&127;
 if(to>=0){s[s[PO+p]]=-1;s[to]=p;s[PO+p]=to;if(TYPE[p]===REI&&(to>>3)===GROW[COL[p]]){s[WIN]=COL[p];return;}}
 if(k){
  const qc=s[PO+q];
  if(k===1){pushSim(s,qc,prm,PUSHD[TYPE[p]]);
   if(SF===2)kill(s,q);
   else{if(SF===3)kill(s,SB);s[qc]=-1;s[SE]=q;s[PO+q]=SE;}}
  else{const r=((prm/10)|0)-1,c=prm%10-1;
   if(r<0||r>7||c<0||c>7||HOLE[r*8+c])kill(s,q);else{s[qc]=-1;s[r*8+c]=q;s[PO+q]=r*8+c;}}
  if(TYPE[p]===MAG||TYPE[p]===ARQ)s[LO+p]=s[PLY];
  respawn(s);checkWin(s);
 }
 if(s[WIN]<0){s[PLY]++;s[TURN]^=1;}
}
/* ---------- geração ---------- */
const CAP=12000,MAXP=64;
const MV=[],MS=[];for(let i=0;i<MAXP;i++){MV.push(new Int32Array(CAP));MS.push(new Float64Array(CAP));}
const seen=new Uint8Array(100),fr=new Int16Array(100),nx=new Int16Array(100);
const KILLER=new Int32Array(MAXP*2),HIST=new Float64Array(32*65);
let n=0,OUT=null,OSC=null,TAC=false,TTM=0,GP=0;
function add(m,sc){if(m===TTM)sc+=1e9;OUT[n]=m;OSC[n++]=sc;}
function kingProg(col,cell){return col===0?7-(cell>>3):(cell>>3);}
function genActs(s,p,pos,to1){
 const t=TYPE[p];if(t===BAR)return;
 if((t===MAG||t===ARQ)&&s[PLY]-s[LO+p]<4)return;
 const me=COL[p];
 if(t===MAG){
  for(let d=0;d<8;d++){const c1=NB[pos*8+d];if(c1<0)continue;const q=s[c1];if(q<0||TYPE[q]===BAR)continue;
   const enemy=COL[q]!==me;if(!enemy&&!ALLY)continue;
   seen.fill(0);const r0=c1>>3,k0=c1&7;seen[(r0+1)*10+k0+1]=1;let fl=1;fr[0]=c1;
   for(let dep=1;dep<=3&&fl;dep++){let nl=0;
    for(let i=0;i<fl;i++){const cc=fr[i],rr=cc>>3,kk=cc&7;
     for(let e=0;e<8;e++){const r=rr+DR[e],k=kk+DC[e],code=(r+1)*10+k+1;if(seen[code])continue;
      if(r<0||r>7||k<0||k>7||HOLE[r*8+k]){seen[code]=1;
       let sc=enemy?(TYPE[q]===REI?2e6+kingProg(COL[q],c1)*1e4:1e6+VAL[TYPE[q]]*1000):-1e5;
       add(enc(p,to1,2,q,code),sc);continue;}
      const cell=r*8+k;if(s[cell]>=0)continue;seen[code]=1;nx[nl++]=cell;
      if(!TAC){let sc=0;
       if(TYPE[q]===REI){const g=kingProg(COL[q],cell)-kingProg(COL[q],c1);sc=enemy?-g*3e4:g*5e4;if(!enemy&&(cell>>3)===GROW[me])sc=9e7;}
       add(enc(p,to1,2,q,code),sc+HIST[p*65+64]*0);}
     }}
    for(let i=0;i<nl;i++)fr[i]=nx[i];fl=nl;}
  }
  return;
 }
 const reach=t===ARQ?2:1,dist=PUSHD[t];
 for(let d=0;d<8;d++){
  let tc=pos;for(let i=0;i<reach&&tc>=0;i++)tc=NB[tc*8+d];
  if(tc<0)continue;const q=s[tc];if(q<0||COL[q]===me||TYPE[q]===BAR)continue;
  pushSim(s,tc,d,dist);if(SF===0)continue;
  let sc;
  if(SF===2)sc=TYPE[q]===REI?2e6+kingProg(COL[q],tc)*1e4:1e6+VAL[TYPE[q]]*1000;
  else if(SF===3){const b=SB;sc=(COL[b]===me?-1e5:(TYPE[b]===REI?1.5e6:9e5+VAL[TYPE[b]]*1000));
   if(TYPE[q]===REI&&(SE>>3)===GROW[COL[q]])sc=-1e7;}
  else{if(TAC)continue;
   sc=TYPE[q]===REI?(kingProg(COL[q],tc)-kingProg(COL[q],SE))*3e4+1e4:1000;
   if(TYPE[q]===REI&&(SE>>3)===GROW[COL[q]])sc=-1e7;}
  add(enc(p,to1,1,q,d),sc);
 }
}
function gen(s,ply,tac,ttm){
 n=0;OUT=MV[ply];OSC=MS[ply];TAC=tac;TTM=ttm;
 const me=s[TURN],k1=KILLER[ply*2],k2=KILLER[ply*2+1];
 for(let p=0;p<N;p++){
  if(COL[p]!==me)continue;const pos=s[PO+p];if(pos<0)continue;
  genActs(s,p,pos,-1);
  const t=TYPE[p];
  /* destinos de movimento */
  let cnt=0;
  if(LINE[t]){for(let d=0;d<8;d++){let c=pos;for(let i=0;i<STEPS[t];i++){c=NB[c*8+d];if(c<0||HOLE[c]||s[c]>=0)break;fr[cnt++]=c;}}}
  else{seen.fill(0);seen[pos]=1;let a=0;fr[0]=pos;let fl=1;cnt=0;
   const buf=nx;let start=0;
   for(let dep=1;dep<=STEPS[t];dep++){let nl=0;
    for(let i=0;i<fl;i++){const cc=(dep===1?pos:buf[start+i]);
     for(let d=0;d<8;d++){const c=NB[cc*8+d];if(c<0||HOLE[c]||s[c]>=0||seen[c])continue;seen[c]=1;buf[cnt+nl]=c;nl++;}}
    start=cnt;cnt+=nl;fl=nl;}
   for(let i=0;i<cnt;i++)fr[i]=buf[i];
  }
  const tos=fr.slice(0,cnt);
  for(let i=0;i<cnt;i++){const to=tos[i];
   const win=t===REI&&(to>>3)===GROW[me];
   if(win){add(enc(p,to,0,0,0),9e7);continue;}
   if(!TAC){let sc=HIST[p*65+to];
    if(t===REI)sc+=(kingProg(me,to)-kingProg(me,pos))*5e4;
    const m=enc(p,to,0,0,0);if(m===k1||m===k2)sc+=4e5;
    add(m,sc);}
   s[pos]=-1;s[to]=p;s[PO+p]=to;
   genActs(s,p,to,to);
   s[to]=-1;s[pos]=p;s[PO+p]=pos;
  }
 }
 if(!TAC)for(let i=0;i<n;i++){const m=OUT[i];if(m===k1||m===k2)OSC[i]+=4e5;}
 return n;
}
/* ---------- avaliação específica do Domínio Real ----------
   O jogo é uma corrida: vence quem leva o Rei à última fileira. Reis não morrem, mas um Rei derrubado
   (buraco/fora/expulso) volta para casa e perde todo o avanço. Então a avaliação mede:
   1. distância real (em turnos) de cada Rei até a fileira-alvo, contando bloqueios (Barreira inimiga é
      quase intransponível, peças inimigas exigem empurrão, peças aliadas precisam sair da frente),
      com meio turno de vantagem para quem joga;
   2. exposição do Rei: direções em que um empurrão o joga no buraco/fora, ponderada pelo avanço que ele perderia;
   3. poder de empurrão disponível (valor funcional das peças) e prontidão de Mago/Arqueiro;
   4. peças paradas na própria fileira inicial, alvos da regra anti-defensiva. */
const PV=new Float64Array(200);for(let h=0;h<200;h++)PV[h]=1400/Math.pow(h/2+0.6,1.6);
const DD=new Int16Array(64),BUCK=new Int16Array(8*640),BC=new Int16Array(8);
function kingDist(s,col){
 const k=s[PO+KING[col]];if(k<0)return 30;
 const g=GROW[col];if((k>>3)===g)return 0;
 DD.fill(999);BC.fill(0);DD[k]=0;BUCK[0]=k;BC[0]=1;let inq=1;
 for(let D=0;D<40&&inq>0;D++){const b=D&7;
  while(BC[b]>0){const c=BUCK[b*640+(--BC[b])];inq--;if(DD[c]!==D)continue;
   if((c>>3)===g)return D;
   for(let d=0;d<8;d++){const x=NB[c*8+d];if(x<0||HOLE[x])continue;
    const o=s[x];let w=1;
    if(o>=0){if(COL[o]===col)w=2;else w=TYPE[o]===BAR?7:3;}
    const nd=D+w;if(nd<DD[x]){DD[x]=nd;const nb=nd&7;BUCK[nb*640+BC[nb]++]=x;inq++;}}}
 }
 return 30;
}
function exposure(s,col){
 const k=s[PO+KING[col]];if(k<0)return 0;let e=0;
 for(let d=0;d<8;d++){
  const back=NB[k*8+(7-d)];if(back<0||HOLE[back])continue;
  const o=s[back];if(o>=0&&COL[o]===col)continue;           // peça aliada atrás protege
  const att=o>=0&&TYPE[o]!==BAR&&TYPE[o]!==ARQ&&TYPE[o]!==MAG; // inimigo já encostado e capaz de empurrar
  const f=NB[k*8+d];
  if(f<0||HOLE[f]){e+=att?4:1;continue;}
  /* Empurrador/Rei inimigo: empurrão longo até a borda ou buraco */
  if(o>=0&&(TYPE[o]===EMP||TYPE[o]===REI)){let c=f,st=1,lim=TYPE[o]===EMP?99:2;
   while(st<lim&&s[c]<0){const y=NB[c*8+d];if(y<0||HOLE[y]){e+=3;break;}c=y;st++;}}
 }
 return e;
}
function canStepGoal(s,col){
 const k=s[PO+KING[col]];if(k<0)return false;const g=GROW[col];
 if(Math.abs((k>>3)-g)!==1)return false;
 for(let d=0;d<8;d++){const x=NB[k*8+d];if(x>=0&&(x>>3)===g&&s[x]<0&&!HOLE[x])return true;}
 return false;
}
function sideScore(s,col,stm){
 const d=kingDist(s,col);
 const h=Math.min(199,d*2-(stm?1:0));
 let v=PV[Math.max(0,h)];
 const loss=v-PV[14];
 v-=Math.max(0,loss)*Math.min(0.6,0.07*exposure(s,col)*(stm?0.6:1));
 const hr=HROW[col];
 for(let p=0;p<N;p++){if(COL[p]!==col)continue;const c=s[PO+p];if(c<0)continue;const t=TYPE[p];
  v+=VAL[t];
  if((t===MAG||t===ARQ)&&s[PLY]-s[LO+p]>=3)v+=5;
  if(t!==BAR&&t!==REI&&(c>>3)===hr)v-=4;
 }
 return v;
}
function evaluate(s){const me=s[TURN];return sideScore(s,me,true)-sideScore(s,me^1,false);}

/* ---------- tabela de transposição (Zobrist) ---------- */
let seed=0x9e3779b9;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed|0;};
const Z1=new Int32Array(32*64),Z2=new Int32Array(32*64),C1=new Int32Array(32*5),C2=new Int32Array(32*5);
for(let i=0;i<Z1.length;i++){Z1[i]=rnd();Z2[i]=rnd();}for(let i=0;i<C1.length;i++){C1[i]=rnd();C2[i]=rnd();}
const TK1=rnd(),TK2=rnd();
const TBITS=18,TMASK=(1<<TBITS)-1;
const TH1=new Int32Array(1<<TBITS),TH2=new Int32Array(1<<TBITS),TS=new Int32Array(1<<TBITS),TM=new Int32Array(1<<TBITS),TD=new Int8Array(1<<TBITS),TF=new Int8Array(1<<TBITS);
let H1=0,H2=0;
function hash(s){let a=s[TURN]?TK1:0,b=s[TURN]?TK2:0;
 for(let p=0;p<N;p++){const c=s[PO+p];if(c>=0){a^=Z1[p*64+c];b^=Z2[p*64+c];}
  const t=TYPE[p];if(t===MAG||t===ARQ){const r=Math.max(0,Math.min(4,s[PLY]-s[LO+p]));a^=C1[p*5+r];b^=C2[p*5+r];}}
 H1=a;H2=b;}
function ttClear(){TD.fill(-1);TH1.fill(0);TH2.fill(0);}
ttClear();

/* ---------- busca ---------- */
const ST=[];for(let i=0;i<MAXP+2;i++)ST.push(new Int16Array(SZ));
let nodes=0,deadline=0,stop=false;
const now=()=>(typeof performance!=='undefined'?performance.now():Date.now());
function pick(ply,i,cnt){const sc=MS[ply],mv=MV[ply];let b=i;for(let j=i+1;j<cnt;j++)if(sc[j]>sc[b])b=j;
 if(b!==i){const t=sc[i];sc[i]=sc[b];sc[b]=t;const u=mv[i];mv[i]=mv[b];mv[b]=u;}return mv[i];}
function childValue(ply,c,mover){return c[WIN]===mover?WINV-ply-1:-(WINV-ply-1);}
function qs(ply,alpha,beta,qd){
 const s=ST[ply];
 if((++nodes&1023)===0&&now()>deadline)stop=true;
 if(stop)return 0;
 const me=s[TURN];
 if(canStepGoal(s,me))return WINV-ply-1;
 const threatened=canStepGoal(s,me^1);
 const stand=evaluate(s);
 if(!threatened){if(stand>=beta)return stand;if(stand>alpha)alpha=stand;}
 if(qd<=0||ply>=MAXP-1)return threatened?stand-200:stand;
 const cnt=gen(s,ply,!threatened,0);
 let best=threatened?-INF:stand;
 for(let i=0;i<cnt;i++){const m=pick(ply,i,cnt);const c=ST[ply+1];c.set(s);apply(c,m);
  let v;if(c[WIN]>=0)v=childValue(ply,c,me);else v=-qs(ply+1,-beta,-alpha,qd-1);
  if(stop)return 0;
  if(v>best){best=v;if(v>alpha){alpha=v;if(alpha>=beta)break;}}}
 if(best===-INF)best=stand-200;
 return best;
}
function negamax(ply,depth,alpha,beta){
 const s=ST[ply];
 if((++nodes&1023)===0&&now()>deadline)stop=true;
 if(stop)return 0;
 const me=s[TURN];
 if(canStepGoal(s,me))return WINV-ply-1;
 if(depth<=0||ply>=MAXP-2)return qs(ply,alpha,beta,4);
 hash(s);const h1=H1,h2=H2,ti=h1&TMASK;let ttm=0;
 if(TH1[ti]===h1&&TH2[ti]===h2&&TD[ti]>=0){ttm=TM[ti];
  if(TD[ti]>=depth){const v=TS[ti],f=TF[ti];
   if(f===0)return v;if(f===1&&v>=beta)return v;if(f===2&&v<=alpha)return v;}}
 const cnt=gen(s,ply,false,ttm);
 if(cnt===0)return evaluate(s);
 const a0=alpha;let best=-INF,bm=0;
 const threatened=canStepGoal(s,me^1);
 for(let i=0;i<cnt;i++){const m=pick(ply,i,cnt);const quiet=MS[ply][i]<3e5;
  const c=ST[ply+1];c.set(s);apply(c,m);
  let v;
  if(c[WIN]>=0)v=childValue(ply,c,me);
  else if(depth>=3&&i>=5&&quiet&&!threatened){
   v=-negamax(ply+1,depth-2,-alpha-1,-alpha);
   if(!stop&&v>alpha)v=-negamax(ply+1,depth-1,-beta,-alpha);}
  else v=-negamax(ply+1,depth-1,-beta,-alpha);
  if(stop)return 0;
  if(v>best){best=v;bm=m;
   if(v>alpha){alpha=v;
    if(alpha>=beta){if(quiet){if(KILLER[ply*2]!==m){KILLER[ply*2+1]=KILLER[ply*2];KILLER[ply*2]=m;}
      const p=m&31,to=((m>>5)&127)-1;HIST[p*65+(to<0?64:to)]+=depth*depth;}
     break;}}}
 }
 TH1[ti]=h1;TH2[ti]=h2;TS[ti]=best;TM[ti]=bm;TD[ti]=depth;TF[ti]=best<=a0?2:best>=beta?1:0;
 return best;
}
/* ---------- interface ---------- */
let lastOpts='';
function load(inp){
 N=inp.pieces.length;const s=ST[0];s.fill(-1);
 for(let p=0;p<N;p++){const [t,col,pos,home,last]=inp.pieces[p];
  TYPE[p]=t;COL[p]=col;HOME[p]=home;s[PO+p]=pos;s[LO+p]=last;if(pos>=0)s[pos]=p;if(t===REI)KING[col]=p;}
 s[PLY]=inp.ply;s[TURN]=inp.turn;s[WIN]=-1;
 ALLY=!!inp.ally;DIST=!!inp.dist;
 const o=ALLY+','+DIST;if(o!==lastOpts){ttClear();lastOpts=o;}
 return s;
}
function decode(m){
 const p=m&31,to=((m>>5)&127)-1,k=(m>>12)&3,q=(m>>14)&31,prm=(m>>19)&127;
 const out={id:p,mv:to>=0?[to>>3,to&7]:null,qid:k?q:null};
 if(k===1)out.dir=[DR[prm],DC[prm]];
 if(k===2){const r=((prm/10)|0)-1,c=prm%10-1;out.md=[r,c,(r<0||r>7||c<0||c>7)?'off':HOLE[r*8+c]?'hole':'moved'];}
 return out;
}
function search(inp){
 const t0=now();load(inp);const root=ST[0],me=root[TURN];
 deadline=t0+(inp.time||2000);stop=false;nodes=0;KILLER.fill(0);
 for(let i=0;i<HIST.length;i++)HIST[i]*=0.25;
 const maxD=inp.maxDepth||40,noise=inp.noise||0;
 let cnt=gen(root,0,false,0);
 if(!cnt)return{move:null,depth:0,nodes:0,score:0,ms:0};
 const rm=Array.from(MV[0].subarray(0,cnt)),rs=new Float64Array(cnt);
 /* ordem inicial pela heurística do gerador */
 const ord=rm.map((m,i)=>[m,MS[0][i]]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
 for(let i=0;i<cnt;i++)rm[i]=ord[i];
 /* vitória imediata */
 for(let i=0;i<cnt;i++){const c=ST[1];c.set(root);apply(c,rm[i]);if(c[WIN]===me)return{move:decode(rm[i]),depth:1,nodes:cnt,score:WINV,ms:now()-t0};}
 let best=rm[0],bestScore=-INF,done=0;
 for(let depth=1;depth<=maxD;depth++){
  let alpha=-INF,curBest=0,curScore=-INF;
  for(let i=0;i<cnt;i++){const m=rm[i];const c=ST[1];c.set(root);apply(c,m);
   let v;
   if(c[WIN]>=0)v=childValue(0,c,me);
   else if(noise>0)v=-negamax(1,depth-1,-INF,INF);
   else if(i===0)v=-negamax(1,depth-1,-INF,-alpha);
   else{v=-negamax(1,depth-1,-alpha-1,-alpha);if(!stop&&v>alpha)v=-negamax(1,depth-1,-INF,-alpha);}
   if(stop)break;
   rs[i]=v;
   if(v>curScore){curScore=v;curBest=m;}
   if(v>alpha)alpha=v;
  }
  if(stop){if(curScore>bestScore&&curBest){best=curBest;bestScore=curScore;}break;}
  best=curBest;bestScore=curScore;done=depth;
  /* reordena: melhor primeiro, depois por pontuação */
  const idx=rm.map((m,i)=>i).sort((a,b)=>rs[b]-rs[a]);
  const nm=idx.map(i=>rm[i]),ns=idx.map(i=>rs[i]);for(let i=0;i<cnt;i++){rm[i]=nm[i];rs[i]=ns[i];}
  if(Math.abs(bestScore)>WINV-200)break;
  if(now()-t0>(inp.time||2000)*0.55)break;   // não começa uma iteração que não vai terminar
 }
 if(noise>0&&done>0){let bi=0,bv=-INF;for(let i=0;i<cnt;i++){const v=rs[i]+Math.random()*noise;if(v>bv){bv=v;bi=i;}}best=rm[bi];}
 return{move:decode(best),depth:done,nodes,score:Math.round(bestScore),ms:Math.round(now()-t0)};
}
/* utilidades para testes */
function legal(inp){const s=load(inp);const c=gen(s,0,false,0);return Array.from(MV[0].subarray(0,c)).map(decode);}
function play(inp,idx){const s=load(inp);const c=gen(s,0,false,0);
 for(let i=0;i<c;i++){const m=MV[0][i];if(i===idx){const x=ST[1];x.set(s);apply(x,m);
  return{pos:Array.from(x.subarray(PO,PO+N)),last:Array.from(x.subarray(LO,LO+N)),win:x[WIN],turn:x[TURN],ply:x[PLY]};}}
 return null;}
function evalOf(inp){const s=load(inp);return{eval:evaluate(s),dL:kingDist(s,0),dD:kingDist(s,1),expL:exposure(s,0),expD:exposure(s,1)};}
return{search,legal,play,evalOf,TYPES};
})();
if(typeof window!=='undefined')window.ENGINE=ENGINE;
else if(typeof self!=='undefined'&&typeof self.postMessage==='function')self.onmessage=e=>{const r=ENGINE.search(e.data.inp);r.id=e.data.id;self.postMessage(r);};
if(typeof module!=='undefined')module.exports=ENGINE;
