"use strict";
// Derive the start and a local direction from the source SVG path; never infer pen pressure or stroke ending type.
const KanjiDirection=(()=>{
 const NS="http://www.w3.org/2000/svg",cache=new Map(),SIZE=109;
 const xy=p=>({x:p.x,y:p.y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const inside=(p,pad)=>p.x>=pad&&p.x<=SIZE-pad&&p.y>=pad&&p.y<=SIZE-pad;
 function geometry(path){
  const len=path.getTotalLength();if(!Number.isFinite(len)||len<=0)return null;
  const start=xy(path.getPointAtLength(0));if(!Number.isFinite(start.x)||!Number.isFinite(start.y)||!inside(start,0))return null;
  const radius=Math.max(.6,Math.min(3.2,len*.16,start.x-.25,SIZE-start.x-.25,start.y-.25,SIZE-start.y-.25));
  let arrow=null;
  // For short marks, avoid crowding the start ring; the start point is still exact.
  for(const f of [.62,.76,.88,.48]){
   const t=len*f,tip=xy(path.getPointAtLength(t)),delta=Math.min(1.4,len*.07);
   const a=xy(path.getPointAtLength(Math.max(0,t-delta))),b=xy(path.getPointAtLength(Math.min(len,t+delta)));
   const n=dist(a,b);if(n<.15)continue;
   const ux=(b.x-a.x)/n,uy=(b.y-a.y)/n,L=Math.min(7,len*.32),W=L*.48;
   if(L<2.5)continue;
   const base={x:tip.x-ux*L,y:tip.y-uy*L};
   const left={x:base.x-uy*W,y:base.y+ux*W},right={x:base.x+uy*W,y:base.y-ux*W};
   if([tip,left,right].every(p=>inside(p,.8))&&dist(start,base)>radius+W+1.4&&dist(start,tip)>radius+2){arrow=[tip,left,right];break;}
  }
  return {start,radius,arrow,length:len};
 }
 function fromPath(d){
  if(cache.has(d))return cache.get(d);
  const p=document.createElementNS(NS,"path");p.setAttribute("d",d);
  let value=null;try{value=geometry(p);}catch{}
  if(cache.size<12000)cache.set(d,value);
  return value;
 }
 function add(svg,d,{tone="color",strokeNumber=0}={}){
  const g=fromPath(d);if(!g)return null;
  const color=tone==="mono"?"#111111":"#17648e",group=document.createElementNS(NS,"g");
  group.setAttribute("class","stroke-direction");group.setAttribute("aria-hidden","true");group.dataset.strokeNumber=String(strokeNumber);
  const make=(tag,attrs)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
  group.append(make("circle",{class:"direction-start",cx:g.start.x,cy:g.start.y,r:g.radius,fill:"#ffffff",stroke:color,"stroke-width":1.7}));
  if(g.arrow){group.append(make("polygon",{class:"direction-arrow",points:g.arrow.map(p=>p.x+","+p.y).join(" "),fill:color,stroke:"#ffffff","stroke-width":1,"stroke-linejoin":"round"}));}
  svg.append(group);return g;
 }
 return {geometry,fromPath,add};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=KanjiDirection;
