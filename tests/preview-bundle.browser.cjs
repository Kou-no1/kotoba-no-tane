"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const {verify}=require("../scripts/preview-bundle.cjs");
const root=path.resolve(process.argv[2]),qa=path.resolve(process.argv[3]);
verify(root);
const mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"application/javascript",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".md":"text/plain; charset=utf-8",".txt":"text/plain; charset=utf-8"};
const server=http.createServer(async(req,res)=>{
 try{
  const rel=new URL(req.url,"http://localhost").pathname;
  const file=path.resolve(root,"."+decodeURIComponent(rel));
  if(!file.startsWith(root+path.sep))throw Error("path");
  const bytes=await fs.readFile(file);
  res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
async function main(){
 await fs.mkdir(qa,{recursive:true});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch({headless:true}),origin="http://127.0.0.1:"+server.address().port;
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[],external=[],failed=[];
   page.on("pageerror",e=>errors.push(e.message));
   page.on("response",r=>{if(r.status()>=400)failed.push(r.status()+" "+r.url());});
   page.on("requestfailed",r=>failed.push(r.url()+" "+r.failure()?.errorText));
   await context.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
   await page.goto(origin+"/kanji-home.html?grade=4");
   await page.waitForFunction(()=>document.getElementById("gradeStatus")?.textContent.includes("202字"));
   assert.match(await page.locator("#homeCounts").textContent(),/1,026字.*4,812語.*52語/);
   await page.locator('[data-home-grade="6"]').click();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   await page.locator('[data-home-grade="4"]').click();
   await page.screenshot({path:path.join(qa,"home-"+width+".png"),fullPage:true});
   await page.locator("#homeStudy").click();
   await page.waitForFunction(()=>document.getElementById("dataStatus")?.textContent.includes("1,026 / 1,026字"));
   assert.match(await page.locator("#listCount").textContent(),/^202字/);
   await page.locator("#studyHome").click();
   await page.locator('[data-home-grade="4"][aria-pressed="true"]').waitFor();
   await page.locator("#homeContrast").click();
   // Navigation may finish before the deferred page construction. Wait for the intended
   // grade and populated cards, then assert the exact count rather than weakening it.
   await page.locator('[data-course-grade="4"][aria-pressed="true"]').waitFor();
   await page.waitForFunction(()=>document.querySelectorAll(".course-card").length===3);
   assert.equal(await page.locator(".course-card").count(),3);
   await page.locator('[data-group="shouka"]').click();
   assert.equal(await page.locator("#comparison .meaning-visual").count(),3);
   await page.locator("#startQuiz").click();assert.ok(await page.locator("#question").isVisible());
   assert.equal(await page.evaluate(()=>localStorage.length),0);
   await page.goto(origin+"/guide.html");assert.ok(await page.locator("main").isVisible());
   await page.goto(origin+"/index.html");assert.ok(await page.locator("#printBtn").isVisible());
   await page.goto(origin+"/test.html");assert.ok(await page.locator("#rangePanel").isVisible());
   await page.locator('[data-quick="10"]').click();
   await page.waitForFunction(()=>document.querySelector("#testPages .sheet"));
   assert.ok(await page.locator("#testPages .sheet").count()>0);
   await page.goto(origin+"/kanji-library.html?grade=all&kanji=%E7%94%B0");
   await page.locator('[data-picture-example="田"]').waitFor();
   for(const kanji of ["田","雨","魚","鳥","馬","牛"]){
    await page.locator('[data-picture-example="'+kanji+'"]').click();
    await page.locator('[data-picture-option="'+kanji+'"]').click();
    await page.locator("#pictureHistorical img").waitFor({state:"visible"});
    assert.equal(await page.locator("#pictureModern").textContent(),kanji);
    assert.ok(await page.locator("#pictureHistorical img").evaluate(img=>img.complete&&img.naturalWidth===600&&img.naturalHeight===600));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   }
   await page.locator("#pictureAnswer").screenshot({path:path.join(qa,"collection-06-comparison-"+width+".png")});
   assert.deepEqual(errors,[],"script errors");assert.deepEqual(external,[],"unexpected external request");assert.deepEqual(failed,[],"missing packaged asset");
   await context.close();
  }
  console.log("Packaged site smoke and six ancient glyph comparisons passed at 390/1440px with all external requests blocked");
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close();});
