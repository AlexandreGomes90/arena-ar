// O laço de leitura do jogo inteiro, fora do navegador: usa campo.js, nuvem.js, medida.js e jogo/ambiente.js de verdade, com o resto trocado por peças vazias.
// Feito pelo juiz da versão 21. Quem monta a pasta e chama é testes/lugar.spec.js
import {pontos,sorteio} from './raios.js';
export {pontos,sorteio}; export {sala} from './raios.js';
let agora=0; performance.now=()=>agora;
const A=await import('./jogo/ambiente.js'),{E,P,xr}=await import('./jogo/estado.js'),{cam,B}=await import('./jogo/cena.js');
const {ve}=await import('./nuvem.js');
const {campo,regua,fita,sabe,zera,semMoveis,readEnv,acerta}=A;
export {campo,regua,fita,sabe};
let base0=null;
// o: caixas, alto, zero (altura real da superficie que o rastreio chama de zero), sensor (0 sem; 1 certo; fator errado), giro, seg, semente, fora(x,z), mesa(x,z)
export function roda(o){
  const {caixas,alto=1.4,zero=0,sensor=0,giro=3.1,inicio=giro,seg=60,semente=1,n=4500,fora=()=>false,mesa=()=>false,balanco=1,ruins:pr=0.5,ergue=0}=o;
  const R=sorteio(semente*7919+3), K=1.4/(alto-zero);
  Math.random=R;
  const base=(o.base||pontos(caixas,[0,alto,0],sorteio(semente+31),n)).map((q,i)=>({id:i+1,position:{x:q.x*K,y:(q.y-zero)*K,z:q.z*K}}));
  agora=1e6+semente*1e6; const t0=agora;
  xr.pts.clear(); xr.last=0; E.cal='ler'; E.WP=[]; P.p.copy({x:0,y:1.4,z:0}); cam.position.copy(P.p);
  zera(); semMoveis(); campo.reset(); campo.gente=null; B.length=0; A.seenYaw.clear(); if(o.gente)campo.gente=o.gente;
  let ruins=[],nid=1e7,lendo=0,comeco=null,tFim=0;
  const r={leituras:0,fora:0,mesa:0,vazias:0,comeco:null,longe:0,desceu:0,esc:[],exFora:null,comMesa:0,tipos:{}};
  const hist=[];
  for(let i=0;i<30*(seg+12);i++){
    const t=i/30; agora=t0+t*1000;
    const yaw=E.cal==='ler'?(inicio>3?i/38:Math.sin(i/40)*inicio):Math.sin(i/90)*giro;
    const mv=[0,0,0],ac=[0,0,0];
    for(const [k,f,m,d] of [[0,.5,.012,1],[0,1.3,.004,2],[1,.7,.01,0],[1,1.6,.003,4],[2,.6,.012,3],[2,1.1,.005,5]]){const w=f*2*Math.PI,s=balanco*m*Math.sin(w*t+d);mv[k]+=s;ac[k]-=s*w*w}
    const nn=v=>(R()-.5)*v;
    const px=Math.sin(t/6)*.15*(o.anda??1),pz=Math.cos(t/7)*.15*(o.anda??1);
    const y=alto-(ergue&&t<ergue?0.35:0);
    const pos={x:(px+mv[0]+nn(.004))*K,y:(y-zero+mv[1]+nn(.004))*K,z:(pz+mv[2]+nn(.004))*K};
    if(sensor){const c=Math.cos(yaw),s=Math.sin(yaw);const q=[ac[0]*c-ac[2]*s+nn(.1)+.02,ac[1]+nn(.1),ac[0]*s+ac[2]*c+nn(.1)].map(v=>v*sensor);
      fita.sente(agora,{x:q[0],y:q[1],z:q[2]},{x:q[0],y:q[1]+9.81,z:q[2]},0);}
    if(E.cal==='ler'||agora-regua.t0<15000){regua.y.push(pos.y);if(regua.y.length>240)regua.y.splice(0,120)}
    fita.olha(agora,pos,{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)});
    cam.position.copy({x:pos.x*regua.k,y:pos.y*regua.k-regua.chao,z:pos.z*regua.k});
    P.yaw=yaw;
    const sx=-Math.sin(yaw),cz=-Math.cos(yaw),l=[];
    for(let j=0;j<260&&l.length<(o.porQuadro||70);j++){const q=base[(R()*base.length)|0],dx=q.position.x-pos.x,dz=q.position.z-pos.z;if(dx*sx+dz*cz>Math.hypot(dx,dz)*.8)l.push(q)}
    if(R()<pr){const q=base[(R()*base.length)|0].position,e=.2+R()*.8;ruins.push({id:++nid,ate:t+R()*1.5,position:{x:pos.x+(q.x-pos.x)*e,y:pos.y+(q.y-pos.y)*e,z:pos.z+(q.z-pos.z)*e}})}
    ruins=ruins.filter(q=>q.ate>t);
    ve(xr.pts,[...l,...ruins],regua.k,regua.chao,agora);
    P.p.copy(cam.position);
    const ant=xr.last; readEnv();
    const leu=xr.last!==ant;
    if(E.cal==='ler'){
      lendo+=1/30; A.seenYaw.add(Math.floor((((yaw/Math.PI/2)%1)+1)%1*12));
      const espera=sabe.chao||campo.mesa||!fita.viva||fita.metro?3:6.5;
      if((lendo>espera&&campo.perfil.limite&&A.seenYaw.size>=3)||lendo>9){acerta(true);regua.t0=agora;E.cal=null;readEnv(true);campo.base=[P.p.x,P.p.z];r.comeco=t;tFim=t+seg}
      else continue;
    } else { if(t>tFim)break; if(!leu)continue; }
    r.leituras++;
    const m=1/(regua.k*K); // metros por unidade do jogo
    const l2=E.WP.map(([x,z])=>[x*m,z*m]);
    if(!l2.length||!campo.perfil.limite)r.vazias++;
    const f=campo.perfil.limite?l2.filter(([x,z])=>fora(x,z)):[], me=campo.perfil.limite?l2.filter(([x,z])=>mesa(x,z)):[];
    if(f.length){r.fora++;r.max=Math.max(r.max||0,f.length);r.exFora??=[t.toFixed(1),...f[0].map(v=>v.toFixed(2))]; for(const q of f) r.longe=Math.max(r.longe,Math.hypot(...q))}
    if(me.length)r.mesa++;
    if(campo.mesa)r.comMesa++;
    r.esc.push(1/m); // 1 = certo (unidades por metro)
    hist.push(f.length?1:0);
  }
  r.k=r.esc.at(-1); r.kmin=Math.min(...r.esc); r.kmax=Math.max(...r.esc); delete r.esc;
  let run=0; r.seguidas=0; for(const h of hist){run=h?run+1:0;r.seguidas=Math.max(r.seguidas,run)}
  Object.assign(r,{metro:fita.metro*K,olho:P.p.y,sm:sabe.mesa,var:sabe.varanda,chao:sabe.chao,desceu:regua.mesa,segura:campo.segura,recuo:campo.recuo});
  return r;
}
export function lote(nome,o,N=10){
  let fora=0,leit=0,mesa=0,vaz=0,part=0,seg=0,semIni=0,ks=[],max=0,cm=0,ex=null,met=[],pm=0,desc=0,varr=0;
  for(let s=1;s<=N;s++){const r=roda({...o,semente:s});fora+=r.fora;leit+=r.leituras;mesa+=r.mesa;vaz+=r.vazias;if(r.fora)part++;if(r.mesa>2)pm++;seg=Math.max(seg,r.seguidas);ks.push(r.k);cm+=r.comMesa;if(r.vazias>r.leituras*.9)semIni++;ex??=r.exFora&&[s,...r.exFora];met.push(r.metro);desc+=r.desceu?1:0;varr+=r.var?1:0}
  const erro=ks.filter(k=>k>1.2||k<0.8).length;
  const p=v=>(100*v/leit).toFixed(1)+'%';
  console.log(nome.padEnd(58),'fora',p(fora),`em ${part}/${N}, seguidas ${seg}`,'| tampo',p(mesa),`${pm}/${N}`,'| vazio',p(vaz),`sem inimigo ${semIni}/${N}`,'| esc',Math.min(...ks).toFixed(2)+'..'+Math.max(...ks).toFixed(2),'| mesa',p(cm),'desceu',desc,'var',varr,ex?'| ex '+ex.join(' '):'');
  return {fora:fora/leit,tampo:mesa/leit,vazio:vaz/leit,erro};
}
