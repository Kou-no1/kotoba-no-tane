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
  const out=process.env.KOTOBA_COMPARE_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("牛"));
   await page.locator("#comparePanel").waitFor({state:"visible"});
   assert.equal(await page.locator(".compare-card").count(),2);
   const toggle=page.locator(".compare-toggle"),answer=page.locator(".compare-answer");
   const focus=page.locator("#comparePanel path[data-compare-focus=true]");
   assert.ok(await answer.isHidden());assert.equal(await focus.count(),0);
   await toggle.click();assert.equal(await toggle.getAttribute("aria-expanded"),"true");
   assert.match(await answer.textContent(),/午/);assert.ok(await answer.isVisible());
   assert.equal(await focus.count(),4);
   assert.ok(await focus.evaluateAll(es=>es.every(e=>e.getAttribute("stroke-width")==="5.5")));
   if(out&&width===390)await page.locator("#comparePanel").screenshot({path:path.join(out,"compare-mobile.png")});
   await toggle.click();assert.ok(await answer.isHidden());assert.equal(await focus.count(),0);
   await page.locator('[data-compare="午"]').click();assert.equal(await page.locator("#selectedKanji").textContent(),"午");
   assert.ok(await answer.isHidden());
   await page.locator("#query").fill("田");assert.equal(await page.locator(".compare-card").count(),3);
   await page.locator(".compare-toggle").click();assert.equal(await focus.count(),3);
   await page.locator("#query").fill("大");await page.locator(".compare-toggle").click();assert.equal(await focus.count(),2);
   assert.match(await page.locator(".compare-card").first().textContent(),/追加の画なし/);
   await page.locator("#query").fill("未");
   assert.ok(await answer.isHidden());
   await page.evaluate(()=>window.print=()=>{});
   await page.locator("#practiceBoth").click();await page.locator("#practiceMono").click();await page.locator("#printPractice").click();
   assert.equal(await page.locator(".worksheet-page").count(),2);
   const student=page.locator(".worksheet-page[data-kind=student] .worksheet-comparison");
   const teacher=page.locator(".worksheet-page[data-kind=answer] .worksheet-comparison").last();
   assert.equal(await student.locator("path[data-compare-focus=true]").count(),0);
   assert.equal(await teacher.locator("path[data-compare-focus=true]").count(),4);
   assert.ok(await teacher.locator("path[data-compare-focus=true]").evaluateAll(es=>es.every(e=>e.getAttribute("stroke")==="#111111")));
   if(out&&width===1440){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"compare-mono.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
   await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   await page.locator("#query").fill("xyz");assert.ok(await page.locator("#comparePanel").isHidden());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log("Comparison reveal, highlights, navigation and worksheet QA passed at 4 widths");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
