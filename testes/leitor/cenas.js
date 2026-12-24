import {sala} from './sim.js';
export const mureta=(h,d,viz,w=3.5)=>[...sala(w,-d,1.5),[-w/2,0,-d-.12,w/2,h,-d],[-12,-3,-d-.32-viz,12,6,-d-.12-viz],[-15,-3.1,-15,15,-3,15]];
export const mesa=(d=.35,f=.8,w=1.4)=>[-w/2,.68,-d-f,w/2,.74,-d];
export const noT=(x,z)=>Math.abs(x)<.65&&z<-.4&&z>-1.1;
// guarda-corpo de vidro com corrimao, piso de baixo a j metros
export const vidro=(d,j,viz=7,w=3.5,o=.03)=>[...sala(w,-d,1.5),[-w/2,0,-d-.06,w/2,1.1,-d,.3,o],[-w/2,1.05,-d-.06,w/2,1.1,-d],[-15,-j-.1,-15,15,-j,-d-.1],[-12,-j,-d-viz-.2,12,5,-d-viz]];
// deck sem protecao: degrau/desnivel j
export const deck=(d,j,w=8)=>[[-w/2,-.2,-d,w/2,0,2.4],[-w/2,0,2.4,w/2,2.6,2.5],[-15,-j-.1,-15,15,-j,-d],[-12,-j,-12.2,12,4,-12]];
