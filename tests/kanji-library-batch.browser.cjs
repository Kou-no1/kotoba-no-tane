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
  const out=process.env.KOTOBA_BATCH_QA_DIR;
  if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
   await page.locator("#strokeCount").waitFor({state:"visible"});
   await page.evaluate(()=>{window.__printCalls=0;window.print=()=>window.__printCalls++;});
   const queue=()=>page.locator(".batch-item").evaluateAll(es=>es.map(e=>e.dataset.batchKanji));
   const pages=()=>page.locator(".worksheet-page").evaluateAll(es=>es.map(e=>[e.dataset.worksheetKanji,e.dataset.kind]));
   const finish=()=>page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   await page.locator("#batchAddCurrent").click();
   assert.deepEqual(await queue(),["海"]);
   await page.locator("#batchInput").fill("海、学 木");await page.locator("#batchAdd").click();
   assert.deepEqual(await queue(),["海","学","木"]);
   await page.locator("#batchInput").fill("海 abc");await page.locator("#batchAdd").click();
   assert.match(await page.locator("#batchMessage").textContent(),/教育漢字以外/);
   await page.locator("#batchInput").fill("一二三四五六七八九十");await page.locator("#batchAdd").click();
   assert.match(await page.locator("#batchMessage").textContent(),/12字まで/);
   assert.deepEqual(await queue(),["海","学","木"]);
   await page.locator('[data-batch-kanji="木"] [data-batch-action="up"]').click();
   assert.deepEqual(await queue(),["海","木","学"]);
   await page.locator("#batchBoth").click();await page.locator("#batchMono").click();
   assert.match(await page.locator("#batchPageCount").textContent(),/^6ページ予定/);
   if(out&&width===390)await page.locator("#batchPanel").screenshot({path:path.join(out,"batch-mobile.png")});
   await page.locator("#batchPrint").click();
   assert.equal(await page.evaluate(()=>window.__printCalls),1);
   assert.equal(await page.locator("#selectedKanji").textContent(),"海");
   assert.deepEqual(await pages(),[["海","student"],["木","student"],["学","student"],["海","answer"],["木","answer"],["学","answer"]]);
   assert.equal(await page.locator('#practicePrint').getAttribute("data-tone"),"mono");
   assert.equal(await page.locator('.worksheet-page[data-kind="student"] .print-step').count(),21);
   if(out&&width===1440){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"sample.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
   await finish();
   await page.locator("#printPractice").click();
   assert.deepEqual(await pages(),[["海","student"]]);
   assert.equal(await page.locator('#practicePrint').getAttribute("data-tone"),"color");
   await finish();
   await page.locator('[data-batch-kanji="木"] [data-batch-action="remove"]').click();
   assert.deepEqual(await queue(),["海","学"]);
   await page.locator("#batchClear").click();
   assert.deepEqual(await queue(),[]);
   assert.ok(await page.locator("#batchPrint").isDisabled());
   if(width===1440){
    const max="護議競願鏡警識臓顔曜海木";
    await page.locator("#batchInput").fill(max);await page.locator("#batchAdd").click();
    assert.deepEqual(await queue(),Array.from(max));
    assert.match(await page.locator("#batchPageCount").textContent(),/^24ページ予定/);
    await page.locator("#batchPrint").click();assert.equal((await pages()).length,24);
    const expected=[...Array.from(max,k=>[k,"student"]),...Array.from(max,k=>[k,"answer"])];
    assert.deepEqual(await pages(),expected);
    if(out){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"max.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
    await finish();
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log("Batch worksheet browser QA passed at 4 widths");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
