"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"application/javascript",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("path");const bytes=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(bytes);}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 const out=process.env.KOTOBA_ORIGIN_WORK_QA_DIR;
 try{
  if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[],external=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(new URL(r.url()).origin!==origin)external.push(r.url());});
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("日"));
   await page.locator("#originContent").waitFor({state:"visible"});
   await page.waitForFunction(()=>document.getElementById("dataStatus").textContent.includes("1,026 / 1,026字"));
   await page.locator(".origin-work-controls summary").click();
   await page.evaluate(()=>{window.__workPrints=0;window.print=()=>window.__workPrints++;});
   await page.locator("#originWorkPrint").click();
   await page.waitForFunction(()=>window.__workPrints===1&&document.querySelectorAll(".origin-work-page").length===2);
   assert.deepEqual(await page.locator(".origin-work-page[data-kind=answer] h2").allTextContents(),["C　日　｜　太陽","E　月　｜　欠けた月","A　山　｜　山の峰","D　川　｜　流れる水","B　火　｜　燃える炎"]);
   const student=page.locator(".origin-work-page[data-kind=student]");
   assert.equal(await student.locator(".origin-work-choice").count(),5);assert.equal(await student.locator(".origin-work-letter").count(),5);assert.equal(await student.locator(".origin-work-cell").count(),5);
   assert.equal(await student.locator(".origin-work-answer-row").count(),0);
   assert.equal(await page.locator(".origin-work-page[data-kind=answer] .origin-work-source a").count(),10);
   assert.ok(await page.locator(".origin-work-page img").evaluateAll(es=>es.every(e=>e.complete&&e.naturalWidth>0)));
   if(out&&width===1440){
    await page.emulateMedia({media:"print"});
    assert.ok(Math.abs(await student.locator(".origin-work-cell").first().evaluate(e=>e.getBoundingClientRect().width*25.4/96)-28)<.5);
    await page.pdf({path:path.join(out,"origin-work.pdf"),preferCSSPageSize:true,printBackground:true});
    await page.emulateMedia({media:"screen"});
   }
   await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   await page.locator("#originWorkStudent").click();await page.locator("#originWorkMono").click();await page.locator("#originWorkPrint").click();
   await page.waitForFunction(()=>window.__workPrints===2&&document.querySelectorAll(".origin-work-page").length===1);
   assert.equal(await page.locator(".origin-work-page").getAttribute("data-origin-tone"),"mono");
   if(out&&width===1440){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"origin-work-mono.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
   await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   await page.locator("#printPractice").click();assert.equal(await page.locator(".origin-work-page").count(),0);assert.equal(await page.locator(".worksheet-page[data-kind=student]").count(),1);
   await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await page.close();
  }
  // A failed scene asset must block only the new print transaction, not normal stroke practice.
  const missing=await browser.newPage();await missing.route("**/data/origins/scenes/moon.webp",r=>r.fulfill({status:404,body:""}));
  await missing.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("日"));
  await missing.locator("#originContent").waitFor({state:"visible"});await missing.waitForFunction(()=>document.getElementById("dataStatus").textContent.includes("1,026 / 1,026字"));
  await missing.evaluate(()=>{window.__workPrints=0;window.print=()=>window.__workPrints++;});
  await missing.locator(".origin-work-controls summary").click();await missing.locator("#originWorkPrint").click();
  await missing.waitForFunction(()=>document.getElementById("originWorkStatus").textContent.includes("印刷できません"));
  assert.equal(await missing.evaluate(()=>window.__workPrints),0);assert.equal(await missing.locator(".origin-work-page").count(),0);
  assert.ok(await missing.locator("#originWorkPrint").isEnabled());
  await missing.locator("#printPractice").click();assert.equal(await missing.evaluate(()=>window.__workPrints),1);assert.equal(await missing.locator(".worksheet-page").count(),1);
  await missing.close();console.log("Origin workbook: four widths, all images, answer key, 28mm cells, one/two pages, missing-asset rejection and existing print path passed");
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close();});
