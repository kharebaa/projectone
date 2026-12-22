const fs = require('node:fs');
const add = (a,b) => a.map((x,i)=>x+b[i]);
const sub = (a,b) => a.map((x,i)=>x-b[i]);
const mul = (a,s) => a.map(x=>x*s);
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a,1/Math.sqrt(dot(a,a)));
function rotate([x,y,z]) {
  for (const [axis,ang] of [[0,.48],[1,-.38],[2,-.28]]) {
    const c=Math.cos(ang),s=Math.sin(ang);
    if(axis===0) [y,z]=[c*y-s*z,s*y+c*z];
    if(axis===1) [x,z]=[c*x+s*z,-s*x+c*z];
    if(axis===2) [x,y]=[c*x-s*y,s*x+c*y];
  }
  return [x,y,z];
}
function center(t) {
  const r=2+Math.cos(3*t);
  return [r*Math.cos(2*t),r*Math.sin(2*t),Math.sin(3*t)];
}
function point(t,v) {
  const p=center(t), tangent=unit(sub(center(t+.001),center(t-.001)));
  const side=unit(cross(tangent,[Math.cos(2*t),Math.sin(2*t),0]));
  const normal=unit(cross(tangent,side)), twist=1.5*t+.45;
  const wide=add(mul(side,Math.cos(twist)),mul(normal,Math.sin(twist)));
  const thin=add(mul(normal,Math.cos(twist)),mul(side,-Math.sin(twist)));
  return rotate(add(p,add(mul(wide,.48*Math.cos(v)),mul(thin,.095*Math.sin(v)))));
}
function project([x,y,z]) {
  const f=1/(1-z*.055);
  return [400+x*102*f,390-y*102*f];
}
const N=360,M=24, light=unit([-.5,.7,1]);
const grid=Array.from({length:N},(_,i)=>Array.from({length:M},(_,j)=>point(2*Math.PI*i/N,2*Math.PI*j/M)));
const faces=[];
for(let i=0;i<N;i++) for(let j=0;j<M;j++) {
  const pts=[grid[i][j],grid[(i+1)%N][j],grid[(i+1)%N][(j+1)%M],grid[i][(j+1)%M]];
  let norm=unit(cross(sub(pts[1],pts[0]),sub(pts[3],pts[0])));
  if(norm[2]<0) norm=mul(norm,-1);
  const diffuse=Math.max(0,dot(norm,light));
  const refl=sub(mul(norm,2*dot(norm,light)),light);
  const spec=Math.max(0,refl[2])**22;
  const hue=.5+.5*Math.sin(i/N*Math.PI*4+.7);
  const base=[170+65*hue,24+38*(1-hue),20+28*(1-hue)];
  const stripe=(.5+.5*Math.sin(j/M*Math.PI*16+i*.025))**12*.08;
  const color='#'+base.map(c=>Math.min(255,Math.floor(c*(.28+.75*diffuse+stripe)+205*spec)).toString(16).padStart(2,'0')).join('');
  const coords=pts.map(project).map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ');
  faces.push({z:pts.reduce((s,p)=>s+p[2],0)/4,svg:`<polygon points="${coords}" fill="${color}" stroke="${color}" stroke-width=".65" stroke-linejoin="round"/>`});
}
faces.sort((a,b)=>a.z-b.z);
fs.writeFileSync('public/ribbon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 780">'+faces.map(f=>f.svg).join('')+'</svg>');
