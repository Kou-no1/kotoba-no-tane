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
  const out=process.env.KOTOBA_ENDINGS_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("木"));
   await page.locator("#endingPanel").waitFor({state:"visible"});
   assert.equal(await page.locator(".ending-card").count(),3);
   assert.equal(await page.locator(".ending-marker").count(),3);
   assert.match(await page.locator("#endingVariation").textContent(),/はねる書き方も認め/);
   if(out&&width===390)await page.locator("#endingPanel").screenshot({path:path.join(out,"wood-mobile.png")});
   await page.locator('[data-ending-kanji="木"][data-ending-stroke="2"]').click();
   assert.match(await page.locator("#stepText").textContent(),/^2 \/ 4画/);
   assert.equal(await page.locator("#diagram .ending-marker").count(),1);
   await page.locator("#directionToggle").click();assert.equal(await page.locator("#diagram .ending-marker").count(),0);
   await page.locator("#directionToggle").click();assert.equal(await page.locator("#diagram .ending-marker").count(),1);
   await page.locator("#endingHook").click();assert.equal(await page.locator(".ending-card").count(),10);
   await page.locator('[data-ending-kanji="小"][data-ending-stroke="1"]').click();
   assert.equal(await page.locator("#selectedKanji").textContent(),"小");
   assert.match(await page.locator("#stepText").textContent(),/^1 \/ 3画/);
   assert.equal(await page.locator("#endingCurrent").getAttribute("aria-pressed"),"true");
   await page.locator("#endingSweep").click();assert.equal(await page.locator(".ending-card").count(),13);
   await page.locator("#endingStop").click();assert.equal(await page.locator(".ending-card").count(),11);
   await page.locator("#query").fill("海");
   assert.equal(await page.locator(".ending-card").count(),0);
   assert.match(await page.locator("#endingStatus").textContent(),/未登録/);
   await page.locator("#query").fill("木");
   assert.equal(await page.locator(".ending-card").count(),3);
   await page.evaluate(()=>window.print=()=>{});
   await page.locator("#practiceBoth").click();await page.locator("#practiceMono").click();await page.locator("#printPractice").click();
   assert.equal(await page.locator(".print-step .ending-marker").count(),3);
   assert.equal(await page.locator(".print-step .direction-start").count(),4);
   assert.ok(await page.locator(".print-step .ending-marker").evaluateAll(es=>es.every(e=>e.getAttribute("stroke")==="#111111")));
   assert.match(await page.locator(".worksheet-page[data-kind=student] .ending-print-note").textContent(),/2画目 とめ/);
   assert.match(await page.locator(".worksheet-page[data-kind=answer] .ending-print-note").textContent(),/はねる書き方も認め/);
   assert.equal(await page.locator(".worksheet-page").count(),2);
   if(out&&width===1440){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"wood-mono.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
   await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   await page.locator("#query").fill("xyz");
   assert.ok(await page.locator("#endingPanel").isHidden());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log("Selected ending observation: 4 viewport widths, marker toggle, navigation and worksheet checks passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
