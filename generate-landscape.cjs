const fs = require('node:fs');
let seed = 8461;
function random() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
const pieces = [];
const push = value => pieces.push(value);
push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice">');
push('<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#353737"/><stop offset=".55" stop-color="#786958"/><stop offset="1" stop-color="#292c2c"/></linearGradient>');
push('<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" stitchTiles="stitch"/></filter>');
push('<path id="leaf" d="M0 5 -2 1 -7 0 -4 -3 -6 -7 -2 -5 0 -11 2 -5 6 -7 4 -3 7 0 2 1Z"/></defs>');
push('<path fill="url(#sky)" d="M0 0h1600v800H0z"/>');
// Distant layered hills
for (let layer=0;layer<7;layer++) {
  const y=255+layer*72;
  let d='M-30 820 L-30 '+y;
  for(let x=0;x<=1680;x+=80) {
    const h=y+Math.sin(x*.004+layer*1.7)*52+random()*32;
    d+=' Q'+(x-40)+' '+(h-24)+' '+x+' '+h;
  }
  d+=' L1680 820Z';
  const colors=['#6d6051','#815347','#874638','#694038','#4d3934','#363535','#272c2d'];
  push('<path d="'+d+'" fill="'+colors[layer]+'" opacity=".94"/>');
}
// Fine curved lines across the hills
for(let i=0;i<100;i++) {
  const x=random()*1600,y=300+random()*480,w=30+random()*130;
  push('<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'q'+(w*.45).toFixed(1)+' -10 '+w.toFixed(1)+' -3" fill="none" stroke="#b19071" stroke-opacity=".16" stroke-width="1"/>');
}
// Branches with clusters of small red leaves
function leaves(x,y,r) {
  for(let i=0;i<28;i++) {
    const a=random()*Math.PI*2, d=Math.sqrt(random())*r;
    const px=x+Math.cos(a)*d*1.5, py=y+Math.sin(a)*d*.65;
    const colors=['#ed3525','#df3021','#b4261c','#ff4931','#89251c'];
    push('<use href="#leaf" transform="translate('+px.toFixed(1)+' '+py.toFixed(1)+') rotate('+Math.round(random()*360)+') scale('+(.35+random()*.65).toFixed(2)+')" fill="'+colors[Math.floor(random()*colors.length)]+'"/>');
  }
}
function branch(x,y,angle,len,depth,width) {
  const ex=x+Math.cos(angle)*len, ey=y+Math.sin(angle)*len;
  const mx=(x+ex)/2+Math.sin(angle)*len*.09, my=(y+ey)/2-Math.cos(angle)*len*.09;
  push('<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'Q'+mx.toFixed(1)+' '+my.toFixed(1)+' '+ex.toFixed(1)+' '+ey.toFixed(1)+'" fill="none" stroke="#302823" stroke-width="'+width.toFixed(1)+'" stroke-linecap="round"/>');
  if(depth===0) { leaves(ex,ey,22+random()*16); return; }
  branch(ex,ey,angle-.38-random()*.25,len*.71,depth-1,width*.64);
  branch(ex,ey,angle+.38+random()*.24,len*.74,depth-1,width*.64);
  if(depth===1) leaves(ex,ey,24);
}
branch(1660,250,3.5,205,4,21);
branch(1590,90,3.5,190,3,15);
branch(1190,-75,2.9,155,4,15);
branch(85,770,-.65,145,3,16);
// Pixel blocks at the edges
for(let i=0;i<115;i++) {
  const side=random()<.5;
  const x=side?Math.floor(random()*8)*32:1600-Math.floor(random()*8)*32-32;
  const y=Math.floor(random()*25)*32;
  const colors=['#262a2b','#4b4842','#76634f','#a25b40','#303232'];
  push('<rect x="'+x+'" y="'+y+'" width="32" height="32" fill="'+colors[Math.floor(random()*colors.length)]+'" opacity="'+(.18+random()*.52).toFixed(2)+'"/>');
}
push('<path d="M0 0h1600v800H0z" filter="url(#grain)" opacity=".16" style="mix-blend-mode:soft-light"/></svg>');
fs.writeFileSync('public/landscape.svg',pieces.join(''));
