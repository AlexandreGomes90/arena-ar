export const $=()=>({}),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const V=(x=0,y=0,z=0)=>({x,y,z,multiplyScalar(m){this.x*=m;this.y*=m;this.z*=m;return this},copy(p){this.x=p.x;this.y=p.y;this.z=p.z;return this}});
