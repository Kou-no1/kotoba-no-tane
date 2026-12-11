"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{
 const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
 if(!p.startsWith(root+path.sep))throw Error("path");
 const body=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);
}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 try{
  const out=process.env.KOTOBA_DIRECTION_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
   await page.locator("#strokeCount").waitFor({state:"visible"});
   assert.equal(await page.locator("#selectedKanji").textContent(),"海");
   const starts=page.locator("#diagram .direction-start"),arrows=page.locator("#diagram .direction-arrow"),groups=page.locator("#diagram .stroke-direction");
   assert.equal(await groups.count(),0);
   await page.locator("#next").click();assert.equal(await starts.count(),1);assert.equal(await arrows.count(),1);
   assert.equal(await page.locator("#diagram path").count(),10);
   await page.locator("#directionToggle").click();assert.equal(await groups.count(),0);
   assert.equal(await page.locator("#directionLegend").isHidden(),true);
   await page.locator("#directionToggle").click();assert.equal(await groups.count(),1);
   await page.locator("#next").click();assert.equal(await groups.getAttribute("data-stroke-number"),"2");
   await page.locator("#prev").click();assert.equal(await groups.getAttribute("data-stroke-number"),"1");
   await page.locator("#reset").click();assert.equal(await groups.count(),0);
   await page.locator("#all").click();assert.equal(await groups.getAttribute("data-stroke-number"),"9");
   if(out&&width===390)await page.locator("#strokePanel").screenshot({path:path.join(out,"direction-mobile.png")});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   if(width===1440){
    const data=JSON.parse(await fs.readFile(path.join(root,"data/kanjivg/strokes.json"),"utf8"));
    const report=await page.evaluate(data=>{
     const out={characters:0,strokes:0,starts:0,arrows:0,shortOrCrowded:[],invalid:[]};
     for(const [k,r] of Object.entries(data.characters)){
      out.characters++;
      for(let i=0;i<r.strokes.length;i++){
       const s=r.strokes[i],g=KanjiDirection.fromPath(s.d);out.strokes++;
       if(!g){out.invalid.push([k,i+1,"missing geometry"]);continue;}
       const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d",s.d);
       const start=p.getPointAtLength(0),tol=1e-4;
       if(Math.abs(start.x-g.start.x)>tol||Math.abs(start.y-g.start.y)>tol||g.start.x-g.radius-.85<0||g.start.x+g.radius+.85>109||g.start.y-g.radius-.85<0||g.start.y+g.radius+.85>109){out.invalid.push([k,i+1,"start"]);continue;}
       out.starts++;
       if(g.arrow){
        out.arrows++;
        if(g.arrow.length!==3||g.arrow.some(q=>!Number.isFinite(q.x)||!Number.isFinite(q.y)||q.x<0||q.x>109||q.y<0||q.y>109))out.invalid.push([k,i+1,"arrow"]);
       }else out.shortOrCrowded.push([k,i+1]);
      }
     }
     return out;
    },data);
    assert.equal(report.characters,1026);assert.equal(report.strokes,9662);assert.equal(report.starts,9662);
    assert.equal(report.arrows,9655);assert.equal(report.shortOrCrowded.length,7);assert.deepEqual(report.invalid,[]);
    if(out)await fs.writeFile(path.join(out,"geometry.json"),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report));
    await page.evaluate(()=>window.print=()=>{});
    await page.locator("#practiceBoth").click();await page.locator("#practiceMono").click();await page.locator("#printPractice").click();
    assert.equal(await page.locator(".print-step .direction-start").count(),9);
    assert.equal(await page.locator(".worksheet-page[data-kind=answer] .direction-start").count(),2);
    assert.ok((await page.locator(".worksheet-page .direction-start").evaluateAll(es=>es.every(e=>e.getAttribute("stroke")==="#111111"))));
    assert.equal(await page.locator(".worksheet-page").count(),2);
    if(out){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"direction-mono.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
    await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   }
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log("Direction guidance QA passed at 4 viewport widths");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
