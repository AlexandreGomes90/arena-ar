// Fita métrica: a escala em metros sai do balanço da mão, comparando o sensor de movimento com o rastreio
import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const {createFita} = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../medida.js', import.meta.url), 'utf8')));
let sd=1;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},N=()=>Math.sqrt(-2*Math.log(R()))*Math.cos(6.283*R());
const mul=(a,b)=>({w:a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z,x:a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,y:a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,z:a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w}),inv=q=>({w:q.w,x:-q.x,y:-q.y,z:-q.z});
const rot=(q,v)=>{const r=mul(mul(q,{w:0,x:v[0],y:v[1],z:v[2]}),inv(q));return[r.x,r.y,r.z]};
// escala real, amplitude da mão (m), ruído do rastreio (m), ruído do sensor, atraso, quadros por s, sinal, ângulo da tela
function roda({s,amp,rp=.0015,ra=.04,lag=.06,fps=30,sig=1,ang=0,yaw=.8,seg=12,torto=0}){const f=createFita();const w=Array.from({length:3},()=>Array.from({length:7},()=>[.25+R()*2,R()*6.28,N()]));
const pos=t=>{const y=yaw*Math.sin(t*.7);return [0,1,2].map(k=>amp*w[k].reduce((a,[f,p,g])=>a+g*Math.sin(6.283*f*t+p)/(1+f*f),0)+(k==0?-.3*Math.sin(y):k==2?-.3*Math.cos(y):0))};
const q=t=>{const y=yaw*Math.sin(t*.7)/2,p=(-.25+.1*Math.sin(t*1.1))/2;return mul({w:Math.cos(y),x:0,y:Math.sin(y),z:0},{w:Math.cos(p),x:Math.sin(p),y:0,z:0})};
let pronto=null;const ev=[];for(let t=0;t<seg;t+=1/60)ev.push([t,0]);for(let t=0;t<seg;t+=1/fps)ev.push([t+lag+R()*.008,1,t]);for(let t=.9;t<seg;t+=.9)ev.push([t,2]);ev.sort((a,b)=>a[0]-b[0]);
for(const [t,k,tc] of ev){if(k==0){const h=.01,a=pos(t+h),b=pos(t),c=pos(t-h),ac=a.map((v,i)=>(v-2*b[i]+c[i])/h/h);const qi=inv(mul(q(t),{w:Math.cos(torto/2),x:0,y:0,z:Math.sin(torto/2)}));const A=-ang*Math.PI/180,rz=v=>[v[0]*Math.cos(A)-v[1]*Math.sin(A),v[0]*Math.sin(A)+v[1]*Math.cos(A),v[2]];const d=rz(rot(qi,ac)).map(v=>sig*(v+N()*ra+.03)),g=rz(rot(qi,[0,9.81,0])).map(v=>sig*v);f.sente(t*1000,{x:d[0],y:d[1],z:d[2]},{x:d[0]+g[0],y:d[1]+g[1],z:d[2]+g[2]},ang)}
else if(k==1){const p=pos(tc).map(v=>(v+N()*rp)/s);f.olha(t*1000,{x:p[0],y:p[1],z:p[2]},q(tc))}else{f.le();if(f.metro&&pronto===null)pronto=t}}return [f.metro/s,pronto,f.notas]}

test('Mede a escala com erro pequeno, na mão, sentado, andando, com o celular deitado e nos dois sinais do sensor', () => {
  test.setTimeout(120000);
  // s: metros por unidade. 0,29 é a mesa lida como chão; 1 é o chão de verdade
  for (const [nome, op, pior] of [
    ['na mão', {amp: 0.02}, 1.15],
    ['sentado e quieto', {amp: 0.006, yaw: 0.5}, 1.2],
    ['andando', {amp: 0.05}, 1.15],
    ['rastreio ruim', {amp: 0.02, rp: 0.004}, 1.2],
    ['iPhone', {amp: 0.02, sig: -1}, 1.15],
    ['deitado', {amp: 0.02, ang: 90}, 1.15],
    ['20 quadros e atraso de 120 ms', {amp: 0.015, fps: 20, lag: 0.12}, 1.2],
    ['quase imóvel', {amp: 0.002, yaw: 0.15}, 1.6],
  ])
    for (const s of [0.29, 1]) {
      const l = Array.from({length: 12}, () => roda({s, ...op})), v = l.map(q => q[0]).filter(Boolean);
      console.log('fita', nome, s, 'mediu', v.length, 'de 12, de', Math.min(...v).toFixed(2), 'a', Math.max(...v).toFixed(2));
      if (pior < 1.5) expect(v.length, nome).toBe(12);
      for (const q of v) expect(Math.max(q, 1 / q), nome).toBeLessThan(pior);
    }
});
test('Parado, ou com um sensor que conta outra história, a fita prefere não saber', () => {
  let falsas = 0;
  for (let i = 0; i < 20; i++) if (roda({s: 1, amp: 0.0001, yaw: 0})[0]) falsas++;
  expect(falsas).toBe(0);
});
