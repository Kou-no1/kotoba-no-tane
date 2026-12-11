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
  const out=process.env.KOTOBA_CATALOGUE_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
   await page.locator("#strokeCount").waitFor({state:"visible"});
   await page.locator("#compareCatalogue summary").click();
   const cards=page.locator(".compare-catalogue-card"),queue=()=>page.locator(".batch-item").evaluateAll(es=>es.map(e=>e.dataset.batchKanji));
   const filter=g=>page.locator('[data-compare-grade="'+g+'"]').click();
   const group=id=>page.locator('[data-comparison-id="'+id+'"]');
   assert.equal(await cards.count(),7);
   for(const [g,n] of [[2,6],[3,4],[4,2],[5,3],[6,2],[0,24],[1,7]]){
    await filter(g);assert.equal(await cards.count(),n);
   }
   await filter(0);assert.ok(await page.locator("#compareCatalogueAddAll").isDisabled());
   await filter(1);assert.equal(await page.locator("#compareCatalogueAddAll").isEnabled(),true);
   if(out&&width===390)await page.locator("#compareCatalogue").screenshot({path:path.join(out,"catalogue-mobile.png")});
   // Select an alternate member first; bulk addition must not duplicate its group.
   await page.locator("#batchPanel summary").click();
   await page.locator("#batchInput").fill("目");await page.locator("#batchAdd").click();
   await page.locator("#compareCatalogueAddAll").click();
   assert.deepEqual(await queue(),["目","人","木","白","王","右","貝"]);
   await filter(2);await page.locator("#compareCatalogueAddAll").click();
   assert.match(await page.locator("#compareCatalogueStatus").textContent(),/12字まで/);
   assert.deepEqual(await queue(),["目","人","木","白","王","右","貝"]);
   await group("牛午").locator('[data-catalogue-action="add"]').click();
   assert.deepEqual(await queue(),["目","人","木","白","王","右","貝","牛"]);
   await group("牛午").locator('[data-catalogue-action="add"]').click();
   assert.match(await page.locator("#compareCatalogueStatus").textContent(),/すでに/);
   assert.equal((await queue()).length,8);
   await filter(5);await group("土士").locator('[data-catalogue-action="view"]').click();
   assert.equal(await page.locator("#selectedKanji").textContent(),"士");
   assert.ok(await page.locator("#comparePanel").isVisible());
   await group("土士").locator('[data-catalogue-action="add"]').click();
   assert.ok((await queue()).includes("士"));
   await page.locator("#compareCatalogueOpenBatch").click();
   assert.ok(await page.locator("#batchPanel").evaluate(e=>e.open));
   await page.locator("#batchClear").click();
   await filter(1);await page.locator("#compareCatalogueAddAll").click();
   assert.deepEqual(await queue(),["日","人","木","白","王","右","貝"]);
   await page.evaluate(()=>window.print=()=>{});
   await page.locator("#batchBoth").click();await page.locator("#batchMono").click();await page.locator("#batchPrint").click();
   assert.equal(await page.locator(".worksheet-page").count(),14);
   assert.equal(await page.locator(".worksheet-page[data-kind=student] .worksheet-comparison").count(),7);
   assert.equal(await page.locator(".worksheet-page[data-kind=answer] .comparison-print-note").count(),7);
   assert.deepEqual(await page.locator(".worksheet-page[data-kind=student]").evaluateAll(es=>es.map(e=>e.dataset.worksheetKanji)),await queue());
   if(out&&width===1440){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"grade1-comparison.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
   await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log("Grade comparison catalogue: 4 widths, group deduplication, atomic queue limit, 14-page worksheet DOM passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
