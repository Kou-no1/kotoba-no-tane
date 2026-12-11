"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const {verify}=require("../scripts/preview-bundle.cjs");
const root=path.resolve(process.argv[2]),qa=path.resolve(process.argv[3]);
verify(root);
const mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"application/javascript",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".md":"text/plain; charset=utf-8",".txt":"text/plain; charset=utf-8"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("path");const bytes=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(bytes);}catch{res.writeHead(404);res.end();}});
async function main(){
 await fs.mkdir(qa,{recursive:true});await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 try{
  for(const width of [320,390,1024,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900}}),page=await ctx.newPage(),errors=[],external=[],failed=[];
   page.on("pageerror",e=>errors.push(e.message));page.on("response",r=>{if(r.status()>=400)failed.push(r.status()+" "+r.url());});page.on("requestfailed",r=>failed.push(r.url()+" "+r.failure()?.errorText));
   await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
   await page.goto(origin+"/kanji-home.html?grade=4");
   await page.waitForFunction(()=>document.getElementById("gradeStatus")?.textContent.includes("202字"));
   assert.equal(await page.locator(".purpose").count(),4);
   assert.equal(await page.locator("#homeLibrary").getAttribute("href"),"./kanji-library.html?grade=4");
   await page.locator('[data-home-grade="6"]').click();
   assert.equal(await page.locator("#homeLibrary").getAttribute("href"),"./kanji-library.html?grade=6");
   await page.locator('[data-home-grade="4"]').click();
   if(width===390||width===1440)await page.screenshot({path:path.join(qa,"home-"+width+".png"),fullPage:true});
   // Fake sandbox values prove the library does not change pre-existing storage.
   const before=await page.evaluate(()=>{localStorage.setItem("kotoba-v1","integration-sentinel");localStorage.setItem("kotoba-test-draft-v1","integration-sentinel");sessionStorage.setItem("qa","keep");return {local:{...localStorage},session:{...sessionStorage}};});
   await page.locator("#homeLibrary").click();
   await page.waitForFunction(()=>document.getElementById("dataStatus")?.textContent.includes("1,026 / 1,026字"));
   assert.match(await page.locator("#listCount").textContent(),/^202字/);
   assert.equal(await page.locator('[data-grade="4"]').getAttribute("aria-pressed"),"true");
   await page.waitForFunction(()=>!document.getElementById("searchReadings").disabled);
   await page.locator("#query").fill("未");
   assert.equal(await page.locator("#selectedKanji").textContent(),"未");
   await page.locator("#next").click();
   assert.equal(await page.locator("#diagram .direction-start").count(),1);
   await page.locator("#comparePanel .compare-toggle").click();assert.ok(await page.locator("#comparePanel .compare-answer").isVisible());
   await page.locator("#componentContent").waitFor({state:"visible"});
   await page.locator("#writingTrace").click();assert.ok(await page.locator("#writingSurface").isVisible());
   await page.locator("#batchAddCurrent").click();assert.equal(await page.locator(".batch-item").count(),1);
   await page.locator("#originContent").waitFor({state:"visible"});
   await page.locator('[data-origin-kanji="山"]').click();await page.locator("#originReveal").click();
   await page.locator("#originSceneImage").waitFor({state:"visible"});
   await page.locator("#originAncient img").waitFor({state:"visible"});
   assert.deepEqual(await page.locator("#originSceneImage").evaluate(e=>[e.naturalWidth,e.naturalHeight]),[508,508]);
   assert.equal(await page.locator("#originAncient img").evaluate(e=>e.naturalWidth),600);
   if(width===390||width===1440)await page.locator("#originPanel").screenshot({path:path.join(qa,"origins-"+width+".png")});
   assert.deepEqual(await page.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}})),before);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();});
   await page.locator("#libraryBasic").click();await page.waitForFunction(()=>document.getElementById("dataStatus")?.textContent.includes("1,026 / 1,026字"));
   assert.ok(await page.locator("#packStages").isVisible());assert.ok(await page.locator('[data-speed="slow"]').isVisible());
   assert.equal(await page.locator("#batchPanel").count(),0);
   await page.locator("#studyHome").click();await page.locator("#homeContrast").click();await page.locator(".course-card").first().waitFor();
   await page.goto(origin+"/test.html");await page.locator('[data-quick="10"]').click();await page.waitForFunction(()=>document.querySelector("#testPages .sheet"));
   await page.goto(origin+"/index.html");assert.ok(await page.locator("#printBtn").isVisible());
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(failed,[]);
   await ctx.close();
  }
  console.log("Integration: 4 viewport widths, 2 study routes, all legacy entrances, images, storage isolation and offline-local loading passed");
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close();});
