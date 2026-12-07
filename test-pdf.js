"use strict";
/* Local, raster PDF export: SVG foreignObject uses the browser's own Japanese layout.
 * Grayscale lossless Flate when available; JPEG fallback. No network or external libraries. */
const TestPDF=(()=>{
 const enc=new TextEncoder(),bytes=s=>enc.encode(s),num=n=>Number(n.toFixed(5));
 function dimensions(w,h){
  if(![w,h].every(x=>Number.isFinite(x)&&x>=100&&x<=500))throw Error("用紙サイズが不正です。");
  const dpi=Math.min(300,Math.floor(25.4*Math.sqrt(14000000/(w*h))));
  return {dpi,width:Math.round(w*dpi/25.4),height:Math.round(h*dpi/25.4),cssW:w*96/25.4,cssH:h*96/25.4};
 }
 function buildPDF(images,w,h){
  if(!Array.isArray(images)||!images.length||images.length>250)throw Error("PDFページ数が不正です。");
  dimensions(w,h);
  const W=num(w*72/25.4),H=num(h*72/25.4),chunks=[],offsets=[0];let size=0;
  const add=value=>{const b=typeof value==="string"?bytes(value):value;chunks.push(b);size+=b.length;};
  const object=(id,parts)=>{offsets[id]=size;add(id+" 0 obj\n");for(const part of parts)add(part);add("\nendobj\n");};
  add("%PDF-1.4\n");add(Uint8Array.of(37,226,227,207,211,10));
  object(1,["<< /Type /Catalog /Pages 2 0 R >>"]);
  object(2,["<< /Type /Pages /Count "+images.length+" /Kids ["+images.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"] >>"]);
  images.forEach((im,i)=>{
   const page=3+i*3,content=page+1,img=page+2;
   if(!Number.isInteger(im.width)||!Number.isInteger(im.height)||im.width<1||im.height<1||im.width*im.height>15000000||!(im.data instanceof Uint8Array)||!im.data.length||!["flate","jpeg"].includes(im.encoding))throw Error("画像データが不正です。");
   object(page,["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /XObject << /Im0 "+img+" 0 R >> >> /Contents "+content+" 0 R >>"]);
   const cmd=bytes("q\n"+W+" 0 0 "+H+" 0 0 cm\n/Im0 Do\nQ\n");
   object(content,["<< /Length "+cmd.length+" >>\nstream\n",cmd,"endstream"]);
   object(img,["<< /Type /XObject /Subtype /Image /Width "+im.width+" /Height "+im.height+" /ColorSpace /"+(im.encoding==="flate"?"DeviceGray":"DeviceRGB")+" /BitsPerComponent 8 /Filter /"+(im.encoding==="flate"?"FlateDecode":"DCTDecode")+" /Length "+im.data.length+" >>\nstream\n",im.data,"\nendstream"]);
  });
  const xref=size,N=3+images.length*3;
  add("xref\n0 "+N+"\n0000000000 65535 f \n");
  for(let i=1;i<N;i++)add(String(offsets[i]).padStart(10,"0")+" 00000 n \n");
  add("trailer\n<< /Size "+N+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
  const out=new Uint8Array(size);let at=0;for(const chunk of chunks){out.set(chunk,at);at+=chunk.length;}return out;
 }
 function stylesheet(){
  const rules=[];
  for(const sheet of document.styleSheets){try{for(const rule of sheet.cssRules)if(rule.type!==3&&rule.type!==5&&rule.type!==6)rules.push(rule.cssText);}catch{}}
  if(!rules.some(x=>x.includes(".sheet")||x.includes(".questions")))throw Error("印刷スタイルを読み込めませんでした。");
  return rules.join("\n")+"\n.sheet,.sheet.inactive{position:relative!important;left:0!important;top:0!important;visibility:visible!important;box-shadow:none!important;zoom:1!important;margin:0!important}.pdf-root{margin:0;padding:0;background:white;overflow:hidden;color:#171717}";
 }
 function freeze(sheets){
  if(!sheets.length||sheets.length>250)throw Error("出力するページがありません。");
  const css=stylesheet();
  return sheets.map(s=>{const clone=s.cloneNode(true);clone.classList.remove("inactive");clone.removeAttribute("aria-hidden");return {markup:new XMLSerializer().serializeToString(clone),css};});
 }
 function svgSource(page,d){
  const ns="http://www.w3.org/2000/svg",htmlNS="http://www.w3.org/1999/xhtml";
  const svg=document.createElementNS(ns,"svg");svg.setAttribute("width",d.width);svg.setAttribute("height",d.height);svg.setAttribute("viewBox","0 0 "+d.cssW+" "+d.cssH);
  const fo=document.createElementNS(ns,"foreignObject");fo.setAttribute("width",d.cssW);fo.setAttribute("height",d.cssH);
  const root=document.createElementNS(htmlNS,"div");root.setAttribute("class","pdf-root");root.setAttribute("lang","ja");root.setAttribute("style","width:"+d.cssW+"px;height:"+d.cssH+"px");
  const style=document.createElementNS(htmlNS,"style");style.textContent=page.css;root.append(style);
  const parsed=new DOMParser().parseFromString(page.markup,"application/xml");if(parsed.querySelector("parsererror"))throw Error("用紙の描画データが不正です。");
  root.append(document.importNode(parsed.documentElement,true));fo.append(root);svg.append(fo);
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(svg));
 }
 async function raster(page,d){
  const img=new Image();
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("描画がタイムアウトしました。")),20000);img.onload=()=>{clearTimeout(timer);resolve();};img.onerror=()=>{clearTimeout(timer);reject(Error("このブラウザでは用紙を画像化できません。"));};img.src=svgSource(page,d);});
  const canvas=document.createElement("canvas");canvas.width=d.width;canvas.height=d.height;
  try{
   const ctx=canvas.getContext("2d",{alpha:false,willReadFrequently:true});if(!ctx)throw Error("画像化に失敗しました。");
   ctx.fillStyle="#fff";ctx.fillRect(0,0,d.width,d.height);ctx.drawImage(img,0,0,d.width,d.height);
   const data=ctx.getImageData(0,0,d.width,d.height).data,gray=new Uint8Array(d.width*d.height);let ink=0,headerInk=0;
   for(let i=0,j=0;i<data.length;i+=4,j++){const v=(data[i]*299+data[i+1]*587+data[i+2]*114+500)/1000|0;gray[j]=v;if(v<180){ink++;if(j<gray.length*.15)headerInk++;}}
   if(ink<300||headerInk<100)throw Error("白紙の出力を防止しました。印刷機能を使用してください。");
   if(typeof CompressionStream!=="undefined"){
    const packed=await new Response(new Blob([gray]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer();
    return {width:d.width,height:d.height,data:new Uint8Array(packed),encoding:"flate"};
   }
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.98));if(!blob)throw Error("画像を保存できませんでした。");
   return {width:d.width,height:d.height,data:new Uint8Array(await blob.arrayBuffer()),encoding:"jpeg"};
  }finally{canvas.width=canvas.height=1;img.src="";}
 }
 async function exportPages(sheets,w,h,onProgress=()=>{}){
  const d=dimensions(w,h),pages=freeze(sheets),images=[];
  for(let i=0;i<pages.length;i++){onProgress(i+1,pages.length,d.dpi);images.push(await raster(pages[i],d));}
  return {blob:new Blob([buildPDF(images,w,h)],{type:"application/pdf"}),dpi:d.dpi,pages:images.length};
 }
 return {dimensions,buildPDF,exportPages};
})();
